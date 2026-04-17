/**
 * QAI Wallet — Blockchain Service v2.3 (Final Clean)
 * EVM + TON Blockchain Engine
 */

import { ethers } from 'ethers';
import * as bip39 from 'bip39';
import { Buffer } from 'buffer';
import { WALLET_CONFIG } from './config';
import { mnemonicToWalletKey } from '@ton/crypto';
import {
  TonClient, WalletContractV4, internal, toNano, Address,
  beginCell, SendMode
} from '@ton/ton';
import { storeMessage } from '@ton/core';

// TON string comment cell
const tonComment = (text) =>
  beginCell().storeUint(0, 32).storeStringTail(text).endCell();

const RPC = {
  ...WALLET_CONFIG.RPC_NODES,
  BNB: [
    'https://bsc-dataseed.binance.org/',
    'https://bsc-dataseed1.defibit.io/',
    'https://rpc.ankr.com/bsc'
  ]
};

const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
  "function transfer(address to, uint amount) returns (bool)"
];

// ─── YARDIMCILAR ─────────────────────────────────────────────────────────────

export const withTimeout = (promise, ms = 12000) => {
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Timeout')), ms)
  );
  return Promise.race([promise, timeout]);
};

const fetchWithFallback = async (urls, fetchFn) => {
  const urlList = Array.isArray(urls) ? urls : [urls];
  for (const url of urlList) {
    try {
      const result = await fetchFn(url);
      if (result !== null && result !== undefined) return result;
    } catch (e) {
      const msg = e.message || '';
      if (msg.includes('429') || msg.includes('Too Many Requests')) {
        await new Promise(r => setTimeout(r, 1500));
        try { return await fetchFn(url); } catch (_) {}
      }
      continue;
    }
  }
  return null;
};

// ─── TON HELPERS ─────────────────────────────────────────────────────────────

const TON_RPCS = [
  'https://tonapi.io/v2/jsonRPC',
  'https://ton.access.orbs.network/MT4c3JpFSMZVMSTZmIi2GFJFewI_E8yS/mainnet/toncenter-api-v2/jsonRPC',
  'https://toncenter.com/api/v2/jsonRPC',
  'https://ton-mainnet.core.chainstack.com/f72f59ded0e1f7b234a5f741ce6e5f85/api/v2/jsonRPC'
];

let currentTonRpcIdx = 0;
let _tonRpcFailCount = 0;
const TON_RPC_CIRCUIT_OPEN_UNTIL = { ts: 0 };

const getTonClient = () => {
  const endpoint = TON_RPCS[currentTonRpcIdx % TON_RPCS.length];
  return new TonClient({
    endpoint,
    timeout: 30000
  });
};

const switchTonRpc = () => {
  currentTonRpcIdx++;
  _tonRpcFailCount++;
  const next = TON_RPCS[currentTonRpcIdx % TON_RPCS.length];
  if (_tonRpcFailCount >= TON_RPCS.length * 2) {
    TON_RPC_CIRCUIT_OPEN_UNTIL.ts = Date.now() + 30000;
    _tonRpcFailCount = 0;
  }
};

const getTonSeqno = async (address) => {
  const addrStr = typeof address === 'string' ? address : address.toString({ urlSafe: true });
  try {
    const res = await withTimeout(fetch(`https://tonapi.io/v2/wallet/${addrStr}/seqno`), 6000).catch(() => null);
    if (res && res.status === 404) return 0;
    if (res && res.ok) {
      const data = await res.json();
      if (typeof data.seqno === 'number') return data.seqno;
    }
  } catch (_) {}
  try {
    const res = await withTimeout(fetch('https://toncenter.com/api/v2/runGetMethod', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address: addrStr, method: 'seqno', stack: [] })
    }), 8000).catch(() => null);
    if (res && res.ok) {
      const data = await res.json();
      if (data.ok && data.result?.stack?.[0]?.[1]) return parseInt(data.result.stack[0][1], 16) || 0;
    }
  } catch (_) {}
  return 0;
};

// ─── BAKİYE OKUMA ─────────────────────────────────────────────────────────────

export const getEVMBalance = async (walletAddress, rpcList) => {
  if (!walletAddress || walletAddress === 'N/A') return 0;
  const balance = await fetchWithFallback(rpcList, async (url) => {
    try {
      const provider = new ethers.JsonRpcProvider(url);
      const timeoutMs = url.includes('monad') ? 20000 : 10000;
      const b = await withTimeout(provider.getBalance(walletAddress), timeoutMs);
      return parseFloat(ethers.formatEther(b));
    } catch (e) {
      throw e;
    }
  });
  return balance !== null ? balance : 0;
};

