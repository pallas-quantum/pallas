import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BookOpen, Download } from 'lucide-react';
import { HeroStatue } from '@/components/HeroStatue';
import { LatticeField } from '@/components/LatticeField';
import { NetworkNotice, NetworkStatusPill } from '@/components/network';
import { Container, Eyebrow, LinkButton, MILESTONE_TONE, Pill, SectionHeading } from '@/components/ui';
import { getNetworkSnapshot, type NetworkSnapshot } from '@/lib/network';
import { formatDifficulty, formatInt, shortHash, timeAgo } from '@/lib/format';
import { PROTOCOL } from '@/lib/site';
import { ROADMAP, STATUS_LABEL } from '@/lib/roadmap';

export const dynamic = 'force-dynamic';

const PILLARS = [
  {
    title: 'Post-quantum signatures',
    body: 'Every transaction is authenticated with ML-DSA-65 (NIST FIPS 204). ECDSA transactions are invalid from genesis, so no account depends on elliptic-curve keys.',
    href: '/docs/ml-dsa-65',
  },
  {
    title: 'Proof of Work',
    body: 'Permissionless Ethash mining with a 15-second target. ASERT difficulty held a 15.01 s average in simulation and recovers from hash-rate shocks within hundreds of blocks.',
    href: '/docs/consensus',
  },
  {
    title: 'EVM-compatible',
    body: 'Solidity, the ABI, gas accounting, receipts and logs work as developers expect. Only the way transactions are signed changes.',
    href: '/developers',
  },
];

const ECOSYSTEM = [
  { title: 'Network', body: 'Live status of mainnet and testnet, read from node RPC.', href: '/network' },
  { title: 'Explorer', body: 'Blocks, transactions and accounts, including PQ signature data.', href: '/explorer' },
  { title: 'Wallets', body: 'Local key custody with ML-DSA-65 signing, with release status per platform.', href: '/wallet' },
  { title: 'Developers', body: 'RPC, SDK plans, and an in-browser signing playground.', href: '/developers' },
];

function NetworkColumn({ snapshot }: { snapshot: NetworkSnapshot }) {
  const live = snapshot.state === 'live';
  return (
    <div className="grid gap-5 py-7 sm:px-8 sm:first:pl-0">
      <div className="flex items-center justify-between gap-3">
        <span className="font-display text-2xl text-starlight">{snapshot.network.name}</span>
        <NetworkStatusPill snapshot={snapshot} />
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
        <div className="grid gap-1">
          <dt className="text-[0.7rem] uppercase tracking-[0.18em] text-dusk">Chain ID</dt>
          <dd className="font-mono text-lg text-starlight">{snapshot.network.chainId}</dd>
        </div>
        <div className="grid gap-1">
          <dt className="text-[0.7rem] uppercase tracking-[0.18em] text-dusk">{live ? 'Block height' : 'Status'}</dt>
          <dd className={live ? 'font-mono text-lg text-starlight' : 'text-mist'}>
            {live ? formatInt(snapshot.blockNumber) : snapshot.state === 'not-launched' ? 'Not launched' : 'Node unavailable'}
          </dd>
        </div>
        {live && (
          <>
            <div className="grid gap-1">
              <dt className="text-[0.7rem] uppercase tracking-[0.18em] text-dusk">Avg block time</dt>
              <dd className="font-mono text-lg text-starlight">{snapshot.averageBlockTime ? `${snapshot.averageBlockTime.toFixed(1)} s` : '—'}</dd>
            </div>
            <div className="grid gap-1">
              <dt className="text-[0.7rem] uppercase tracking-[0.18em] text-dusk">Difficulty</dt>
              <dd className="font-mono text-lg text-starlight">{formatDifficulty(snapshot.difficulty)}</dd>
            </div>
          </>
        )}
      </dl>
    </div>
  );
}

