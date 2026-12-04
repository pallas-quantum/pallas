import type { Metadata } from 'next';
import { AlertTriangle, Globe, Laptop, Monitor, Puzzle, Smartphone, Terminal } from 'lucide-react';
import { Card, Container, PageHeader, Pill, SectionHeading } from '@/components/ui';
import { WALLET_PLATFORMS, type Platform } from '@/lib/releases';

export const metadata: Metadata = {
  title: 'Wallet',
  description: 'Official Aetherion wallets: release status, checksums and security guidance.',
};

const ICONS: Record<string, typeof Globe> = { web: Globe, extension: Puzzle, android: Smartphone, windows: Monitor, macos: Laptop, linux: Terminal };

function PlatformCard({ platform }: { platform: Platform }) {
  const Icon = ICONS[platform.id] ?? Globe;
  const release = platform.release;
  return (
    <Card as="article" className="grid content-start gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Icon size={20} className="text-volt" />
          <div>
            <h3 className="font-medium text-starlight">{platform.name}</h3>
            <p className="text-xs text-dusk">{platform.kind}</p>
          </div>
        </div>
        {release ? <Pill tone="ok">v{release.version}</Pill> : <Pill>Not released</Pill>}
      </div>

      {release ? (
        <dl className="grid gap-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-dusk">Released</dt>
            <dd className="font-mono text-starlight">{release.date}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="text-dusk">SHA-256</dt>
            <dd className="break-all font-mono text-xs text-starlight">{release.sha256}</dd>
          </div>
          <a href={release.url} className="mt-1 rounded-lg bg-gradient-to-r from-aether-deep to-volt px-4 py-2 text-center text-sm font-medium text-white">
            Download v{release.version}
          </a>
          <ul className="list-disc pl-5 text-xs text-mist">
            {release.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </dl>
      ) : (
        <dl className="grid gap-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-dusk">Version</dt>
            <dd className="text-mist">None yet</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-dusk">Planned for</dt>
            <dd className="text-right text-mist">{platform.plannedPhase}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-dusk">Checksum</dt>
            <dd className="text-mist">Published with the release</dd>
          </div>
        </dl>
      )}

      <div className="grid gap-1.5 border-t border-rim/70 pt-3">
        <h4 className="text-xs font-medium uppercase tracking-[0.12em] text-dusk">Installation</h4>
        <ol className="list-decimal pl-5 text-sm text-mist">
          {platform.install.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>
    </Card>
  );
}

export default function WalletPage() {
  const anyReleased = WALLET_PLATFORMS.some((p) => p.release);
  return (
    <>
      <PageHeader
        eyebrow="Wallet"
        title="Aetherion wallets"
        intro="Official wallets generate ML-DSA-65 keys on your device and sign transactions locally. Your keys never leave your device."
      />
      <Container className="grid gap-14 py-14">
        {!anyReleased && (
          <Card className="flex gap-3 border-caution/40">
            <AlertTriangle size={20} className="mt-0.5 shrink-0 text-caution" />
            <div className="grid gap-1">
              <h2 className="font-medium text-starlight">No wallet has been released yet</h2>
              <p className="text-sm text-mist">
                Any file or app offered as an "Aetherion wallet" today is not from this project. Releases will appear on this page with a
                version, date and SHA-256 checksum. The web wallet is planned for the public testnet.
              </p>
            </div>
          </Card>
        )}

        <section className="grid gap-6">
          <SectionHeading eyebrow="Platforms" title="Release status" />
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {WALLET_PLATFORMS.map((p) => (
              <PlatformCard key={p.id} platform={p} />
            ))}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card className="grid content-start gap-3">
            <h2 className="text-lg font-medium text-starlight">Security warnings</h2>
            <ul className="grid list-disc gap-2 pl-5 text-sm leading-relaxed text-mist">
              <li>Aetherion will never ask for your recovery phrase or secret key through a website, chat or email.</li>
              <li>Verify the SHA-256 checksum of every download against this page before installing.</li>
              <li>MetaMask and other ECDSA wallets cannot sign Aetherion transactions. A site that asks you to connect one for AET is not genuine.</li>
              <li>A lost key cannot be recovered for a plain account. Store the recovery phrase offline.</li>
              <li>Testnet coins (tAET) have no value and are never sold.</li>
            </ul>
          </Card>
          <Card className="grid content-start gap-3">
            <h2 className="text-lg font-medium text-starlight">Larger keys, explained</h2>
            <p className="text-sm leading-relaxed text-mist">
              ML-DSA-65 public keys are 1,952 bytes and signatures are 3,309 bytes, compared with 33 and 65 bytes for ECDSA. Your
              address stays a familiar 20-byte hex string. Transactions are larger (about 5.3 KB), which the fee schedule accounts for.
            </p>
            <p className="text-sm leading-relaxed text-mist">
              Aetherion wallets will support key rotation: you can replace an account's key without changing its address.
            </p>
          </Card>
        </section>
      </Container>
    </>
  );
}
