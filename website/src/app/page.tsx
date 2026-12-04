import Link from 'next/link';
import { ArrowRight, BookOpen, Boxes, Cpu, Download, Layers, Pickaxe, Radar, ShieldCheck, Wallet } from 'lucide-react';
import { LatticeField } from '@/components/LatticeField';
import { NetworkNotice, NetworkStatusPill } from '@/components/network';
import { Card, Container, LinkButton, MILESTONE_TONE, Pill, SectionHeading, Stat } from '@/components/ui';
import { getNetworkSnapshot, type NetworkSnapshot } from '@/lib/network';
import { formatDifficulty, formatInt, shortHash, timeAgo } from '@/lib/format';
import { PROTOCOL } from '@/lib/site';
import { ROADMAP, STATUS_LABEL } from '@/lib/roadmap';

export const dynamic = 'force-dynamic';

function NetworkSummary({ snapshot }: { snapshot: NetworkSnapshot }) {
  return (
    <Card className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-medium text-starlight">{snapshot.network.name}</h3>
        <NetworkStatusPill snapshot={snapshot} />
      </div>
      {snapshot.state === 'live' ? (
        <div className="grid grid-cols-2 gap-5">
          <Stat label="Block height" value={formatInt(snapshot.blockNumber)} />
          <Stat label="Avg block time" value={snapshot.averageBlockTime ? `${snapshot.averageBlockTime.toFixed(1)} s` : '—'} />
          <Stat label="Difficulty" value={formatDifficulty(snapshot.difficulty)} />
          <Stat label="Peers (RPC node)" value={snapshot.peerCount ?? '—'} />
        </div>
      ) : (
        <dl className="grid grid-cols-2 gap-5 text-sm">
          <div className="grid gap-1">
            <dt className="text-xs uppercase tracking-[0.12em] text-dusk">Chain ID</dt>
            <dd className="font-mono text-lg text-starlight">{snapshot.network.chainId}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="text-xs uppercase tracking-[0.12em] text-dusk">Status</dt>
            <dd className="text-mist">{snapshot.state === 'not-launched' ? 'Not launched' : 'Node unavailable'}</dd>
          </div>
        </dl>
      )}
    </Card>
  );
}

const PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Post-quantum signatures',
    body: 'Every transaction is authenticated with ML-DSA-65 (NIST FIPS 204). ECDSA transactions are invalid from genesis, so no account depends on elliptic-curve keys.',
    href: '/docs/ml-dsa-65',
  },
  {
    icon: Pickaxe,
    title: 'Proof of Work',
    body: 'Permissionless Ethash mining with a 15-second target and ASERT difficulty, which held a 15.01 s average in simulation and recovers from hash-rate shocks within hundreds of blocks.',
    href: '/docs/consensus',
  },
  {
    icon: Layers,
    title: 'EVM-compatible',
    body: 'Solidity, the ABI, gas accounting, receipts and logs work as developers expect. Only transaction signing changes.',
    href: '/developers',
  },
];

const ECOSYSTEM = [
  { icon: Radar, title: 'Network', body: 'Live status of mainnet and testnet, read from node RPC.', href: '/network' },
  { icon: Boxes, title: 'Explorer', body: 'Blocks, transactions and accounts, including PQ signature data.', href: '/explorer' },
  { icon: Wallet, title: 'Wallets', body: 'Local key custody with ML-DSA-65 signing. Release status per platform.', href: '/wallet' },
  { icon: Cpu, title: 'Developers', body: 'RPC, SDK plans, and an in-browser signing playground.', href: '/developers' },
];

