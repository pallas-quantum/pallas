// Read models for the explorer pages, built on the in-process index plus
// direct node reads for the few things the index does not keep (balances,
// code, raw post-quantum key and signature, KeyRegistry state).

import { keccak_256 } from '@noble/hashes/sha3.js';
import { devnetRpcUrl } from '../config';
import { cumulativeIssuance } from '../emission';
import { hexToBigInt, hexToNumber } from '../format';
import { rpcBatch, rpcCall } from '../rpc';
import { blocksMinedBy, ensureIndex, indexState, KEY_REGISTRY, MLDSA_PRECOMPILE, txsOf, type BlockRow, type TxRow } from './indexer';

export type { BlockRow, TxRow };
export { KEY_REGISTRY, MLDSA_PRECOMPILE };

export const PAGE_SIZE = 25;
const DEVNET_MINER = '0x6960a65388355d63606530b54ec8b3f6052b01d9';

export async function overview() {
  await ensureIndex();
  const s = indexState();
  const head = s.blocks[s.blocks.length - 1] ?? null;
  const window = s.blocks.slice(-100);
  const avgBlockTime = window.length > 1 ? (window[window.length - 1]!.timestamp - window[0]!.timestamp) / (window.length - 1) : null;
  const hashrate = head && avgBlockTime ? Number(head.difficulty) / avgBlockTime : null;
  const issued = head ? cumulativeIssuance(BigInt(head.number)) : 0n;
  const addresses = new Set([...s.byAddress.keys(), ...s.minedBy.keys()]);
  return {
    head,
    avgBlockTime,
    hashrate,
    issued,
    burned: s.burnedTotal,
    supply: issued - s.burnedTotal,
    totalTxs: s.txs.length,
    addresses: addresses.size,
    latestBlocks: s.blocks.slice(-8).reverse(),
    latestTxs: s.txs.slice(-8).reverse(),
    daily: dailySeries(14),
    error: s.lastError,
    ready: s.genesisHash !== null,
  };
}

// Transactions and blocks per UTC day for the last `days` days, oldest first.
function dailySeries(days: number) {
  const s = indexState();
  const today = Math.floor(Date.now() / 86400000);
  const out = Array.from({ length: days }, (_, i) => ({ day: today - days + 1 + i, txs: 0, blocks: 0 }));
  const first = out[0]!.day;
  for (const t of s.txs) {
    const d = Math.floor(t.timestamp / 86400) - first;
    if (d >= 0 && d < days) out[d]!.txs++;
  }
  for (let i = s.blocks.length - 1; i >= 0; i--) {
    const d = Math.floor(s.blocks[i]!.timestamp / 86400) - first;
    if (d < 0) break;
    if (d < days) out[d]!.blocks++;
  }
  return out;
}

const page = <T>(rows: T[], p: number) => {
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(Math.max(1, p), pages);
  return { rows: rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE), page: current, pages, total: rows.length };
};

export async function blocksPage(p: number) {
  await ensureIndex();
  const s = indexState();
  const pages = Math.max(1, Math.ceil(s.blocks.length / PAGE_SIZE));
  const current = Math.min(Math.max(1, p), pages);
  const top = s.blocks.length - (current - 1) * PAGE_SIZE;
  const rows = s.blocks.slice(Math.max(0, top - PAGE_SIZE), top).reverse();
  return { rows, page: current, pages, total: s.blocks.length };
}

export async function txsPage(p: number, block?: number) {
  await ensureIndex();
  const s = indexState();
  const rows = block === undefined ? [...s.txs].reverse() : s.txs.filter((t) => t.block === block);
  return page(rows, p);
}

export async function minersPage() {
  await ensureIndex();
  const s = indexState();
  const recent = s.blocks.slice(-1000);
  const counts = new Map<string, { blocks: number; reward: bigint; last: number }>();
  for (const b of recent) {
    const c = counts.get(b.miner) ?? { blocks: 0, reward: 0n, last: 0 };
    c.blocks++;
    c.reward += b.reward;
    c.last = b.number;
    counts.set(b.miner, c);
  }
  return {
    window: recent.length,
    rows: [...counts.entries()].map(([miner, c]) => ({ miner, ...c, share: recent.length ? c.blocks / recent.length : 0 })).sort((a, b) => b.blocks - a.blocks),
  };
}

export async function getBlock(id: string) {
  await ensureIndex();
  const s = indexState();
  let block: BlockRow | undefined;
  if (/^\d+$/.test(id)) block = s.blocks[Number(id)];
  else if (/^0x[0-9a-f]{64}$/i.test(id)) block = s.blocks.find((b) => b.hash === id.toLowerCase());
  if (!block) return null;
  return { block, head: s.blocks.length - 1, txs: s.txs.filter((t) => t.block === block!.number), extra: await blockExtra(block.number) };
}