export default async function HomePage() {
  const [mainnet, testnet] = await Promise.all([getNetworkSnapshot('mainnet'), getNetworkSnapshot('testnet')]);
  const liveForActivity = [testnet, mainnet].find((s) => s.state === 'live');

  return (
    <>
      {/* Hero banner */}
      <section className="relative isolate overflow-hidden border-b border-rim/40">
        <LatticeField className="absolute inset-0 -z-20 h-full w-full opacity-40" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_72%_45%,rgba(109,92,232,0.28),transparent_50%),radial-gradient(ellipse_at_10%_90%,rgba(91,149,255,0.10),transparent_45%),linear-gradient(180deg,transparent_60%,#04060c)]" />
        <Container className="grid items-center gap-6 pb-16 pt-10 sm:pt-14 lg:min-h-[640px] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.95fr)] lg:gap-4 lg:py-10">
          <div className="order-2 grid gap-7 lg:order-1">
            <div className="flex flex-wrap items-center gap-3">
              <Pill tone="aether">Phase 1 · Protocol research</Pill>
              <span className="text-xs text-dusk">No network is live yet</span>
            </div>
            <h1 className="font-display text-[2.9rem] font-medium leading-[1.02] text-marble sm:text-7xl lg:text-[5.2rem]">
              The next era of <em className="font-display italic text-aether">blockchain</em> security
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-mist">
              A decentralized Layer 1 built with Proof of Work and post-quantum cryptographic authentication.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <LinkButton href="/network">
                Explore Network <ArrowRight size={16} />
              </LinkButton>
              <LinkButton href="/wallet" variant="secondary">
                <Download size={16} /> Download Wallet
              </LinkButton>
              <LinkButton href="/docs" variant="ghost" className="px-3">
                <BookOpen size={16} /> Read Documentation
              </LinkButton>
            </div>
            <dl className="mt-2 grid max-w-xl grid-cols-3 gap-4 border-t border-rim/60 pt-6">
              {[
                ['Signature', 'ML-DSA-65'],
                ['Consensus', 'Proof of Work'],
                ['Execution', 'EVM'],
              ].map(([k, v]) => (
                <div key={k} className="grid gap-1">
                  <dt className="text-[0.68rem] uppercase tracking-[0.2em] text-dusk">{k}</dt>
                  <dd className="text-sm text-starlight sm:text-base">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="order-1 mx-auto w-full max-w-[300px] sm:max-w-[400px] lg:order-2 lg:max-w-[560px]">
            <HeroStatue />
          </div>
        </Container>
      </section>

      <Container className="grid gap-28 py-24">
        <section aria-labelledby="stats-title" className="grid gap-6">
          <SectionHeading
            id="stats-title"
            eyebrow="Network statistics"
            title="Read from the chain, or not shown at all"
            intro="Figures appear here only when a node answers. Until the testnet launches, each network shows its planned chain ID and status."
          />
          <div className="grid divide-y divide-rim/60 border-y border-rim/60 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <NetworkColumn snapshot={mainnet} />
            <NetworkColumn snapshot={testnet} />
          </div>
        </section>

        <section aria-labelledby="pillars-title" className="grid gap-10">
          <SectionHeading id="pillars-title" eyebrow="Technology" title="Three decisions define the chain" />
          <div className="grid gap-10 md:grid-cols-3 md:gap-8">
            {PILLARS.map(({ title, body, href }) => (
              <article key={title} className="grid content-start gap-4 border-t border-aether/40 pt-6">
                <h3 className="font-display text-[1.7rem] leading-tight text-starlight">{title}</h3>
                <p className="text-[0.95rem] leading-relaxed text-mist">{body}</p>
                <Link href={href} className="inline-flex w-fit items-center gap-1.5 text-sm text-starlight underline decoration-rim-strong underline-offset-4 hover:decoration-aether">
                  Learn more <ArrowRight size={14} />
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="pq-title" className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="grid gap-6">
            <SectionHeading
              id="pq-title"
              eyebrow="Post-quantum authentication"
              title="Larger keys, stronger assumptions"
              intro={
                <p>
                  Shor's algorithm breaks the elliptic-curve signatures most blockchains use. ML-DSA rests on module-lattice problems
                  for which no efficient quantum attack is known. The price is size: a Pallas transfer is about 48 times larger than an
                  Ethereum one, and the protocol prices that explicitly.
                </p>
              }
            />
            <LinkButton href="/developers#playground" variant="secondary" className="w-fit">
              Sign a transaction in your browser <ArrowRight size={16} />
            </LinkButton>
          </div>
          <div className="grid gap-6 rounded-2xl border border-rim/70 bg-deep/40 p-6 sm:p-8">
            {[
              { label: 'Public key', pq: PROTOCOL.publicKeyBytes, ec: 33 },
              { label: 'Signature', pq: PROTOCOL.signatureBytes, ec: 65 },
              { label: 'Transfer transaction', pq: PROTOCOL.transferBytes, ec: 110 },
            ].map((row) => (
              <div key={row.label} className="grid gap-2.5">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="text-starlight">{row.label}</span>
                  <span className="font-mono text-xs text-dusk">bytes</span>
                </div>
                <div className="grid grid-cols-[5.5rem_minmax(0,1fr)_3.5rem] items-center gap-x-3 gap-y-2 text-xs">
                  <span className="text-aether">ML-DSA-65</span>
                  <span className="h-1.5 rounded-full bg-gradient-to-r from-aether to-volt" style={{ width: `${(row.pq / PROTOCOL.transferBytes) * 100}%` }} />
                  <span className="text-right font-mono text-starlight">{formatInt(row.pq)}</span>
                  <span className="text-dusk">ECDSA</span>
                  <span className="h-1.5 min-w-[3px] rounded-full bg-rim-strong" style={{ width: `${(row.ec / PROTOCOL.transferBytes) * 100}%` }} />
                  <span className="text-right font-mono text-mist">≈{row.ec}</span>
                </div>
              </div>
            ))}
            <p className="text-xs text-dusk">Sizes from FIPS 204 and the published Pallas test vectors.</p>
          </div>
        </section>

        <section aria-labelledby="eco-title" className="grid gap-8">
          <SectionHeading id="eco-title" eyebrow="Ecosystem" title="Infrastructure around the chain" />
          <ul className="grid border-t border-rim/60">
            {ECOSYSTEM.map(({ title, body, href }) => (
              <li key={title}>
                <Link
                  href={href}
                  className="group grid gap-1 border-b border-rim/60 py-6 transition-colors hover:bg-deep/40 sm:grid-cols-[14rem_minmax(0,1fr)_auto] sm:items-center sm:gap-6 sm:px-3"
                >
                  <span className="font-display text-2xl text-starlight">{title}</span>
                  <span className="text-[0.95rem] text-mist">{body}</span>
                  <ArrowUpRight size={18} className="hidden text-dusk transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-aether sm:block" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="road-title" className="grid gap-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading id="road-title" eyebrow="Roadmap" title="From research to mainnet" />
            <Link href="/roadmap" className="inline-flex items-center gap-1 text-sm text-starlight underline decoration-rim-strong underline-offset-4 hover:decoration-aether">
              Full roadmap <ArrowRight size={14} />
            </Link>
          </div>
          <ol className="relative grid gap-6 sm:grid-cols-3 lg:grid-cols-6">
            <span className="absolute left-0 right-0 top-[7px] hidden h-px bg-rim/70 lg:block" aria-hidden="true" />
            {ROADMAP.slice(0, 6).map((phase) => (
              <li key={phase.id} className="relative grid content-start gap-3">
                <span
                  className={`h-[15px] w-[15px] rounded-full border-2 ${phase.status === 'in-progress' ? 'border-aether bg-aether/30' : phase.status === 'completed' ? 'border-ok bg-ok/30' : 'border-rim-strong bg-void'}`}
                  aria-hidden="true"
                />
                <span className="font-mono text-xs text-dusk">{phase.id}</span>
                <span className="font-display text-xl leading-tight text-starlight">{phase.title}</span>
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
            <ul className="grid border-t border-rim/60">
              {liveForActivity.latestBlocks.slice(0, 6).map((b) => (
                <li key={b.hash} className="flex flex-wrap items-center justify-between gap-3 border-b border-rim/60 px-1 py-4 text-sm">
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

        <section className="relative isolate overflow-hidden rounded-3xl border border-rim/60 bg-[radial-gradient(ellipse_at_80%_50%,rgba(109,92,232,0.22),transparent_60%)] px-6 py-14 sm:px-12">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/pallas-mark-white.svg" alt="" aria-hidden="true" className="pointer-events-none absolute -bottom-16 right-4 -z-10 hidden h-[140%] w-auto opacity-[0.08] sm:block" />
          <div className="grid max-w-xl gap-5">
            <Eyebrow>Follow the build</Eyebrow>
            <h2 className="font-display text-4xl font-medium leading-tight text-marble sm:text-5xl">Read the specification before anything else.</h2>
            <p className="text-mist">Every parameter, decision and open question is documented, with the alternatives that were rejected.</p>
            <LinkButton href="/docs" className="w-fit">
              Open the documentation <ArrowRight size={16} />
            </LinkButton>
          </div>
        </section>
      </Container>
    </>
  );
}
