import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { LinkButton, PageHeader, Pill, Section } from '@/components/ui';
import { WALLET_PLATFORMS, type Platform } from '@/lib/releases';

export const metadata: Metadata = {
  title: 'Wallet',
  description: 'Official Pallas wallets: release status, checksums and security guidance.',
};

const WARNINGS = [
  'Pallas will never ask for your recovery phrase or secret key through a website, chat or email.',
  'Compare the SHA-256 checksum of every download with this page before installing it.',
  'MetaMask and other ECDSA wallets cannot sign Pallas transactions. A site that asks you to connect one for PAL is not genuine.',
  'A lost key cannot be recovered for a plain account. Keep the recovery phrase offline.',
  'Testnet coins (tPAL) have no value and are never sold.',
];

function PlatformRow({ platform }: { platform: Platform }) {
  const release = platform.release;
  return (
    <div className="grid gap-x-6 gap-y-3 border-b border-rim/45 py-5 last:border-0 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="grid gap-0.5">
        <span className="text-starlight">{platform.name}</span>
        <span className="text-xs text-dusk">{platform.kind}</span>
      </div>
      <div className="grid content-start gap-1">
        {release ? (
          <>
            <Pill tone={release.channel === 'devnet' ? 'aether' : 'ok'}>
              {release.channel === 'devnet' ? 'Devnet preview' : 'Release'} v{release.version}, {release.date}
            </Pill>
            <a href={release.url} className="w-fit text-sm text-aether hover:text-marble" download>
              Download installer
            </a>
            {release.more?.map((f) => (
              <a key={f.url} href={f.url} className="w-fit text-sm text-aether hover:text-marble" download>
                {f.label}
              </a>
            ))}
            {release.notes.map((n) => (
              <span key={n} className="text-xs text-dusk">
                {n}
              </span>
            ))}
          </>
        ) : platform.preview ? (
          <>
            <Pill tone="aether">{platform.preview.label}</Pill>
            <Link href={platform.preview.href} className="w-fit text-sm text-aether hover:text-marble">
              Try it
            </Link>
          </>
        ) : (
          <Pill>Not released</Pill>
        )}
      </div>
      <div className="grid content-start gap-1 text-sm">
        {release ? (
          <>
            <span className="text-xs text-dusk">SHA-256{release.more ? ' (installer)' : ''}</span>
            <span className="break-all font-mono text-xs text-starlight">{release.sha256}</span>
            {release.more?.map((f) => (
              <span key={f.url} className="grid gap-1 pt-1">
                <span className="text-xs text-dusk">SHA-256 ({f.label.toLowerCase()})</span>
                <span className="break-all font-mono text-xs text-starlight">{f.sha256}</span>
              </span>
            ))}
          </>
        ) : (
          <>
            <span className="text-xs text-dusk">Planned for</span>
            <span className="text-mist">{platform.plannedPhase}</span>
          </>
        )}
      </div>
    </div>
  );
}

export default function WalletPage() {
  const anyReleased = WALLET_PLATFORMS.some((p) => p.release && p.release.channel !== 'devnet');
  return (
    <>
      <PageHeader
        eyebrow="Wallet"
        title="Pallas wallets"
        intro="Official wallets generate ML-DSA-65 keys on your device and sign transactions locally. Your keys never leave your device."
      >
        {!anyReleased && (
          <div className="pt-2">
            <Pill tone="caution">No mainnet wallet has been released; the builds below are testnet and devnet previews. Only the downloads listed on this page come from this project.</Pill>
          </div>
        )}
      </PageHeader>

      <Section label="Try it on the devnet" id="devnet">
        <div className="grid max-w-2xl gap-4">
          <p className="text-mist">
            A preview of the web wallet works today on the public devnet: create an ML-DSA-65 wallet, take PAL from the faucet and
            send a type-0x50 transfer, all signed in your browser.
          </p>
          <div>
            <LinkButton href="/wallet/try">
              Open the devnet wallet <ArrowRight size={16} />
            </LinkButton>
          </div>
        </div>
      </Section>

      <Section label="Release status" id="releases">
        <div className="border-y border-rim/45">
          {WALLET_PLATFORMS.map((p) => (
            <PlatformRow key={p.id} platform={p} />
          ))}
        </div>
        <p className="mt-4 max-w-2xl text-sm text-dusk">
          Each build is listed here with its version, date and SHA-256 checksum. Devnet previews work only on the public devnet,
          where PAL has no value.
        </p>
      </Section>

      <Section label="Installing a release" id="install">
        <ol className="grid max-w-2xl gap-3 text-mist">
          {[
            'Download only from a link on this page or a store listing linked from it.',
            'Compute the file’s SHA-256 checksum and compare it with the value listed here.',
            'Create a wallet and write the recovery phrase down offline before funding it.',
          ].map((step, i) => (
            <li key={step} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-2">
              <span className="font-mono text-sm text-dusk">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 max-w-2xl text-sm text-dusk">
          How releases are built and signed, and what the desktop wallet sends over the network:{' '}
          <a href="/code-signing" className="text-aether hover:text-marble">code signing policy</a>.
        </p>
      </Section>

      <Section label="Security warnings" id="security">
        <ul className="border-y border-rim/45">
          {WARNINGS.map((w) => (
            <li key={w} className="border-b border-rim/45 py-4 text-mist last:border-0">
              {w}
            </li>
          ))}
        </ul>
      </Section>

      <Section label="Key sizes" id="keys">
        <div className="grid max-w-2xl gap-4 text-mist">
          <p className="font-display text-[1.75rem] leading-[1.2] text-marble sm:text-[2.1rem]">
            Your address stays a familiar 20-byte hex string. The keys behind it are larger.
          </p>
          <p>
            ML-DSA-65 public keys are 1,952 bytes and signatures 3,309 bytes, compared with 33 and 65 bytes for ECDSA. A transfer is
            about 5.3 KB, which the fee schedule accounts for. Pallas wallets will support key rotation: you can replace an
            account’s key without changing its address.
          </p>
        </div>
      </Section>
    </>
  );
}
