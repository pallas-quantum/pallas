// In-process index of the public devnet for the block explorer (devnet.pallas.re).
// It reads the node from genesis, keeps every block header and transaction in
// memory, and follows the head every few seconds. The devnet is small (a block
// every ~15 s, few transactions), so this stays well under a few MB for months.
// A chain reset (new genesis hash) or a reorg rewinds the index automatically.

import { devnetRpcUrl, DEVNET_CHAIN_ID } from '../config';
import { blockReward } from '../emission';
import { hexToBigInt, hexToNumber } from '../format';
import { RpcError, rpcBatch, rpcCall } from '../rpc';

export const KEY_REGISTRY = '0x000000000000000000000000000000000000ae01';
export const MLDSA_PRECOMPILE = '0x000000000000000000000000000000000000ae02';
const MINER_SHARE_BPS = 3000n; // of the base fee; the rest is burned (docs/specs/tokenomics.md)
const POLL_MS = 4000;
const BATCH = 100;

export type BlockRow = {
  number: number;
  hash: string;
  parentHash: string;
  timestamp: number;
  miner: string;
  txCount: number;
  gasUsed: bigint;
  gasLimit: bigint;
  baseFee: bigint;
  difficulty: bigint;
  size: number;
  reward: bigint; // block subsidy + tips + miner share of the base fee
  burned: bigint;
};

export type TxRow = {
  hash: string;
  block: number;
  index: number;
  timestamp: number;
  from: string;
  to: string | null;
  created: string | null;
  value: bigint;
  type: string;
  nonce: number;
  gasLimit: bigint;
  gasUsed: bigint;
  effectiveGasPrice: bigint;
  fee: bigint;
  status: 'success' | 'failed';
  method: string;
  inputBytes: number;
};

type State = {
  genesisHash: string | null;
  blocks: BlockRow[];
  txs: TxRow[];
  txByHash: Map<string, TxRow>;
  byAddress: Map<string, number[]>; // indexes into txs
  minedBy: Map<string, number[]>; // block numbers
  burnedTotal: bigint;
  syncing: boolean;
  lastError: string | null;
  lastPoll: number;
  started: boolean;
};

const g = globalThis as unknown as { __pallasScan?: State };
const state: State = (g.__pallasScan ??= {
  genesisHash: null,
  blocks: [],
  txs: [],
  txByHash: new Map(),
  byAddress: new Map(),
  minedBy: new Map(),
  burnedTotal: 0n,
  syncing: false,
  lastError: null,
  lastPoll: 0,
  started: false,
});

const lower = (v: unknown) => (typeof v === 'string' ? v.toLowerCase() : '');

function methodOf(tx: Record<string, unknown>): string {
  const input = typeof tx.input === 'string' ? tx.input : '0x';
  if (!tx.to) return 'Create';
  if (input === '0x' || input === '') return 'Transfer';
  const sel = input.slice(0, 10).toLowerCase();
  if (lower(tx.to) === KEY_REGISTRY) {
    // KeyRegistry selectors (contracts/keyregistry/KeyRegistry.sol)
    if (sel === '0x3f5e8e13') return 'Rotate key';
    if (sel === '0x62a5af3b') return 'Freeze';
  }
  return sel;
}

function push(map: Map<string, number[]>, key: string, v: number) {
  const list = map.get(key);
  if (list) list.push(v);
  else map.set(key, [v]);
}

function reset() {
  state.genesisHash = null;
  state.blocks = [];
  state.txs = [];
  state.txByHash.clear();
  state.byAddress.clear();
  state.minedBy.clear();
  state.burnedTotal = 0n;
}

// Drop everything from block `from` upward (reorg).
function rewind(from: number) {
  state.blocks.length = from;
  while (state.txs.length && state.txs[state.txs.length - 1]!.block >= from) {
    const tx = state.txs.pop()!;
    state.txByHash.delete(tx.hash);
  }
  state.byAddress.clear();
  state.minedBy.clear();
  state.burnedTotal = 0n;
  state.txs.forEach((t, i) => {
    push(state.byAddress, t.from, i);
    if (t.to) push(state.byAddress, t.to, i);
    if (t.created) push(state.byAddress, t.created, i);
  });
  for (const b of state.blocks) {
    push(state.minedBy, b.miner, b.number);
    state.burnedTotal += b.burned;
  }
}

