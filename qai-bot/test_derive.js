import { ethers } from 'ethers';
import * as bip39 from 'bip39';

async function test() {
  const bipMnemonic = bip39.generateMnemonic();
  const root1 = ethers.HDNodeWallet.fromMnemonic(ethers.Mnemonic.fromPhrase(bipMnemonic), "m/44'/60'/0'/0/0");
  const seed = await bip39.mnemonicToSeed(bipMnemonic);
  const root2 = ethers.HDNodeWallet.fromSeed(seed).derivePath("m/44'/60'/0'/0/0");
  
  console.log('Mnemonic addr:', root1.address);
  console.log('Seed addr:', root2.address);
  console.log('Match?', root1.address === root2.address);
}

test();