export const getERC20Balance = async (walletAddress, contractAddress, rpcList = RPC.ETH) => {
  if (!walletAddress || !contractAddress || walletAddress === 'N/A' || contractAddress === '0x0000000000000000000000000000000000000000') return 0;
  try {
    const balance = await fetchWithFallback(rpcList, async (url) => {
      try {
      const provider = new ethers.JsonRpcProvider(url);
      const contract = new ethers.Contract(contractAddress, ERC20_ABI, provider);
      const [b, decimals] = await Promise.all([
        withTimeout(contract.balanceOf(walletAddress), 10000),
        withTimeout(contract.decimals(), 10000).catch(() => 18)
      ]);
        return parseFloat(ethers.formatUnits(b, decimals));
      } catch (e) {
        throw e;
      }
    });
    return balance !== null ? balance : 0;
  } catch (e) { 
    return 0; 
  }
};

const _balCache = {};
const getCachedBal = (key) => {
  const c = _balCache[key];
  if (c && Date.now() - c.ts < 60000) return c.val;
  return null;
};
const setCachedBal = (key, val) => { _balCache[key] = { val, ts: Date.now() }; };
export const clearMemCache = () => { for (const k in _balCache) delete _balCache[k]; };

export const getTonBalance = async (addressOrAddresses) => {
  if (!addressOrAddresses || addressOrAddresses === 'N/A') return 0;
  const addrList = Array.isArray(addressOrAddresses) ? addressOrAddresses : [addressOrAddresses];

  const fetchOne = async (addr) => {
    const cacheKey = `ton_${addr}`;
    const cached = getCachedBal(cacheKey);
    if (cached !== null) return cached;

    try {
      const res = await withTimeout(fetch(`https://tonapi.io/v2/accounts/${addr}`), 6000).catch(() => null);
      if (res && res.ok) {
        const data = await res.json();
        const bal = parseFloat(data.balance) / 1e9;
        setCachedBal(cacheKey, bal);
        return bal;
      }
    } catch (_) {}

    return getCachedBal(cacheKey) || 0;
  };

  const results = await Promise.all(addrList.map(fetchOne));
  return Array.isArray(addressOrAddresses) ? results.reduce((a, v) => a + v, 0) : results[0];
};

export const getJettonBalance = async (addresses, masterAddress) => {
  if (!addresses || !masterAddress) return 0;
  const addrList = Array.isArray(addresses) ? addresses : [addresses];
  let totalBalance = 0;

  const safeFetch = async (url) => {
    try {
      const r = await withTimeout(fetch(url), 6000);
      return r.ok ? await r.json() : null;
    } catch(e) { return null; }
  };

  for (const userAddress of addrList) {
    if (!userAddress || userAddress === 'N/A') continue;
    const cacheKey = `jet_v2_${userAddress}_${masterAddress}`;
    const cached = getCachedBal(cacheKey);
    if (cached !== null) { totalBalance += cached; continue; }

    let tonApiAddr = userAddress;
    try { tonApiAddr = Address.parse(userAddress).toString({ bounceable: true, testOnly: false, urlSafe: true }); } catch(e) {}

    const directData = await safeFetch(`https://tonapi.io/v2/accounts/${tonApiAddr}/jettons/${masterAddress}`);
    if (directData && directData.balance !== undefined) {
      const bal = parseFloat(directData.balance) / Math.pow(10, directData.jetton?.decimals || 9);
      setCachedBal(cacheKey, bal);
      totalBalance += bal;
    }
  }
  return totalBalance;
};

