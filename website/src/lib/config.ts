// Server-side network configuration, read from environment variables.
// RPC URLs never reach the browser: only server components and route handlers import this.

export type NetworkKey = 'mainnet' | 'testnet' | 'devnet';
export const NETWORK_KEYS: readonly NetworkKey[] = ['devnet', 'testnet', 'mainnet'];

// The only network running today; pages that pick a network default to it until testnet launches.
export const DEFAULT_NETWORK: NetworkKey = 'devnet';

export type NetworkConfig = {
  key: NetworkKey;
  name: string;
  symbol: string;
  chainId: number;
  rpcUrl: string | undefined;
};

const PROTOCOL_CHAIN_IDS: Record<NetworkKey, number> = { mainnet: 38291, testnet: 382910, devnet: 3829100 };

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

function readUrl(name: string): string | undefined {
  const value = readEnv(name);
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('unsupported protocol');
    return url.toString();
  } catch {
    console.error(`[config] ${name} is not a valid http(s) URL; treating it as unset`);
    return undefined;
  }
}

function readChainId(name: string, fallback: number): number {
  const raw = readEnv(name);
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    console.error(`[config] ${name}="${raw}" is not a positive integer; using ${fallback}`);
    return fallback;
  }
  return parsed;
}

export function isNetworkKey(value: string | undefined | null): value is NetworkKey {
  return value === 'mainnet' || value === 'testnet' || value === 'devnet';
}

export function networkConfig(key: NetworkKey): NetworkConfig {
  if (key === 'mainnet') {
    return {
      key,
      name: 'Mainnet',
      symbol: 'PAL',
      chainId: readChainId('PALLAS_CHAIN_ID', PROTOCOL_CHAIN_IDS.mainnet),
      rpcUrl: readUrl('PALLAS_MAINNET_RPC'),
    };
  }
  if (key === 'devnet') {
    return { key, name: 'Devnet', symbol: 'PAL', chainId: PROTOCOL_CHAIN_IDS.devnet, rpcUrl: readUrl('PALLAS_DEVNET_RPC') };
  }
  return {
    key,
    name: 'Testnet',
    symbol: 'tPAL',
    chainId: readChainId('PALLAS_TESTNET_CHAIN_ID', PROTOCOL_CHAIN_IDS.testnet),
    rpcUrl: readUrl('PALLAS_TESTNET_RPC'),
  };
}

export function explorerApiUrl(): string | undefined {
  return readUrl('PALLAS_EXPLORER_API');
}

// Public devnet (chain 3829100): the browser wallet reaches it only through /api/devnet/*.
export const DEVNET_CHAIN_ID = PROTOCOL_CHAIN_IDS.devnet;

export function devnetRpcUrl(): string | undefined {
  return readUrl('PALLAS_DEVNET_RPC');
}

// 64-byte hex seed of the faucet key (the devnet miner's coinbase). Server-only secret.
export function devnetFaucetSeed(): string | undefined {
  const seed = readEnv('PALLAS_DEVNET_FAUCET_SEED')?.toLowerCase().replace(/^0x/, '');
  if (!seed) return undefined;
  if (!/^[0-9a-f]{128}$/.test(seed)) {
    console.error('[config] PALLAS_DEVNET_FAUCET_SEED must be 128 hex characters; faucet disabled');
    return undefined;
  }
  return seed;
}
