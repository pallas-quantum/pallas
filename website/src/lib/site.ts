// Site-wide constants and public settings.

export const SITE = {
  name: 'Pallas',
  tagline: 'Built for the Quantum Era.',
  description:
    'Pallas is an independent Proof-of-Work Layer 1 with EVM compatibility and post-quantum transaction authentication using ML-DSA-65 (NIST FIPS 204).',
  url: process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000',
  // Block explorer for the public devnet, on its own host.
  explorerUrl: (process.env.NEXT_PUBLIC_EXPLORER_URL?.trim() || 'https://devnet.pallas.re').replace(/\/$/, ''),
  githubUrl: process.env.NEXT_PUBLIC_GITHUB_URL?.trim() || null,
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null,
  // The only official social account.
  x: { handle: 'pallasquantum', url: 'https://x.com/pallasquantum' },
  phase: 'Phase 3 · Public testnet',
} as const;

export type NavItem = { href: string; label: string };

export const NAV: NavItem[] = [
  { href: '/network', label: 'Network' },
  { href: SITE.explorerUrl, label: 'Explorer' },
  { href: '/wallet', label: 'Wallet' },
  { href: '/mining', label: 'Mining' },
  { href: '/developers', label: 'Developers' },
  { href: '/docs', label: 'Docs' },
  { href: '/tokenomics', label: 'Tokenomics' },
  { href: '/roadmap', label: 'Roadmap' },
  { href: '/about', label: 'About' },
];

// Protocol parameters as currently PROPOSED in docs/specs. Shown with a "proposed" label.
export const PROTOCOL = {
  consensus: 'Proof of Work',
  powAlgorithm: 'Ethash',
  difficultyRule: 'ASERT, 1-hour half-life',
  targetBlockTime: '15 seconds',
  signature: 'ML-DSA-65 (NIST FIPS 204)',
  execution: 'EVM-compatible',
  txType: '0x50',
  publicKeyBytes: 1952,
  signatureBytes: 3309,
  transferBytes: 5344,
} as const;

/** $PAL launched on Montra (Elysium). A separate token, not the Pallas chain's native coin. */
export const PAL_TOKEN = {
  network: 'Elysium',
  launchpad: 'Montra',
  address: '0xac0f97f99169a5c3bf332d304f173bd3202dfb20',
};
