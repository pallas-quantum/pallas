// Elysium account: secp256k1 addresses, EIP-55, EIP-1559 signing and ERC-20 calldata.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = mkdtempSync(join(tmpdir(), 'pallas-elysium-test-'));
await build({ entryPoints: [join(root, 'src/elysium.ts')], outfile: join(dir, 'bundle.mjs'), bundle: true, platform: 'node', format: 'esm', nodePaths: [join(root, 'node_modules')], logLevel: 'error' });
const m = await import(pathToFileURL(join(dir, 'bundle.mjs')).href);
const hex = (s) => Uint8Array.from(s.replace(/^0x/, '').match(/../g), (b) => parseInt(b, 16));

test('address from a known private key', () => {
  // Example key from the web3.js documentation.
  assert.equal(m.ecAddress(hex('4c0883a69102937d6231471b5dbb6204fe5129617082792ae468d01a3f362318')), '0x2c7536E3605D9C16a7a3D7b1898e529396a65c23');
});

test('EIP-55 checksum vectors', () => {
  for (const a of ['0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed', '0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359', '0xdbF03B407c01E7cD3CBea99509d93f8DDDC8C6FB']) {
    assert.equal(m.checksum(a.slice(2).toLowerCase()), a);
    assert.equal(m.isValidAddress(a), true);
  }
  assert.equal(m.isValidAddress('0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAeD'), false); // one case flipped
  assert.equal(m.isValidAddress('0xac0f97f99169a5c3bf332d304f173bd3202dfb20'), true); // all lower case
});

test('the seed derives a stable Elysium key', () => {
  const seed = Uint8Array.from({ length: 64 }, (_, i) => i);
  const a = m.ecAccountFromSeed(seed), b = m.ecAccountFromSeed(seed);
  assert.equal(a.address, b.address);
  assert.equal(m.ecAddress(a.secretKey), a.address);
  assert.notEqual(m.ecAccountFromSeed(Uint8Array.from({ length: 64 }, (_, i) => 255 - i)).address, a.address);
});

test('ERC-20 transfer calldata', () => {
  const data = m.erc20Transfer('0x2c7536E3605D9C16a7a3D7b1898e529396a65c23', 10n ** 18n);
  assert.equal(Buffer.from(data).toString('hex'),
    'a9059cbb0000000000000000000000002c7536e3605d9c16a7a3d7b1898e529396a65c230000000000000000000000000000000000000000000000000de0b6b3a7640000');
  assert.equal(m.erc20BalanceOf('0x2c7536E3605D9C16a7a3D7b1898e529396a65c23'), '0x70a082310000000000000000000000002c7536e3605d9c16a7a3d7b1898e529396a65c23');
});

test('signed EIP-1559 transaction recovers to the sender', () => {
  const sk = hex('4c0883a69102937d6231471b5dbb6204fe5129617082792ae468d01a3f362318');
  const tx = { chainId: 99901n, nonce: 7n, maxPriorityFeePerGas: 0n, maxFeePerGas: 200_000_000n, gasLimit: 80_000n, to: m.PAL_TOKEN.address, value: 0n, data: m.erc20Transfer('0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed', 5n) };
  const { raw, hash } = m.signEip1559(tx, sk);
  assert.match(raw, /^0x02f8/);
  assert.match(hash, /^0x[0-9a-f]{64}$/);
  assert.equal(m.recoverSender(tx, raw), '0x2c7536E3605D9C16a7a3D7b1898e529396a65c23');
});
