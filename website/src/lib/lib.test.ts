// Run: npm test   (Node's built-in runner with type stripping)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blockReward, cumulativeIssuance, eraTable, HALVING_INTERVAL, totalScheduledIssuance } from './emission.ts';
import { classifySearch } from './search.ts';
import { formatAet, hexToBigInt, shortHash } from './format.ts';

test('emission matches research/tokenomics/emission.py', () => {
  assert.equal(blockReward(0n), 0n);
  assert.equal(blockReward(1n), 10n ** 18n);
  assert.equal(blockReward(HALVING_INTERVAL + 1n), 5n * 10n ** 17n);
  assert.equal(totalScheduledIssuance(), 16_819_199_999_999_999_798_169_600n);
  assert.equal(cumulativeIssuance(HALVING_INTERVAL), 8_409_600n * 10n ** 18n);
  assert.equal(eraTable().length, 60);
  assert.equal(eraTable()[59]?.rewardWei, 1n);
});

test('search classification', () => {
  assert.deepEqual(classifySearch(' 1024 '), { kind: 'block', id: '1024' });
  assert.equal(classifySearch('0x' + 'ab'.repeat(32)).kind, 'hash');
  assert.deepEqual(classifySearch('9F30EDD45538AEAB242D95805BCE99EBBBB28F7C'), {
    kind: 'address',
    address: '0x9f30edd45538aeab242d95805bce99ebbbb28f7c',
  });
  assert.equal(classifySearch('').kind, 'invalid');
  assert.equal(classifySearch('0x123').kind, 'invalid');
  assert.equal(classifySearch('hello').kind, 'invalid');
  assert.equal(classifySearch('9'.repeat(25)).kind, 'invalid');
});

test('formatting', () => {
  assert.equal(formatAet(1_500_000_000_000_000_000n), '1.5');
  assert.equal(formatAet(16_819_199_999_999_999_798_169_600n, 18), '16,819,199.9999999997981696');
  assert.equal(formatAet(0n), '0');
  assert.equal(hexToBigInt('0x10'), 16n);
  assert.equal(hexToBigInt('nope'), null);
  assert.equal(shortHash('0x' + 'a'.repeat(64)), '0xaaaaaaaa…aaaaaaaa');
});

test('pqtx port reproduces reference vector pqtx-v1 and rejects tampering', async () => {
  const pq = await import('./pqtx.ts');
  assert.equal(pq.reproducesVector(), true);
  const key = pq.keyPairFromSeed(pq.deriveKeySeed(pq.TEST_MASTER_SEED, 0));
  const signed = pq.signTx(pq.VECTOR.tx(), key);
  assert.equal(pq.verifyTx(signed, 3829100n), true);
  assert.throws(() => pq.verifyTx(signed, 38291n), (e: unknown) => e instanceof pq.TxError && e.code === 'ERR_CHAIN_ID');
  assert.throws(() => pq.verifyTx({ ...signed, value: 2n }, 3829100n), (e: unknown) => e instanceof pq.TxError && e.code === 'ERR_SIGNATURE');
});
