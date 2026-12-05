// Wallet and mining-software releases. A platform is shown as downloadable only
// when it has a release entry with a URL and a SHA-256 checksum. Add entries
// here when a build is actually published; never before. Devnet builds carry
// channel 'devnet' and do not count as a testnet or mainnet release.

export type Release = {
  version: string;
  date: string; // ISO date
  url: string;
  sha256: string;
  notes: string[];
  channel?: 'devnet';
  // Further files of the same release (for example a portable build).
  more?: { label: string; url: string; sha256: string }[];
};

export type Platform = {
  id: string;
  name: string;
  kind: string;
  plannedPhase: string;
  install: string[];
  release: Release | null;
  // A working preview that is not a release (no version or checksum yet).
  preview?: { label: string; href: string };
};

export const WALLET_PLATFORMS: Platform[] = [
  {
    id: 'web',
    name: 'Web Wallet',
    kind: 'Runs in the browser; keys stay on your device',
    plannedPhase: 'Public testnet (P3)',
    install: ['Open the official wallet URL published on this page.', 'Create a wallet and write down the recovery phrase offline.'],
    release: null,
    preview: { label: 'Preview on the devnet', href: '/wallet/try' },
  },
  {
    id: 'extension',
    name: 'Browser Extension',
    kind: 'Chromium and Firefox',
    plannedPhase: 'After the web wallet (P3)',
    install: ['Install only from the store listing linked on this page.', 'Verify the publisher name before installing.'],
    release: null,
  },
  {
    id: 'android',
    name: 'Android Wallet',
    kind: 'Android 10 or later',
    plannedPhase: 'Ecosystem expansion (P7)',
    install: ['Install from the store listing linked here, or verify the APK checksum before sideloading.'],
    release: null,
  },
  {
    id: 'windows',
    name: 'Windows Wallet',
    kind: 'Windows 10 / 11, x64',
    plannedPhase: 'Mainnet preparation (P5)',
    install: [
      'Download the installer and compare its SHA-256 checksum with this page (PowerShell: Get-FileHash <file>).',
      'The build is not code-signed yet: SmartScreen shows "Windows protected your PC". Choose More info, then Run anyway, only after the checksum matches.',
    ],
    release: {
      version: '0.1.0',
      date: '2026-12-05',
      channel: 'devnet',
      url: '/downloads/wallet/0.1.0/pallas-wallet-0.1.0-windows-x64-setup.exe',
      sha256: '6894d4759d542c3ad8703ea5f08cc97058f460d9be7905e79223b1ae1b512f71',
      notes: ['Devnet only (chain 3829100). Not code-signed and not audited.'],
      more: [
        {
          label: 'Portable .exe',
          url: '/downloads/wallet/0.1.0/pallas-wallet-0.1.0-windows-x64-portable.exe',
          sha256: '4243d7ebab44a9f02301521980902d2be7f2b9a29afef8a16abe70f49eb0cede',
        },
      ],
    },
  },
  {
    id: 'macos',
    name: 'macOS Wallet',
    kind: 'macOS 13 or later, Apple silicon and Intel',
    plannedPhase: 'Mainnet preparation (P5)',
    install: ['Download the signed disk image and compare its SHA-256 checksum with this page.'],
    release: null,
  },
  {
    id: 'linux',
    name: 'Linux Wallet',
    kind: 'x86_64 AppImage and .deb',
    plannedPhase: 'Mainnet preparation (P5)',
    install: ['Download the package, verify the checksum with `sha256sum`, then install.'],
    release: null,
  },
];

export const MINING_SOFTWARE: Platform[] = [
  {
    id: 'node',
    name: 'Pallas node (with mining RPC)',
    kind: 'Linux x86_64 / arm64, Docker',
    plannedPhase: 'Public testnet (P3)',
    install: ['Run a full node and enable the mining RPC (eth_getWork / eth_submitWork).'],
    release: null,
  },
  {
    id: 'pool',
    name: 'Reference mining pool',
    kind: 'Stratum, open source',
    plannedPhase: 'Public testnet (P3)',
    install: ['Operators deploy the pool against their own full node.'],
    release: null,
  },
];