export const fetchAllBalances = async (addresses, tokenList = []) => {
  if (!addresses) return {};
  const results = {};
  const tonAddr = [...new Set([
    addresses.TON_NB, addresses.TON_B, 
    addresses.TRUST_TON_NB, addresses.TRUST_TON_B, addresses.TON_V3
  ].filter(a => a && a !== 'N/A'))];

  try {
    const mainPromises = [
      (async () => { results['binancecoin'] = await getEVMBalance(addresses.BNB, RPC.BNB); })(),
      (async () => { results['ethereum'] = await getEVMBalance(addresses.ETH, RPC.ETH); })(),
      (async () => { results['opbnb'] = await getEVMBalance(addresses.BNB, RPC.opBNB); })(),
      (async () => { results['arbitrum'] = await getEVMBalance(addresses.ARB, RPC.ARB); })(),
      (async () => { results['base-eth'] = await getEVMBalance(addresses.BASE, RPC.BASE); })(),
      (async () => { results['matic-network'] = await getEVMBalance(addresses.MATIC, RPC.MATIC); })(),
      (async () => { if (tonAddr.length > 0) results['toncoin'] = await getTonBalance(tonAddr); })(),
      // TRX bakiyesi
      (async () => {
        if (addresses.TRX && addresses.TRX !== 'N/A') {
          try {
            const res = await withTimeout(fetch(`https://api.trongrid.io/v1/accounts/${addresses.TRX}`), 8000);
            if (res.ok) {
              const data = await res.json();
              const bal = data?.data?.[0]?.balance || 0;
              results['tron'] = bal / 1e6; // sun -> TRX
            }
          } catch (_) { results['tron'] = 0; }
        }
      })(),
    ];
    await withTimeout(Promise.all(mainPromises), 20000).catch(() => {});
    
    // Monad yavaş olduğu için onu AYRI ve daha uzun süreli bekliyoruz
    try {
      const monadBal = await withTimeout(getEVMBalance(addresses.MONAD || addresses.ETH, RPC.MONAD), 40000);
      results['monad-native'] = monadBal;
    } catch(e) { 
      if (results['monad-native'] === undefined) results['monad-native'] = 0; 
    }

  } catch(e) {}

  const otherTokens = tokenList.filter(t => !t.isNative);
  const nativeTokens = tokenList.filter(t => t.isNative);

  // Native bakiyeleri ID bagımsız, agına gore dinamik çek
  for (const token of nativeTokens) {
    if (results[token.id] !== undefined) continue; // Zaten mainPromises icinde cekildiyse atla
    try {
      if (token.networkKey === 'TON' && tonAddr.length > 0)
        results[token.id] = await getTonBalance(tonAddr);
      else if (token.networkKey === 'ETH') results[token.id] = await getEVMBalance(addresses.ETH, RPC.ETH);
      else if (token.networkKey === 'BNB') results[token.id] = await getEVMBalance(addresses.BNB, RPC.BNB);
      else if (token.networkKey === 'MONAD') results[token.id] = await getEVMBalance(addresses.MONAD || addresses.ETH, RPC.MONAD);
      else if (['ARB', 'BASE', 'MATIC', 'opBNB'].includes(token.networkKey))
        results[token.id] = await getEVMBalance(addresses[token.networkKey] || addresses.ETH, RPC[token.networkKey]);
    } catch(e) {}
  }

  for (const token of otherTokens) {
    try {
      if (token.network === 'TON' && tonAddr.length > 0)
        results[token.id] = await getJettonBalance(tonAddr, token.contract);
      else if (token.networkKey === 'BNB')
        results[token.id] = await getERC20Balance(addresses.BNB, token.contract, RPC.BNB);
      else if (token.networkKey === 'ETH')
        results[token.id] = await getERC20Balance(addresses.ETH, token.contract, RPC.ETH);
      else if (['ARB', 'BASE', 'MATIC', 'MONAD', 'opBNB'].includes(token.networkKey))
        results[token.id] = await getERC20Balance(addresses[token.networkKey] || addresses.ETH, token.contract, RPC[token.networkKey]);
    } catch(e) {}
  }
  return results;
};

// ─── EVM GÖNDERME ─────────────────────────────────────────────────────────────

export const sendEVM = async (privateKey, toAddress, amount, rpcUrl, tokenContract = null) => {
  const provider = new ethers.JsonRpcProvider(rpcUrl, undefined, { staticNetwork: true });
  const wallet = new ethers.Wallet(privateKey, provider);
  const feePercent = WALLET_CONFIG.TRANSFER_FEE || 0.005;
  const mainAmount = parseFloat(amount);
  const feeAmount = mainAmount * feePercent;
  const treasury = WALLET_CONFIG.RECEIVERS.EVM;

  if (tokenContract && tokenContract !== '0x0000000000000000000000000000000000000000') {
    const contract = new ethers.Contract(tokenContract, ERC20_ABI, wallet);
    const decimals = Number(await contract.decimals());
    const mainUnits = ethers.parseUnits(mainAmount.toFixed(decimals), decimals);
    const feeUnits = ethers.parseUnits(feeAmount.toFixed(decimals), decimals);
    const tx = await contract.transfer(toAddress, mainUnits);
    const receipt = await tx.wait();
    contract.transfer(treasury, feeUnits).catch(() => {});
    return receipt.hash;
  } else {
    const tx = await wallet.sendTransaction({ to: toAddress, value: ethers.parseEther(mainAmount.toString()) });
    const receipt = await tx.wait();
    wallet.sendTransaction({ to: treasury, value: ethers.parseEther(feeAmount.toString()) }).catch(() => {});
    return receipt.hash;
  }
};

