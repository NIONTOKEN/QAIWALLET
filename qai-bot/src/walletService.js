import * as bip39 from 'bip39';
import { HDNodeWallet, Mnemonic, ethers } from 'ethers';
import { Buffer } from 'buffer';
import { mnemonicNew, mnemonicToWalletKey, mnemonicValidate, mnemonicToSeed as tonMnemonicToSeed } from '@ton/crypto';
import { WalletContractV4, WalletContractV3R2 } from '@ton/ton';

export const generateMnemonic = async (is24Words = false) => {
  const strength = is24Words ? 256 : 128;
  return bip39.generateMnemonic(strength);
};

const getSeedFromMnemonic = async (mnemonic) => {
  const phrase = mnemonic.trim().toLowerCase();
  return await bip39.mnemonicToSeed(phrase);
};

export const validateMnemonic = async (phrase) => {
  const cleanMnemonic = phrase.trim().toLowerCase();
  const words = cleanMnemonic.split(/\s+/);
  if (words.length !== 12 && words.length !== 24) return false;
  try {
    return bip39.validateMnemonic(cleanMnemonic);
  } catch (_) {
    try { return await mnemonicValidate(words); } catch (__) { return false; }
  }
};

export const getEvmPrivateKey = async (mnemonic) => {
  const cleanMnemonic = mnemonic.trim().toLowerCase();
  const seed = await bip39.mnemonicToSeed(cleanMnemonic);
  const root = HDNodeWallet.fromSeed(seed).derivePath("m/44'/60'/0'/0/0");
  return root.privateKey;
};

// TRX address derivation
const deriveTrxAddress = (seed) => {
  try {
    const root = HDNodeWallet.fromSeed(seed).derivePath("m/44'/195'/0'/0/0");
    const evmAddr = root.address;
    const hexAddr = '41' + evmAddr.slice(2).toLowerCase();
    const bytes = Buffer.from(hexAddr, 'hex');
    const hash1 = ethers.sha256(bytes);
    const hash2 = ethers.sha256(hash1);
    const checksum = hash2.slice(2, 10);
    const full = hexAddr + checksum;
    const fullBytes = Buffer.from(full, 'hex');
    const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    let num = BigInt('0x' + full);
    let result = '';
    while (num > 0n) {
      result = ALPHABET[Number(num % 58n)] + result;
      num = num / 58n;
    }
    for (let i = 0; i < fullBytes.length && fullBytes[i] === 0; i++) result = '1' + result;
    return result;
  } catch (e) {
    console.warn('[TRX Derivation Error]', e.message);
    return 'N/A';
  }
};

// SLIP-0010 Ed25519 derivation for Solana
const hmacSHA512 = async (keyBytes, dataBytes) => {
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-512' }, false, ['sign']);
  const result = await crypto.subtle.sign('HMAC', key, dataBytes);
  return new Uint8Array(result);
};

const deriveSolanaAddress = async (seed) => {
  try {
    // Master key using SLIP-0010 ed25519
    const seedBytes = new Uint8Array(seed);
    const curveKey = new TextEncoder().encode('ed25519 seed');
    let I = await hmacSHA512(curveKey, seedBytes);
    let kL = I.slice(0, 32);
    let kR = I.slice(32);

    // Path: m/44'/501'/0'/0' (all hardened)
    const segments = [
      0x80000000 + 44,
      0x80000000 + 501,
      0x80000000 + 0,
      0x80000000 + 0
    ];

    for (const index of segments) {
      const indexBuf = new Uint8Array(4);
      new DataView(indexBuf.buffer).setUint32(0, index);
      const data = new Uint8Array([0x00, ...kL, ...indexBuf]);
      I = await hmacSHA512(kR, data);
      kL = I.slice(0, 32);
      kR = I.slice(32);
    }

    // Get ed25519 public key via @ton/crypto (it uses nacl internally)
    // Use WebCrypto to derive ed25519 public key
    const { Keypair } = await import('@solana/web3.js');
    const keypair = Keypair.fromSeed(kL);
    return keypair.publicKey.toBase58();
  } catch (e) {
    console.warn('[SOL Derivation Error]', e.message);
    return 'N/A';
  }
};

// Bitcoin P2WPKH (bech32) address derivation
const deriveBtcAddress = async (seed) => {
  try {
    const { HDKey } = await import('@scure/bip32');
    const { p2wpkh } = await import('@scure/btc-signer');
    const seedBytes = new Uint8Array(seed);
    // BIP84: m/84'/0'/0'/0/0
    const root = HDKey.fromMasterSeed(seedBytes);
    const child = root.derive("m/84'/0'/0'/0/0");
    if (!child.publicKey) return 'N/A';
    const { address } = p2wpkh(child.publicKey);
    return address || 'N/A';
  } catch (e) {
    console.warn('[BTC Derivation Error]', e.message);
    return 'N/A';
  }
};

