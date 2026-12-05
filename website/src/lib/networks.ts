// Public facts about each running network, shown on the network pages, the
// explorer and in "Add to wallet" buttons. Endpoints are public URLs only.

import type { PublicNet } from './devnet';
import { FAUCET } from './scan/known';

export type NetworkInfo = {
  key: PublicNet;
  name: string;
  chainId: number;
  symbol: string;
  rpcUrl: string;
  explorerUrl: string;
  faucet: string;
  genesisUrl: string | null;
  genesisHash: string | null;
  bootnodes: string[];
  note: string;
};

export const NETWORKS: Record<PublicNet, NetworkInfo> = {
  testnet: {
    key: 'testnet',
    name: 'Pallas Testnet',
    chainId: 382910,
    symbol: 'tPAL',
    rpcUrl: 'https://testnet.pallas.re/rpc',
    explorerUrl: 'https://testnet.pallas.re',
    faucet: FAUCET.testnet,
    genesisUrl: '/networks/testnet/genesis.json',
    genesisHash: '0xf6d78bd8de98069037cabc4271faf5a704c96f63e79048e46819b757ce4a7fe0',
    bootnodes: ['enode://e471dd97669862d9a1b5a9a41f0b7fe56e3d4c4f6a423d26ecfc02e5e56e0aadae03c6636cb87fe7fa8eec30b3eb4a0d4f993aef3057fe2b82e54a67123f7623@179.197.81.158:30303'],
    note: 'Public testnet, launched 5 December 2026. Anyone can run a node and mine. tPAL has no value and the chain may be reset before mainnet.',
  },
  devnet: {
    key: 'devnet',
    name: 'Pallas Devnet',
    chainId: 3829100,
    symbol: 'PAL',
    rpcUrl: 'https://devnet.pallas.re/rpc',
    explorerUrl: 'https://devnet.pallas.re',
    faucet: FAUCET.devnet,
    genesisUrl: null,
    genesisHash: null,
    bootnodes: [],
    note: 'Single-node preview network for trying features first. Its PAL has no value and it is reset whenever the protocol changes.',
  },
};