async function blockExtra(n: number) {
  const url = devnetRpcUrl();
  if (!url) return null;
  try {
    const raw = await rpcCall<Record<string, unknown> | null>(url, 'eth_getBlockByNumber', ['0x' + n.toString(16), false]);
    return raw ? { nonce: String(raw.nonce ?? ''), extraData: String(raw.extraData ?? '0x'), stateRoot: String(raw.stateRoot ?? ''), totalDifficulty: hexToBigInt(raw.totalDifficulty) } : null;
  } catch {
    return null;
  }
}

export async function getTx(hash: string) {
  await ensureIndex();
  const s = indexState();
  const row = s.txByHash.get(hash.toLowerCase());
  const url = devnetRpcUrl();
  let raw: Record<string, unknown> | null = null;
  if (url) {
    try {
      raw = await rpcCall<Record<string, unknown> | null>(url, 'eth_getTransactionByHash', [hash]);
    } catch {
      raw = null;
    }
  }
  if (!row && !raw) return null;
  const head = s.blocks.length - 1;
  return {
    row: row ?? null,
    pending: !row && !!raw && raw.blockNumber == null,
    head,
    publicKey: typeof raw?.publicKey === 'string' ? raw.publicKey : null,
    signature: typeof raw?.signature === 'string' ? raw.signature : null,
    input: typeof raw?.input === 'string' ? raw.input : '0x',
    maxFeePerGas: hexToBigInt(raw?.maxFeePerGas),
    maxPriorityFeePerGas: hexToBigInt(raw?.maxPriorityFeePerGas),
    baseFee: row ? (s.blocks[row.block]?.baseFee ?? null) : null,
    raw: raw
      ? { from: String(raw.from ?? ''), to: typeof raw.to === 'string' ? raw.to : null, value: hexToBigInt(raw.value) ?? 0n, nonce: hexToNumber(raw.nonce) ?? 0, gas: hexToBigInt(raw.gas) ?? 0n, type: String(raw.type ?? '') }
      : null,
  };
}

// KeyRegistry.authKey[address] lives at keccak256(pad32(address) ++ pad32(0)).
function authKeySlot(address: string) {
  const buf = new Uint8Array(64);
  const a = address.slice(2);
  for (let i = 0; i < 20; i++) buf[12 + i] = parseInt(a.slice(i * 2, i * 2 + 2), 16);
  return '0x' + Buffer.from(keccak_256(buf)).toString('hex');
}

export type KeyStatus = 'original' | 'rotated' | 'frozen';

export async function getAddress(address: string, tab: string, p: number) {
  await ensureIndex();
  const addr = address.toLowerCase();
  const url = devnetRpcUrl();
  let balance = 0n, nonce = 0, codeBytes = 0, keyStatus: KeyStatus = 'original', authKey: string | null = null, rotations = 0;
  if (url) {
    const [bal, n, code, auth] = await rpcBatch(url, [
      { method: 'eth_getBalance', params: [addr, 'latest'] },
      { method: 'eth_getTransactionCount', params: [addr, 'latest'] },
      { method: 'eth_getCode', params: [addr, 'latest'] },
      { method: 'eth_getStorageAt', params: [KEY_REGISTRY, authKeySlot(addr), 'latest'] },
    ]);
    balance = hexToBigInt(bal) ?? 0n;
    nonce = hexToNumber(n) ?? 0;
    codeBytes = typeof code === 'string' ? Math.max(0, (code.length - 2) / 2) : 0;
    const a = typeof auth === 'string' ? auth.toLowerCase() : '0x0';
    if (/^0x0*$/.test(a)) keyStatus = 'original';
    else if (/^0x(f){64}$/.test(a)) keyStatus = 'frozen';
    else {
      keyStatus = 'rotated';
      authKey = a;
    }
    rotations = txsOf(addr).filter((t) => t.from === addr && t.to === KEY_REGISTRY && t.method === 'Rotate key' && t.status === 'success').length;
  }
  const txs = txsOf(addr);
  const mined = blocksMinedBy(addr);
  const label =
    addr === KEY_REGISTRY ? 'KeyRegistry (system contract)'
    : addr === MLDSA_PRECOMPILE ? 'ML-DSA-65 verify (precompile)'
    : addr === DEVNET_MINER ? 'Devnet miner & faucet'
    : null;
  const firstSeen = txs.length ? txs[txs.length - 1]! : null;
  return {
    address: addr,
    label,
    balance,
    nonce,
    codeBytes,
    keyStatus,
    authKey,
    rotations,
    txCount: txs.length,
    minedCount: mined.length,
    firstSeen,
    lastSeen: txs[0] ?? null,
    txPage: tab === 'mined' ? null : page(txs, p),
    minedPage: tab === 'mined' ? page(mined, p) : null,
  };
}

export async function resolveHash(hash: string): Promise<'tx' | 'block' | null> {
  await ensureIndex();
  const s = indexState();
  const h = hash.toLowerCase();
  if (s.txByHash.has(h)) return 'tx';
  if (s.blocks.some((b) => b.hash === h)) return 'block';
  const t = await getTx(h);
  return t ? 'tx' : null;
}
