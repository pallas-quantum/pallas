// Which network the explorer is showing, from the host it is served on:
// testnet.pallas.re shows the testnet, devnet.pallas.re (and anything else) the devnet.
import { headers } from 'next/headers';
import { cache } from 'react';
import { networkConfig } from '../config';
import type { PublicNet } from '../devnet';

// Per-request store, so formatting helpers deep in the tree know the coin symbol.
export const requestScope = cache(() => ({ net: 'devnet' as PublicNet, symbol: 'PAL' }));

export async function scanNet(): Promise<PublicNet> {
  const h = await headers();
  const host = (h.get('x-forwarded-host') ?? h.get('host') ?? '').toLowerCase();
  const net: PublicNet = host.startsWith('testnet.') ? 'testnet' : 'devnet';
  const scope = requestScope();
  scope.net = net;
  scope.symbol = networkConfig(net).symbol;
  return net;
}

export const NET_NAME: Record<PublicNet, string> = { devnet: 'Devnet', testnet: 'Testnet' };
