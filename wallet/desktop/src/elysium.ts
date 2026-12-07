// Elysium (Kinetiq's L2, chain 99901) account for holding and sending $PAL.
// Elysium is a standard EVM chain, so this account uses a secp256k1 (ECDSA) key and
// EIP-1559 transactions. That key is NOT post-quantum. It is derived from the same
// recovery seed as the Pallas key, under its own HKDF domain, so one seed restores both.

import { secp256k1 } from '@noble/curves/secp256k1.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { concat, fromHex, toHex } from '../../../website/src/lib/pqtx';

export const ELYSIUM = {
  name: 'Elysium',
  chainId: 99901n,
  rpc: 'https://rpc.elysium.kinetiq.xyz',
  explorer: 'https://elysium.kinetiq.xyz/explorer',
  gasSymbol: 'HYPE',
};
// $PAL on Elysium, launched on Montra. Same address as PAL_TOKEN in website/src/lib/site.ts.
export const PAL_TOKEN = { address: '0xac0f97f99169a5c3bf332d304f173bd3202dfb20', symbol: 'PAL', decimals: 18 };

const DOMAIN = new TextEncoder().encode('PALLAS-ELYSIUM-SECP256K1-v1');

export type EcAccount = { secretKey: Uint8Array; address: string };

export function ecAccountFromSeed(masterSeed: Uint8Array, index = 0): EcAccount {
  for (let attempt = 0; attempt < 256; attempt++) {
    const info = Uint8Array.of(index >>> 24, index >>> 16, index >>> 8, index, attempt);
    const sk = hkdf(sha256, masterSeed, DOMAIN, info, 32);
    if (secp256k1.utils.isValidSecretKey(sk)) return { secretKey: sk, address: ecAddress(sk) };
  }
  throw new Error('Could not derive an Elysium key.');
}

export function ecAddress(secretKey: Uint8Array): string {
  const pub = secp256k1.getPublicKey(secretKey, false);
  return checksum(toHex(keccak_256(pub.slice(1)).slice(12)));
}

// EIP-55 mixed-case checksum.
export function checksum(hex40: string): string {
  const lower = hex40.toLowerCase().replace(/^0x/, '');
  const h = toHex(keccak_256(new TextEncoder().encode(lower)));
  return '0x' + [...lower].map((c, i) => (parseInt(h[i] ?? '0', 16) >= 8 ? c.toUpperCase() : c)).join('');
}

// A mixed-case address must carry a valid checksum; all-lower or all-upper is accepted as is.
export function isValidAddress(a: string): boolean {
  if (!/^0x[0-9a-fA-F]{40}$/.test(a)) return false;
  const body = a.slice(2);
  if (body === body.toLowerCase() || body === body.toUpperCase()) return true;
  return checksum(body) === a;
}

// ---------- encoding ----------

function uintBytes(value: bigint): Uint8Array {
  if (value === 0n) return new Uint8Array(0);
  const hex = value.toString(16);
  return fromHex(hex.length % 2 ? '0' + hex : hex);
}

type RlpItem = Uint8Array | RlpItem[];
function rlp(item: RlpItem): Uint8Array {
  const header = (length: number, offset: number) => {
    if (length < 56) return Uint8Array.of(offset + length);
    const lengthBytes = uintBytes(BigInt(length));
    return concat(Uint8Array.of(offset + 55 + lengthBytes.length), lengthBytes);
  };
  if (item instanceof Uint8Array) {
    if (item.length === 1 && (item[0] ?? 0) < 0x80) return item;
    return concat(header(item.length, 0x80), item);
  }
  const body = concat(...item.map(rlp));
  return concat(header(body.length, 0xc0), body);
}

const word = (v: bigint) => v.toString(16).padStart(64, '0');

// ERC-20 transfer(address,uint256)
export function erc20Transfer(to: string, amount: bigint): Uint8Array {
  return fromHex('a9059cbb' + to.slice(2).toLowerCase().padStart(64, '0') + word(amount));
}
// ERC-20 balanceOf(address)
export const erc20BalanceOf = (owner: string) => '0x70a08231' + owner.slice(2).toLowerCase().padStart(64, '0');