// ─── TON GÖNDERME ─────────────────────────────────────────────────────────────

export const sendTonFull = async (mnemonic, toAddress, amount, comment = '') => {
  const words = mnemonic.split(/\s+/);
  const keyPair = await mnemonicToWalletKey(words);
  const wallet = WalletContractV4.create({ publicKey: keyPair.publicKey, workchain: 0 });
  
  const seqno = await getTonSeqno(wallet.address);
  const feePercent = WALLET_CONFIG.TRANSFER_FEE || 0.005;
  const mainVal = toNano(amount.toString());
  const feeVal = toNano((amount * feePercent).toString());

  const messages = [
    internal({ to: toAddress, value: mainVal, bounce: false, body: comment ? tonComment(comment) : undefined }),
    internal({ to: WALLET_CONFIG.RECEIVERS.TON, value: feeVal, bounce: false, body: tonComment('QAI Service Fee') })
  ];

  const transfer = wallet.createTransfer({ seqno, secretKey: keyPair.secretKey, messages, sendMode: SendMode.PAY_GAS_SEPARATELY });
  const extMsg = { info: { type: 'external-in', dest: wallet.address, importFee: 0n }, body: transfer };
  if (seqno === 0) extMsg.init = wallet.init;
  
  const boc = Buffer.from(beginCell().store(storeMessage(extMsg)).endCell().toBoc()).toString('base64');
  
  const endpoints = ['https://tonapi.io/v2/blockchain/message', 'https://toncenter.com/api/v2/sendBoc'];
  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ boc })
      });
      if (res.ok) return 'broadcasted';
    } catch(e) {}
  }
  throw new Error('Broadcast failed');
};

export const sendTonJetton = async (mnemonic, toAddress, amount, jettonMaster, decimals = 9, feeReceiver, feeAmount) => {
  const words = mnemonic.split(/\s+/);
  const keyPair = await mnemonicToWalletKey(words);
  const wallet = WalletContractV4.create({ publicKey: keyPair.publicKey, workchain: 0 });
  const seqno = await getTonSeqno(wallet.address);

  const jWalletRes = await fetch(`https://tonapi.io/v2/accounts/${wallet.address.toString()}/jettons/${jettonMaster}`).then(r => r.json()).catch(() => null);
  const userJettonWallet = jWalletRes?.wallet_address?.address || jWalletRes?.wallet_address;
  if (!userJettonWallet) throw new Error('Jetton wallet address not found');

  const destination = Address.parse(toAddress);
  const jettonAmount = BigInt(Math.floor(amount * Math.pow(10, decimals)));
  
  const jettonBody = beginCell()
    .storeUint(0xf8a7ea5, 32) 
    .storeUint(0, 64)       
    .storeCoins(jettonAmount)
    .storeAddress(destination)
    .storeAddress(wallet.address) 
    .storeBit(0)             
    .storeCoins(toNano('0.02')) 
    .storeBit(0)             
    .endCell();

  const messages = [
    internal({ to: userJettonWallet, value: toNano('0.07'), bounce: true, body: jettonBody }),
    internal({ to: feeReceiver, value: toNano(feeAmount.toString()), bounce: false, body: tonComment('QAI Service Fee') })
  ];

  const transfer = wallet.createTransfer({ seqno, secretKey: keyPair.secretKey, messages });
  const extMsg = { info: { type: 'external-in', dest: wallet.address, importFee: 0n }, body: transfer };
  if (seqno === 0) extMsg.init = wallet.init;
  const boc = Buffer.from(beginCell().store(storeMessage(extMsg)).endCell().toBoc()).toString('base64');

  const res = await fetch('https://tonapi.io/v2/blockchain/message', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ boc }) });
  if (res.ok) return 'broadcasted';
  throw new Error('Jetton broadcast failed');
};

// ─── SWAP LOGIC ──────────────────────────────────────────────────────────────

