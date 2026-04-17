const fs = require('fs');

let content = fs.readFileSync('src/blockchainService.js', 'utf8');

// Remove imports
content = content.replace(/import \{ Connection, PublicKey, Transaction, SystemProgram, ComputeBudgetProgram, LAMPORTS_PER_SOL \} from '@solana\/web3\.js';\n?/g, '');
content = content.replace(/import \{ getAssociatedTokenAddressSync, createAssociatedTokenAccountInstruction, createTransferInstruction \} from '@solana\/spl-token';\n?/g, '');

// Remove sendSOL
content = content.replace(/export const sendSOL = async [\s\S]*?throw new Error\('SOL gönderimi başarısız: ' \+ \(lastError\?\.message \|\| 'Bağlantı sorunu'\)\);\n\};\n?/g, '');

// Remove sendSPL
content = content.replace(/export const sendSPL = async [\s\S]*?throw lastError \|\| new Error\('SPL gönderilemedi\. Lütfen tekrar deneyin\.'\);\n\};\n?/g, '');

// Remove getSplBalance
content = content.replace(/export const getSplBalance = async [\s\S]*?return total;\n\};\n?/g, '');

// Remove getTrc20Balance
content = content.replace(/export const getTrc20Balance = async [\s\S]*?\};\n?/g, '');

// Remove getTrxBalance
content = content.replace(/export const getTrxBalance = async [\s\S]*?\};\n?/g, '');

// Remove getBtcBalance
content = content.replace(/export const getBtcBalance = async [\s\S]*?\};\n?/g, '');

// Remove sendTRX
content = content.replace(/export const sendTRX = async [\s\S]*?\};\n?/g, '');

// Remove sendTRC20
content = content.replace(/export const sendTRC20 = async [\s\S]*?\};\n?/g, '');

// Remove sendBTC
content = content.replace(/export const sendBTC = async [\s\S]*?\};\n?/g, '');

fs.writeFileSync('src/blockchainService.js', content);
console.log('Cleanup completed');
