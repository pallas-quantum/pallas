// Faucet for a public network: pays a fixed amount from the key the network's
// miner mines to. The seed lives only in the server's environment.

import { NextResponse } from 'next/server';
import { networkConfig } from './config';
import { clientIp, DevnetUnavailable, netRpc, rateLimited, type PublicNet } from './devnet';
import * as pq from './pqtx';

const AMOUNT = 5n * 10n ** 18n;
const TIP = 1_000_000_000n;
const HOUR = 3_600_000;

class FaucetDry extends Error {}

function seedFor(net: PublicNet): string | undefined {
  const raw = process.env[net === 'testnet' ? 'PALLAS_TESTNET_FAUCET_SEED' : 'PALLAS_DEVNET_FAUCET_SEED']?.trim().toLowerCase().replace(/^0x/, '');
  return raw && /^[0-9a-f]{128}$/.test(raw) ? raw : undefined;
}

export function faucetHandlers(net: PublicNet) {
  const config = networkConfig(net);
  const symbol = config.symbol;
  let key: pq.KeyPair | null = null;
  let queue: Promise<unknown> = Promise.resolve();

  // One transaction at a time so nonces never collide.
  function pay(address: string): Promise<string> {
    const run = queue.then(async () => {
      const seed = seedFor(net);
      if (!seed) throw new DevnetUnavailable('faucet not configured');
      key ??= pq.keyPairFromSeed(pq.deriveKeySeed(pq.fromHex(seed), 0));
      const from = '0x' + pq.toHex(pq.addressOf(key.publicKey));
      const [chainId, nonce, minedNonce, latest, balance] = await Promise.all([
        netRpc<string>(net, 'eth_chainId'),
        netRpc<string>(net, 'eth_getTransactionCount', [from, 'pending']),
        netRpc<string>(net, 'eth_getTransactionCount', [from, 'latest']),
        netRpc<{ baseFeePerGas?: string }>(net, 'eth_getBlockByNumber', ['latest', false]),
        netRpc<string>(net, 'eth_getBalance', [from, 'latest']),
      ]);
      if (BigInt(chainId) !== BigInt(config.chainId)) throw new Error(`${net} chain ID mismatch`);
      const baseFee = BigInt(latest.baseFeePerGas ?? 0);
      // Payouts still waiting for a block are already spent: count them before sending another.
      const queued = BigInt(nonce) - BigInt(minedNonce);
      const perPayout = AMOUNT + 60_000n * (baseFee * 2n + TIP);
      if (BigInt(balance) < (queued + 1n) * perPayout) throw new FaucetDry();
      const tx = pq.signTx(
        { chainId: BigInt(config.chainId), nonce: BigInt(nonce), maxPriorityFeePerGas: TIP, maxFeePerGas: baseFee * 2n + TIP, gasLimit: 60_000n, to: pq.fromHex(address.slice(2)), value: AMOUNT, data: new Uint8Array(0) },
        key,
      );
      return netRpc<string>(net, 'eth_sendRawTransaction', ['0x' + pq.toHex(pq.encodeTx(tx))]);
    });
    queue = run.catch(() => {});
    return run;
  }

  async function POST(req: Request) {
    let address = '';
    try {
      address = String((await req.json())?.address ?? '').toLowerCase();
    } catch {}
    if (!/^0x[0-9a-f]{40}$/.test(address)) return NextResponse.json({ error: 'Send a 0x address of 40 hex characters.' }, { status: 400 });
    const ip = clientIp(req);
    if (rateLimited(`faucet:${net}:addr:${address}`, 1, HOUR, false) || rateLimited(`faucet:${net}:ip:${ip}`, 3, HOUR, false)) {
      return NextResponse.json({ error: `The faucet gives each address 5 ${symbol} once an hour. Try again later.` }, { status: 429 });
    }
    try {
      const hash = await pay(address);
      rateLimited(`faucet:${net}:addr:${address}`, 1, HOUR);
      rateLimited(`faucet:${net}:ip:${ip}`, 3, HOUR);
      return NextResponse.json({ hash, amount: '5', symbol });
    } catch (err) {
      if (err instanceof DevnetUnavailable) return NextResponse.json({ error: 'The faucet is not available right now.' }, { status: 503 });
      if (err instanceof FaucetDry || /insufficient funds/i.test((err as Error).message)) {
        return NextResponse.json({ error: `The faucet is refilling. Its miner adds 1 ${symbol} every block (about 15 seconds); try again in a minute or two.` }, { status: 503 });
      }
      return NextResponse.json({ error: 'The faucet could not send right now. Try again in a minute.' }, { status: 502 });
    }
  }
  return { POST };
}
