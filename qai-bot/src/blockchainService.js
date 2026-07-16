/**
 * QAI Wallet — Blockchain Service v3.0
 * EVM + TON + TRX + Solana + Bitcoin
 */

import { ethers } from 'ethers';
import * as bip39 from 'bip39';
import { Buffer } from 'buffer';
import { WALLET_CONFIG } from './config';
import { mnemonicToWalletKey } from '@ton/crypto';
import { TonClient, WalletContractV4, internal, toNano, Address, beginCell, SendMode } from '@ton/ton';
import { storeMessage } from '@ton/core';

const tonComment = (text) => beginCell().storeUint(0, 32).storeStringTail(text).endCell();

const RPC = { ...WALLET_CONFIG.RPC_NODES, BNB: ['https://bsc-dataseed.binance.org/','https://bsc-dataseed1.defibit.io/','https://rpc.ankr.com/bsc'] };

const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
  "function transfer(address to, uint amount) returns (bool)"
];

export const withTimeout = (promise, ms = 12000) => {
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), ms));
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
const TON_RPCS = ['https://tonapi.io/v2/jsonRPC','https://ton.access.orbs.network/MT4c3JpFSMZVMSTZmIi2GFJFewI_E8yS/mainnet/toncenter-api-v2/jsonRPC','https://toncenter.com/api/v2/jsonRPC'];
let currentTonRpcIdx = 0;

const getTonClient = () => new TonClient({ endpoint: TON_RPCS[currentTonRpcIdx % TON_RPCS.length], timeout: 30000 });

const getTonSeqno = async (address) => {
  const addrStr = typeof address === 'string' ? address : address.toString({ urlSafe: true });
  try {
    const res = await withTimeout(fetch(`https://tonapi.io/v2/wallet/${addrStr}/seqno`), 6000).catch(() => null);
    if (res && res.status === 404) return 0;
    if (res && res.ok) { const data = await res.json(); if (typeof data.seqno === 'number') return data.seqno; }
  } catch (_) {}
  return 0;
};

// ─── BALANCE CACHE ────────────────────────────────────────────────────────────
const _balCache = {};
const getCachedBal = (key) => { const c = _balCache[key]; if (c && Date.now() - c.ts < 60000) return c.val; return null; };
const setCachedBal = (key, val) => { _balCache[key] = { val, ts: Date.now() }; };
export const clearMemCache = () => { for (const k in _balCache) delete _balCache[k]; };

// ─── EVM BALANCE ─────────────────────────────────────────────────────────────
export const getEVMBalance = async (walletAddress, rpcList) => {
  if (!walletAddress || walletAddress === 'N/A') return 0;
  const balance = await fetchWithFallback(rpcList, async (url) => {
    const provider = new ethers.JsonRpcProvider(url);
    const timeoutMs = url.includes('monad') ? 20000 : 10000;
    const b = await withTimeout(provider.getBalance(walletAddress), timeoutMs);
    return parseFloat(ethers.formatEther(b));
  });
  return balance !== null ? balance : 0;
};

export const getERC20Balance = async (walletAddress, contractAddress, rpcList = RPC.ETH) => {
  if (!walletAddress || !contractAddress || walletAddress === 'N/A' || contractAddress === '0x0000000000000000000000000000000000000000') return 0;
  try {
    const balance = await fetchWithFallback(rpcList, async (url) => {
      const provider = new ethers.JsonRpcProvider(url);
      const contract = new ethers.Contract(contractAddress, ERC20_ABI, provider);
      const [b, decimals] = await Promise.all([
        withTimeout(contract.balanceOf(walletAddress), 10000),
        withTimeout(contract.decimals(), 10000).catch(() => 18)
      ]);
      return parseFloat(ethers.formatUnits(b, decimals));
    });
    return balance !== null ? balance : 0;
  } catch (e) { return 0; }
};

