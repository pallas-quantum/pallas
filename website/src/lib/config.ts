// Server-side network configuration, read from environment variables.
// RPC URLs never reach the browser: only server components and route handlers import this.

export type NetworkKey = 'mainnet' | 'testnet';
export const NETWORK_KEYS: readonly NetworkKey[] = ['mainnet', 'testnet'];

export type NetworkConfig = {
  key: NetworkKey;
  name: string;
  symbol: string;
  chainId: number;
  rpcUrl: string | undefined;
};

const PROTOCOL_CHAIN_IDS: Record<NetworkKey, number> = { mainnet: 38291, testnet: 382910 };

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
  return value === 'mainnet' || value === 'testnet';
}

export function networkConfig(key: NetworkKey): NetworkConfig {
  if (key === 'mainnet') {
    return {
      key,
      name: 'Mainnet',
      symbol: 'AET',
      chainId: readChainId('AETHERION_CHAIN_ID', PROTOCOL_CHAIN_IDS.mainnet),
      rpcUrl: readUrl('AETHERION_MAINNET_RPC'),
    };
  }
  return {
    key,
    name: 'Testnet',
    symbol: 'tAET',
    chainId: readChainId('AETHERION_TESTNET_CHAIN_ID', PROTOCOL_CHAIN_IDS.testnet),
    rpcUrl: readUrl('AETHERION_TESTNET_RPC'),
  };
}

export function explorerApiUrl(): string | undefined {
  return readUrl('AETHERION_EXPLORER_API');
}
