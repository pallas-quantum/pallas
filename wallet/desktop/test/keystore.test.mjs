// Keystore round trip and the shared signer against the published pqtx-v1 vector.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = mkdtempSync(join(tmpdir(), 'pallas-wallet-test-'));
const entry = join(dir, 'entry.ts');
writeFileSync(entry, `export * from ${JSON.stringify(join(root, 'src/keystore.ts'))};\nexport * as pq from ${JSON.stringify(join(root, '../../website/src/lib/pqtx.ts'))};\n`);
await build({ entryPoints: [entry], outfile: join(dir, 'bundle.mjs'), bundle: true, platform: 'node', format: 'esm', nodePaths: [join(root, 'node_modules')], logLevel: 'error' });
const m = await import(pathToFileURL(join(dir, 'bundle.mjs')).href);
const FAST = { N: 1 << 10, r: 8, p: 1 };

test('seed survives encrypt and decrypt', async () => {
  const seed = Uint8Array.from({ length: 64 }, (_, i) => 255 - i);
  const ks = await m.encryptSeed(seed, 'correct horse', '0xabc', FAST);
  assert.ok(m.isKeystore(JSON.parse(JSON.stringify(ks))));
  assert.deepEqual(await m.decryptSeed(ks, 'correct horse'), seed);
});

test('wrong password and tampering are rejected', async () => {
  const ks = await m.encryptSeed(new Uint8Array(64).fill(7), 'password-1', '0xabc', FAST);
  await assert.rejects(m.decryptSeed(ks, 'password-2'), m.WrongPassword);
  const flipped = { ...ks, ciphertext: (ks.ciphertext[0] === '0' ? '1' : '0') + ks.ciphertext.slice(1) };
  await assert.rejects(m.decryptSeed(flipped, 'password-1'), m.WrongPassword);
});

test('default parameters are scrypt N=2^17', async () => {
  const ks = await m.encryptSeed(new Uint8Array(64), 'password-1', '0xabc');
  assert.equal(ks.kdf.N, 1 << 17);
  assert.equal(ks.kdf.salt.length, 64);
  assert.equal(ks.cipher.iv.length, 24);
});

test('shared signer reproduces the pqtx-v1 vector', () => {
  assert.equal(m.pq.reproducesVector(), true);
});