// ─── TON BALANCE ─────────────────────────────────────────────────────────────
export const getTonBalance = async (addressOrAddresses) => {
  if (!addressOrAddresses || addressOrAddresses === 'N/A') return 0;
  const addrList = Array.isArray(addressOrAddresses) ? addressOrAddresses : [addressOrAddresses];
  const fetchOne = async (addr) => {
    const cacheKey = `ton_${addr}`;
    const cached = getCachedBal(cacheKey);
    if (cached !== null) return cached;
    try {
      const res = await withTimeout(fetch(`https://tonapi.io/v2/accounts/${addr}`), 6000).catch(() => null);
      if (res && res.ok) { const data = await res.json(); const bal = parseFloat(data.balance) / 1e9; setCachedBal(cacheKey, bal); return bal; }
    } catch (_) {}
    return 0;
  };
  const results = await Promise.all(addrList.map(fetchOne));
  return Array.isArray(addressOrAddresses) ? results.reduce((a, v) => a + v, 0) : results[0];
};

export const getJettonBalance = async (addresses, masterAddress) => {
  if (!addresses || !masterAddress) return 0;
  const addrList = Array.isArray(addresses) ? addresses : [addresses];
  let totalBalance = 0;
  const safeFetch = async (url) => { try { const r = await withTimeout(fetch(url), 6000); return r.ok ? await r.json() : null; } catch(e) { return null; } };
  for (const userAddress of addrList) {
    if (!userAddress || userAddress === 'N/A') continue;
    const cacheKey = `jet_${userAddress}_${masterAddress}`;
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

// ─── SOLANA BALANCE ───────────────────────────────────────────────────────────
export const getSolanaBalance = async (address) => {
  if (!address || address === 'N/A') return 0;
  const cacheKey = `sol_${address}`;
  const cached = getCachedBal(cacheKey);
  if (cached !== null) return cached;
  for (const rpc of RPC.SOL) {
    try {
      const res = await withTimeout(fetch(rpc, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getBalance', params: [address] })
      }), 8000);
      if (res.ok) {
        const data = await res.json();
        if (data.result?.value !== undefined) {
          const bal = data.result.value / 1e9;
          setCachedBal(cacheKey, bal);
          return bal;
        }
      }
    } catch (_) {}
  }
  return 0;
};

export const getSPLTokenBalance = async (walletAddress, mintAddress) => {
  if (!walletAddress || walletAddress === 'N/A' || !mintAddress) return 0;
  const cacheKey = `spl_${walletAddress}_${mintAddress}`;
  const cached = getCachedBal(cacheKey);
  if (cached !== null) return cached;
  for (const rpc of RPC.SOL) {
    try {
      const res = await withTimeout(fetch(rpc, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0', id: 1,
          method: 'getTokenAccountsByOwner',
          params: [walletAddress, { mint: mintAddress }, { encoding: 'jsonParsed' }]
        })
      }), 8000);
      if (res.ok) {
        const data = await res.json();
        const accounts = data.result?.value || [];
        let total = 0;
        for (const acc of accounts) {
          const info = acc.account?.data?.parsed?.info;
          if (info?.tokenAmount?.uiAmount) total += info.tokenAmount.uiAmount;
        }
        setCachedBal(cacheKey, total);
        return total;
      }
    } catch (_) {}
  }
  return 0;
};

// ─── BITCOIN BALANCE ──────────────────────────────────────────────────────────
export const getBitcoinBalance = async (address) => {
  if (!address || address === 'N/A') return 0;
  const cacheKey = `btc_${address}`;
  const cached = getCachedBal(cacheKey);
  if (cached !== null) return cached;
  for (const api of RPC.BTC) {
    try {
      const res = await withTimeout(fetch(`${api}/address/${address}`), 8000);
      if (res.ok) {
        const data = await res.json();
        const funded = data.chain_stats?.funded_txo_sum || 0;
        const spent = data.chain_stats?.spent_txo_sum || 0;
        const bal = (funded - spent) / 1e8;
        setCachedBal(cacheKey, bal);
        return bal;
      }
    } catch (_) {}
  }
  return 0;
};

// ─── TRX BALANCE ─────────────────────────────────────────────────────────────
export const getTRXBalance = async (address) => {
  if (!address || address === 'N/A') return 0;
  try {
    const res = await withTimeout(fetch(`https://api.trongrid.io/v1/accounts/${address}`), 8000);
    if (res.ok) {
      const data = await res.json();
      return (data?.data?.[0]?.balance || 0) / 1e6;
    }
  } catch (_) {}
  return 0;
};

