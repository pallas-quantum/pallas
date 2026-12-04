// Aetherion PQ transaction (EIP-2718 type 0x50): encoding, signing, decoding
// and stateless verification. Spec: docs/specs/pq-transactions.md §5–§7.
//
// Stateful checks (nonce, balance, KeyRegistry lookup, EIP-3607 "sender has
// code") belong to the node. verifyTx takes the registry value as an input so
// the binding rule can be tested here without a state database.

import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import * as rlp from './rlp.mjs';
import { bytesToUint, concatBytes, equalBytes, uintToBytes, utf8 } from './bytes.mjs';
import {
  ADDRESS_SIZE,
  PUBLIC_KEY_SIZE,
  SCHEME_ML_DSA_65,
  SIGNATURE_SIZE,
  addressFromPublicKey,
  authKeyHash,
} from './keys.mjs';

export const TX_TYPE = 0x50;
export const SIG_CONTEXT = utf8('AETHERION-TX-v1');

const UNSIGNED_FIELD_COUNT = 12;
const SIGNED_FIELD_COUNT = 13;
const STORAGE_KEY_SIZE = 32;
const MAX_NONCE = 2n ** 64n - 2n; // EIP-2681
const ZERO_AUTH_KEY = new Uint8Array(32);

export class TxError extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.code = code;
  }
}

function unsignedFields(tx) {
  return [
    uintToBytes(tx.chainId),
    uintToBytes(tx.nonce),
    uintToBytes(tx.maxPriorityFeePerGas),
    uintToBytes(tx.maxFeePerGas),
    uintToBytes(tx.gasLimit),
    tx.to ?? new Uint8Array(0),
    uintToBytes(tx.value),
    tx.data,
    tx.accessList.map((entry) => [entry.address, entry.storageKeys]),
    tx.from,
    uintToBytes(tx.scheme),
    tx.publicKey,
  ];
}

// The exact byte string passed to ML-DSA.Sign as message M (with ctx = SIG_CONTEXT).
// Signing the full encoding (not a hash of it) means signature security does
// not additionally depend on keccak256 collision resistance.
export function signingMessage(tx) {
  return concatBytes(Uint8Array.of(TX_TYPE), rlp.encode(unsignedFields(tx)));
}

export function encodeTx(tx) {
  if (!tx.signature) throw new TxError('ERR_UNSIGNED', 'transaction has no signature');
  return concatBytes(Uint8Array.of(TX_TYPE), rlp.encode([...unsignedFields(tx), tx.signature]));
}

export function txHash(encodedTx) {
  return keccak_256(encodedTx);
}

// Fills in from/scheme/publicKey (from defaults to the key's own address, which
// is only valid for accounts that have never rotated) and signs.
// `deterministic: true` sets rnd = 0 (FIPS 204 deterministic variant); it exists
// for reproducible test vectors. Wallets should use the default hedged mode.
export function signTx(tx, keyPair, { deterministic = false } = {}) {
  const full = {
    ...tx,
    scheme: SCHEME_ML_DSA_65,
    publicKey: keyPair.publicKey,
    from: tx.from ?? addressFromPublicKey(keyPair.publicKey),
  };
  assertWellFormed(full);
  const opts = { context: SIG_CONTEXT, ...(deterministic ? { extraEntropy: false } : {}) };
  return { ...full, signature: ml_dsa65.sign(signingMessage(full), keyPair.secretKey, opts) };
}

export function decodeTx(encoded) {
  if (!(encoded instanceof Uint8Array) || encoded.length === 0) throw new TxError('ERR_DECODE', 'empty input');
  if (encoded[0] !== TX_TYPE) throw new TxError('ERR_TX_TYPE', `expected type 0x50, got 0x${encoded[0].toString(16)}`);

  let fields;
  try {
    fields = rlp.decode(encoded.subarray(1));
  } catch (err) {
    throw new TxError('ERR_DECODE', err.message);
  }
  if (!Array.isArray(fields) || fields.length !== SIGNED_FIELD_COUNT) {
    throw new TxError('ERR_DECODE', `expected list of ${SIGNED_FIELD_COUNT} fields`);
  }

  const [chainId, nonce, tip, feeCap, gasLimit, to, value, data, accessList, from, scheme, publicKey, signature] = fields;
  const tx = {
    chainId: uint(chainId, 32, 'chainId'),
    nonce: uint(nonce, 8, 'nonce'),
    maxPriorityFeePerGas: uint(tip, 32, 'maxPriorityFeePerGas'),
    maxFeePerGas: uint(feeCap, 32, 'maxFeePerGas'),
    gasLimit: uint(gasLimit, 8, 'gasLimit'),
    to: bytesField(to, 'to').length === 0 ? null : to,
    value: uint(value, 32, 'value'),
    data: bytesField(data, 'data'),
    accessList: decodeAccessList(accessList),
    from: bytesField(from, 'from'),
    scheme: Number(uint(scheme, 1, 'scheme')),
    publicKey: bytesField(publicKey, 'publicKey'),
    signature: bytesField(signature, 'signature'),
  };
  assertWellFormed(tx);
  if (tx.signature.length !== SIGNATURE_SIZE) throw new TxError('ERR_SIGNATURE_SIZE', 'signature must be 3309 bytes');
  // Re-encoding must reproduce the input byte-for-byte; this is the final
  // guard against any encoding malleability the field checks missed.
  if (!equalBytes(encodeTx(tx), encoded)) throw new TxError('ERR_DECODE', 'non-canonical encoding');
  return tx;
}

