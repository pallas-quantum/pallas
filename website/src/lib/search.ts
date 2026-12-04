// Classifies explorer search input. Pure; unit-tested.

export type SearchTarget =
  | { kind: 'block'; id: string }
  | { kind: 'hash'; hash: string } // 32-byte hash: transaction or block hash
  | { kind: 'address'; address: string }
  | { kind: 'invalid'; reason: string };

export function classifySearch(raw: string): SearchTarget {
  const q = raw.trim();
  if (!q) return { kind: 'invalid', reason: 'Enter a block number, transaction hash or address.' };
  if (/^\d+$/.test(q)) {
    if (q.length > 19) return { kind: 'invalid', reason: 'Block number is too large.' };
    return { kind: 'block', id: BigInt(q).toString() };
  }
  const hex = q.toLowerCase().startsWith('0x') ? q.slice(2) : q;
  if (!/^[0-9a-fA-F]+$/.test(hex)) {
    return { kind: 'invalid', reason: 'Hashes and addresses are hexadecimal (0-9, a-f).' };
  }
  if (hex.length === 64) return { kind: 'hash', hash: '0x' + hex.toLowerCase() };
  if (hex.length === 40) return { kind: 'address', address: '0x' + hex.toLowerCase() };
  return {
    kind: 'invalid',
    reason: `A hash has 64 hex characters and an address has 40; this input has ${hex.length}.`,
  };
}