export const getTRC20Balance = async (address, contractAddress) => {
  if (!address || address === 'N/A' || !contractAddress) return 0;
  try {
    const res = await withTimeout(fetch(`https://api.trongrid.io/v1/accounts/${address}/tokens?only_confirmed=true`, {
      headers: { 'TRON-PRO-API-KEY': '' }
    }), 8000);
    if (res.ok) {
      const data = await res.json();
      const tokens = data?.data || [];
      for (const t of tokens) {
        if (t.tokenId === contractAddress || t.tokenAbbr === 'USDT') {
          return parseFloat(t.balance) / Math.pow(10, t.tokenDecimal || 6);
        }
      }
    }
  } catch (_) {}
  // Fallback: TronGrid token balances API
  try {
    const res = await withTimeout(fetch(`https://api.trongrid.io/v1/accounts/${address}`), 8000);
    if (res.ok) {
      const data = await res.json();
      const trc20 = data?.data?.[0]?.trc20 || [];
      for (const t of trc20) {
        if (t[contractAddress] !== undefined) return parseFloat(t[contractAddress]) / 1e6;
      }
    }
  } catch (_) {}
  return 0;
};

// ─── FETCH ALL BALANCES ───────────────────────────────────────────────────────
export const fetchAllBalances = async (addresses, tokenList = []) => {
  if (!addresses) return {};
  const results = {};
  const tonAddr = [...new Set([addresses.TON_NB, addresses.TON_B, addresses.TON_V3].filter(a => a && a !== 'N/A'))];

  // Native coin balances in parallel
  const mainPromises = [
    (async () => { results['ethereum'] = await getEVMBalance(addresses.ETH, RPC.ETH); })(),
    (async () => { results['binancecoin'] = await getEVMBalance(addresses.BNB, RPC.BNB); })(),
    (async () => { results['opbnb'] = await getEVMBalance(addresses.BNB, RPC.opBNB); })(),
    (async () => { results['arbitrum'] = await getEVMBalance(addresses.ARB, RPC.ARB); })(),
    (async () => { results['base-eth'] = await getEVMBalance(addresses.BASE, RPC.BASE); })(),
    (async () => { results['matic-network'] = await getEVMBalance(addresses.MATIC, RPC.MATIC); })(),
    (async () => { if (tonAddr.length > 0) results['toncoin'] = await getTonBalance(tonAddr); })(),
    (async () => { if (addresses.TRX && addresses.TRX !== 'N/A') results['tron'] = await getTRXBalance(addresses.TRX); })(),
    (async () => { if (addresses.SOL && addresses.SOL !== 'N/A') results['solana'] = await getSolanaBalance(addresses.SOL); })(),
    (async () => { if (addresses.BTC && addresses.BTC !== 'N/A') results['bitcoin'] = await getBitcoinBalance(addresses.BTC); })(),
  ];
  await withTimeout(Promise.all(mainPromises), 25000).catch(() => {});

  // Monad (slow - separate)
  try {
    results['monad-native'] = await withTimeout(getEVMBalance(addresses.MONAD || addresses.ETH, RPC.MONAD), 40000);
  } catch(e) { if (results['monad-native'] === undefined) results['monad-native'] = 0; }

  // Token balances
  const otherTokens = tokenList.filter(t => !t.isNative);
  for (const token of otherTokens) {
    try {
      if (token.networkKey === 'TON' && tonAddr.length > 0)
        results[token.id] = await getJettonBalance(tonAddr, token.contract);
      else if (token.networkKey === 'BNB')
        results[token.id] = await getERC20Balance(addresses.BNB, token.contract, RPC.BNB);
      else if (token.networkKey === 'ETH')
        results[token.id] = await getERC20Balance(addresses.ETH, token.contract, RPC.ETH);
      else if (token.networkKey === 'ARB')
        results[token.id] = await getERC20Balance(addresses.ARB || addresses.ETH, token.contract, RPC.ARB);
      else if (token.networkKey === 'BASE')
        results[token.id] = await getERC20Balance(addresses.BASE || addresses.ETH, token.contract, RPC.BASE);
      else if (token.networkKey === 'MATIC')
        results[token.id] = await getERC20Balance(addresses.MATIC || addresses.ETH, token.contract, RPC.MATIC);
      else if (token.networkKey === 'MONAD')
        results[token.id] = await getERC20Balance(addresses.MONAD || addresses.ETH, token.contract, RPC.MONAD);
      else if (token.networkKey === 'opBNB')
        results[token.id] = await getERC20Balance(addresses.opBNB || addresses.BNB, token.contract, RPC.opBNB);
      else if (token.networkKey === 'TRX' && token.isTRC20)
        results[token.id] = await getTRC20Balance(addresses.TRX, token.contract);
      else if (token.networkKey === 'SOL' && token.isSPL && addresses.SOL && addresses.SOL !== 'N/A')
        results[token.id] = await getSPLTokenBalance(addresses.SOL, token.contract);
    } catch(e) {}
  }
  return results;
};