export default async function HomePage() {
  const [mainnet, testnet] = await Promise.all([getNetworkSnapshot('mainnet'), getNetworkSnapshot('testnet')]);
  const liveForActivity = [testnet, mainnet].find((s) => s.state === 'live');

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-rim/50">
        <LatticeField className="absolute inset-0 -z-10 h-full w-full opacity-80" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_20%,rgba(109,92,232,0.22),transparent_55%),radial-gradient(ellipse_at_80%_70%,rgba(91,149,255,0.14),transparent_55%)]" />
        <Container className="grid gap-8 py-20 sm:py-28 lg:py-32">
          <div className="flex flex-wrap items-center gap-3">
            <Pill tone="aether">Phase 1 · Protocol research</Pill>
            <span className="text-xs text-dusk">No network is live yet</span>
          </div>
          <h1 className="max-w-4xl font-display text-4xl font-semibold leading-[1.08] tracking-[0.04em] text-starlight sm:text-6xl lg:text-7xl">
            The next era of blockchain security
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-mist sm:text-xl">
            A decentralized Layer 1 built with Proof of Work and post-quantum cryptographic authentication.
          </p>
          <p className="max-w-2xl text-sm leading-relaxed text-dusk">
            Aetherion signs every transaction with ML-DSA-65, the NIST FIPS 204 lattice signature, and runs Solidity contracts on an
            EVM secured by permissionless Ethash mining.
          </p>
          <div className="flex flex-wrap gap-3">
            <LinkButton href="/network">
              Explore Network <ArrowRight size={16} />
            </LinkButton>
            <LinkButton href="/wallet" variant="secondary">
              <Download size={16} /> Download Wallet
            </LinkButton>
            <LinkButton href="/docs" variant="secondary">
              <BookOpen size={16} /> Read Documentation
            </LinkButton>
          </div>
          <p className="font-display text-xs tracking-[0.35em] text-aether">BUILT FOR THE QUANTUM ERA.</p>
        </Container>
      </section>

      <Container className="grid gap-24 py-20">
        <section aria-labelledby="stats-title" className="grid gap-8">
          <SectionHeading
            id="stats-title"
            eyebrow="Network statistics"
            title="Read from the chain, or not shown at all"
            intro="Figures appear here only when a node answers. Until the testnet launches, each network shows its planned chain ID and status."
          />
          <div className="grid gap-5 md:grid-cols-2">
            <NetworkSummary snapshot={mainnet} />
            <NetworkSummary snapshot={testnet} />
          </div>
        </section>

        <section aria-labelledby="pillars-title" className="grid gap-8">
          <SectionHeading id="pillars-title" eyebrow="Technology" title="Three decisions define the chain" />
          <div className="grid gap-5 md:grid-cols-3">
            {PILLARS.map(({ icon: Icon, title, body, href }) => (
              <Card key={title} as="article" className="grid content-start gap-4">
                <Icon size={22} className="text-aether" />
                <h3 className="text-lg font-medium text-starlight">{title}</h3>
                <p className="text-sm leading-relaxed text-mist">{body}</p>
                <Link href={href} className="inline-flex items-center gap-1 text-sm text-volt hover:underline">
                  Learn more <ArrowRight size={14} />
                </Link>
              </Card>
            ))}
          </div>
        </section>

        <section aria-labelledby="pq-title" className="grid items-center gap-10 lg:grid-cols-2">
          <div className="grid gap-5">
            <SectionHeading
              id="pq-title"
              eyebrow="Post-quantum authentication"
              title="Larger keys, stronger assumptions"
              intro={
                <p>
                  Shor's algorithm breaks the elliptic-curve signatures most blockchains use. ML-DSA rests on module-lattice problems
                  for which no efficient quantum attack is known. The price is size: an Aetherion transfer is about 48 times larger than
                  an Ethereum one, and the protocol prices that explicitly.
                </p>
              }
            />
            <LinkButton href="/developers#playground" variant="secondary" className="w-fit">
              Sign a transaction in your browser <ArrowRight size={16} />
            </LinkButton>
          </div>
          <Card className="grid gap-4">
            {[
              { label: 'Public key', pq: PROTOCOL.publicKeyBytes, ec: 33 },
              { label: 'Signature', pq: PROTOCOL.signatureBytes, ec: 65 },
              { label: 'Transfer transaction', pq: PROTOCOL.transferBytes, ec: 110 },
            ].map((row) => (
              <div key={row.label} className="grid gap-2">
                <div className="flex justify-between text-sm">
                  <span className="text-mist">{row.label}</span>
                  <span className="font-mono text-xs text-dusk">bytes</span>
                </div>
                <div className="grid grid-cols-[5.5rem_minmax(0,1fr)_4rem] items-center gap-3 text-xs">
                  <span className="text-aether">ML-DSA-65</span>
                  <span className="h-2 rounded-full bg-gradient-to-r from-aether-deep to-volt" style={{ width: `${(row.pq / PROTOCOL.transferBytes) * 100}%` }} />
                  <span className="text-right font-mono text-starlight">{formatInt(row.pq)}</span>
                  <span className="text-dusk">ECDSA</span>
                  <span className="h-2 min-w-[3px] rounded-full bg-rim-strong" style={{ width: `${(row.ec / PROTOCOL.transferBytes) * 100}%` }} />
                  <span className="text-right font-mono text-mist">≈{row.ec}</span>
                </div>
              </div>
            ))}
            <p className="text-xs text-dusk">Sizes from FIPS 204 and the published Aetherion test vectors.</p>
          </Card>
        </section>

        <section aria-labelledby="eco-title" className="grid gap-8">
          <SectionHeading id="eco-title" eyebrow="Ecosystem" title="Infrastructure around the chain" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ECOSYSTEM.map(({ icon: Icon, title, body, href }) => (
              <Link key={title} href={href} className="group grid content-start gap-3 rounded-xl border border-rim bg-deep/60 p-5 transition-colors hover:border-aether/60">
                <Icon size={20} className="text-volt" />
                <h3 className="font-medium text-starlight">{title}</h3>
                <p className="text-sm leading-relaxed text-mist">{body}</p>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="road-title" className="grid gap-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading id="road-title" eyebrow="Roadmap" title="From research to mainnet" />
            <Link href="/roadmap" className="inline-flex items-center gap-1 text-sm text-volt hover:underline">
              Full roadmap <ArrowRight size={14} />
            </Link>
          </div>
          <ol className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
            {ROADMAP.slice(0, 6).map((phase) => (
              <li key={phase.id} className="grid content-start gap-2 rounded-xl border border-rim bg-deep/60 p-4">
                <span className="font-mono text-xs text-aether">{phase.id}</span>
                <span className="text-sm font-medium text-starlight">{phase.title}</span>
                <Pill tone={MILESTONE_TONE[phase.status]} className="w-fit">
                  {STATUS_LABEL[phase.status]}
                </Pill>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="activity-title" className="grid gap-8">
          <SectionHeading id="activity-title" eyebrow="Latest network activity" title="Recent blocks" />
          {liveForActivity && liveForActivity.state === 'live' ? (
            <ul className="grid gap-2">
              {liveForActivity.latestBlocks.slice(0, 6).map((b) => (
                <li key={b.hash} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rim bg-deep/60 px-4 py-3 text-sm">
                  <Link href={`/explorer/block/${b.number}?net=${liveForActivity.network.key}`} className="font-mono text-volt hover:underline">
                    #{formatInt(b.number)}
                  </Link>
                  <span className="font-mono text-xs text-dusk">{shortHash(b.hash)}</span>
                  <span className="text-mist">{b.txCount} txs</span>
                  <span className="text-dusk">{timeAgo(b.timestamp)}</span>
                </li>
              ))}
            </ul>
          ) : testnet.state !== 'live' ? (
            <NetworkNotice snapshot={testnet} />
          ) : null}
        </section>
      </Container>
    </>
  );
}
