// Public JSON-RPC endpoint for a Pallas network (https://<net>.pallas.re/rpc and
// /api/<net>/rpc). It passes the standard read namespaces wallets, dApps and
// tooling use, plus eth_sendRawTransaction, and nothing that touches node
// accounts, admin, debug or mining control. Ethereum wallets can add the network
// and read balances with it; only ML-DSA-65 type-0x50 transactions are accepted
// by the chain, so sending needs a Pallas wallet or the SDK.

import { NextResponse } from 'next/server';
import { clientIp, DevnetUnavailable, netRpcRaw, rateLimited, type PublicNet } from './devnet';

export const PUBLIC_METHODS = new Set([
  'eth_chainId', 'eth_blockNumber', 'eth_syncing', 'eth_mining', 'eth_hashrate', 'eth_gasPrice', 'eth_maxPriorityFeePerGas', 'eth_feeHistory',
  'eth_getBalance', 'eth_getTransactionCount', 'eth_getCode', 'eth_getStorageAt', 'eth_getProof', 'eth_call', 'eth_estimateGas',
  'eth_getBlockByNumber', 'eth_getBlockByHash', 'eth_getBlockTransactionCountByNumber', 'eth_getBlockTransactionCountByHash',
  'eth_getTransactionByHash', 'eth_getTransactionByBlockNumberAndIndex', 'eth_getTransactionByBlockHashAndIndex', 'eth_getTransactionReceipt',
  'eth_getUncleCountByBlockNumber', 'eth_getUncleCountByBlockHash', 'eth_getLogs', 'eth_sendRawTransaction',
  'net_version', 'net_listening', 'net_peerCount', 'web3_clientVersion', 'web3_sha3', 'txpool_status',
]);

const MAX_BODY = 256 * 1024;
const MAX_BATCH = 20;
const MAX_LOG_RANGE = 5000n;
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
  'access-control-max-age': '86400',
};

type Call = { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: unknown };
const err = (id: unknown, code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: CORS });

// eth_getLogs over a bounded block range only; 'latest'-relative ranges are allowed.
function logsTooWide(params: unknown): boolean {
  const f = Array.isArray(params) ? (params[0] as Record<string, unknown> | undefined) : undefined;
  if (!f || typeof f !== 'object' || f.blockHash) return false;
  const from = typeof f.fromBlock === 'string' && f.fromBlock.startsWith('0x') ? BigInt(f.fromBlock) : null;
  const to = typeof f.toBlock === 'string' && f.toBlock.startsWith('0x') ? BigInt(f.toBlock) : null;
  if (from === null) return false;
  if (to === null) return false;
  return to - from > MAX_LOG_RANGE;
}

function check(call: Call): object | null {
  if (!call || typeof call !== 'object' || typeof call.method !== 'string') return err(call?.id, -32600, 'Invalid request');
  if (!PUBLIC_METHODS.has(call.method)) return err(call.id, -32601, `Method ${call.method} is not available on the public RPC`);
  if (call.params !== undefined && !Array.isArray(call.params)) return err(call.id, -32602, 'params must be an array');
  if (call.method === 'eth_getLogs' && logsTooWide(call.params)) return err(call.id, -32005, `eth_getLogs is limited to ${MAX_LOG_RANGE} blocks per request`);
  return null;
}

export function publicRpcHandlers(net: PublicNet) {
  const name = net === 'testnet' ? 'testnet' : 'devnet';
  async function POST(req: Request) {
    if (rateLimited(`rpc:${net}:${clientIp(req)}`, 600, 60_000)) return json(err(null, -32005, 'Too many requests; the public RPC allows 600 per minute'), 429);
    const text = await req.text();
    if (text.length > MAX_BODY) return json(err(null, -32600, 'Request too large'), 413);
    let body: Call | Call[];
    try {
      body = JSON.parse(text);
    } catch {
      return json(err(null, -32700, 'Parse error'), 400);
    }
    const batch = Array.isArray(body);
    const calls = batch ? (body as Call[]) : [body as Call];
    if (calls.length === 0 || calls.length > MAX_BATCH) return json(err(null, -32600, `A batch holds 1 to ${MAX_BATCH} requests`), 400);

    const rejected = new Map<number, object>();
    const forward: { i: number; call: object }[] = [];
    calls.forEach((c, i) => {
      const bad = check(c);
      if (bad) rejected.set(i, bad);
      else forward.push({ i, call: { jsonrpc: '2.0', id: i, method: c.method, params: c.params ?? [] } });
    });

    const replies: object[] = calls.map((c, i) => rejected.get(i) ?? err(c.id, -32603, 'No reply'));
    if (forward.length) {
      try {
        const res = (await netRpcRaw(net, forward.map((f) => f.call))) as { id: number; result?: unknown; error?: unknown }[];
        for (const r of Array.isArray(res) ? res : []) {
          const original = calls[r.id];
          if (!original) continue;
          replies[r.id] = r.error !== undefined ? { jsonrpc: '2.0', id: original.id ?? null, error: r.error } : { jsonrpc: '2.0', id: original.id ?? null, result: r.result ?? null };
        }
      } catch (e) {
        const message = e instanceof DevnetUnavailable ? `The Pallas ${name} node is not reachable right now` : 'Upstream error';
        for (const f of forward) replies[f.i] = err(calls[f.i]!.id, -32000, message);
        if (!batch) return json(replies[0], 503);
      }
    }
    return json(batch ? replies : replies[0]);
  }
  function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: CORS });
  }
  function GET() {
    return json({ network: `Pallas ${name}`, usage: 'POST JSON-RPC 2.0 requests to this URL', methods: [...PUBLIC_METHODS].sort() });
  }
  return { POST, OPTIONS, GET };
}