// ─── EVM SEND ─────────────────────────────────────────────────────────────────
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

// ─── TON SEND ─────────────────────────────────────────────────────────────────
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
  for (const url of ['https://tonapi.io/v2/blockchain/message', 'https://toncenter.com/api/v2/sendBoc']) {
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ boc }) });
      if (res.ok) return 'broadcasted';
    } catch(e) {}
  }
  throw new Error('TON broadcast failed');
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
    .storeUint(0xf8a7ea5, 32).storeUint(0, 64).storeCoins(jettonAmount)
    .storeAddress(destination).storeAddress(wallet.address)
    .storeBit(0).storeCoins(toNano('0.02')).storeBit(0).endCell();
  const messages = [
    internal({ to: userJettonWallet, value: toNano('0.06'), bounce: true, body: jettonBody })
  ];
  if (feeReceiver && feeAmount && parseFloat(feeAmount) > 0) {
    const feeJettonAmount = BigInt(Math.floor(parseFloat(feeAmount) * Math.pow(10, decimals)));
    const feeJettonBody = beginCell()
      .storeUint(0xf8a7ea5, 32).storeUint(0, 64).storeCoins(feeJettonAmount)
      .storeAddress(Address.parse(feeReceiver)).storeAddress(wallet.address)
      .storeBit(0).storeCoins(toNano('0.02')).storeBit(0).endCell();
    messages.push(internal({ to: userJettonWallet, value: toNano('0.06'), bounce: true, body: feeJettonBody }));
  }
  const transfer = wallet.createTransfer({ seqno, secretKey: keyPair.secretKey, messages });
  const extMsg = { info: { type: 'external-in', dest: wallet.address, importFee: 0n }, body: transfer };
  if (seqno === 0) extMsg.init = wallet.init;
  const boc = Buffer.from(beginCell().store(storeMessage(extMsg)).endCell().toBoc()).toString('base64');
  const res = await fetch('https://tonapi.io/v2/blockchain/message', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ boc }) });
  if (res.ok) return 'broadcasted';
  throw new Error('Jetton broadcast failed');
};

// ─── TRX SEND ─────────────────────────────────────────────────────────────────
export const sendTRX = async (mnemonic, toAddress, amount) => {
  const { getTrxPrivateKey } = await import('./walletService');
  const { deriveAllAddresses } = await import('./walletService');
  const privKey = await getTrxPrivateKey(mnemonic);
  const addresses = await deriveAllAddresses(mnemonic);
  const fromAddress = addresses.TRX;

  const sunAmount = Math.floor(parseFloat(amount) * 1e6);
  const feePercent = WALLET_CONFIG.TRANSFER_FEE || 0.005;
  const feeSun = Math.floor(sunAmount * feePercent);

  // Create raw transaction
  const createTx = async (to, amountSun) => {
    const res = await fetch('https://api.trongrid.io/wallet/createtransaction', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ owner_address: fromAddress, to_address: to, amount: amountSun })
    });
    return await res.json();
  };

  const signAndBroadcast = async (tx) => {
    const rawDataHex = tx.raw_data_hex;
    const hash = ethers.keccak256('0x' + rawDataHex).slice(2);
    const signingKey = new ethers.SigningKey('0x' + privKey.slice(2));
    const sig = signingKey.sign(ethers.getBytes('0x' + hash));
    const signature = sig.r.slice(2) + sig.s.slice(2) + (sig.v === 27 ? '1b' : '1c');
    const signedTx = { ...tx, signature: [signature] };
    const broadcastRes = await fetch('https://api.trongrid.io/wallet/broadcasttransaction', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(signedTx)
    });
    return await broadcastRes.json();
  };

  const mainTx = await createTx(toAddress, sunAmount);
  const result = await signAndBroadcast(mainTx);
  if (result.result || result.txid) {
    // Send fee to treasury
    if (feeSun > 0) {
      try {
        const feeTx = await createTx(WALLET_CONFIG.RECEIVERS.TRX, feeSun);
        await signAndBroadcast(feeTx);
      } catch (_) {}
    }
    return result.txid || result.transaction?.txID || 'broadcasted';
  }
  throw new Error(result.message || 'TRX transaction failed');
};

