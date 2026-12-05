import type { Metadata } from 'next';
import { DevnetWallet } from '@/components/DevnetWallet';
import { PageHeader, Pill, Section } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Web wallet',
  description: 'Try a Pallas wallet on the public testnet or devnet: ML-DSA-65 keys and type-0x50 transfers signed in your browser.',
};

const STEPS = [
  'Create a wallet. The seed, key and address are made in this browser and never sent to the site.',
  'Take 5 tPAL (testnet) or 5 PAL (devnet) from the faucet. It arrives with the next block, about 15 seconds.',
  'Send some to a second wallet: open this page in a private window to make one, and paste its address.',
]

export default async function DevnetWalletPage({ searchParams }: { searchParams: Promise<{ net?: string }> }) {
  const { net } = await searchParams;
  return (
    <>
      <PageHeader
        eyebrow="Wallet"
        title="Web wallet"
        intro="A working Pallas wallet on the public testnet and devnet. Keys are ML-DSA-65 and every transfer is a type-0x50 transaction signed in your browser."
      >
        <div className="pt-2">
          <Pill tone="caution">Testnet and devnet coins have no value and either chain may be reset. The seed is stored unencrypted in this browser.</Pill>
        </div>
      </PageHeader>

      <Section label="Your wallet" id="wallet">
        <DevnetWallet initialNet={net === 'devnet' ? 'devnet' : 'testnet'} />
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
