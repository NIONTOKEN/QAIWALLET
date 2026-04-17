import * as bip39 from 'bip39';
import { HDNodeWallet, Mnemonic, ethers } from 'ethers';
import { Buffer } from 'buffer';

import { mnemonicNew, mnemonicToWalletKey, mnemonicValidate, mnemonicToSeed as tonMnemonicToSeed } from '@ton/crypto';
import { WalletContractV4, WalletContractV3R2 } from '@ton/ton';

export const generateMnemonic = async (is24Words = false) => {
  // 12 kelime (128 bit) veya 24 kelime (256 bit) BIP39 mnemonic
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
    // Eğer BIP39 değilse, TON spesifik mnemonic mi diye bak
    try {
      return await mnemonicValidate(words);
    } catch (__) {
      return false;
    }
  }
};

export const getEvmPrivateKey = async (mnemonic) => {
  const cleanMnemonic = mnemonic.trim().toLowerCase();
  const words = cleanMnemonic.split(/\s+/);
  const bipMnemonic = words.join(' ');
  const seed = await bip39.mnemonicToSeed(bipMnemonic);
  
  const root = HDNodeWallet.fromSeed(seed).derivePath("m/44'/60'/0'/0/0");
  return root.privateKey;
};



// TRX adresi türetme yardımcısı (BIP44 path m/44'/195'/0'/0/0)
const deriveTrxAddress = (seed) => {
  try {
    const root = HDNodeWallet.fromSeed(seed).derivePath("m/44'/195'/0'/0/0");
    // TRON adresi: EVM adresinin hex'ini base58check ile encode et
    // Tron adresi = 0x41 prefix + EVM public key hash (son 20 byte)
    const evmAddr = root.address; // 0x... formatında
    const hexAddr = '41' + evmAddr.slice(2).toLowerCase();
    // Base58Check encode
    const bytes = Buffer.from(hexAddr, 'hex');
    const hash1 = ethers.sha256(bytes);
    const hash2 = ethers.sha256(hash1);
    const checksum = hash2.slice(2, 10); // ilk 4 byte
    const full = hexAddr + checksum;
    const fullBytes = Buffer.from(full, 'hex');
    // Base58 encode
    const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    let num = BigInt('0x' + full);
    let result = '';
    while (num > 0n) {
      result = ALPHABET[Number(num % 58n)] + result;
      num = num / 58n;
    }
    // Leading zeros
    for (let i = 0; i < fullBytes.length && fullBytes[i] === 0; i++) result = '1' + result;
    return result;
  } catch (e) {
    console.warn('[TRX Derivation Error]', e.message);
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
  } catch (e) {
    console.warn('[EVM Derivation Error]', e.message);
  }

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
    TON_PUB:  tonPubKeyHex
  };
};




export const saveWallet = (data) => {
  localStorage.setItem('qai_wallet', JSON.stringify(data));
};

export const loadWallet = () => {
  const data = localStorage.getItem('qai_wallet');
  return data ? JSON.parse(data) : null;
};

export const deleteWallet = () => {
  localStorage.removeItem('qai_wallet');
};