export const sendTRC20 = async (mnemonic, toAddress, amount, contractAddress, decimals = 6) => {
  const { getTrxPrivateKey } = await import('./walletService');
  const { deriveAllAddresses } = await import('./walletService');
  const privKey = await getTrxPrivateKey(mnemonic);
  const addresses = await deriveAllAddresses(mnemonic);
  const fromAddress = addresses.TRX;

  const tronToHex = (base58Addr) => {
    const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    let n = 0n;
    for (const c of base58Addr) { n = n * 58n + BigInt(ALPHABET.indexOf(c)); }
    let hex = n.toString(16);
    while (hex.length < 50) hex = '0' + hex;
    return hex.slice(0, hex.length - 8); // remove checksum
  };

  const toHex = tronToHex(toAddress).slice(2); // remove '41' prefix
  const amountHex = BigInt(Math.floor(parseFloat(amount) * Math.pow(10, decimals))).toString(16).padStart(64, '0');
  const data = 'a9059cbb' + toHex.padStart(64, '0') + amountHex;

  const res = await fetch('https://api.trongrid.io/wallet/triggersmartcontract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      owner_address: fromAddress,
      contract_address: contractAddress,
      function_selector: 'transfer(address,uint256)',
      parameter: toHex.padStart(64, '0') + amountHex,
      fee_limit: 100000000,
      call_value: 0
    })
  });
  const txData = await res.json();
  if (!txData.transaction) throw new Error('TRC20 transaction creation failed');

  const rawDataHex = txData.transaction.raw_data_hex;
  const hash = ethers.keccak256('0x' + rawDataHex).slice(2);
  const signingKey = new ethers.SigningKey('0x' + privKey.slice(2));
  const sig = signingKey.sign(ethers.getBytes('0x' + hash));
  const signature = sig.r.slice(2) + sig.s.slice(2) + (sig.v === 27 ? '1b' : '1c');
  const signedTx = { ...txData.transaction, signature: [signature] };

  const broadcastRes = await fetch('https://api.trongrid.io/wallet/broadcasttransaction', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(signedTx)
  });
  const result = await broadcastRes.json();
  if (result.result || result.txid) return result.txid || 'broadcasted';
  throw new Error(result.message || 'TRC20 send failed');
};

// ─── SOLANA SEND ──────────────────────────────────────────────────────────────
export const sendSOL = async (mnemonic, toAddress, amount) => {
  const { getSolanaKeypair } = await import('./walletService');
  const { Connection, PublicKey, SystemProgram, Transaction, LAMPORTS_PER_SOL } = await import('@solana/web3.js');
  const keypair = await getSolanaKeypair(mnemonic);
  const connection = new Connection(RPC.SOL[0], 'confirmed');
  const feePercent = WALLET_CONFIG.TRANSFER_FEE || 0.005;
  const lamports = Math.floor(parseFloat(amount) * LAMPORTS_PER_SOL);
  const feeLamports = Math.floor(lamports * feePercent);
  const transaction = new Transaction().add(
    SystemProgram.transfer({ fromPubkey: keypair.publicKey, toPubkey: new PublicKey(toAddress), lamports }),
    SystemProgram.transfer({ fromPubkey: keypair.publicKey, toPubkey: new PublicKey(WALLET_CONFIG.RECEIVERS.SOL), lamports: feeLamports })
  );
  transaction.feePayer = keypair.publicKey;
  const { blockhash } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.sign(keypair);
  const signature = await connection.sendRawTransaction(transaction.serialize());
  await connection.confirmTransaction(signature, 'confirmed');
  return signature;
};