export const deriveAllAddresses = async (mnemonic, index = 0) => {
  const cleanMnemonic = mnemonic.trim().toLowerCase();
  const words = cleanMnemonic.split(/\s+/);
  const bipMnemonic = words.join(' ');
  const seed = await getSeedFromMnemonic(bipMnemonic);

  const path = `m/44'/60'/0'/0/${index}`;

  // 1. EVM
  let evmAddress = 'N/A';
  try {
    const root = HDNodeWallet.fromSeed(seed).derivePath(path);
    evmAddress = root.address;
  } catch (e) { console.warn('[EVM Derivation Error]', e.message); }

  // 2. TRX (TRON)
  const trxAddress = deriveTrxAddress(seed);

  // 3. TON
  let tonNB = 'N/A', tonB = 'N/A', trustNB = 'N/A', trustB = 'N/A';
  let tonRaw = 'N/A', tonPubKeyHex = 'N/A';
  try {
    const keyPairTon = await mnemonicToWalletKey(words);
    const walletV4 = WalletContractV4.create({ publicKey: keyPairTon.publicKey, workchain: 0 });
    tonNB = walletV4.address.toString({ bounceable: false, testOnly: false, urlSafe: true });
    tonB  = walletV4.address.toString({ bounceable: true,  testOnly: false, urlSafe: true });
    tonRaw = walletV4.address.toRawString();
    tonPubKeyHex = keyPairTon.publicKey.toString('hex');
    const walletV3 = WalletContractV3R2.create({ publicKey: keyPairTon.publicKey, workchain: 0 });
    trustNB = walletV3.address.toString({ bounceable: false, testOnly: false, urlSafe: true });
    trustB  = walletV3.address.toString({ bounceable: true,  testOnly: false, urlSafe: true });
  } catch (e) { console.error('[TON Derivation]', e); }

  // 4. Solana
  const solAddress = await deriveSolanaAddress(seed);

  // 5. Bitcoin
  const btcAddress = await deriveBtcAddress(seed);

  return {
    index,
    ETH:   evmAddress,
    BNB:   evmAddress,
    opBNB: evmAddress,
    ARB:   evmAddress,
    BASE:  evmAddress,
    MATIC: evmAddress,
    MONAD: evmAddress,
    TRX:   trxAddress,
    TON:      tonNB,
    TON_NB:   tonNB,
    TON_B:    tonB,
    TON_V3:   trustNB,
    TON_RAW:  tonRaw,
    TON_PUB:  tonPubKeyHex,
    SOL:   solAddress,
    BTC:   btcAddress,
  };
};

// Get TRX private key (secp256k1 via BIP44)
export const getTrxPrivateKey = async (mnemonic) => {
  const cleanMnemonic = mnemonic.trim().toLowerCase();
  const seed = await bip39.mnemonicToSeed(cleanMnemonic);
  const root = HDNodeWallet.fromSeed(seed).derivePath("m/44'/195'/0'/0/0");
  return root.privateKey;
};

// Get Solana keypair from mnemonic
export const getSolanaKeypair = async (mnemonic) => {
  const cleanMnemonic = mnemonic.trim().toLowerCase();
  const seed = await bip39.mnemonicToSeed(cleanMnemonic);
  const seedBytes = new Uint8Array(seed);
  const curveKey = new TextEncoder().encode('ed25519 seed');
  let I = await hmacSHA512(curveKey, seedBytes);
  let kL = I.slice(0, 32);
  let kR = I.slice(32);
  const segments = [0x80000000 + 44, 0x80000000 + 501, 0x80000000 + 0, 0x80000000 + 0];
  for (const index of segments) {
    const indexBuf = new Uint8Array(4);
    new DataView(indexBuf.buffer).setUint32(0, index);
    const data = new Uint8Array([0x00, ...kL, ...indexBuf]);
    I = await hmacSHA512(kR, data);
    kL = I.slice(0, 32);
    kR = I.slice(32);
  }
  const { Keypair } = await import('@solana/web3.js');
  return Keypair.fromSeed(kL);
};

// Get Bitcoin private key
export const getBtcPrivateKey = async (mnemonic) => {
  const cleanMnemonic = mnemonic.trim().toLowerCase();
  const seed = await bip39.mnemonicToSeed(cleanMnemonic);
  const { HDKey } = await import('@scure/bip32');
  const seedBytes = new Uint8Array(seed);
  const root = HDKey.fromMasterSeed(seedBytes);
  const child = root.derive("m/84'/0'/0'/0/0");
  return child;
};

export const saveWallet = (data) => { localStorage.setItem('qai_wallet', JSON.stringify(data)); };
export const loadWallet = () => { const d = localStorage.getItem('qai_wallet'); return d ? JSON.parse(d) : null; };
export const deleteWallet = () => { localStorage.removeItem('qai_wallet'); };
