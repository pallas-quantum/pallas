// Byte and integer helpers shared by the RLP codec and the transaction codec.

export const utf8 = (s) => new TextEncoder().encode(s);

export function concatBytes(...parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

export function equalBytes(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export function toHex(bytes) {
  return Buffer.from(bytes).toString('hex');
}

export function fromHex(hex) {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(clean)) throw new Error(`invalid hex: ${hex.slice(0, 20)}`);
  return new Uint8Array(Buffer.from(clean, 'hex'));
}

// Minimal big-endian encoding; zero encodes as the empty byte string (RLP convention).
export function uintToBytes(value) {
  if (typeof value !== 'bigint') value = BigInt(value);
  if (value < 0n) throw new RangeError('negative integer');
  if (value === 0n) return new Uint8Array(0);
  let hex = value.toString(16);
  if (hex.length % 2) hex = '0' + hex;
  return fromHex(hex);
}

// Strict inverse of uintToBytes: rejects leading zero bytes and oversize values,
// so every integer has exactly one valid encoding.
export function bytesToUint(bytes, maxBytes) {
  if (bytes.length > maxBytes) throw new RangeError(`integer longer than ${maxBytes} bytes`);
  if (bytes.length > 0 && bytes[0] === 0) throw new RangeError('integer has leading zero byte');
  if (bytes.length === 0) return 0n;
  return BigInt('0x' + toHex(bytes));
}

export function u32be(n) {
  if (!Number.isInteger(n) || n < 0 || n > 0xffffffff) throw new RangeError('u32 out of range');
  return Uint8Array.of(n >>> 24, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff);
}
