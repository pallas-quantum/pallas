// Minimal JSON-RPC 2.0 client over fetch.
// Plain JSON-RPC is used instead of ethers.js because ethers cannot parse
// Aetherion's type-0x50 transactions; the node returns them as JSON objects,
// which this client passes through untouched.

const DEFAULT_TIMEOUT_MS = 6000;

export class RpcError extends Error {
  readonly code: number | undefined;
  constructor(message: string, code?: number) {
    super(message);
    this.name = 'RpcError';
    this.code = code;
  }
}

type RpcCall = { method: string; params?: unknown[] };
type RpcResponse = { id: number; result?: unknown; error?: { code: number; message: string } };

async function post(url: string, body: unknown, timeoutMs: number): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
      cache: 'no-store',
    });
  } catch (err) {
    const reason = err instanceof Error && err.name === 'TimeoutError' ? `timed out after ${timeoutMs} ms` : 'connection failed';
    throw new RpcError(`RPC endpoint unreachable (${reason})`);
  }
  if (!response.ok) throw new RpcError(`RPC endpoint returned HTTP ${response.status}`);
  try {
    return await response.json();
  } catch {
    throw new RpcError('RPC endpoint returned a non-JSON response');
  }
}

function unwrap(item: RpcResponse | undefined, method: string): unknown {
  if (!item) throw new RpcError(`missing response for ${method}`);
  if (item.error) throw new RpcError(`${method}: ${item.error.message}`, item.error.code);
  return item.result;
}

export async function rpcCall<T>(url: string, method: string, params: unknown[] = [], timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T> {
  const body = await post(url, { jsonrpc: '2.0', id: 1, method, params }, timeoutMs);
  return unwrap(body as RpcResponse, method) as T;
}

// Sends a JSON-RPC batch; results are returned in call order.
export async function rpcBatch(url: string, calls: RpcCall[], timeoutMs = DEFAULT_TIMEOUT_MS): Promise<unknown[]> {
  if (calls.length === 0) return [];
  const payload = calls.map((call, id) => ({ jsonrpc: '2.0', id, method: call.method, params: call.params ?? [] }));
  const body = await post(url, payload, timeoutMs);
  if (!Array.isArray(body)) throw new RpcError('RPC endpoint does not support batch requests');
  const byId = new Map((body as RpcResponse[]).map((item) => [item.id, item]));
  return calls.map((call, id) => unwrap(byId.get(id), call.method));
}