export type Eip1559Tx = {
  chainId: bigint;
  nonce: bigint;
  maxPriorityFeePerGas: bigint;
  maxFeePerGas: bigint;
  gasLimit: bigint;
  to: string;
  value: bigint;
  data: Uint8Array;
};

const fields = (tx: Eip1559Tx): RlpItem[] => [
  uintBytes(tx.chainId),
  uintBytes(tx.nonce),
  uintBytes(tx.maxPriorityFeePerGas),
  uintBytes(tx.maxFeePerGas),
  uintBytes(tx.gasLimit),
  fromHex(tx.to.slice(2).toLowerCase()),
  uintBytes(tx.value),
  tx.data,
  [], // access list
];

/** Signs an EIP-1559 (type 2) transaction and returns the raw bytes and hash. */
export function signEip1559(tx: Eip1559Tx, secretKey: Uint8Array): { raw: string; hash: string } {
  const digest = keccak_256(concat(Uint8Array.of(2), rlp(fields(tx))));
  // 'recovered' = recovery byte followed by r and s.
  const sig = secp256k1.sign(digest, secretKey, { prehash: false, format: 'recovered' });
  const recovery = sig[0] ?? 0;
  const r = sig.slice(1, 33), s = sig.slice(33, 65);
  const strip = (b: Uint8Array) => { let i = 0; while (i < b.length && b[i] === 0) i++; return b.slice(i); };
  const raw = concat(Uint8Array.of(2), rlp([...fields(tx), uintBytes(BigInt(recovery)), strip(r), strip(s)]));
  return { raw: '0x' + toHex(raw), hash: '0x' + toHex(keccak_256(raw)) };
}

/** Recovers the sender of a raw type-2 transaction (used by the tests). */
export function recoverSender(tx: Eip1559Tx, raw: string): string {
  const digest = keccak_256(concat(Uint8Array.of(2), rlp(fields(tx))));
  const bytes = fromHex(raw.slice(2));
  // r and s are the last two RLP strings; re-sign check is simpler: decode tail.
  const tail = decodeTail(bytes.slice(1));
  const sig = concat(Uint8Array.of(tail.v), tail.r, tail.s);
  const pub = secp256k1.Signature.fromBytes(sig, 'recovered').recoverPublicKey(digest).toBytes(false);
  return checksum(toHex(keccak_256(pub.slice(1)).slice(12)));
}

// Minimal RLP list decoder for the last three items (v, r, s) of a signed tx.
function decodeTail(b: Uint8Array): { v: number; r: Uint8Array; s: Uint8Array } {
  const items: Uint8Array[] = [];
  let i = 0;
  const p0 = b[0] ?? 0;
  i = p0 <= 0xf7 ? 1 : 1 + (p0 - 0xf7);
  while (i < b.length) {
    const p = b[i] ?? 0;
    if (p < 0x80) { items.push(b.slice(i, i + 1)); i += 1; }
    else if (p <= 0xb7) { const n = p - 0x80; items.push(b.slice(i + 1, i + 1 + n)); i += 1 + n; }
    else if (p <= 0xbf) { const ll = p - 0xb7; const n = parseInt(toHex(b.slice(i + 1, i + 1 + ll)), 16); items.push(b.slice(i + 1 + ll, i + 1 + ll + n)); i += 1 + ll + n; }
    else if (p <= 0xf7) { items.push(new Uint8Array(0)); i += 1 + (p - 0xc0); }
    else { const ll = p - 0xf7; const n = parseInt(toHex(b.slice(i + 1, i + 1 + ll)), 16); items.push(new Uint8Array(0)); i += 1 + ll + n; }
  }
  const pad = (x: Uint8Array) => concat(new Uint8Array(32 - x.length), x);
  const v = items[items.length - 3] ?? new Uint8Array(0);
  return { v: v.length ? v[0] ?? 0 : 0, r: pad(items[items.length - 2] ?? new Uint8Array(0)), s: pad(items[items.length - 1] ?? new Uint8Array(0)) };
}
