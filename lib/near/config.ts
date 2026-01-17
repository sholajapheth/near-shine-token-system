export const NEAR_CONFIG = {
  networkId: process.env.NEXT_PUBLIC_NEAR_NETWORK || 'testnet',
  // Using dRPC (reliable public RPC provider)
  // Alternatives:
  // - https://near-testnet.drpc.org (dRPC - recommended, reliable)
  // - https://rpc.testnet.fastnear.com (FastNear)
  // - https://neart.lava.build (Lava Network)
  // - https://rpc.testnet.near.org (Official - strict rate limits, not recommended)
  nodeUrl: process.env.NEXT_PUBLIC_NODE_URL || 'https://near-testnet.drpc.org',
  contractName: process.env.NEXT_PUBLIC_CONTRACT_NAME || 'mtn_shine.testnet',
  walletUrl: process.env.NEXT_PUBLIC_WALLET_URL || 'https://wallet.testnet.near.org',
  helperUrl: process.env.NEXT_PUBLIC_HELPER_URL || 'https://helper.testnet.near.org',
};

export const isTestnet = NEAR_CONFIG.networkId === 'testnet';
