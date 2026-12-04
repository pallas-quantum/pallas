// Network snapshot: every number shown on the Network page and the home page
// comes from here, and here only from the configured node RPC / indexer.
// When a network is not configured or not reachable, the snapshot says so;
// it never substitutes placeholder numbers.

import { explorerApiUrl, networkConfig, type NetworkConfig, type NetworkKey } from './config';
import { hexToBigInt, hexToNumber } from './format';
import { RpcError, rpcBatch } from './rpc';

const RECENT_BLOCKS = 12;
const RECENT_TXS = 10;
const CACHE_TTL_MS = 5000;

export type BlockSummary = {
  number: number;
  hash: string;
  timestamp: number;
  miner: string;
  txCount: number;
  gasUsed: bigint;
  gasLimit: bigint;
  baseFeePerGas: bigint | null;
  difficulty: bigint;
};

export type TxSummary = {
  hash: string;
  blockNumber: number;
  from: string;
  to: string | null;
  value: bigint;
  type: string;
};

type Base = { network: NetworkConfig };

export type NetworkSnapshot =
  | (Base & { state: 'not-launched' })
  | (Base & { state: 'unreachable'; error: string })
  | (Base & { state: 'chain-mismatch'; actualChainId: number | null })
  | (Base & {
      state: 'live';
      chainId: number;
      networkId: string;
      blockNumber: number;
      peerCount: number | null;
      difficulty: bigint;
      averageBlockTime: number | null;
      estimatedHashrate: number | null;
      totalTransactions: bigint | null;
      latestBlocks: BlockSummary[];
      latestTransactions: TxSummary[];
      fetchedAt: number;
    });

type RawBlock = Record<string, unknown> & { transactions?: unknown[] };

function toBlockSummary(raw: RawBlock): BlockSummary | null {
  const number = hexToNumber(raw.number);
  const timestamp = hexToNumber(raw.timestamp);
  if (number === null || timestamp === null || typeof raw.hash !== 'string') return null;
  return {
    number,
    hash: raw.hash,
    timestamp,
    miner: typeof raw.miner === 'string' ? raw.miner : '',
    txCount: Array.isArray(raw.transactions) ? raw.transactions.length : 0,
    gasUsed: hexToBigInt(raw.gasUsed) ?? 0n,
    gasLimit: hexToBigInt(raw.gasLimit) ?? 0n,
    baseFeePerGas: hexToBigInt(raw.baseFeePerGas),
    difficulty: hexToBigInt(raw.difficulty) ?? 0n,
  };
}

function toTxSummary(raw: unknown): TxSummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const tx = raw as Record<string, unknown>;
  const blockNumber = hexToNumber(tx.blockNumber);
  if (typeof tx.hash !== 'string' || typeof tx.from !== 'string' || blockNumber === null) return null;
  return {
    hash: tx.hash,
    blockNumber,
    from: tx.from,
    to: typeof tx.to === 'string' ? tx.to : null,
    value: hexToBigInt(tx.value) ?? 0n,
    type: typeof tx.type === 'string' ? tx.type : '',
  };
}

// Blockscout-compatible indexer; optional. Returns null when unavailable.
async function fetchTotalTransactions(): Promise<bigint | null> {
  const base = explorerApiUrl();
  if (!base) return null;
  try {
    const res = await fetch(new URL('/api/v2/stats', base), { signal: AbortSignal.timeout(4000), cache: 'no-store' });
    if (!res.ok) return null;
    const body = (await res.json()) as { total_transactions?: unknown };
    const raw = body.total_transactions;
    return typeof raw === 'string' && /^\d+$/.test(raw) ? BigInt(raw) : typeof raw === 'number' ? BigInt(raw) : null;
  } catch {
    return null;
  }
}

async function loadSnapshot(network: NetworkConfig): Promise<NetworkSnapshot> {
  const url = network.rpcUrl;
  if (!url) return { network, state: 'not-launched' };

  try {
    const [chainIdHex, networkId, blockNumberHex, peerCountHex] = await rpcBatch(url, [
      { method: 'eth_chainId' },
      { method: 'net_version' },
      { method: 'eth_blockNumber' },
      { method: 'net_peerCount' },
    ]);
    const chainId = hexToNumber(chainIdHex);
    if (chainId !== network.chainId) return { network, state: 'chain-mismatch', actualChainId: chainId };

    const head = hexToNumber(blockNumberHex);
    if (head === null) throw new RpcError('eth_blockNumber returned an invalid value');

    const heights = Array.from({ length: Math.min(RECENT_BLOCKS, head + 1) }, (_, i) => head - i);
    const rawBlocks = await rpcBatch(
      url,
      heights.map((h) => ({ method: 'eth_getBlockByNumber', params: ['0x' + h.toString(16), false] })),
    );
    const blocks = rawBlocks.map((b) => (b ? toBlockSummary(b as RawBlock) : null)).filter((b): b is BlockSummary => b !== null);

    const txHashes = rawBlocks
      .flatMap((b) => ((b as RawBlock | null)?.transactions ?? []) as unknown[])
      .filter((h): h is string => typeof h === 'string')
      .slice(0, RECENT_TXS);
    const rawTxs = await rpcBatch(url, txHashes.map((hash) => ({ method: 'eth_getTransactionByHash', params: [hash] })));
    const latestTransactions = rawTxs.map(toTxSummary).filter((t): t is TxSummary => t !== null);

    const newest = blocks[0];
    const oldest = blocks[blocks.length - 1];
    const averageBlockTime =
      newest && oldest && blocks.length > 1 ? (newest.timestamp - oldest.timestamp) / (newest.number - oldest.number) : null;
    const difficulty = newest?.difficulty ?? 0n;
    // Network hash rate is not reported by nodes (eth_hashrate is the local miner only);
    // it is estimated as difficulty / observed block interval.
    const estimatedHashrate = averageBlockTime && averageBlockTime > 0 ? Number(difficulty) / averageBlockTime : null;

    return {
      network,
      state: 'live',
      chainId,
      networkId: typeof networkId === 'string' ? networkId : String(networkId),
      blockNumber: head,
      peerCount: hexToNumber(peerCountHex),
      difficulty,
      averageBlockTime,
      estimatedHashrate,
      totalTransactions: network.key === 'mainnet' ? await fetchTotalTransactions() : null,
      latestBlocks: blocks,
      latestTransactions,
      fetchedAt: Date.now(),
    };
  } catch (err) {
    const message = err instanceof RpcError ? err.message : 'unexpected error while reading the node';
    if (!(err instanceof RpcError)) console.error('[network] snapshot failed', err);
    return { network, state: 'unreachable', error: message };
  }
}

const cache = new Map<NetworkKey, { at: number; value: Promise<NetworkSnapshot> }>();

// Short in-process cache so concurrent page renders share one set of RPC calls.
export function getNetworkSnapshot(key: NetworkKey): Promise<NetworkSnapshot> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value;
  const value = loadSnapshot(networkConfig(key));
  cache.set(key, { at: Date.now(), value });
  return value;
}

// JSON-safe form for the public API route.
export function serializeSnapshot(snapshot: NetworkSnapshot): unknown {
  return JSON.parse(
    JSON.stringify(snapshot, (key, value) => {
      if (typeof value === 'bigint') return value.toString();
      if (key === 'rpcUrl') return undefined; // never expose infrastructure URLs
      return value;
    }),
  );
}
