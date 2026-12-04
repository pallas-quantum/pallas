// Strict RLP codec (Ethereum Yellow Paper, Appendix B).
//
// The decoder rejects every non-canonical encoding (single byte < 0x80 wrapped
// in a string header, long-form length used for short payloads, length with
// leading zeros, trailing bytes). Without this, one transaction could have
// several byte encodings and therefore several hashes.

import { concatBytes, uintToBytes } from './bytes.mjs';

export class RlpError extends Error {}

// Payloads above 2^32-1 bytes are far beyond any block/tx limit; refusing them
// keeps length arithmetic inside safe JS integers.
const MAX_LENGTH_OF_LENGTH = 4;

export function encode(item) {
  if (item instanceof Uint8Array) {
    if (item.length === 1 && item[0] < 0x80) return item.slice();
    return concatBytes(encodeHeader(item.length, 0x80), item);
  }
  if (Array.isArray(item)) {
    const body = concatBytes(...item.map(encode));
    return concatBytes(encodeHeader(body.length, 0xc0), body);
  }
  throw new RlpError('RLP can only encode Uint8Array or arrays');
}

function encodeHeader(length, offset) {
  if (length < 56) return Uint8Array.of(offset + length);
  const lengthBytes = uintToBytes(length);
  return concatBytes(Uint8Array.of(offset + 55 + lengthBytes.length), lengthBytes);
}

export function decode(bytes) {
  if (!(bytes instanceof Uint8Array)) throw new RlpError('input must be Uint8Array');
  const [item, end] = decodeAt(bytes, 0);
  if (end !== bytes.length) throw new RlpError('trailing bytes after RLP item');
  return item;
}

// `bytes` may be a subarray bounded to the enclosing list, so reading past
// bytes.length means an item overruns its parent.
function decodeAt(bytes, pos) {
  if (pos >= bytes.length) throw new RlpError('unexpected end of input');
  const prefix = bytes[pos];

  if (prefix < 0x80) return [bytes.slice(pos, pos + 1), pos + 1];

  if (prefix <= 0xb7) {
    const length = prefix - 0x80;
    const start = pos + 1;
    const end = checkedEnd(bytes, start, length);
    if (length === 1 && bytes[start] < 0x80) throw new RlpError('non-canonical: single byte below 0x80 must not be prefixed');
    return [bytes.slice(start, end), end];
  }

  if (prefix <= 0xbf) {
    const [length, start] = readLongLength(bytes, pos + 1, prefix - 0xb7);
    const end = checkedEnd(bytes, start, length);
    return [bytes.slice(start, end), end];
  }

  if (prefix <= 0xf7) {
    const start = pos + 1;
    const end = checkedEnd(bytes, start, prefix - 0xc0);
    return [decodeListBody(bytes, start, end), end];
  }

  const [length, start] = readLongLength(bytes, pos + 1, prefix - 0xf7);
  const end = checkedEnd(bytes, start, length);
  return [decodeListBody(bytes, start, end), end];
}

function readLongLength(bytes, pos, lengthOfLength) {
  if (lengthOfLength > MAX_LENGTH_OF_LENGTH) throw new RlpError('length field too large');
  const end = checkedEnd(bytes, pos, lengthOfLength);
  if (bytes[pos] === 0) throw new RlpError('non-canonical: length has leading zero');
  let length = 0;
  for (let i = pos; i < end; i++) length = length * 256 + bytes[i];
  if (length < 56) throw new RlpError('non-canonical: long form used for short payload');
  return [length, end];
}

function checkedEnd(bytes, start, length) {
  const end = start + length;
  if (end > bytes.length) throw new RlpError('item length exceeds available input');
  return end;
}

function decodeListBody(bytes, start, end) {
  const bounded = bytes.subarray(0, end);
  const items = [];
  let pos = start;
  while (pos < end) {
    const [item, next] = decodeAt(bounded, pos);
    items.push(item);
    pos = next;
  }
  return items;
}
