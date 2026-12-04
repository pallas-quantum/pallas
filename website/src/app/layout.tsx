import type { Metadata, Viewport } from 'next';
import { Cinzel, IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { SITE } from '@/lib/site';
import './globals.css';

const cinzel = Cinzel({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-cinzel', display: 'swap' });
const plex = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-plex', display: 'swap' });
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-plex-mono', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: 'Aetherion: Built for the Quantum Era', template: '%s · Aetherion' },
  description: SITE.description,
  applicationName: 'Aetherion',
  keywords: ['Aetherion', 'post-quantum', 'ML-DSA-65', 'FIPS 204', 'Proof of Work', 'Layer 1', 'EVM', 'blockchain'],
  openGraph: {
    type: 'website',
    siteName: 'Aetherion',
    title: 'Aetherion: Built for the Quantum Era',
    description: SITE.description,
    url: '/',
  },
  twitter: { card: 'summary_large_image', title: 'Aetherion', description: SITE.description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#04060c',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cinzel.variable} ${plex.variable} ${plexMono.variable}`}>
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-shelf focus:px-4 focus:py-2">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