// Stateless validity + authentication. `registeredAuthKeyHash` is the
// KeyRegistry slot for tx.from (32 zero bytes / undefined = never rotated).
export function verifyTx(tx, { chainId, registeredAuthKeyHash } = {}) {
  if (chainId === undefined) throw new TxError('ERR_CONFIG', 'expected chainId is required');
  assertWellFormed(tx);
  if (tx.chainId !== BigInt(chainId)) throw new TxError('ERR_CHAIN_ID', `tx chainId ${tx.chainId} != ${chainId}`);
  if (!tx.signature || tx.signature.length !== SIGNATURE_SIZE) {
    throw new TxError('ERR_SIGNATURE_SIZE', 'signature must be 3309 bytes');
  }

  const keyHash = authKeyHash(tx.scheme, tx.publicKey);
  const registered = registeredAuthKeyHash ?? ZERO_AUTH_KEY;
  if (equalBytes(registered, ZERO_AUTH_KEY)) {
    if (!equalBytes(keyHash.slice(32 - ADDRESS_SIZE), tx.from)) {
      throw new TxError('ERR_SENDER_BINDING', 'public key does not derive the sender address');
    }
  } else if (!equalBytes(keyHash, registered)) {
    throw new TxError('ERR_SENDER_BINDING', 'public key does not match the registered auth key');
  }

  let valid = false;
  try {
    valid = ml_dsa65.verify(tx.signature, signingMessage(tx), tx.publicKey, { context: SIG_CONTEXT });
  } catch {
    valid = false;
  }
  if (!valid) throw new TxError('ERR_SIGNATURE', 'ML-DSA-65 signature verification failed');
  return true;
}

function assertWellFormed(tx) {
  if (tx.nonce > MAX_NONCE) throw new TxError('ERR_NONCE', 'nonce exceeds 2^64-2');
  if (tx.maxPriorityFeePerGas > tx.maxFeePerGas) {
    throw new TxError('ERR_FEE', 'maxPriorityFeePerGas exceeds maxFeePerGas');
  }
  if (tx.to !== null && tx.to !== undefined && tx.to.length !== ADDRESS_SIZE) {
    throw new TxError('ERR_ADDRESS', '`to` must be empty or 20 bytes');
  }
  if (!(tx.from instanceof Uint8Array) || tx.from.length !== ADDRESS_SIZE) {
    throw new TxError('ERR_ADDRESS', '`from` must be 20 bytes');
  }
  if (tx.scheme !== SCHEME_ML_DSA_65) throw new TxError('ERR_SCHEME', `unsupported signature scheme ${tx.scheme}`);
  if (!(tx.publicKey instanceof Uint8Array) || tx.publicKey.length !== PUBLIC_KEY_SIZE) {
    throw new TxError('ERR_PUBLIC_KEY', 'ML-DSA-65 public key must be 1952 bytes');
  }
  for (const entry of tx.accessList) {
    if (entry.address.length !== ADDRESS_SIZE) throw new TxError('ERR_ACCESS_LIST', 'access list address must be 20 bytes');
    for (const key of entry.storageKeys) {
      if (key.length !== STORAGE_KEY_SIZE) throw new TxError('ERR_ACCESS_LIST', 'storage key must be 32 bytes');
    }
  }
}

function uint(field, maxBytes, name) {
  try {
    return bytesToUint(bytesField(field, name), maxBytes);
  } catch (err) {
    if (err instanceof TxError) throw err;
    throw new TxError('ERR_DECODE', `${name}: ${err.message}`);
  }
}

function bytesField(field, name) {
  if (!(field instanceof Uint8Array)) throw new TxError('ERR_DECODE', `${name} must be a byte string`);
  return field;
}

function decodeAccessList(field) {
  if (!Array.isArray(field)) throw new TxError('ERR_DECODE', 'accessList must be a list');
  return field.map((entry) => {
    if (!Array.isArray(entry) || entry.length !== 2 || !Array.isArray(entry[1])) {
      throw new TxError('ERR_DECODE', 'access list entry must be [address, [storageKeys]]');
    }
    return {
      address: bytesField(entry[0], 'accessList.address'),
      storageKeys: entry[1].map((k) => bytesField(k, 'accessList.storageKey')),
    };
  });
}
