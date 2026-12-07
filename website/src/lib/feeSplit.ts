// Base-fee split (patch 0008, ADR-0003): from its fork block the miner receives
// 30% of the base fee and the rest is burned. Before it, as on Ethereum, the
// whole base fee is burned. null means the fork is not scheduled on that network.
import type { PublicNet } from './devnet';

export const MINER_SHARE_BPS = 3000n;
export const FEE_SPLIT_FORK: Record<PublicNet, number | null> = { testnet: null, devnet: null };

export function minerShareBps(net: PublicNet, block: number): bigint {
  const fork = FEE_SPLIT_FORK[net];
  return fork !== null && block >= fork ? MINER_SHARE_BPS : 0n;
}
