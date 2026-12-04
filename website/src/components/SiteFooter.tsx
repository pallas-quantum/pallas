import Link from 'next/link';
import { LogoMark } from './Logo';
import { SITE } from '@/lib/site';

// Deliberately quiet: same ground as the page, muted text, no accent colour.
const COLUMNS = [
  {
    title: 'Network',
    links: [
      { href: '/network', label: 'Network status' },
      { href: '/explorer', label: 'Explorer' },
      { href: '/mining', label: 'Mining' },
      { href: '/tokenomics', label: 'Tokenomics' },
    ],
  },
  {
    title: 'Build',
    links: [
      { href: '/developers', label: 'Developers' },
      { href: '/docs', label: 'Documentation' },
      { href: '/docs/rpc', label: 'RPC reference' },
      { href: '/wallet', label: 'Wallets' },
    ],
  },
  {
    title: 'Project',
    links: [
      { href: '/roadmap', label: 'Roadmap' },
      { href: '/about', label: 'About' },
      { href: '/docs/introduction', label: 'Introduction' },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-8 border-t border-rim/40">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1.5fr_repeat(3,1fr)]">
        <div className="grid content-start gap-3">
          <div className="flex items-center gap-2.5 opacity-70">
            <LogoMark size={24} />
            <span className="font-brand text-sm tracking-[0.28em] text-mist">PALLAS</span>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-dusk">
            An independent Proof-of-Work Layer 1 with post-quantum transaction authentication.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title} className="grid content-start gap-3">
            <h2 className="text-[0.68rem] font-medium uppercase tracking-[0.2em] text-dusk/80">{col.title}</h2>
            <ul className="grid gap-2">
              {col.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-dusk transition-colors hover:text-mist">
                    {link.label}
                  </Link>
                </li>
              ))}
              {col.title === 'Project' && SITE.githubUrl && (
                <li>
                  <a href={SITE.githubUrl} className="text-sm text-dusk hover:text-mist" rel="noopener noreferrer">
                    Source code
                  </a>
                </li>
              )}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-3 border-t border-rim/30 px-5 py-5 text-xs text-dusk/80 sm:px-8">
        <p>{SITE.phase}. No network is live yet, and nothing has been audited.</p>
        <p>Post-quantum signatures, not a claim of quantum-proof security.</p>
      </div>
    </footer>
  );
}
