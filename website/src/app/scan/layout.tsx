import type { Metadata } from 'next';
import { NETWORKS } from '@/lib/networks';
import { NET_NAME, scanNet } from '@/lib/scan/net';
import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { SearchBar } from '@/components/scan/ui';
import { KEY_REGISTRY } from '@/lib/scan/data';
import { SITE } from '@/lib/site';

// Chrome for the block explorers. Served on devnet.pallas.re and testnet.pallas.re,
// where every path is rewritten into /scan (next.config.ts), so links here are
// host-relative; the host decides which network is shown.
export async function generateMetadata(): Promise<Metadata> {
  const net = await scanNet();
  const info = NETWORKS[net];
  return {
    title: { default: `Pallas ${NET_NAME[net]} Explorer`, template: `%s · Pallas ${NET_NAME[net]} Explorer` },
    description: `Blocks, transactions and accounts on the ${info.name} (chain ${info.chainId}), with ML-DSA-65 signature details.`,
    robots: { index: true, follow: true },
  };
}

const NAV = [
  { href: '/', label: 'Home' },
  { href: '/blocks', label: 'Blocks' },
  { href: '/txs', label: 'Transactions' },
  { href: '/miners', label: 'Miners' },
  { href: `/address/${KEY_REGISTRY}`, label: 'Key registry' },
];

export default async function ScanLayout({ children }: { children: React.ReactNode }) {
  const net = await scanNet();
  const info = NETWORKS[net];
  return (
    <>
      <header className="border-b border-rim/60 bg-abyss/80">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <Link href="/" aria-label={`Pallas ${NET_NAME[net].toLowerCase()} explorer home`} className="flex items-center gap-3">
            <Logo />
            <span className="rounded-[4px] border border-rim-strong px-2 py-0.5 text-[0.7rem] uppercase tracking-[0.14em] text-mist">{NET_NAME[net]} explorer</span>
          </Link>
          <nav aria-label="Explorer" className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="text-mist hover:text-marble">
                {n.label}
              </Link>
            ))}
            <Link href="/faucet" className="rounded-[4px] border border-rim-strong px-3 py-1 text-starlight hover:border-mist">
              Get {info.symbol}
            </Link>
          </nav>
        </div>
        <div className="border-t border-rim/40">
          <div className="mx-auto flex w-full max-w-7xl items-center gap-4 px-4 py-2.5 sm:px-6">
            <span className="hidden shrink-0 items-center gap-2 text-xs text-dusk md:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-ok motion-safe:animate-pulse-soft" /> {info.name} · chain {info.chainId}
            </span>
            <div className="ml-auto w-full max-w-xl">
              <SearchBar />
            </div>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
      <footer className="border-t border-rim/60">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-dusk sm:px-6">
          <p>
            Read directly from a Pallas {net} node. {info.symbol} has no value and the chain may be reset. Nothing here is audited.{' '}
            <a href={net === 'testnet' ? NETWORKS.devnet.explorerUrl : NETWORKS.testnet.explorerUrl} className="hover:text-mist">
              Switch to the {net === 'testnet' ? 'devnet' : 'testnet'} explorer
            </a>
          </p>
          <p className="flex gap-4">
            <a href={SITE.url} className="hover:text-mist">pallas.re</a>
            <a href={`${SITE.url}/docs`} className="hover:text-mist">Docs</a>
            <a href={SITE.x.url} className="hover:text-mist" rel="noopener noreferrer">@{SITE.x.handle}</a>
          </p>
        </div>
      </footer>
    </>
  );
}