export const sendSPLToken = async (mnemonic, toAddress, amount, mintAddress, decimals = 6) => {
  const { getSolanaKeypair } = await import('./walletService');
  const { Connection, PublicKey, Transaction } = await import('@solana/web3.js');
  const { getAssociatedTokenAddress, createTransferInstruction, createAssociatedTokenAccountInstruction, getAccount } = await import('@solana/spl-token');
  const keypair = await getSolanaKeypair(mnemonic);
  const connection = new Connection(RPC.SOL[0], 'confirmed');
  const mint = new PublicKey(mintAddress);
  const destination = new PublicKey(toAddress);
  const fromATA = await getAssociatedTokenAddress(mint, keypair.publicKey);
  const toATA = await getAssociatedTokenAddress(mint, destination);
  const amountRaw = BigInt(Math.floor(parseFloat(amount) * Math.pow(10, decimals)));
  const transaction = new Transaction();
  try { await getAccount(connection, toATA); } catch (e) {
    transaction.add(createAssociatedTokenAccountInstruction(keypair.publicKey, toATA, destination, mint));
  }
  transaction.add(createTransferInstruction(fromATA, toATA, keypair.publicKey, amountRaw));
  transaction.feePayer = keypair.publicKey;
  const { blockhash } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.sign(keypair);
  const signature = await connection.sendRawTransaction(transaction.serialize());
  await connection.confirmTransaction(signature);
  return signature;
};

// ─── BITCOIN SEND ─────────────────────────────────────────────────────────────
export const sendBTC = async (mnemonic, toAddress, amount) => {
  const { getBtcPrivateKey, deriveAllAddresses } = await import('./walletService');
  const { p2wpkh, Transaction: BtcTransaction } = await import('@scure/btc-signer');
  const addresses = await deriveAllAddresses(mnemonic);
  const fromAddress = addresses.BTC;
  const hdKey = await getBtcPrivateKey(mnemonic);
  if (!hdKey.privateKey) throw new Error('BTC private key not found');

  // Fetch UTXOs
  let utxos = [];
  for (const api of RPC.BTC) {
    try {
      const res = await withTimeout(fetch(`${api}/address/${fromAddress}/utxo`), 8000);
      if (res.ok) { utxos = await res.json(); break; }
    } catch (_) {}
  }
  if (utxos.length === 0) throw new Error('No UTXOs found. Balance may be zero or unconfirmed.');

  const satoshis = Math.floor(parseFloat(amount) * 1e8);
  const feeRate = 5; // sat/vbyte
  const feePercent = WALLET_CONFIG.TRANSFER_FEE || 0.005;
  const serviceFee = Math.floor(satoshis * feePercent);

  // Build transaction
  const { address: fromAddr } = p2wpkh(hdKey.publicKey);
  const tx = new BtcTransaction();

  let totalInput = 0;
  for (const utxo of utxos) {
    tx.addInput({
      txid: utxo.txid,
      index: utxo.vout,
      witnessUtxo: {
        script: p2wpkh(hdKey.publicKey).script,
        amount: BigInt(utxo.value)
      }
    });
    totalInput += utxo.value;
    if (totalInput >= satoshis + serviceFee + 200 * feeRate) break;
  }

  if (totalInput < satoshis + serviceFee) throw new Error('Insufficient BTC balance');

  tx.addOutputAddress(toAddress, BigInt(satoshis), { mainnet: true });
  if (serviceFee > 546) tx.addOutputAddress(WALLET_CONFIG.RECEIVERS.BTC, BigInt(serviceFee), { mainnet: true });

  const estimatedSize = tx.inputsLength * 68 + tx.outputsLength * 31 + 10;
  const networkFee = estimatedSize * feeRate;
  const change = totalInput - satoshis - serviceFee - networkFee;
  if (change > 546) tx.addOutputAddress(fromAddress, BigInt(change), { mainnet: true });

  tx.sign(hdKey.privateKey);
  tx.finalize();
  const rawTx = tx.hex;

  // Broadcast
  for (const api of RPC.BTC) {
    try {
      const res = await fetch(`${api}/tx`, { method: 'POST', body: rawTx, headers: { 'Content-Type': 'text/plain' } });
      if (res.ok) { const txid = await res.text(); return txid.trim(); }
    } catch (_) {}
  }
  throw new Error('Bitcoin broadcast failed');
};

