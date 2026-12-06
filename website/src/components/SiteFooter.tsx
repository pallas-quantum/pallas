import Link from 'next/link';
import { LogoMark } from './Logo';
import { SITE } from '@/lib/site';

// Quiet by design: muted text, no accent colour, same 12-column grid as the sections.
const COLUMNS = [
  {
    title: 'Network',
    links: [
      { href: '/network', label: 'Network status' },
      { href: SITE.explorerUrl, label: 'Explorer' },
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
      { href: '/code-signing', label: 'Code signing' },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="relative isolate mx-auto w-full max-w-none overflow-hidden border-t border-rim/45">
      {/* The Offering fresco as a dimmed backdrop; it fades in from the page above so the links stay legible. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/hero-fresco-1280.webp"
        srcSet="/brand/hero-fresco-768.webp 768w, /brand/hero-fresco-1280.webp 1280w, /brand/hero-fresco-1920.webp 1920w"
        sizes="100vw"
        alt=""
        width={1920}
        height={1081}
        loading="lazy"
        className="absolute inset-0 -z-20 h-full w-full select-none object-cover object-[50%_62%]"
        draggable={false}
      />
      <div className="absolute inset-0 -z-10 bg-[rgba(0,0,0,0.62)]" />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#000000_0%,transparent_45%,rgba(0,0,0,0.55)_100%)]" />
      <div className="grid gap-10 px-5 py-14 md:grid-cols-12 md:gap-10 md:px-10 xl:px-16">
        <div className="grid content-start gap-3 md:col-span-3">
          <Link href="/" className="flex w-fit items-center gap-2.5 opacity-75 transition-opacity hover:opacity-100">
            <LogoMark size={22} />
            <span className="font-brand text-sm tracking-[0.28em] text-mist">PALLAS</span>
          </Link>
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
              {col.title === 'Project' && (
                <li>
                  <a href={SITE.x.url} className="text-sm text-dusk/90 hover:text-mist" rel="noopener noreferrer me">
                    X (@{SITE.x.handle})
                  </a>
                </li>
              )}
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
        <p className="md:col-span-6">{SITE.phase}. The testnet and devnet are previews; mainnet is not live, and nothing has been audited.</p>
        <p className="md:col-span-6 md:text-right">Post-quantum signatures, not a claim of quantum-proof security.</p>
      </div>
    </footer>
  );
}
