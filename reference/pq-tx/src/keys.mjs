// Key derivation, authentication-key hashing and address derivation.
// Spec: docs/specs/pq-transactions.md §3 and §4.

import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { concatBytes, u32be, utf8 } from './bytes.mjs';

export const SCHEME_ML_DSA_65 = 0x01;
export const PUBLIC_KEY_SIZE = 1952;
export const SECRET_KEY_SIZE = 4032;
export const SIGNATURE_SIZE = 3309;
export const ADDRESS_SIZE = 20;

const KDF_SALT = utf8('AETHERION-KDF-v1');
const KDF_INFO_PREFIX = utf8('ml-dsa-65/');
const AUTH_KEY_DOMAIN = utf8('AETHERION-AUTHKEY-v1');
const MAX_ACCOUNT_INDEX = 0x7fffffff;

// Derives the 32-byte FIPS 204 key-generation seed (xi) for one account index.
// The master seed is wallet entropy (e.g. a BIP-39 seed); only hardened,
// private derivation exists for ML-DSA, so there is no "xpub" equivalent.
export function deriveKeySeed(masterSeed, accountIndex) {
  if (!(masterSeed instanceof Uint8Array) || masterSeed.length < 32) {
    throw new RangeError('master seed must be at least 32 bytes');
  }
  if (!Number.isInteger(accountIndex) || accountIndex < 0 || accountIndex > MAX_ACCOUNT_INDEX) {
    throw new RangeError('account index must be an integer in [0, 2^31-1]');
  }
  return hkdf(sha256, masterSeed, KDF_SALT, concatBytes(KDF_INFO_PREFIX, u32be(accountIndex)), 32);
}

export function keyPairFromSeed(keySeed) {
  if (!(keySeed instanceof Uint8Array) || keySeed.length !== 32) throw new RangeError('key seed must be 32 bytes');
  return ml_dsa65.keygen(keySeed);
}

// The value stored in the KeyRegistry for a rotated account, and the preimage
// of a fresh account's address.
export function authKeyHash(scheme, publicKey) {
  if (scheme !== SCHEME_ML_DSA_65) throw new RangeError(`unsupported signature scheme ${scheme}`);
  if (publicKey.length !== PUBLIC_KEY_SIZE) throw new RangeError('malformed ML-DSA-65 public key length');
  return keccak_256(concatBytes(AUTH_KEY_DOMAIN, Uint8Array.of(scheme), publicKey));
}

export function addressFromPublicKey(publicKey, scheme = SCHEME_ML_DSA_65) {
  return authKeyHash(scheme, publicKey).slice(32 - ADDRESS_SIZE);
}
