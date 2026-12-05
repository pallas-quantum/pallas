// Check the base-fee split on a running devnet node (patch 0008): in a block whose
// only transaction comes from a non-miner account, the miner's balance must grow by
// exactly 1 PAL + gasUsed * (tip + floor-share of 30 % of the base fee).
//
// Usage: node scripts/feesplit-devnet.mjs [rpcUrl]   (PUBLIC test keys; devnet only)
import { deriveKeySeed, keyPairFromSeed, addressFromPublicKey } from '../src/keys.mjs';
import { encodeTx, signTx } from '../src/tx.mjs';
import { toHex } from '../src/bytes.mjs';

const RPC = process.argv[2] ?? 'http://127.0.0.1:8545';
const seed = Uint8Array.from({ length: 64 }, (_, i) => i);
const key = (i) => keyPairFromSeed(deriveKeySeed(seed, i));
let id = 0;
const rpc = async (method, params = []) => {
  const body = await (await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }) })).json();
  if (body.error) throw new Error(body.error.message);
  return body.result;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hex = (n) => '0x' + n.toString(16);
async function send(signer, to, value, tip) {
  const from = '0x' + toHex(addressFromPublicKey(signer.publicKey));
  const nonce = BigInt(await rpc('eth_getTransactionCount', [from, 'pending']));
  const base = BigInt((await rpc('eth_getBlockByNumber', ['latest', false])).baseFeePerGas);
  const tx = signTx({ chainId: 3829100n, nonce, maxPriorityFeePerGas: tip, maxFeePerGas: base * 3n + tip, gasLimit: 60_000n, to, value, data: new Uint8Array(0), accessList: [] }, signer);
  const hash = await rpc('eth_sendRawTransaction', ['0x' + toHex(encodeTx(tx))]);
  for (let i = 0; i < 120; i++) { const r = await rpc('eth_getTransactionReceipt', [hash]); if (r) return r; await sleep(1000); }
  throw new Error('not mined');
}

const payer = key(5);
await send(key(0), addressFromPublicKey(payer.publicKey), 2n * 10n ** 18n, 1_000_000_000n);
const tip = 2_000_000_000n;
const r = await send(payer, addressFromPublicKey(key(6).publicKey), 10n ** 17n, tip);
const block = await rpc('eth_getBlockByNumber', [r.blockNumber, false]);
if (block.transactions.length !== 1) throw new Error(`block has ${block.transactions.length} transactions; rerun`);
const n = BigInt(r.blockNumber);
const miner = block.miner;
const delta = BigInt(await rpc('eth_getBalance', [miner, hex(n)])) - BigInt(await rpc('eth_getBalance', [miner, hex(n - 1n)]));
const gas = BigInt(r.gasUsed);
const baseFee = BigInt(block.baseFeePerGas);
const expected = 10n ** 18n + gas * tip + (gas * baseFee * 3000n) / 10000n;
console.log(`block ${n}: gasUsed ${gas}, baseFee ${baseFee}, miner +${delta} wei`);
console.log(`${delta === expected ? 'ok   ' : 'FAIL '} expected 1 PAL + tip + 30 % of base fee = ${expected}`);
if (delta !== expected) process.exitCode = 1;
