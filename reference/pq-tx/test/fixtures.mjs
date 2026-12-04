// Shared fixtures for tx tests and the published test-vector file.
import { keccak_256 } from '@noble/hashes/sha3.js';
import { deriveKeySeed, keyPairFromSeed, addressFromPublicKey, authKeyHash, SCHEME_ML_DSA_65 } from '../src/keys.mjs';
import { encodeTx, signTx, signingMessage, txHash } from '../src/tx.mjs';
import { fromHex, toHex, utf8 } from '../src/bytes.mjs';

export const DEVNET_CHAIN_ID = 3829100n;

// PUBLIC TEST SEED: bytes 0x00..0x3f. Anything derived from it is compromised by design.
export const TEST_MASTER_SEED = Uint8Array.from({ length: 64 }, (_, i) => i);

export function testKeys() {
  const seed0 = deriveKeySeed(TEST_MASTER_SEED, 0);
  const seed1 = deriveKeySeed(TEST_MASTER_SEED, 1);
  return { seed0, seed1, key0: keyPairFromSeed(seed0), key1: keyPairFromSeed(seed1) };
}

export function transferTx(overrides = {}) {
  return {
    chainId: DEVNET_CHAIN_ID,
    nonce: 0n,
    maxPriorityFeePerGas: 1_000_000_000n,
    maxFeePerGas: 30_000_000_000n,
    gasLimit: 60_000n,
    to: fromHex('00000000000000000000000000000000000a0e01'),
    value: 10n ** 18n,
    data: new Uint8Array(0),
    accessList: [],
    ...overrides,
  };
}

// Init code for a contract whose runtime code is a single STOP.
// PUSH1 0x01 PUSH1 0x0c PUSH1 0x00 CODECOPY PUSH1 0x01 PUSH1 0x00 RETURN | STOP
export const MINIMAL_INIT_CODE = fromHex('6001600c60003960016000f300');

export function buildVectors() {
  const { seed0, seed1, key0, key1 } = testKeys();
  const cases = [
    {
      name: 'transfer-fresh-account',
      description: 'value transfer from an account that never rotated keys (from = address(pk))',
      registeredAuthKeyHash: null,
      tx: signTx(transferTx(), key0, { deterministic: true }),
    },
    {
      name: 'create-with-access-list',
      description: 'contract creation (to empty) with a non-empty access list',
      registeredAuthKeyHash: null,
      tx: signTx(
        transferTx({
          nonce: 1n,
          to: null,
          value: 0n,
          gasLimit: 200_000n,
          data: MINIMAL_INIT_CODE,
          accessList: [{ address: fromHex('00000000000000000000000000000000000a0e01'), storageKeys: [new Uint8Array(32)] }],
        }),
        key0,
        { deterministic: true },
      ),
    },
    {
      name: 'transfer-after-rotation',
      description: 'account address(key0) rotated to key1; tx carries from = address(key0) and key1',
      registeredAuthKeyHash: toHex(authKeyHash(SCHEME_ML_DSA_65, key1.publicKey)),
      tx: signTx(transferTx({ nonce: 7n, from: addressFromPublicKey(key0.publicKey) }), key1, { deterministic: true }),
    },
  ];

  return {
    spec: 'docs/specs/pq-transactions.md',
    version: 'pqtx-v1',
    warning: 'PUBLIC TEST KEYS. Derived from a published seed. Never fund them.',
    masterSeed: toHex(TEST_MASTER_SEED),
    signatureContext: toHex(utf8('AETHERION-TX-v1')),
    keys: [
      { index: 0, keySeed: toHex(seed0), publicKey: toHex(key0.publicKey), address: toHex(addressFromPublicKey(key0.publicKey)) },
      { index: 1, keySeed: toHex(seed1), publicKey: toHex(key1.publicKey), address: toHex(addressFromPublicKey(key1.publicKey)) },
    ],
    cases: cases.map(({ name, description, registeredAuthKeyHash, tx }) => {
      const encoded = encodeTx(tx);
      return {
        name,
        description,
        chainId: tx.chainId.toString(),
        registeredAuthKeyHash,
        signingMessageKeccak256: toHex(keccak_256(signingMessage(tx))),
        encoded: toHex(encoded),
        encodedLength: encoded.length,
        txHash: toHex(txHash(encoded)),
        from: toHex(tx.from),
      };
    }),
  };
}
