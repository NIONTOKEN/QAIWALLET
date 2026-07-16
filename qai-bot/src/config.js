export const WALLET_CONFIG = {
  APP_NAME: "QAI WALLET (OKX CORE)",
  VERSION: "2.1.0",
  
  // KASA (ADMIN) HESAPLARI — TÜM GELİRLER BURAYA GİDER
  RECEIVERS: {
    TON:   "UQBCQobFkbwmX4fb6SRzjd8C1MOiNZzv0lqoS2sHiybCJiVI",
    ETH:   "0xe46b7af3f5ece1a0eb596b774f6a2c26d25d69a0",
    BNB:   "0xe46b7af3f5ece1a0eb596b774f6a2c26d25d69a0",
    MATIC: "0xe46b7af3f5ece1a0eb596b774f6a2c26d25d69a0",
    ARB:   "0xe46b7af3f5ece1a0eb596b774f6a2c26d25d69a0",
    BASE:  "0xe46b7af3f5ece1a0eb596b774f6a2c26d25d69a0",
    MONAD: "0xe46b7af3f5ece1a0eb596b774f6a2c26d25d69a0",
    opBNB: "0xe46b7af3f5ece1a0eb596b774f6a2c26d25d69a0",
    TRX:   "TEr86jLeJtG8oXNXkhFwZ1uU4qD9A9MHpK",
    SOL:   "AemsXPR9MvDcWsZfqgVoy5wivBAwnq9YRUyuFLbjiF4G",
    BTC:   "bc1qwm4pgzn2nmuxs60zwclfhakrqheh5ufrr53gh0",
    EVM:   "0xe46b7af3f5ece1a0eb596b774f6a2c26d25d69a0"
  },

  // ADMIN / SAHİP ADRES LİSTESİ (SADECE BU ADRESLER ADMIN PANELİNİ GÖREBİLİR)
  ADMIN_ADDRESSES: [
    "UQA5Bzh4JyfIoQbd9vgGFowhEhCKIvSpG4m9F8UNY8L4_nBJ",  // TON (Slot Kasa) - Patron
    "UQBCQobFkbwmX4fb6SRzjd8C1MOiNZzv0lqoS2sHiybCJiVI",  // TON (Ana Kasa) - Patron
    "UQBi3h7ScwiHGHUdUXJBVMm6Rv2JC4e09kcm6ltQuuZU78C5",  // TON (Non-Bounceable) - Patron
    "EQBi3h7ScwiHGHUdUXJBVMm6Rv2JC4e09kcm6ltQuuZU7518",  // TON (Bounceable) - Patron
    "0x9b05D4fcbC47C0574a711E080Bf2478B623552A4"          // EVM (ETH/BNB/ARB/BASE/MATIC/MONAD) - Patron
  ],

  LISTING_TIERS: {
    TIER_1: { name: "Standart (Ücretsiz)", priceUSD: 0, priority: 1, duration: "24 Saat" },
    TIER_2: { name: "Öne Çıkan ($25)", priceUSD: 25, priority: 2, duration: "24 Saat Öne Çıkarılmış" },
    TIER_3: { name: "VIP Popüler ($50)", priceUSD: 50, priority: 3, duration: "48 Saat Öne Çıkarılmış" }
  },
  LISTING_DISCOUNTS: {
    TASTE: 0.15
  },
  TRANSFER_FEE: 0.005, // %0.5

  NETWORKS: [
    { id: 'eth',   name: 'Ethereum',  symbol: 'ETH',  color: '#627EEA', type: 'EVM',   chainId: 1,     derivation: "m/44'/60'/0'/0/0" },
    { id: 'bsc',   name: 'BNB Chain', symbol: 'BNB',  color: '#F3BA2F', type: 'EVM',   chainId: 56,    derivation: "m/44'/60'/0'/0/0" },
    { id: 'opbnb', name: 'opBNB',     symbol: 'BNB',  color: '#F3BA2F', type: 'EVM',   chainId: 204,   derivation: "m/44'/60'/0'/0/0" },
    { id: 'arb',   name: 'Arbitrum',  symbol: 'ETH',  color: '#28A0F0', type: 'EVM',   chainId: 42161, derivation: "m/44'/60'/0'/0/0" },
    { id: 'base',  name: 'Base',      symbol: 'ETH',  color: '#0052FF', type: 'EVM',   chainId: 8453,  derivation: "m/44'/60'/0'/0/0" },
    { id: 'matic', name: 'Polygon',   symbol: 'MATIC',color: '#8247E5', type: 'EVM',   chainId: 137,   derivation: "m/44'/60'/0'/0/0" },
    { id: 'monad', name: 'Monad',     symbol: 'MON',  color: '#836EF9', type: 'EVM',   chainId: 10143, derivation: "m/44'/60'/0'/0/0" },
    { id: 'trx',   name: 'TRON',      symbol: 'TRX',  color: '#EF0027', type: 'TRX',   chainId: 'trx', derivation: "m/44'/195'/0'/0/0" },
    { id: 'ton',   name: 'TON',       symbol: 'TON',  color: '#0098EA', type: 'TON',   chainId: 'ton', derivation: "m/44'/396'/0'/0'/0'" },
    { id: 'solana',name: 'Solana',    symbol: 'SOL',  color: '#14F195', type: 'SOL',   chainId: 'solana', derivation: "m/44'/501'/0'/0'" },
    { id: 'bitcoin',name:'Bitcoin',   symbol: 'BTC',  color: '#F7931A', type: 'BTC',   chainId: 'bitcoin', derivation: "m/84'/0'/0'/0/0" }
  ],

  TOKENS: [
    { id: 'ethereum',      symbol: 'ETH',  name: 'Ethereum',   network: 'ERC20', networkKey: 'ETH',   icon: 'https://assets.coingecko.com/coins/images/279/standard/ethereum.png',          balance: 0, price: 0, contract: '0x0000000000000000000000000000000000000000', isNative: true,  chainId: 1,      decimals: 18 },
    { id: 'binancecoin',   symbol: 'BNB',  name: 'BNB',        network: 'BEP20', networkKey: 'BNB',   icon: 'https://assets.coingecko.com/coins/images/825/standard/bnb-icon2_2x.png',     balance: 0, price: 0, contract: '0x0000000000000000000000000000000000000000', isNative: true,  chainId: 56,     decimals: 18 },
    { id: 'opbnb',         symbol: 'BNB',  name: 'opBNB',      network: 'opBNB', networkKey: 'opBNB', icon: 'https://assets.coingecko.com/coins/images/825/standard/bnb-icon2_2x.png',     balance: 0, price: 0, contract: '0x0000000000000000000000000000000000000000', isNative: true,  chainId: 204,    decimals: 18 },
    { id: 'toncoin',       symbol: 'TON',  name: 'Toncoin',    network: 'TON',   networkKey: 'TON',   icon: 'https://assets.coingecko.com/coins/images/17980/standard/ton_symbol.png',     balance: 0, price: 0, contract: 'native', isNative: true, decimals: 9 },
    { id: 'tron',          symbol: 'TRX',  name: 'TRON',       network: 'TRON',  networkKey: 'TRX',   icon: 'https://assets.coingecko.com/coins/images/1094/standard/tron-logo.png',       balance: 0, price: 0, contract: 'native', isNative: true,  chainId: 'trx',  decimals: 6,  noGecko: false },
    { id: 'arbitrum',      symbol: 'ARB',  name: 'Arbitrum',   network: 'ARB',   networkKey: 'ARB',   icon: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/arbitrum/info/logo.png', balance: 0, price: 0, contract: '0x0000000000000000000000000000000000000000', isNative: true, chainId: 42161, decimals: 18 },
    { id: 'trust-wallet-token', symbol: 'TWT', name: 'Trust Wallet', network: 'BEP20', networkKey: 'BNB', icon: 'https://assets.coingecko.com/coins/images/11085/standard/Trust.png', contract: '0x4b0f1812e5df2a097964b18d56252990023b7c77', isNative: false, decimals: 18 },
    { id: 'base-eth',      symbol: 'ETH',  name: 'Base ETH',   network: 'BASE',  networkKey: 'BASE',  icon: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/base/info/logo.png',    balance: 0, price: 0, contract: '0x0000000000000000000000000000000000000000', isNative: true, chainId: 8453,  decimals: 18 },
    { id: 'matic-network', symbol: 'MATIC',name: 'Polygon',    network: 'MATIC', networkKey: 'MATIC', icon: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/polygon/info/logo.png', balance: 0, price: 0, contract: '0x0000000000000000000000000000000000000000', isNative: true, chainId: 137,   decimals: 18 },
    { id: 'monad-native',  symbol: 'MON',  name: 'Monad',      network: 'MONAD', networkKey: 'MONAD', icon: 'https://assets.coingecko.com/coins/images/35137/standard/monad.jpg',         balance: 0, price: 0, contract: '0x0000000000000000000000000000000000000000', isNative: true, chainId: 10143, decimals: 18, noGecko: true },
    { id: 'taste',         symbol: 'TASTE',name: 'TASTE AI',   network: 'TON',   networkKey: 'TON',   icon: 'https://storage.dyor.io/jettons/EQB0beTxStmdhVri4s-cYlwYJaG_ZiR5lpLufCNC2VWUxZc-/image.jpeg', balance: 0, price: 0.000448, contract: 'EQB0beTxStmdhVri4s-cYlwYJaG_ZiR5lpLufCNC2VWUxZc-', isNative: false, chainId: 'ton', decimals: 9, noGecko: true },
    { id: 'bitcoin',       symbol: 'BTC',  name: 'Bitcoin',    network: 'BTC',   networkKey: 'BTC',   icon: 'https://assets.coingecko.com/coins/images/1/standard/bitcoin.png', balance: 0, price: 0, contract: 'native', isNative: true, chainId: 'bitcoin', decimals: 8 },
    { id: 'solana',        symbol: 'SOL',  name: 'Solana',     network: 'SOL',   networkKey: 'SOL',   icon: 'https://assets.coingecko.com/coins/images/4128/standard/solana.png', balance: 0, price: 0, contract: 'native', isNative: true, chainId: 'solana',  decimals: 9 },
    { id: 'tether',        symbol: 'USDT', name: 'Tether',     network: 'ERC20', networkKey: 'ETH',   icon: 'https://assets.coingecko.com/coins/images/325/standard/tether.png', balance: 0, price: 1, contract: '0xdac17f958d2ee523a2206206994597c13d831ec7', isNative: false, chainId: 1, decimals: 6 },
    { id: 'tether-ton',    symbol: 'USDT', name: 'Tether',     network: 'TON',   networkKey: 'TON',   icon: 'https://assets.coingecko.com/coins/images/325/standard/tether.png', balance: 0, price: 1, contract: 'EQCxE6mUtQWqXn3EBU7ndS4fNpkRtd9p91uS889S3o-2A1a8', isNative: false, chainId: 'ton', decimals: 6 },
    { id: 'tether-trx',    symbol: 'USDT', name: 'Tether',     network: 'TRC20', networkKey: 'TRX',   icon: 'https://assets.coingecko.com/coins/images/325/standard/tether.png', balance: 0, price: 1, contract: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', isNative: false, isTRC20: true, chainId: 'trx', decimals: 6 },
    { id: 'tether-sol',    symbol: 'USDT', name: 'Tether',     network: 'SPL',   networkKey: 'SOL',   icon: 'https://assets.coingecko.com/coins/images/325/standard/tether.png', balance: 0, price: 1, contract: 'Es9vMFrzaDCSTMdAhcBufKsAOVEPHMzhD7iaWvH5cj8', isNative: false, isSPL: true, chainId: 'solana', decimals: 6 },
    { id: 'usd-coin',      symbol: 'USDC', name: 'USDC',       network: 'ERC20', networkKey: 'ETH',   icon: 'https://assets.coingecko.com/coins/images/6319/standard/USD_Coin_icon.png', balance: 0, price: 1, contract: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', isNative: false, chainId: 1, decimals: 6 }
  ],

  FIAT_CURRENCIES: {
    USD: { symbol: "$", rate: 1.0 },
    TRY: { symbol: "₺", rate: 44.52 },
    EUR: { symbol: "€", rate: 0.92 },
    GBP: { symbol: "£", rate: 0.79 },
    RUB: { symbol: "₽", rate: 92.50 },
    IRR: { symbol: "﷼", rate: 42000 },
    JPY: { symbol: "¥", rate: 153.20 },
    CNY: { symbol: "¥", rate: 7.24 },
    AED: { symbol: "د.إ", rate: 3.67 },
    KWD: { symbol: "د.ك", rate: 0.31 },
    BHD: { symbol: "ب.د", rate: 0.38 },
    JOD: { symbol: "د.ا", rate: 0.71 },
    KES: { symbol: "KSh", rate: 130.50 }
  },

  RPC_NODES: {
    ETH:   [
      'https://ethereum-rpc.publicnode.com',
      'https://cloudflare-eth.com',
      'https://eth.llamarpc.com',
      'https://rpc.payload.de'
    ],
    BNB:   [
      'https://bsc-dataseed.binance.org/',
      'https://bsc-dataseed1.defibit.io/',
      'https://bsc-dataseed2.defibit.io/',
      'https://bsc.publicnode.com'
    ],
    opBNB: ['https://opbnb-mainnet-rpc.bnbchain.org', 'https://opbnb.publicnode.com'],
    ARB:   [
      'https://arbitrum-one-rpc.publicnode.com',
      'https://arb1.arbitrum.io/rpc',
      'https://arbitrum.llamarpc.com'
    ],
    BASE:  [
      'https://base-rpc.publicnode.com',
      'https://mainnet.base.org',
      'https://base.llamarpc.com'
    ],
    MATIC: [
      'https://polygon-bor-rpc.publicnode.com',
      'https://polygon-rpc.com',
      'https://polygon.llamarpc.com'
    ],
    MONAD: ['https://testnet-rpc.monad.xyz/', 'https://testnet-rpc2.monad.xyz/'],
    TON:   [
      'https://toncenter.com/api/v2/jsonRPC',
      'https://ton.access.orbs.network/MT4c3JpFSMZVMSTZmIi2GFJFewI_E8yS/mainnet/toncenter-api-v2/jsonRPC',
      'https://ton-mainnet.core.chainstack.com/f72f59ded0e1f7b234a5f741ce6e5f85/api/v2/jsonRPC'
    ]
  },

  // STAKING POOL ADRESLERİ (Platform treasury = staking receiver)
  STAKING_POOLS: {
    ETH:   '0xe46b7af3f5ece1a0eb596b774f6a2c26d25d69a0',
    BNB:   '0xe46b7af3f5ece1a0eb596b774f6a2c26d25d69a0',
    TON:   'UQBCQobFkbwmX4fb6SRzjd8C1MOiNZzv0lqoS2sHiybCJiVI',
    MATIC: '0xe46b7af3f5ece1a0eb596b774f6a2c26d25d69a0',
    ARB:   '0xe46b7af3f5ece1a0eb596b774f6a2c26d25d69a0',
    MONAD: '0xe46b7af3f5ece1a0eb596b774f6a2c26d25d69a0',
    TRX:   'TEr86jLeJtG8oXNXkhFwZ1uU4qD9A9MHpK',
    SOL:   'AemsXPR9MvDcWsZfqgVoy5wivBAwnq9YRUyuFLbjiF4G',
    BTC:   'bc1qwm4pgzn2nmuxs60zwclfhakrqheh5ufrr53gh0',
  },
  SERVICE_FEE: 0.015, // %1.5 staking servis ücreti

  // TOKEN DISCOVERY API ENDPOINTS
  DISCOVERY_APIS: {
    // Yeni çıkan tokenlar
    DEXSCREENER_NEW:    'https://api.dexscreener.com/token-profiles/latest/v1',
    DEXSCREENER_SEARCH: 'https://api.dexscreener.com/latest/dex/search?q=',
    DEXSCREENER_PAIRS:  'https://api.dexscreener.com/latest/dex/tokens/',
    // Trending
    COINGECKO_TRENDING: 'https://api.coingecko.com/api/v3/search/trending',
    COINGECKO_NEW:      'https://api.coingecko.com/api/v3/coins/list/new',
    COINGECKO_SEARCH:   'https://api.coingecko.com/api/v3/search?query=',
    // TON yeni tokenlar
    TONAPI_JETTONS:     'https://tonapi.io/v2/jettons?limit=20',
    // GeckoTerminal (ücretsiz, geniş kapsam)
    GECKOTERMINAL_NEW:  'https://api.geckoterminal.com/api/v2/networks/trending_pools?page=1',
    GECKOTERMINAL_ETH:  'https://api.geckoterminal.com/api/v2/networks/eth/new_pools?page=1',
    GECKOTERMINAL_BSC:  'https://api.geckoterminal.com/api/v2/networks/bsc/new_pools?page=1',
    GECKOTERMINAL_TON:  'https://api.geckoterminal.com/api/v2/networks/ton/new_pools?page=1',
  },

  // EXPLORER LINKLERI
  EXPLORERS: {
    ETH:   'https://etherscan.io/token/',
    BNB:   'https://bscscan.com/token/',
    opBNB: 'https://opbnbscan.com/token/',
    ARB:   'https://arbiscan.io/token/',
    BASE:  'https://basescan.org/token/',
    MATIC: 'https://polygonscan.com/token/',
    TON:   'https://tonscan.org/jetton/',
    MONAD: 'https://testnet.monadvision.com/address/',
    NONE:  'https://google.com/search?q=',
  }
};
