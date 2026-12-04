import Link from 'next/link';
import { LogoMark } from './Logo';
import { SITE } from '@/lib/site';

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
      { href: '/developers', label: 'Developer portal' },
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
    <footer className="border-t border-rim/60 bg-abyss">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="grid content-start gap-4">
          <div className="flex items-center gap-2.5">
            <LogoMark size={28} />
            <span className="font-display tracking-[0.22em] text-starlight">AETHERION</span>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-mist">
            An independent Proof-of-Work Layer 1 with post-quantum transaction authentication.
          </p>
          <p className="font-display text-xs tracking-[0.25em] text-aether">BUILT FOR THE QUANTUM ERA.</p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title} className="grid content-start gap-3">
            <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-dusk">{col.title}</h2>
            <ul className="grid gap-2">
              {col.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-mist transition-colors hover:text-starlight">
                    {link.label}
                  </Link>
                </li>
              ))}
              {col.title === 'Project' && SITE.githubUrl && (
                <li>
                  <a href={SITE.githubUrl} className="text-sm text-mist hover:text-starlight" rel="noopener noreferrer">
                    Source code
                  </a>
                </li>
              )}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-rim/60">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-3 px-5 py-6 text-xs text-dusk sm:px-8">
          <p>{SITE.phase}. No network is live yet, and nothing has been audited.</p>
          <p>Aetherion uses post-quantum signatures. It does not claim to be quantum-proof.</p>
        </div>
      </div>
    </footer>
  );
}
