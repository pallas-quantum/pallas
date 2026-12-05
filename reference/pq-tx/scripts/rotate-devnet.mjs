// End-to-end check of key rotation through the KeyRegistry predeploy (0x...AE01)
// and the ML-DSA-65 verify precompile (0x...AE02) on a running devnet node.
//
// Usage: node scripts/rotate-devnet.mjs [rpcUrl]
// Uses the PUBLIC test keys (seed 0x00..0x3f). Rotates a fresh account derived
// from index 7 (funded from index 0, the devnet coinbase) to the key at index 8.
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { deriveKeySeed, keyPairFromSeed, addressFromPublicKey, authKeyHash, SCHEME_ML_DSA_65 } from '../src/keys.mjs';
import { encodeTx, signTx } from '../src/tx.mjs';
import { toHex, fromHex, utf8, concatBytes } from '../src/bytes.mjs';

const RPC = process.argv[2] ?? 'http://127.0.0.1:8545';
const CHAIN_ID = 3829100n;
const REGISTRY = fromHex('000000000000000000000000000000000000ae01');
const seed = Uint8Array.from({ length: 64 }, (_, i) => i);
const key = (i) => keyPairFromSeed(deriveKeySeed(seed, i));
const coinbase = key(0);
const oldKey = key(7);
const newKey = key(8);
const account = addressFromPublicKey(oldKey.publicKey);
const accountHex = '0x' + toHex(account);

let id = 0;
async function rpc(method, params = []) {
  const res = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }) });
  const body = await res.json();
  if (body.error) throw new Error(body.error.message);
  return body.result;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const word = (n) => { const b = new Uint8Array(32); let v = BigInt(n); for (let i = 31; i >= 0; i--) { b[i] = Number(v & 0xffn); v >>= 8n; } return b; };
const pad32 = (b) => concatBytes(b, new Uint8Array((32 - (b.length % 32)) % 32));

async function send(signer, fields) {
  const from = fields.from ?? addressFromPublicKey(signer.publicKey);
  const nonce = BigInt(await rpc('eth_getTransactionCount', ['0x' + toHex(from), 'pending']));
  const base = BigInt((await rpc('eth_getBlockByNumber', ['latest', false])).baseFeePerGas);
  const tx = signTx({ chainId: CHAIN_ID, nonce, maxPriorityFeePerGas: 1_000_000_000n, maxFeePerGas: base * 2n + 1_000_000_000n, gasLimit: 60_000n, value: 0n, data: new Uint8Array(0), accessList: [], ...fields }, signer);
  return rpc('eth_sendRawTransaction', ['0x' + toHex(encodeTx(tx))]);
}
async function receipt(hash) {
  for (let i = 0; i < 120; i++) {
    const r = await rpc('eth_getTransactionReceipt', [hash]);
    if (r) return r;
    await sleep(2000);
  }
  throw new Error('not mined within 4 minutes');
}
function rotateCalldata(signerOfProof, nonce, { corrupt = false } = {}) {
  const h = authKeyHash(SCHEME_ML_DSA_65, newKey.publicKey);
  const message = concatBytes(word(CHAIN_ID), word(BigInt('0x' + toHex(account))), h, word(nonce));
  const proof = ml_dsa65.sign(message, signerOfProof.secretKey, { context: utf8('PALLAS-ROTATE-v1') });
  if (corrupt) proof[5] ^= 1;
  const selector = keccak_256(utf8('rotate(bytes32,bytes,bytes)')).slice(0, 4);
  const pkPadded = pad32(newKey.publicKey);
  return concatBytes(selector, h, word(0x60), word(0x60 + 32 + pkPadded.length), word(newKey.publicKey.length), pkPadded, word(proof.length), pad32(proof));
}
async function expectReject(label, fn) {
  try { await fn(); console.log(`FAIL  ${label}: accepted`); process.exitCode = 1; }
  catch (err) { console.log(`ok    ${label}: rejected (${err.message})`); }
}

console.log(`account ${accountHex} (key 7), rotating to key 8`);
// 1. Fund the account from the coinbase.
let r = await receipt(await send(coinbase, { to: account, value: 3n * 10n ** 18n }));
console.log(`funded in block ${BigInt(r.blockNumber)}`);

// 2. A rotation whose proof is signed by the wrong key must revert.
r = await receipt(await send(oldKey, { to: REGISTRY, gasLimit: 600_000n, data: rotateCalldata(oldKey, 0n) }));
console.log(`${r.status === '0x0' ? 'ok   ' : 'FAIL '} proof by the old key: status ${r.status}`);
r = await receipt(await send(oldKey, { to: REGISTRY, gasLimit: 600_000n, data: rotateCalldata(newKey, 0n, { corrupt: true }) }));
console.log(`${r.status === '0x0' ? 'ok   ' : 'FAIL '} corrupted proof: status ${r.status}`);

// 3. A valid rotation succeeds and writes slot keccak(account . 0).
r = await receipt(await send(oldKey, { to: REGISTRY, gasLimit: 600_000n, data: rotateCalldata(newKey, 0n) }));
console.log(`${r.status === '0x1' ? 'ok   ' : 'FAIL '} rotation: status ${r.status}, gasUsed ${BigInt(r.gasUsed)}, logs ${r.logs.length}`);
const slot = '0x' + toHex(keccak_256(concatBytes(new Uint8Array(12), account, new Uint8Array(32))));
const stored = await rpc('eth_getStorageAt', ['0x' + toHex(REGISTRY), slot, 'latest']);
const expected = '0x' + toHex(authKeyHash(SCHEME_ML_DSA_65, newKey.publicKey));
console.log(`${stored === expected ? 'ok   ' : 'FAIL '} registry slot holds the new authKeyHash`);

// 4. The old key can no longer sign for the account; the new key can.
await expectReject('transfer signed by the old key', () => send(oldKey, { to: account, value: 1n }));
r = await receipt(await send(newKey, { from: account, to: addressFromPublicKey(coinbase.publicKey), value: 10n ** 18n }));
console.log(`${r.status === '0x1' ? 'ok   ' : 'FAIL '} transfer signed by the new key for ${accountHex}: block ${BigInt(r.blockNumber)}, from ${r.from}`);
