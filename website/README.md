# Aetherion website

The Aetherion website: landing page, network dashboard, block explorer, wallet and mining pages, developer portal, documentation, tokenomics, roadmap and about.

Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 and Lucide icons.

## Data rules

- Network statistics and explorer data come **only** from the configured node RPC (and optional indexer). When a network's RPC is not configured, the site shows "Coming soon" / "In development" instead of numbers.
- The site checks `eth_chainId` on every query and refuses to show data from a node on another chain.
- Wallet and mining downloads appear only when a release with a URL and SHA-256 checksum is added to `src/lib/releases.ts`.
- Tokenomics figures are computed from the proposed schedule (`src/lib/emission.ts`, tested against `research/tokenomics`) and labelled as proposed.

## Project structure

```
website/
├── content/docs/          # documentation pages (Markdown + front matter)
├── deploy/Caddyfile       # reverse proxy with automatic HTTPS
├── src/
│   ├── app/               # routes: /, /network, /explorer/*, /wallet, /mining,
│   │                      #   /developers, /docs/[slug], /tokenomics, /roadmap, /about,
│   │                      #   /api/health, /api/network/[network], sitemap, robots
│   ├── components/        # header, footer, logo, cards, tables, code blocks,
│   │                      #   network states, docs search, PQ signing playground
│   └── lib/               # config (env), JSON-RPC client, network snapshot, explorer
│                          #   queries, emission, formatting, docs loader, PQ tx codec
├── Dockerfile
└── docker-compose.yml
```

## Configuration

Copy `.env.example` to `.env.local` (development) or `.env` (Docker) and fill in what exists:

| Variable | Purpose |
|---|---|
| `AETHERION_MAINNET_RPC` | Mainnet JSON-RPC URL (server-side only). Empty = not launched. |
| `AETHERION_TESTNET_RPC` | Testnet JSON-RPC URL. Empty = not launched. |
| `AETHERION_EXPLORER_API` | Optional Blockscout-compatible indexer base URL (total transaction count). |
| `AETHERION_CHAIN_ID` / `AETHERION_TESTNET_CHAIN_ID` | Expected chain IDs (default 38291 / 382910). |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for SEO metadata and the sitemap. |
| `NEXT_PUBLIC_GITHUB_URL` | Official repository link. Empty = shown as "not yet published". |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Public contact address. Empty = shown as "not yet published". |

No secrets are required. RPC URLs are never sent to the browser.

## Local development

Requirements: Node.js ≥ 20.9 (22 LTS recommended).

```sh
cd website
npm ci
cp .env.example .env.local
npm run dev            # http://localhost:3000
```

Checks:

```sh
npm test               # emission, search, formatting, PQ codec vs. pqtx-v1 vector
npm run typecheck
npm run build
```

## Production deployment

### Docker Compose with automatic HTTPS

1. Point a DNS record for your domain at the server and open ports 80 and 443.
2. Create `.env` next to `docker-compose.yml`:
   ```sh
   SITE_DOMAIN=aetherion.example
   AETHERION_TESTNET_RPC=http://your-testnet-node:8545
   ```
3. Start:
   ```sh
   docker compose up -d --build
   ```
   Caddy obtains a TLS certificate and proxies to the Next.js server. Check `https://<domain>/api/health`.

### Without Docker

```sh
npm ci && npm run build
node .next/standalone/server.js     # after copying .next/static and public into .next/standalone
```

Run it behind any reverse proxy that terminates TLS (Caddy, nginx), with the environment variables above.

## Not implemented yet

- The explorer indexer: PostgreSQL and Redis are not used yet. They belong with the indexer that will provide address history, token balances, contract verification and burned-fee totals. Today the explorer reads directly from node RPC, with a 5-second in-process cache.
- WebSocket subscriptions. Pages refresh by polling every 15 seconds until a node with `eth_subscribe` is available.
- ethers.js is not used: it cannot parse Aetherion's type-`0x50` transactions, so a minimal JSON-RPC client is used instead.