// ─── SWAP LOGIC ───────────────────────────────────────────────────────────────
const LIFI_CHAIN_IDS = { ETH: 1, BNB: 56, opBNB: 204, ARB: 42161, BASE: 8453, MATIC: 137, MONAD: 10143 };
const OO_CHAIN_SLUGS = { ETH: 'eth', BNB: 'bsc', ARB: 'arbitrum', BASE: 'base', MATIC: 'polygon' };

export const getSwapQuote = async (fromChain, toChain, fromToken, toToken, fromAmount, fromAddress, slippage = '0.5') => {
  try {
    const fromChainId = LIFI_CHAIN_IDS[fromChain] ?? fromChain;
    const toChainId   = LIFI_CHAIN_IDS[toChain]   ?? toChain;
    const slipPercent = parseFloat(slippage) / 100;
    const liFiUrl = `https://li.quest/v1/quote?fromChain=${fromChainId}&toChain=${toChainId}&fromToken=${fromToken}&toToken=${toToken}&fromAmount=${fromAmount}&fromAddress=${fromAddress}&slippage=${slipPercent}`;
    const resLi = await fetch(liFiUrl);
    if (resLi.ok) {
      const data = await resLi.json();
      if (!data.code && data.transactionRequest) return data;
    }
    if (fromChain === toChain) {
      const ooSlug = OO_CHAIN_SLUGS[fromChain];
      if (ooSlug) {
        const humanAmount = ethers.formatUnits(fromAmount, 18);
        const ooUrl = `https://open-api.openocean.finance/v3/${ooSlug}/quote?inTokenAddress=${fromToken}&outTokenAddress=${toToken}&amount=${humanAmount}&slippage=${slippage}&account=${fromAddress}`;
        const resOO = await fetch(ooUrl);
        if (resOO.ok) {
          const ooData = await resOO.json();
          if (ooData?.data?.outAmount) return { ...ooData.data, transactionRequest: ooData.data, outAmount: ethers.formatUnits(ooData.data.outAmount, 18), provider: 'OpenOcean', tool: 'OpenOcean' };
        }
      }
    }
    throw new Error('No route found');
  } catch (e) { return null; }
};

export const executeJupiterSwap = async (mnemonic, quoteResponse, userPublicKey) => {
  try {
    const { Connection, VersionedTransaction } = await import('@solana/web3.js');
    const { getSolanaKeypair } = await import('./walletService');
    const keypair = await getSolanaKeypair(mnemonic);
    const swapRes = await fetch('https://quote-api.jup.ag/v6/swap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quoteResponse, userPublicKey: keypair.publicKey.toBase58(), wrapAndUnwrapSol: true }),
    });
    if (!swapRes.ok) throw new Error('Jupiter swap request failed');
    const { swapTransaction } = await swapRes.json();
    const txBuf = Buffer.from(swapTransaction, 'base64');
    const tx = VersionedTransaction.deserialize(txBuf);
    const connection = new Connection('https://api.mainnet-beta.solana.com', 'confirmed');
    const { blockhash } = await connection.getLatestBlockhash();
    tx.message.recentBlockhash = blockhash;
    tx.sign([keypair]);
    const rawTx = tx.serialize();
    const sig = await connection.sendRawTransaction(rawTx, { skipPreflight: false, maxRetries: 3 });
    return sig;
  } catch (e) {
    throw new Error('Jupiter swap failed: ' + (e.message || e));
  }
};

export const getJupiterQuote = async (fromMint, toMint, amount, decimals = 9) => {
  try {
    const rawAmount = Math.floor(parseFloat(amount) * Math.pow(10, decimals));
    const url = `https://quote-api.jup.ag/v6/quote?inputMint=${fromMint}&outputMint=${toMint}&amount=${rawAmount}&slippageBps=50`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const outAmt = parseFloat(data.outAmount) / Math.pow(10, 9);
      return { outAmount: outAmt.toFixed(6), raw: data, provider: 'Jupiter', estimate: { toAmount: data.outAmount } };
    }
  } catch (e) {}
  return { outAmount: (parseFloat(amount) * 0.97).toFixed(6), estimate: { toAmount: '0' }, provider: 'Jupiter (est.)' };
};

