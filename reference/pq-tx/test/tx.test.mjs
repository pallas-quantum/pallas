import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import * as rlp from '../src/rlp.mjs';
import { concatBytes, fromHex, toHex } from '../src/bytes.mjs';
import { addressFromPublicKey, authKeyHash, deriveKeySeed, SCHEME_ML_DSA_65 } from '../src/keys.mjs';
import { decodeTx, encodeTx, signTx, signingMessage, TX_TYPE, TxError, verifyTx } from '../src/tx.mjs';
import { buildVectors, DEVNET_CHAIN_ID, testKeys, TEST_MASTER_SEED, transferTx } from './fixtures.mjs';

const { key0, key1 } = testKeys();
const chainId = DEVNET_CHAIN_ID;
const rejects = (fn, code) => assert.throws(fn, (err) => err instanceof TxError && err.code === code, `expected ${code}`);

// Re-encode a signed tx with one RLP field replaced (bypasses the encoder's own checks).
function withRawField(encoded, index, value) {
  const fields = rlp.decode(encoded.subarray(1));
  fields[index] = value;
  return concatBytes(Uint8Array.of(TX_TYPE), rlp.encode(fields));
}

test('sign → encode → decode → verify round trip', () => {
  const signed = signTx(transferTx(), key0);
  const decoded = decodeTx(encodeTx(signed));
  assert.deepEqual(decoded, signed);
  assert.equal(verifyTx(decoded, { chainId }), true);
});

test('sizes match FIPS 204 ML-DSA-65', () => {
  const signed = signTx(transferTx(), key0);
  assert.equal(signed.publicKey.length, 1952);
  assert.equal(signed.signature.length, 3309);
  assert.ok(encodeTx(signed).length > 5261, 'tx carries pk + sig');
});

test('hedged signing yields distinct signatures, deterministic mode is reproducible', () => {
  const a = signTx(transferTx(), key0);
  const b = signTx(transferTx(), key0);
  assert.notEqual(toHex(a.signature), toHex(b.signature));
  const c = signTx(transferTx(), key0, { deterministic: true });
  const d = signTx(transferTx(), key0, { deterministic: true });
  assert.equal(toHex(c.signature), toHex(d.signature));
});

test('key derivation: distinct indices give distinct keys; invalid inputs rejected', () => {
  assert.notEqual(toHex(key0.publicKey), toHex(key1.publicKey));
  assert.throws(() => deriveKeySeed(new Uint8Array(31), 0), RangeError);
  assert.throws(() => deriveKeySeed(TEST_MASTER_SEED, -1), RangeError);
  assert.throws(() => deriveKeySeed(TEST_MASTER_SEED, 2 ** 31), RangeError);
});

test('rejects flipped signature bit', () => {
  const signed = signTx(transferTx(), key0);
  const sig = signed.signature.slice();
  sig[100] ^= 0x01;
  rejects(() => verifyTx({ ...signed, signature: sig }, { chainId }), 'ERR_SIGNATURE');
});

test('rejects any modified signed field (value, nonce, to, data)', () => {
  const signed = signTx(transferTx(), key0);
  rejects(() => verifyTx({ ...signed, value: signed.value + 1n }, { chainId }), 'ERR_SIGNATURE');
  rejects(() => verifyTx({ ...signed, nonce: 1n }, { chainId }), 'ERR_SIGNATURE');
  rejects(() => verifyTx({ ...signed, to: new Uint8Array(20) }, { chainId }), 'ERR_SIGNATURE');
  rejects(() => verifyTx({ ...signed, data: Uint8Array.of(1) }, { chainId }), 'ERR_SIGNATURE');
});

test('cross-chain replay rejected (testnet tx on mainnet and vice versa)', () => {
  const testnetTx = signTx(transferTx({ chainId: 382910n }), key0);
  rejects(() => verifyTx(testnetTx, { chainId: 38291n }), 'ERR_CHAIN_ID');
  // An attacker relabelling chainId breaks the signature.
  rejects(() => verifyTx({ ...testnetTx, chainId: 38291n }, { chainId: 38291n }), 'ERR_SIGNATURE');
});

test('signature without the Aetherion context string is rejected (domain separation)', () => {
  const unsigned = { ...transferTx(), scheme: SCHEME_ML_DSA_65, publicKey: key0.publicKey, from: addressFromPublicKey(key0.publicKey) };
  const noCtx = ml_dsa65.sign(signingMessage(unsigned), key0.secretKey);
  rejects(() => verifyTx({ ...unsigned, signature: noCtx }, { chainId }), 'ERR_SIGNATURE');
});

test('sender binding: fresh account must use the key its address derives from', () => {
  const forged = signTx(transferTx({ from: addressFromPublicKey(key0.publicKey) }), key1);
  rejects(() => verifyTx(forged, { chainId }), 'ERR_SENDER_BINDING');
});

