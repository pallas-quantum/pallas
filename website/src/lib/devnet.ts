// Server-side access to the public devnet node, shared by the RPC proxy and the faucet.
import { devnetRpcUrl } from './config';

export class DevnetUnavailable extends Error {}

let id = 0;
export async function devnetRpc<T = unknown>(method: string, params: unknown[] = []): Promise<T> {
  const url = devnetRpcUrl();
  if (!url) throw new DevnetUnavailable('devnet RPC not configured');
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new DevnetUnavailable('devnet node not reachable');
  }
  const body = await res.json();
  if (body.error) throw new Error(body.error.message);
  return body.result as T;
}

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
