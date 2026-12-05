import type { Metadata } from 'next';
import { DevnetWallet } from '@/components/DevnetWallet';
import { PageHeader, Pill, Section } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Devnet wallet',
  description: 'Try a Pallas wallet against a local devnet: ML-DSA-65 keys and type-0x50 transfers signed in your browser.',
};

const STEPS = [
  'Start the devnet node from the repository: bash node/start-devnet.sh. It mines to the public test key, which funds the faucet.',
  'Create a wallet. The seed, key and address are made in this browser; nothing is sent anywhere but your own node.',
  'Take 5 PAL from the faucet, then send some to a second wallet (open this page in a private window to make one).',
];

export default function DevnetWalletPage() {
  return (
    <>
      <PageHeader
        eyebrow="Wallet"
        title="Devnet wallet"
        intro="A working Pallas wallet for the local development network. Keys are ML-DSA-65 and every transfer is a type-0x50 transaction signed in your browser."
      >
        <div className="pt-2">
          <Pill tone="caution">Devnet only. Devnet PAL has no value, and the seed is stored unencrypted in this browser.</Pill>
        </div>
      </PageHeader>

      <Section label="Your wallet" id="wallet">
        <DevnetWallet />
      </Section>

      <Section label="How to try it" id="how">
        <ol className="grid max-w-2xl gap-3 text-mist">
          {STEPS.map((s, i) => (
            <li key={s} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-2">
              <span className="font-mono text-sm text-dusk">{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
