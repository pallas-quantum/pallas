// In-process index of a public network for the block explorer (devnet.pallas.re,
// testnet.pallas.re).
// It reads the node from genesis, keeps every block header and transaction in
// memory, and follows the head every few seconds. The devnet is small (a block
// every ~15 s, few transactions), so this stays well under a few MB for months.
// A chain reset (new genesis hash) or a reorg rewinds the index automatically.

import { networkConfig } from '../config';
import type { PublicNet } from '../devnet';
import { blockReward } from '../emission';
import { minerShareBps } from '../feeSplit';
import { hexToBigInt, hexToNumber } from '../format';
import { RpcError, rpcBatch, rpcCall } from '../rpc';

export const KEY_REGISTRY = '0x000000000000000000000000000000000000ae01';
export const MLDSA_PRECOMPILE = '0x000000000000000000000000000000000000ae02';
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
  reward: bigint; // block subsidy + tips + miner share of the base fee (after the fee-split fork)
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

const fresh = (): State => ({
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

// One index per public network, kept on globalThis so dev reloads reuse it.
type Slot = { state: State; first: Promise<void> | null };
const g = globalThis as unknown as { __pallasScan2?: Map<PublicNet, Slot> };
const all: Map<PublicNet, Slot> = (g.__pallasScan2 ??= new Map<PublicNet, Slot>());
function slot(net: PublicNet) {
  let s = all.get(net);
  if (!s) all.set(net, (s = { state: fresh(), first: null }));
  return s;
}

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

function reset(state: State) {
  state.genesisHash = null;
  state.blocks = [];
  state.txs = [];
  state.txByHash.clear();
  state.byAddress.clear();
  state.minedBy.clear();
  state.burnedTotal = 0n;
}

// Drop everything from block `from` upward (reorg).
function rewind(state: State, from: number) {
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

async function ingest(net: PublicNet, state: State, url: string, from: number, to: number) {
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
      rewind(state, Math.max(0, number - 64));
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
    const minerPart = (feeTotal * minerShareBps(net, number)) / 10000n;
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

async function sync(net: PublicNet) {
  const state = slot(net).state;
  const { rpcUrl: url, chainId: expected } = networkConfig(net);
  if (!url || state.syncing) return;
  state.syncing = true;
  try {
    const chainId = hexToNumber(await rpcCall(url, 'eth_chainId'));
    if (chainId !== expected) throw new RpcError(`node reports chain ${chainId}, expected ${expected}`);
    const genesis = await rpcCall<Record<string, unknown>>(url, 'eth_getBlockByNumber', ['0x0', false]);
    if (state.genesisHash && state.genesisHash !== lower(genesis.hash)) reset(state);
    state.genesisHash = lower(genesis.hash);
    const head = hexToNumber(await rpcCall(url, 'eth_blockNumber')) ?? 0;
    // Re-check the newest indexed block in case the head was replaced.
    const last = state.blocks[state.blocks.length - 1];
    if (last) {
      const raw = await rpcCall<Record<string, unknown> | null>(url, 'eth_getBlockByNumber', ['0x' + last.number.toString(16), false]);
      if (!raw || lower(raw.hash) !== last.hash) rewind(state, Math.max(0, last.number - 64));
    }
    while (state.blocks.length <= head) {
      const from = state.blocks.length;
      const to = Math.min(head, from + BATCH - 1);
      if (!(await ingest(net, state, url, from, to))) continue;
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
export async function ensureIndex(net: PublicNet): Promise<void> {
  const sl = slot(net);
  if (!sl.state.started) {
    sl.state.started = true;
    sl.first = sync(net);
    setInterval(() => sync(net), POLL_MS).unref?.();
  }
  if (sl.first) await sl.first;
  if (Date.now() - sl.state.lastPoll > POLL_MS * 3) await sync(net);
}

export function indexState(net: PublicNet) {
  return slot(net).state;
}

export function txsOf(net: PublicNet, address: string): TxRow[] {
  const state = slot(net).state;
  const idx = state.byAddress.get(address.toLowerCase()) ?? [];
  return idx.map((i) => state.txs[i]!).reverse();
}

export function blocksMinedBy(net: PublicNet, address: string): BlockRow[] {
  const state = slot(net).state;
  return (state.minedBy.get(address.toLowerCase()) ?? []).map((n) => state.blocks[n]!).reverse();
}
