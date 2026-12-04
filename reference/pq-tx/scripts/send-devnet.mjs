// End-to-end check against a running devnet node: sign a type-0x50 transfer
// with the reference implementation, submit it over JSON-RPC, wait for the
// receipt, and confirm that invalid transactions are rejected.
//
// Usage: node scripts/send-devnet.mjs [rpcUrl]
// Uses the PUBLIC test keys (seed 0x00..0x3f). Devnet only.
import { deriveKeySeed, keyPairFromSeed, addressFromPublicKey } from '../src/keys.mjs';
import { encodeTx, signTx, txHash } from '../src/tx.mjs';
import { toHex, concatBytes } from '../src/bytes.mjs';
import * as rlp from '../src/rlp.mjs';

const RPC = process.argv[2] ?? 'http://127.0.0.1:8545';
const CHAIN_ID = 3829100n;
const seed = Uint8Array.from({ length: 64 }, (_, i) => i);
const sender = keyPairFromSeed(deriveKeySeed(seed, 0));
const recipient = keyPairFromSeed(deriveKeySeed(seed, 1));
const from = '0x' + toHex(addressFromPublicKey(sender.publicKey));
const to = addressFromPublicKey(recipient.publicKey);

let id = 0;
async function rpc(method, params = []) {
  const res = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }) });
  const body = await res.json();
  if (body.error) throw new Error(`${method}: ${body.error.message}`);
  return body.result;
}
const big = (hex) => BigInt(hex);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const nonce = big(await rpc('eth_getTransactionCount', [from, 'pending']));
const latest = await rpc('eth_getBlockByNumber', ['latest', false]);
const baseFee = big(latest.baseFeePerGas);
const tip = 1_000_000_000n;
const value = 2_500_000_000_000_000_000n; // 2.5 PAL
const balanceBefore = big(await rpc('eth_getBalance', [from, 'latest']));
console.log(`sender ${from}  balance ${Number(balanceBefore) / 1e18} PAL  nonce ${nonce}  baseFee ${baseFee}`);

const tx = signTx(
  { chainId: CHAIN_ID, nonce, maxPriorityFeePerGas: tip, maxFeePerGas: baseFee * 2n + tip, gasLimit: 60_000n, to, value, data: new Uint8Array(0), accessList: [] },
  sender,
);
const raw = encodeTx(tx);
const hash = await rpc('eth_sendRawTransaction', ['0x' + toHex(raw)]);
console.log(`submitted ${hash} (${raw.length} bytes; local hash ${'0x' + toHex(txHash(raw))})`);

let receipt = null;
for (let i = 0; i < 120 && !receipt; i++) {
  receipt = await rpc('eth_getTransactionReceipt', [hash]);
  if (!receipt) await sleep(2000);
}
if (!receipt) throw new Error('not mined within 4 minutes');
console.log(`mined in block ${big(receipt.blockNumber)}  status ${receipt.status}  gasUsed ${big(receipt.gasUsed)}  from ${receipt.from}`);
console.log(`recipient balance ${Number(big(await rpc('eth_getBalance', ['0x' + toHex(to), 'latest']))) / 1e18} PAL`);

// Negative checks: each must be rejected by the node.
async function expectReject(label, rawHex) {
  try {
    await rpc('eth_sendRawTransaction', [rawHex]);
    console.log(`FAIL  ${label}: accepted`);
    process.exitCode = 1;
  } catch (err) {
    console.log(`ok    ${label}: rejected (${err.message.replace('eth_sendRawTransaction: ', '')})`);
  }
}
const base = { chainId: CHAIN_ID, nonce: nonce + 1n, maxPriorityFeePerGas: tip, maxFeePerGas: baseFee * 2n + tip, gasLimit: 60_000n, to, value: 1n, data: new Uint8Array(0), accessList: [] };
await expectReject('signed for testnet (chain 382910)', '0x' + toHex(encodeTx(signTx({ ...base, chainId: 382910n }, sender))));
const flipped = signTx(base, sender);
flipped.signature = flipped.signature.slice();
flipped.signature[10] ^= 1;
await expectReject('flipped signature bit', '0x' + toHex(encodeTx(flipped)));
await expectReject('key not authorised for sender', '0x' + toHex(encodeTx(signTx({ ...base, from: addressFromPublicKey(sender.publicKey) }, recipient))));
await expectReject('gas below intrinsic (needs 45,044)', '0x' + toHex(encodeTx(signTx({ ...base, gasLimit: 30_000n }, sender))));
// An EIP-1559 (type 0x02) envelope: not valid on Pallas regardless of signature.
const eip1559 = concatBytes(Uint8Array.of(0x02), rlp.encode([Uint8Array.of(0x3a, 0x6d, 0x6c), new Uint8Array(0), new Uint8Array(0), new Uint8Array(0), Uint8Array.of(0x52, 0x08), to, Uint8Array.of(1), new Uint8Array(0), [], Uint8Array.of(1), Uint8Array.of(1), Uint8Array.of(1)]));
await expectReject('EIP-1559 (type 0x02) transaction', '0x' + toHex(eip1559));