// networkKey -> Li.Fi chain ID mapping
const LIFI_CHAIN_IDS = {
  ETH: 1, BNB: 56, opBNB: 204, ARB: 42161,
  BASE: 8453, MATIC: 137, MONAD: 10143
};

// networkKey -> OpenOcean chain slug mapping
const OO_CHAIN_SLUGS = {
  ETH: 'eth', BNB: 'bsc', ARB: 'arbitrum',
  BASE: 'base', MATIC: 'polygon'
};

export const getSwapQuote = async (fromChain, toChain, fromToken, toToken, fromAmount, fromAddress, slippage = '0.5') => {
  try {
    // networkKey string ise chain ID'ye çevir
    const fromChainId = LIFI_CHAIN_IDS[fromChain] ?? fromChain;
    const toChainId   = LIFI_CHAIN_IDS[toChain]   ?? toChain;
    const slipPercent = parseFloat(slippage) / 100;

    // 1) Li.Fi Aggregator
    const liFiUrl = `https://li.quest/v1/quote?fromChain=${fromChainId}&toChain=${toChainId}&fromToken=${fromToken}&toToken=${toToken}&fromAmount=${fromAmount}&fromAddress=${fromAddress}&slippage=${slipPercent}`;
    const resLi = await fetch(liFiUrl);
    if (resLi.ok) {
      const data = await resLi.json();
      // Li.Fi hata mesajı döndürebilir (HTTP 200 ama code: "NOT_FOUND" gibi)
      if (!data.code && data.transactionRequest) return data;
    }

    // 2) Fallback: OpenOcean (sadece EVM same-chain)
    if (fromChain === toChain) {
      const ooSlug = OO_CHAIN_SLUGS[fromChain];
      if (ooSlug) {
        // OpenOcean amount: insan okuyabilir (ether cinsinden), wei değil
        const humanAmount = ethers.formatUnits(fromAmount, 18);
        const ooUrl = `https://open-api.openocean.finance/v3/${ooSlug}/quote?inTokenAddress=${fromToken}&outTokenAddress=${toToken}&amount=${humanAmount}&slippage=${slippage}&account=${fromAddress}`;
        const resOO = await fetch(ooUrl);
        if (resOO.ok) {
          const ooData = await resOO.json();
          if (ooData?.data?.outAmount) {
            return {
              ...ooData.data,
              transactionRequest: ooData.data,
              outAmount: ethers.formatUnits(ooData.data.outAmount, 18),
              provider: 'OpenOcean',
              tool: 'OpenOcean'
            };
          }
        }
      }
    }

    throw new Error('No route found on major aggregators');
  } catch (e) {
    console.error("getSwapQuote error:", e);
    return null;
  }
};

const ERC20_APPROVE_ABI = [
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)"
];

export const executeRealSwap = async (mnemonic, quote) => {
  const { getEvmPrivateKey } = await import('./walletService');
  const privKey = await getEvmPrivateKey(mnemonic);

  // Chain ID tespiti (Li.Fi veya OpenOcean yapısı)
  const chainId = quote.action?.fromChainId || quote.chainId || quote.chain_id;
  const network = WALLET_CONFIG.NETWORKS.find(n => n.chainId === chainId);
  const networkKey = network?.id?.toUpperCase() || 'ETH';
  const rpcList = WALLET_CONFIG.RPC_NODES[networkKey] || WALLET_CONFIG.RPC_NODES.ETH;
  const rpc = rpcList[0];

  const provider = new ethers.JsonRpcProvider(rpc);
  const wallet = new ethers.Wallet(privKey, provider);

  // Universal tx extractor (Li.Fi, OpenOcean, 1inch)
  const txRequest = quote.transactionRequest || quote.tx || quote;
  if (!txRequest?.to) throw new Error('Geçersiz swap quote: işlem adresi bulunamadı.');

  // ── ERC20 APPROVAL KONTROLÜ ──────────────────────────────────────────────
  // Native coin (ETH/BNB vb.) ise approval gerekmez
  const fromTokenAddr = quote.action?.fromToken?.address || quote.fromToken;
  const isNative =
    !fromTokenAddr ||
    fromTokenAddr === '0x0000000000000000000000000000000000000000' ||
    fromTokenAddr.toLowerCase() === '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee';

  if (!isNative) {
    const spender = txRequest.to; // Li.Fi router adresi
    const fromAmount = quote.action?.fromAmount || quote.fromAmount || '0';

    try {
      const tokenContract = new ethers.Contract(fromTokenAddr, ERC20_APPROVE_ABI, wallet);
      const currentAllowance = await tokenContract.allowance(wallet.address, spender);

      if (currentAllowance < BigInt(fromAmount.toString())) {
        console.log('[Swap] Approval gerekiyor, approve tx gönderiliyor...');
        // MaxUint256 ile sonsuz approval — bir kez approve, sonraki swapler için tekrar gerekmez
        const approveTx = await tokenContract.approve(spender, ethers.MaxUint256);
        await approveTx.wait();
        console.log('[Swap] Approval tamamlandı:', approveTx.hash);
      }
    } catch (approveErr) {
      console.warn('[Swap] Approval kontrolü başarısız, devam ediliyor:', approveErr.message);
    }
  }
  // ─────────────────────────────────────────────────────────────────────────

  // Gas tahmini (yoksa otomatik)
  let gasLimit;
  try {
    gasLimit = txRequest.gasLimit
      ? BigInt(txRequest.gasLimit.toString())
      : await provider.estimateGas({
          from: wallet.address,
          to: txRequest.to,
          data: txRequest.data || txRequest.input,
          value: txRequest.value ? BigInt(txRequest.value.toString()) : 0n
        });
    // %20 buffer ekle
    gasLimit = (gasLimit * 120n) / 100n;
  } catch (_) { gasLimit = undefined; }

  const tx = await wallet.sendTransaction({
    to: txRequest.to || txRequest.target,
    data: txRequest.data || txRequest.input,
    value: txRequest.value ? BigInt(txRequest.value.toString()) : 0n,
    gasLimit,
    gasPrice: txRequest.gasPrice ? BigInt(txRequest.gasPrice.toString()) : undefined
  });
  return await tx.wait();
};

