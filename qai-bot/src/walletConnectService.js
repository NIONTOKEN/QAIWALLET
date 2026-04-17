/**
 * QAI Wallet — WalletConnect v2 Service
 * Harici DApp'lere bağlanma, imzalama, işlem onaylama
 */

import { Core } from '@walletconnect/core';
import { Web3Wallet } from '@walletconnect/web3wallet';
import { buildApprovedNamespaces, getSdkError } from '@walletconnect/utils';

// WalletConnect Project ID — Ücretsiz Alın: https://cloud.walletconnect.com
// NOT: Mevcut ID demodur, 403 hatası almamak için kendi ID'nizi buraya yapıştırın.
const PROJECT_ID = 'a6b5c7d8e9f0a1b2c3d4e5f6a7b8c9d0'; 

let web3wallet = null;
let initPromise = null;

export const initWalletConnect = async () => {
  if (web3wallet) return web3wallet;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      // Core başlatılırken logger seviyesini düşürerek gürültüyü azaltıyoruz
      const core = new Core({ 
        projectId: PROJECT_ID,
      });
      web3wallet = await Web3Wallet.init({
        core,
        metadata: {
          name: 'QAI Wallet',
          description: 'QAI Web4 Multi-Chain Wallet',
          url: 'https://qai.wallet',
          icons: ['https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/info/logo.png']
        }
      });
      return web3wallet;
    } catch (e) {
      console.error('[WC] Init error:', e);
      initPromise = null;
      throw e;
    }
  })();

  return initPromise;
};

export const getWalletConnect = () => web3wallet;

// URI ile bağlan (QR kod veya paste)
export const connectWithUri = async (uri, addresses) => {
  const wc = await initWalletConnect();
  await wc.core.pairing.pair({ uri });
  return wc;
};

// Session proposal'ı onayla
export const approveSession = async (proposal, addresses) => {
  const wc = await initWalletConnect();

  const { id, params } = proposal;
  const { requiredNamespaces, optionalNamespaces } = params;

  // Desteklenen namespace'leri oluştur
  const namespaces = {};

  // EVM (ETH, BNB, ARB, BASE, MATIC, MONAD)
  const evmChains = ['eip155:1', 'eip155:56', 'eip155:42161', 'eip155:8453', 'eip155:137', 'eip155:10143', 'eip155:204'];
  const evmAddr = addresses.ETH || addresses.BNB;
  if (evmAddr && evmAddr !== 'N/A') {
    namespaces['eip155'] = {
      chains: evmChains,
      methods: ['eth_sendTransaction', 'eth_signTransaction', 'eth_sign', 'personal_sign', 'eth_signTypedData', 'eth_signTypedData_v4'],
      events: ['chainChanged', 'accountsChanged'],
      accounts: evmChains.map(c => `${c}:${evmAddr}`)
    };
  }



  const session = await wc.approveSession({ id, namespaces });
  return session;
};

// Session proposal'ı reddet
export const rejectSession = async (proposal) => {
  const wc = await initWalletConnect();
  await wc.rejectSession({
    id: proposal.id,
    reason: getSdkError('USER_REJECTED')
  });
};

// Session request'i onayla (imzalama)
export const approveRequest = async (requestEvent, signedResult) => {
  const wc = await initWalletConnect();
  const { id, topic } = requestEvent;
  await wc.respondSessionRequest({
    topic,
    response: { id, jsonrpc: '2.0', result: signedResult }
  });
};

// Session request'i reddet
export const rejectRequest = async (requestEvent) => {
  const wc = await initWalletConnect();
  const { id, topic } = requestEvent;
  await wc.respondSessionRequest({
    topic,
    response: {
      id,
      jsonrpc: '2.0',
      error: getSdkError('USER_REJECTED')
    }
  });
};

// Aktif session'ları getir
export const getActiveSessions = () => {
  if (!web3wallet) return {};
  return web3wallet.getActiveSessions();
};

// Session'ı kes
export const disconnectSession = async (topic) => {
  const wc = await initWalletConnect();
  await wc.disconnectSession({
    topic,
    reason: getSdkError('USER_DISCONNECTED')
  });
};

// EVM işlem imzalama
export const signEvmRequest = async (method, params, mnemonic, chainId = 1) => {
  const { ethers } = await import('ethers');
  const { WALLET_CONFIG } = await import('./config');

  const rpcMap = {
    1: WALLET_CONFIG.RPC_NODES.ETH[0],
    56: WALLET_CONFIG.RPC_NODES.BNB[0],
    42161: WALLET_CONFIG.RPC_NODES.ARB[0],
    8453: WALLET_CONFIG.RPC_NODES.BASE[0],
    137: WALLET_CONFIG.RPC_NODES.MATIC[0],
  };

  const { getEvmPrivateKey } = await import('./walletService');
  const provider = new ethers.JsonRpcProvider(rpcMap[chainId] || WALLET_CONFIG.RPC_NODES.ETH[0], undefined, { staticNetwork: true });
  const privKey = await getEvmPrivateKey(mnemonic);
  const wallet = new ethers.Wallet(privKey).connect(provider);

  switch (method) {
    case 'personal_sign': {
      const message = params[0];
      return await wallet.signMessage(ethers.getBytes(message));
    }
    case 'eth_sign': {
      const message = params[1];
      return await wallet.signMessage(ethers.getBytes(message));
    }
    case 'eth_signTypedData':
    case 'eth_signTypedData_v4': {
      const typedData = JSON.parse(params[1]);
      return await wallet.signTypedData(typedData.domain, typedData.types, typedData.message);
    }
    case 'eth_sendTransaction': {
      const tx = params[0];
      const sentTx = await wallet.sendTransaction({
        to: tx.to,
        value: tx.value ? BigInt(tx.value) : 0n,
        data: tx.data || '0x',
        gasLimit: tx.gas ? BigInt(tx.gas) : undefined,
      });
      const receipt = await sentTx.wait();
      return receipt.hash;
    }
    default:
      throw new Error(`Desteklenmeyen method: ${method}`);
  }
};