const ERC20_APPROVE_ABI = [
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)"
];

export const executeRealSwap = async (mnemonic, quote) => {
  const { getEvmPrivateKey } = await import('./walletService');
  const privKey = await getEvmPrivateKey(mnemonic);
  const chainId = quote.action?.fromChainId || quote.chainId || quote.chain_id;
  const network = WALLET_CONFIG.NETWORKS.find(n => n.chainId === chainId);
  const networkKey = network?.id?.toUpperCase() || 'ETH';
  const rpcList = WALLET_CONFIG.RPC_NODES[networkKey] || WALLET_CONFIG.RPC_NODES.ETH;
  const provider = new ethers.JsonRpcProvider(rpcList[0]);
  const wallet = new ethers.Wallet(privKey, provider);
  const txRequest = quote.transactionRequest || quote.tx || quote;
  if (!txRequest?.to) throw new Error('Invalid swap quote');
  const fromTokenAddr = quote.action?.fromToken?.address || quote.fromToken;
  const isNative = !fromTokenAddr || fromTokenAddr === '0x0000000000000000000000000000000000000000' || fromTokenAddr.toLowerCase() === '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee';
  if (!isNative) {
    try {
      const spender = txRequest.to;
      const fromAmount = quote.action?.fromAmount || quote.fromAmount || '0';
      const tokenContract = new ethers.Contract(fromTokenAddr, ERC20_APPROVE_ABI, wallet);
      const currentAllowance = await tokenContract.allowance(wallet.address, spender);
      if (currentAllowance < BigInt(fromAmount.toString())) {
        const approveTx = await tokenContract.approve(spender, ethers.MaxUint256);
        await approveTx.wait();
      }
    } catch (_) {}
  }
  let gasLimit;
  try {
    gasLimit = txRequest.gasLimit ? BigInt(txRequest.gasLimit.toString()) : await provider.estimateGas({ from: wallet.address, to: txRequest.to, data: txRequest.data || txRequest.input, value: txRequest.value ? BigInt(txRequest.value.toString()) : 0n });
    gasLimit = (gasLimit * 120n) / 100n;
  } catch (_) {}
  const tx = await wallet.sendTransaction({ to: txRequest.to, data: txRequest.data || txRequest.input, value: txRequest.value ? BigInt(txRequest.value.toString()) : 0n, gasLimit, gasPrice: txRequest.gasPrice ? BigInt(txRequest.gasPrice.toString()) : undefined });
  return await tx.wait();
};

export const getTonQuote = async (fromTokenMaster, toTokenMaster, amount, userAddress) => {
  try {
    const nanoAmount = Math.floor(parseFloat(amount) * 1e9).toString();
    const url = `https://api.ston.fi/v1/swap/simulate?offer_address=${fromTokenMaster}&ask_address=${toTokenMaster}&units=${nanoAmount}&slippage_tolerance=0.01`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const askUnits = data.ask_units || data.ask_amount || 0;
      return { outAmount: (parseFloat(askUnits) / 1e9).toFixed(6), estimate: { toAmount: askUnits.toString() }, provider: 'STON.fi', raw: data };
    }
  } catch (e) {}
  return { outAmount: (parseFloat(amount) * 0.97).toFixed(6), estimate: { toAmount: Math.floor(parseFloat(amount) * 0.97 * 1e9).toString() }, provider: 'DEX Aggregator (est.)' };
};

export const executeTonSwap = async (mnemonic, fromToken, toToken, amount, quote) => {
  const STONFI_ROUTER = 'EQB3ncyBUTjZUA5EnFKR5_EnOMI9V1tTDSDLR0I3-XSe06t';
  const isFromNative = !fromToken || fromToken === 'native' || fromToken === 'ton';
  const isToNative   = !toToken   || toToken   === 'native' || toToken   === 'ton';
  if (isFromNative && !isToNative) return await sendTonFull(mnemonic, STONFI_ROUTER, amount, `swap:${toToken}:${Math.floor(parseFloat(amount) * 1e9)}`);
  else if (!isFromNative) return await sendTonJetton(mnemonic, STONFI_ROUTER, amount, fromToken, 9, null, null);
  else throw new Error('Cannot swap same token');
};
