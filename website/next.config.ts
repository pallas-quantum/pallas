import type { NextConfig } from 'next';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

// The block explorers live in app/scan and are served on devnet.pallas.re and
// testnet.pallas.re.
// On that host every page path is rewritten into /scan; on pallas.re, /scan
// and the old /explorer pages redirect to the explorer host.
const EXPLORER_HOST = { type: 'host' as const, value: '(?<net>devnet|testnet)\.(pallas\.re|localhost)' };
const EXPLORER_URL = (process.env.NEXT_PUBLIC_EXPLORER_URL?.trim() || 'https://devnet.pallas.re').replace(/\/$/, '');

const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  reactStrictMode: true,
  async rewrites() {
    return {
      beforeFiles: [
        // Public JSON-RPC at https://<net>.pallas.re/rpc
        { source: '/rpc', has: [EXPLORER_HOST], destination: '/api/:net/rpc' },
        { source: '/', has: [EXPLORER_HOST], destination: '/scan' },
        {
          source: '/:path((?!_next|api|brand|scan|icon\.svg|apple-icon\.png|favicon\.ico|robots\.txt|sitemap\.xml).*)',
          has: [EXPLORER_HOST],
          destination: '/scan/:path',
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [
      { source: '/scan/:path*', missing: [EXPLORER_HOST], destination: `${EXPLORER_URL}/:path*`, permanent: false },
      // The explorer used to live at pallas.re/explorer.
      { source: '/explorer/:path*', missing: [EXPLORER_HOST], destination: `${EXPLORER_URL}/:path*`, permanent: false },
    ];
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default config;
