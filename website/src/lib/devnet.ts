// Server-side access to the public networks this site runs (devnet and testnet),
// shared by the public RPC proxies, the faucets and the explorer.

import { networkConfig, type NetworkKey } from './config';

export type PublicNet = Extract<NetworkKey, 'devnet' | 'testnet'>;
export const PUBLIC_NETS: readonly PublicNet[] = ['devnet', 'testnet'];
export const isPublicNet = (v: unknown): v is PublicNet => v === 'devnet' || v === 'testnet';

export class DevnetUnavailable extends Error {}

let id = 0;
async function post(net: PublicNet, body: unknown, timeoutMs = 8000): Promise<unknown> {
  const url = networkConfig(net).rpcUrl;
  if (!url) throw new DevnetUnavailable(`${net} RPC not configured`);
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new DevnetUnavailable(`${net} node not reachable`);
  }
  return res.json();
}

export async function netRpc<T = unknown>(net: PublicNet, method: string, params: unknown[] = []): Promise<T> {
  const body = (await post(net, { jsonrpc: '2.0', id: ++id, method, params })) as { result?: T; error?: { message: string } };
  if (body.error) throw new Error(body.error.message);
  return body.result as T;
}

// Forwards already-validated JSON-RPC requests unchanged and returns the node's reply.
export function netRpcRaw(net: PublicNet, payload: unknown): Promise<unknown> {
  return post(net, payload, 15000);
}

export const devnetRpc = <T = unknown>(method: string, params: unknown[] = []) => netRpc<T>('devnet', method, params);

// Fixed-window limiter in process memory; enough for a single website container.
const hits = new Map<string, number[]>();
// With record=false it only checks, so a caller can count an attempt after it succeeds.
export function rateLimited(key: string, max: number, windowMs: number, record = true): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  if (record) recent.push(now);
  hits.set(key, recent);
  if (hits.size > 50_000) hits.clear();
  return false;
}

export function clientIp(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';
}