async function ingest(url: string, from: number, to: number) {
  const heights = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const raws = (await rpcBatch(url, heights.map((h) => ({ method: 'eth_getBlockByNumber', params: ['0x' + h.toString(16), true] })), 20000)) as (Record<string, unknown> | null)[];
  const hashes: string[] = [];
  for (const raw of raws) for (const t of (raw?.transactions as Record<string, unknown>[]) ?? []) hashes.push(String(t.hash));
  const receipts = new Map<string, Record<string, unknown>>();
  for (let i = 0; i < hashes.length; i += BATCH) {
    const chunk = hashes.slice(i, i + BATCH);
    const rs = (await rpcBatch(url, chunk.map((h) => ({ method: 'eth_getTransactionReceipt', params: [h] })), 20000)) as (Record<string, unknown> | null)[];
    rs.forEach((r, j) => r && receipts.set(chunk[j]!, r));
  }

  for (const raw of raws) {
    if (!raw) throw new RpcError('block missing while syncing');
    const number = hexToNumber(raw.number) ?? 0;
    const parentHash = lower(raw.parentHash);
    const prev = state.blocks[number - 1];
    if (number > 0 && prev && prev.hash !== parentHash) {
      rewind(Math.max(0, number - 64));
      return false; // reorg: caller re-syncs from the rewound height
    }
    const baseFee = hexToBigInt(raw.baseFeePerGas) ?? 0n;
    const gasUsed = hexToBigInt(raw.gasUsed) ?? 0n;
    const timestamp = hexToNumber(raw.timestamp) ?? 0;
    let tips = 0n;
    const txList = (raw.transactions as Record<string, unknown>[]) ?? [];
    txList.forEach((t, index) => {
      const hash = lower(t.hash);
      const r = receipts.get(String(t.hash)) ?? {};
      const used = hexToBigInt(r.gasUsed) ?? 0n;
      const price = hexToBigInt(r.effectiveGasPrice) ?? hexToBigInt(t.gasPrice) ?? 0n;
      tips += used * (price > baseFee ? price - baseFee : 0n);
      const row: TxRow = {
        hash,
        block: number,
        index,
        timestamp,
        from: lower(t.from),
        to: t.to ? lower(t.to) : null,
        created: r.contractAddress ? lower(r.contractAddress) : null,
        value: hexToBigInt(t.value) ?? 0n,
        type: String(t.type ?? ''),
        nonce: hexToNumber(t.nonce) ?? 0,
        gasLimit: hexToBigInt(t.gas) ?? 0n,
        gasUsed: used,
        effectiveGasPrice: price,
        fee: used * price,
        status: r.status === '0x1' ? 'success' : 'failed',
        method: methodOf(t),
        inputBytes: typeof t.input === 'string' ? Math.max(0, (t.input.length - 2) / 2) : 0,
      };
      const i = state.txs.push(row) - 1;
      state.txByHash.set(hash, row);
      push(state.byAddress, row.from, i);
      if (row.to) push(state.byAddress, row.to, i);
      if (row.created) push(state.byAddress, row.created, i);
    });
    const feeTotal = gasUsed * baseFee;
    const minerPart = (feeTotal * MINER_SHARE_BPS) / 10000n;
    const block: BlockRow = {
      number,
      hash: lower(raw.hash),
      parentHash,
      timestamp,
      miner: lower(raw.miner),
      txCount: txList.length,
      gasUsed,
      gasLimit: hexToBigInt(raw.gasLimit) ?? 0n,
      baseFee,
      difficulty: hexToBigInt(raw.difficulty) ?? 0n,
      size: hexToNumber(raw.size) ?? 0,
      reward: blockReward(BigInt(number)) + tips + minerPart,
      burned: feeTotal - minerPart,
    };
    state.blocks[number] = block;
    push(state.minedBy, block.miner, number);
    state.burnedTotal += block.burned;
  }
  return true;
}

async function sync() {
  const url = devnetRpcUrl();
  if (!url || state.syncing) return;
  state.syncing = true;
  try {
    const chainId = hexToNumber(await rpcCall(url, 'eth_chainId'));
    if (chainId !== DEVNET_CHAIN_ID) throw new RpcError(`node reports chain ${chainId}, expected ${DEVNET_CHAIN_ID}`);
    const genesis = await rpcCall<Record<string, unknown>>(url, 'eth_getBlockByNumber', ['0x0', false]);
    if (state.genesisHash && state.genesisHash !== lower(genesis.hash)) reset();
    state.genesisHash = lower(genesis.hash);
    const head = hexToNumber(await rpcCall(url, 'eth_blockNumber')) ?? 0;
    // Re-check the newest indexed block in case the head was replaced.
    const last = state.blocks[state.blocks.length - 1];
    if (last) {
      const raw = await rpcCall<Record<string, unknown> | null>(url, 'eth_getBlockByNumber', ['0x' + last.number.toString(16), false]);
      if (!raw || lower(raw.hash) !== last.hash) rewind(Math.max(0, last.number - 64));
    }
    while (state.blocks.length <= head) {
      const from = state.blocks.length;
      const to = Math.min(head, from + BATCH - 1);
      if (!(await ingest(url, from, to))) continue;
    }
    state.lastError = null;
  } catch (err) {
    state.lastError = err instanceof Error ? err.message : 'sync failed';
  } finally {
    state.syncing = false;
    state.lastPoll = Date.now();
  }
}

// Starts the follower on first use and waits for the first full sync.
let first: Promise<void> | null = null;
export async function ensureIndex(): Promise<void> {
  if (!state.started) {
    state.started = true;
    first = sync();
    setInterval(sync, POLL_MS).unref?.();
  }
  if (first) await first;
  if (Date.now() - state.lastPoll > POLL_MS * 3) await sync();
}

export function indexState() {
  return state;
}

export function txsOf(address: string): TxRow[] {
  const idx = state.byAddress.get(address.toLowerCase()) ?? [];
  return idx.map((i) => state.txs[i]!).reverse();
}

export function blocksMinedBy(address: string): BlockRow[] {
  return (state.minedBy.get(address.toLowerCase()) ?? []).map((n) => state.blocks[n]!).reverse();
}
