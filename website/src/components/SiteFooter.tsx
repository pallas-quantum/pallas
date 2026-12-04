import Link from 'next/link';
import { FramedImage } from './FramedImage';
import { LogoMark } from './Logo';
import { SITE } from '@/lib/site';

// Quiet by design: muted text, no accent colour, same 12-column grid as the sections.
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
    <footer className="mx-auto w-full max-w-none border-t border-rim/45">
      <div className="grid gap-10 px-5 py-14 md:grid-cols-12 md:gap-10 md:px-10 xl:px-16">
        <div className="grid content-start gap-8 md:col-span-3">
          <Link href="/" className="flex w-fit items-center gap-2.5 opacity-75 transition-opacity hover:opacity-100">
            <LogoMark size={22} />
            <span className="font-brand text-sm tracking-[0.28em] text-mist">PALLAS</span>
          </Link>
          <div className="max-w-xs">
            <FramedImage image="hero-fresco" focus="object-[50%_45%]" caption="The offering" />
          </div>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title} className="grid content-start gap-3 md:col-span-3">
            <h2 className="text-sm text-dusk">{col.title}</h2>
            <ul className="grid gap-2">
              {col.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-dusk/90 transition-colors hover:text-mist">
                    {link.label}
                  </Link>
                </li>
              ))}
              {col.title === 'Project' && SITE.githubUrl && (
                <li>
                  <a href={SITE.githubUrl} className="text-sm text-dusk/90 hover:text-mist" rel="noopener noreferrer">
                    Source code
                  </a>
                </li>
              )}
            </ul>
          </div>
        ))}
      </div>
      <div className="grid gap-2 border-t border-rim/45 px-5 py-5 text-xs text-dusk/80 md:grid-cols-12 md:gap-10 md:px-10 xl:px-16">
        <p className="md:col-span-6">{SITE.phase}. No public network is live yet, and nothing has been audited.</p>
        <p className="md:col-span-6 md:text-right">Post-quantum signatures, not a claim of quantum-proof security.</p>
      </div>
    </footer>
  );
}