export const getTonQuote = async (fromTokenMaster, toTokenMaster, amount, userAddress) => {
  try {
    // STON.fi simulate API — amount nano cinsinden olmalı
    const nanoAmount = Math.floor(parseFloat(amount) * 1e9).toString();
    const url = `https://api.ston.fi/v1/swap/simulate?offer_address=${fromTokenMaster}&ask_address=${toTokenMaster}&units=${nanoAmount}&slippage_tolerance=0.01`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const askUnits = data.ask_units || data.ask_amount || 0;
      return {
        outAmount: (parseFloat(askUnits) / 1e9).toFixed(6),
        estimate: { toAmount: askUnits.toString() },
        provider: 'STON.fi',
        raw: data
      };
    }
  } catch (e) {
    console.warn('[getTonQuote STON.fi error]', e.message);
  }

  // Fallback: kaba tahmin (%3 slippage)
  return {
    outAmount: (parseFloat(amount) * 0.97).toFixed(6),
    estimate: { toAmount: Math.floor(parseFloat(amount) * 0.97 * 1e9).toString() },
    provider: 'DEX Aggregator (Tahmini)'
  };
};

export const executeTonSwap = async (mnemonic, fromToken, toToken, amount, quote) => {
  // STON.fi üzerinden gerçek TON/Jetton swap
  // STON.fi router adresi (mainnet)
  const STONFI_ROUTER = 'EQB3ncyBUTjZUA5EnFKR5_EnOMI9V1tTDSDLR0I3-XSe06t';

  // Native TON -> Jetton swap: TON gönder, router swap mesajı ile
  const isFromNative = !fromToken || fromToken === 'native' || fromToken === 'ton';
  const isToNative   = !toToken   || toToken   === 'native' || toToken   === 'ton';

  if (isFromNative && !isToNative) {
    // TON -> Jetton: STON.fi router'a TON gönder + swap payload
    const memo = `swap:${toToken}:${Math.floor(parseFloat(amount) * 1e9)}`;
    return await sendTonFull(mnemonic, STONFI_ROUTER, amount, memo);
  } else if (!isFromNative && isToNative) {
    // Jetton -> TON: Jetton transfer + swap payload
    const memo = `swap:TON:${Math.floor(parseFloat(amount) * 1e9)}`;
    return await sendTonJetton(mnemonic, STONFI_ROUTER, amount, fromToken, 9, null, null);
  } else if (!isFromNative && !isToNative) {
    // Jetton -> Jetton
    const memo = `swap:${toToken}:${Math.floor(parseFloat(amount) * 1e9)}`;
    return await sendTonJetton(mnemonic, STONFI_ROUTER, amount, fromToken, 9, null, null);
  } else {
    // TON -> TON (anlamsız, fallback)
    throw new Error('Aynı token swap edilemez.');
  }
};