test('sender binding after rotation: new key accepted, old key rejected', () => {
  const from = addressFromPublicKey(key0.publicKey);
  const registeredAuthKeyHash = authKeyHash(SCHEME_ML_DSA_65, key1.publicKey);
  const withNewKey = signTx(transferTx({ from }), key1);
  assert.equal(verifyTx(withNewKey, { chainId, registeredAuthKeyHash }), true);
  const withOldKey = signTx(transferTx({ from }), key0);
  rejects(() => verifyTx(withOldKey, { chainId, registeredAuthKeyHash }), 'ERR_SENDER_BINDING');
});

test('frozen account (registry = 0xff..ff) accepts no key', () => {
  const signed = signTx(transferTx(), key0);
  rejects(() => verifyTx(signed, { chainId, registeredAuthKeyHash: new Uint8Array(32).fill(0xff) }), 'ERR_SENDER_BINDING');
});

test('decode rejects wrong type byte, including legacy/ECDSA Ethereum types', () => {
  const encoded = encodeTx(signTx(transferTx(), key0));
  for (const type of [0x00, 0x01, 0x02, 0x03, 0x04, 0xf8]) {
    const bad = encoded.slice();
    bad[0] = type;
    rejects(() => decodeTx(bad), 'ERR_TX_TYPE');
  }
});

test('decode rejects malformed public key and signature lengths', () => {
  const encoded = encodeTx(signTx(transferTx(), key0));
  rejects(() => decodeTx(withRawField(encoded, 11, new Uint8Array(1951))), 'ERR_PUBLIC_KEY');
  rejects(() => decodeTx(withRawField(encoded, 11, new Uint8Array(1953))), 'ERR_PUBLIC_KEY');
  rejects(() => decodeTx(withRawField(encoded, 12, new Uint8Array(3308))), 'ERR_SIGNATURE_SIZE');
  const signed = signTx(transferTx(), key0);
  rejects(() => verifyTx({ ...signed, signature: signed.signature.subarray(1) }, { chainId }), 'ERR_SIGNATURE_SIZE');
});

test('decode rejects unsupported scheme id', () => {
  const encoded = encodeTx(signTx(transferTx(), key0));
  rejects(() => decodeTx(withRawField(encoded, 10, Uint8Array.of(0x02))), 'ERR_SCHEME');
});

test('decode rejects non-canonical integers (leading zero) — no hash malleability', () => {
  const encoded = encodeTx(signTx(transferTx({ nonce: 5n }), key0));
  rejects(() => decodeTx(withRawField(encoded, 1, Uint8Array.of(0x00, 0x05))), 'ERR_DECODE');
});

test('decode rejects extra / missing fields and trailing bytes', () => {
  const encoded = encodeTx(signTx(transferTx(), key0));
  const fields = rlp.decode(encoded.subarray(1));
  rejects(() => decodeTx(concatBytes(Uint8Array.of(TX_TYPE), rlp.encode([...fields, new Uint8Array(0)]))), 'ERR_DECODE');
  rejects(() => decodeTx(concatBytes(Uint8Array.of(TX_TYPE), rlp.encode(fields.slice(0, 12)))), 'ERR_DECODE');
  rejects(() => decodeTx(concatBytes(encoded, Uint8Array.of(0))), 'ERR_DECODE');
});

test('decode rejects bad addresses, nonce overflow and fee inversion', () => {
  const encoded = encodeTx(signTx(transferTx(), key0));
  rejects(() => decodeTx(withRawField(encoded, 5, new Uint8Array(19).fill(1))), 'ERR_ADDRESS');
  rejects(() => decodeTx(withRawField(encoded, 9, new Uint8Array(21).fill(1))), 'ERR_ADDRESS');
  rejects(() => decodeTx(withRawField(encoded, 1, new Uint8Array(8).fill(0xff))), 'ERR_NONCE');
  rejects(() => signTx(transferTx({ maxPriorityFeePerGas: 2n, maxFeePerGas: 1n }), key0), 'ERR_FEE');
});

test('published vectors/pqtx-v1.json matches the current implementation', () => {
  const published = JSON.parse(readFileSync(new URL('../vectors/pqtx-v1.json', import.meta.url), 'utf8'));
  assert.deepEqual(published, JSON.parse(JSON.stringify(buildVectors())));
  for (const c of published.cases) {
    const tx = decodeTx(fromHex(c.encoded));
    const registeredAuthKeyHash = c.registeredAuthKeyHash ? fromHex(c.registeredAuthKeyHash) : undefined;
    assert.equal(verifyTx(tx, { chainId: BigInt(c.chainId), registeredAuthKeyHash }), true, c.name);
  }
});
