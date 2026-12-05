import { NextResponse } from 'next/server';
import { DEVNET_CHAIN_ID, devnetFaucetSeed } from '@/lib/config';
import { clientIp, DevnetUnavailable, devnetRpc, rateLimited } from '@/lib/devnet';
import * as pq from '@/lib/pqtx';

export const dynamic = 'force-dynamic';

const AMOUNT = 5n * 10n ** 18n; // 5 PAL
const TIP = 1_000_000_000n;
const HOUR = 3_600_000;

let key: pq.KeyPair | null = null;
let queue: Promise<unknown> = Promise.resolve();

// Pays from the faucet key, one transaction at a time so nonces never collide.
function pay(address: string): Promise<string> {
  const run = queue.then(async () => {
    const seed = devnetFaucetSeed();
    if (!seed) throw new DevnetUnavailable('faucet not configured');
    key ??= pq.keyPairFromSeed(pq.deriveKeySeed(pq.fromHex(seed), 0));
    const from = '0x' + pq.toHex(pq.addressOf(key.publicKey));
    const [chainId, nonce, latest, balance] = await Promise.all([
      devnetRpc<string>('eth_chainId'),
      devnetRpc<string>('eth_getTransactionCount', [from, 'pending']),
      devnetRpc<{ baseFeePerGas?: string }>('eth_getBlockByNumber', ['latest', false]),
      devnetRpc<string>('eth_getBalance', [from, 'latest']),
    ]);
    if (BigInt(chainId) !== BigInt(DEVNET_CHAIN_ID)) throw new Error('devnet chain ID mismatch');
    if (BigInt(balance) < AMOUNT + 10n ** 17n) throw new Error('The faucet is empty for now. The devnet miner refills it with every block; try again in a few minutes.');
    const baseFee = BigInt(latest.baseFeePerGas ?? 0);
    const tx = pq.signTx(
      { chainId: BigInt(DEVNET_CHAIN_ID), nonce: BigInt(nonce), maxPriorityFeePerGas: TIP, maxFeePerGas: baseFee * 2n + TIP, gasLimit: 60_000n, to: pq.fromHex(address), value: AMOUNT, data: new Uint8Array(0) },
      key,
    );
    return devnetRpc<string>('eth_sendRawTransaction', ['0x' + pq.toHex(pq.encodeTx(tx))]);
  });
  queue = run.catch(() => {});
  return run;
}

export async function POST(req: Request) {
  let address = '';
  try {
    address = String((await req.json())?.address ?? '').toLowerCase();
  } catch {}
  if (!/^0x[0-9a-f]{40}$/.test(address)) return NextResponse.json({ error: 'Send a 0x address of 40 hex characters.' }, { status: 400 });
  const ip = clientIp(req);
  if (rateLimited(`faucet-addr:${address}`, 1, HOUR, false) || rateLimited(`faucet-ip:${ip}`, 3, HOUR, false)) {
    return NextResponse.json({ error: 'The faucet gives each address 5 PAL once an hour. Try again later.' }, { status: 429 });
  }
  try {
    const hash = await pay(address);
    rateLimited(`faucet-addr:${address}`, 1, HOUR);
    rateLimited(`faucet-ip:${ip}`, 3, HOUR);
    return NextResponse.json({ hash, amount: '5' });
  } catch (err) {
    if (err instanceof DevnetUnavailable) return NextResponse.json({ error: 'The faucet is not available right now.' }, { status: 503 });
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
