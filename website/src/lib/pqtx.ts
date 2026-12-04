// Browser port of reference/pq-tx (spec: docs/specs/pq-transactions.md).
// Used by the signing playground on the Developers page; the playground
// self-checks against the published pqtx-v1 vector on load.

import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { hkdf } from '@noble/hashes/hkdf.js';

export const TX_TYPE = 0x50;
export const SCHEME_ML_DSA_65 = 0x01;
export const PUBLIC_KEY_SIZE = 1952;
export const SIGNATURE_SIZE = 3309;

const utf8 = (s: string) => new TextEncoder().encode(s);
const SIG_CONTEXT = utf8('AETHERION-TX-v1');
const AUTH_DOMAIN = utf8('AETHERION-AUTHKEY-v1');
const KDF_SALT = utf8('AETHERION-KDF-v1');

export type KeyPair = { publicKey: Uint8Array; secretKey: Uint8Array };
export type UnsignedTx = {
  chainId: bigint;
  nonce: bigint;
  maxPriorityFeePerGas: bigint;
  maxFeePerGas: bigint;
  gasLimit: bigint;
  to: Uint8Array | null;
  value: bigint;
  data: Uint8Array;
  from?: Uint8Array;
};
export type SignedTx = Required<Omit<UnsignedTx, 'from'>> & {
  to: Uint8Array | null;
  from: Uint8Array;
  scheme: number;
  publicKey: Uint8Array;
  signature: Uint8Array;
};

export class TxError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

export const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

export function fromHex(hex: string): Uint8Array {
  const clean = hex.replace(/^0x/, '');
  if (clean.length % 2 !== 0 || /[^0-9a-f]/i.test(clean)) throw new Error('invalid hex');
  return Uint8Array.from(clean.match(/../g) ?? [], (b) => parseInt(b, 16));
}

const equal = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]);

function uintBytes(value: bigint | number): Uint8Array {
  const v = BigInt(value);
  if (v === 0n) return new Uint8Array(0);
  const hex = v.toString(16);
  return fromHex(hex.length % 2 ? '0' + hex : hex);
}

type RlpItem = Uint8Array | RlpItem[];
function rlp(item: RlpItem): Uint8Array {
  const header = (length: number, offset: number) => {
    if (length < 56) return Uint8Array.of(offset + length);
    const lengthBytes = uintBytes(length);
    return concat(Uint8Array.of(offset + 55 + lengthBytes.length), lengthBytes);
  };
  if (item instanceof Uint8Array) {
    if (item.length === 1 && (item[0] ?? 0) < 0x80) return item;
    return concat(header(item.length, 0x80), item);
  }
  const body = concat(...item.map(rlp));
  return concat(header(body.length, 0xc0), body);
}

export function deriveKeySeed(masterSeed: Uint8Array, index: number): Uint8Array {
  const info = concat(utf8('ml-dsa-65/'), Uint8Array.of(index >>> 24, (index >>> 16) & 255, (index >>> 8) & 255, index & 255));
  return hkdf(sha256, masterSeed, KDF_SALT, info, 32);
}

export const keyPairFromSeed = (seed: Uint8Array): KeyPair => ml_dsa65.keygen(seed);
export const authKeyHash = (publicKey: Uint8Array) => keccak_256(concat(AUTH_DOMAIN, Uint8Array.of(SCHEME_ML_DSA_65), publicKey));
export const addressOf = (publicKey: Uint8Array) => authKeyHash(publicKey).slice(12);

function unsignedFields(tx: Omit<SignedTx, 'signature'>): RlpItem[] {
  return [
    uintBytes(tx.chainId), uintBytes(tx.nonce), uintBytes(tx.maxPriorityFeePerGas), uintBytes(tx.maxFeePerGas),
    uintBytes(tx.gasLimit), tx.to ?? new Uint8Array(0), uintBytes(tx.value), tx.data,
    [], tx.from, uintBytes(tx.scheme), tx.publicKey,
  ];
}

export const signingMessage = (tx: Omit<SignedTx, 'signature'>) => concat(Uint8Array.of(TX_TYPE), rlp(unsignedFields(tx)));
export const encodeTx = (tx: SignedTx) => concat(Uint8Array.of(TX_TYPE), rlp([...unsignedFields(tx), tx.signature]));
export const txHash = (tx: SignedTx) => keccak_256(encodeTx(tx));

export function signTx(tx: UnsignedTx, key: KeyPair, deterministic = false): SignedTx {
  const full = {
    ...tx,
    scheme: SCHEME_ML_DSA_65,
    publicKey: key.publicKey,
    from: tx.from ?? addressOf(key.publicKey),
  };
  const opts = deterministic ? { context: SIG_CONTEXT, extraEntropy: false as const } : { context: SIG_CONTEXT };
  return { ...full, signature: ml_dsa65.sign(signingMessage(full), key.secretKey, opts) };
}

export function signWithoutContext(tx: SignedTx, key: KeyPair): Uint8Array {
  return ml_dsa65.sign(signingMessage(tx), key.secretKey);
}

// Stateless node checks for an account that has not rotated its key.
export function verifyTx(tx: SignedTx, expectedChainId: bigint): true {
  if (tx.chainId !== expectedChainId) throw new TxError('ERR_CHAIN_ID', `transaction is for chain ${tx.chainId}, node expects ${expectedChainId}`);
  if (tx.publicKey.length !== PUBLIC_KEY_SIZE) throw new TxError('ERR_PUBLIC_KEY', 'public key must be 1952 bytes');
  if (tx.signature.length !== SIGNATURE_SIZE) throw new TxError('ERR_SIGNATURE_SIZE', 'signature must be 3309 bytes');
  if (!equal(addressOf(tx.publicKey), tx.from)) throw new TxError('ERR_SENDER_BINDING', 'public key does not derive the sender address');
  let valid = false;
  try {
    valid = ml_dsa65.verify(tx.signature, signingMessage(tx), tx.publicKey, { context: SIG_CONTEXT });
  } catch {
    valid = false;
  }
  if (!valid) throw new TxError('ERR_SIGNATURE', 'ML-DSA-65 signature verification failed');
  return true;
}

// Published vector: reference/pq-tx/vectors/pqtx-v1.json, case "transfer-fresh-account".
export const TEST_MASTER_SEED = Uint8Array.from({ length: 64 }, (_, i) => i);
export const VECTOR = {
  address: 'd14bbd51a65c07961a6cc384715293adc1d6d748',
  txHash: '9758c8d64145de82d0012edf297e9dd9cc371033a43c75309921ea7ffdbb05dd',
  tx: (): UnsignedTx => ({
    chainId: 3829100n,
    nonce: 0n,
    maxPriorityFeePerGas: 1_000_000_000n,
    maxFeePerGas: 30_000_000_000n,
    gasLimit: 60_000n,
    to: fromHex('00000000000000000000000000000000000a0e01'),
    value: 10n ** 18n,
    data: new Uint8Array(0),
  }),
};

export function reproducesVector(): boolean {
  const key = keyPairFromSeed(deriveKeySeed(TEST_MASTER_SEED, 0));
  if (toHex(addressOf(key.publicKey)) !== VECTOR.address) return false;
  return toHex(txHash(signTx(VECTOR.tx(), key, true))) === VECTOR.txHash;
}
