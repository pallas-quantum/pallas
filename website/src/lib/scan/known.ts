// Addresses everyone on a network will run into, labelled in the explorer.
import type { PublicNet } from '../devnet';

export const FAUCET: Record<PublicNet, string> = {
  devnet: '0x6960a65388355d63606530b54ec8b3f6052b01d9',
  testnet: '0xc645d171cdfd9b2e88e69cac1f50c4cbb2e5134c',
};

export function knownLabel(net: PublicNet, address: string): string | null {
  const a = address.toLowerCase();
  if (a === '0x000000000000000000000000000000000000ae01') return 'KeyRegistry';
  if (a === '0x000000000000000000000000000000000000ae02') return 'ML-DSA-65 verify';
  if (a === FAUCET[net]) return net === 'testnet' ? 'Testnet miner & faucet' : 'Devnet miner & faucet';
  return null;
}
