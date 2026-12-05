import { NextResponse } from 'next/server';
import { clientIp, DevnetUnavailable, devnetRpc, rateLimited } from '@/lib/devnet';

export const dynamic = 'force-dynamic';

// JSON-RPC proxy for the devnet wallet. Only the read calls the wallet needs and
// eth_sendRawTransaction pass; no batches, no admin or debug namespaces.
const ALLOWED = new Set([
  'eth_chainId',
  'eth_blockNumber',
  'eth_getBlockByNumber',
  'eth_getBalance',
  'eth_getTransactionCount',
  'eth_getTransactionReceipt',
  'eth_getTransactionByHash',
  'eth_sendRawTransaction',
]);
const MAX_BODY = 32 * 1024; // a type-0x50 transfer is about 5.3 KB, about 11 KB as hex

const reply = (id: unknown, payload: object, status = 200) => NextResponse.json({ jsonrpc: '2.0', id: id ?? null, ...payload }, { status });

export async function POST(req: Request) {
  if (rateLimited(`rpc:${clientIp(req)}`, 240, 60_000)) return reply(null, { error: { code: -32005, message: 'Too many requests' } }, 429);
  const text = await req.text();
  if (text.length > MAX_BODY) return reply(null, { error: { code: -32600, message: 'Request too large' } }, 413);
  let call: { id?: unknown; method?: unknown; params?: unknown };
  try {
    call = JSON.parse(text);
  } catch {
    return reply(null, { error: { code: -32700, message: 'Parse error' } }, 400);
  }
  if (Array.isArray(call) || typeof call.method !== 'string' || !ALLOWED.has(call.method)) {
    return reply(call?.id, { error: { code: -32601, message: 'Method not available on the public devnet proxy' } }, 400);
  }
  const params = Array.isArray(call.params) ? call.params : [];
  try {
    return reply(call.id, { result: await devnetRpc(call.method, params) });
  } catch (err) {
    if (err instanceof DevnetUnavailable) return reply(call.id, { error: { code: -32000, message: 'The public devnet is not reachable right now' } }, 503);
    return reply(call.id, { error: { code: -32000, message: (err as Error).message } });
  }
}
