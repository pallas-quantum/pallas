// Development roadmap. Status values reflect the repository state; update them
// in the same commit that changes the underlying work.

export type MilestoneStatus = 'completed' | 'in-progress' | 'planned' | 'delayed';

export type Phase = {
  id: string;
  title: string;
  status: MilestoneStatus;
  summary: string;
  items: { label: string; status: MilestoneStatus }[];
  exitCriteria: string;
};

export const ROADMAP: Phase[] = [
  {
    id: 'P1',
    title: 'Protocol Research',
    status: 'in-progress',
    summary: 'Architecture, consensus, tokenomics and the post-quantum transaction format.',
    items: [
      { label: 'Protocol design document and threat model', status: 'completed' },
      { label: 'PQ transaction format (type 0x50) with reference codec', status: 'completed' },
      { label: 'NIST ACVP ML-DSA-65 known-answer tests passing', status: 'completed' },
      { label: 'Exact issuance calculator and fee-split model', status: 'completed' },
      { label: 'Difficulty simulation: ASERT vs EIP-100', status: 'completed' },
      { label: 'Close open decisions: fee split, uncles, gas pricing', status: 'completed' },
      { label: 'External review of the specifications', status: 'planned' },
    ],
    exitCriteria: 'Specs reviewed, open decisions listed with owners, test vectors published.',
  },
  {
    id: 'P2',
    title: 'Local Development Network',
    status: 'completed',
    summary: 'A node implementing the specs, running as a multi-node local network.',
    items: [
      { label: 'Node fork with type-0x50 validation, ASERT and reward rules', status: 'completed' },
      { label: 'Single-node devnet mining type-0x50 transfers', status: 'completed' },
      { label: 'KeyRegistry predeploy and ML-DSA verify precompile', status: 'completed' },
      { label: 'Three or more local nodes mining and syncing', status: 'completed' },
    ],
    exitCriteria: 'Node passes the published vectors; devnet issuance equals the calculator; legacy transactions rejected.',
  },
  {
    id: 'P3',
    title: 'Public Testnet',
    status: 'in-progress',
    summary: 'Independent testnet (chain ID 382910) for external developers and miners.',
    items: [
      { label: 'Testnet genesis, public bootnode and public RPC', status: 'completed' },
      { label: 'Web wallet, faucet and explorer on the testnet', status: 'completed' },
      { label: 'Independently operated bootnodes', status: 'planned' },
      { label: 'TypeScript SDK', status: 'planned' },
      { label: 'Mining guide and pool software', status: 'planned' },
    ],
    exitCriteria: 'External developers deploy contracts with the SDK; at least three independent node operators.',
  },
  {
    id: 'P4',
    title: 'Security Testing',
    status: 'planned',
    summary: 'Fuzzing, adversarial and partition tests, benchmarks and economic simulation.',
    items: [
      { label: 'Decoder, RLP and p2p fuzzing', status: 'planned' },
      { label: 'Block propagation and throughput benchmarks', status: 'planned' },
      { label: 'Gas constants and block limit set from data', status: 'planned' },
    ],
    exitCriteria: 'Open protocol decisions closed with published data.',
  },
  {
    id: 'P5',
    title: 'Mainnet Preparation',
    status: 'planned',
    summary: 'Parameter freeze, reproducible builds and independent audits.',
    items: [
      { label: 'Protocol parameter freeze', status: 'planned' },
      { label: 'Reproducible, signed release builds', status: 'planned' },
      { label: 'Independent security audit', status: 'planned' },
    ],
    exitCriteria: 'Audit findings resolved and published.',
  },
  {
    id: 'P6',
    title: 'Mainnet Launch',
    status: 'planned',
    summary: 'Genesis published, public bootnodes, mining open (chain ID 38291).',
    items: [
      { label: 'Genesis publication and launch coordination', status: 'planned' },
      { label: 'Wallets and explorer for mainnet', status: 'planned' },
      { label: 'One-way bridge from PAL to $PAL on Elysium (fixed quota)', status: 'planned' },
    ],
    exitCriteria: 'Network running with independent operators.',
  },
  {
    id: 'P7',
    title: 'Ecosystem Expansion',
    status: 'planned',
    summary: 'Developer tooling, smart-contract wallets and additional client implementations.',
    items: [
      { label: 'PQ smart-contract wallets with recovery', status: 'planned' },
      { label: 'Hardhat and Foundry signer plugins', status: 'planned' },
      { label: 'Second, independent client implementation', status: 'planned' },
    ],
    exitCriteria: 'Ongoing.',
  },
];

export const STATUS_LABEL: Record<MilestoneStatus, string> = {
  completed: 'Completed',
  'in-progress': 'In progress',
  planned: 'Planned',
  delayed: 'Delayed',
};
