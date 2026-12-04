import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { NetworkStatusPill } from '@/components/network';
import { LinkButton, MILESTONE_TONE, Pill, Section } from '@/components/ui';
import { getNetworkSnapshot, type NetworkSnapshot } from '@/lib/network';
import { formatInt, shortHash, timeAgo } from '@/lib/format';
import { PROTOCOL } from '@/lib/site';
import { ROADMAP, STATUS_LABEL } from '@/lib/roadmap';

export const dynamic = 'force-dynamic';

const FACTS = [
  { k: 'Signature', v: 'ML-DSA-65', d: 'NIST FIPS 204' },
  { k: 'Consensus', v: 'Proof of Work', d: 'Ethash, ASERT difficulty' },
  { k: 'Block time', v: '15 s', d: 'target' },
  { k: 'Issuance', v: '16.82M PAL', d: 'scheduled, 0 premine' },
];

const DESIGN = [
  {
    title: 'Post-quantum signatures',
    body: 'Every transaction is authenticated with ML-DSA-65. ECDSA transactions are invalid from genesis, so no account depends on elliptic-curve keys.',
    href: '/docs/ml-dsa-65',
  },
  {
    title: 'Proof of Work',
    body: 'Permissionless Ethash mining with a 15-second target. ASERT difficulty held a 15.01 s average in simulation and recovers from hash-rate shocks within hundreds of blocks.',
    href: '/docs/consensus',
  },
  {
    title: 'EVM execution',
    body: 'Solidity, the ABI, gas accounting, receipts and logs work as on other EVM chains. Only transaction signing changes.',
    href: '/developers',
  },
];

const ECOSYSTEM = [
  { title: 'Network', body: 'Status of mainnet and testnet, read from node RPC', href: '/network' },
  { title: 'Explorer', body: 'Blocks, transactions and accounts', href: '/explorer' },
  { title: 'Wallets', body: 'Release status for each platform', href: '/wallet' },
  { title: 'Developers', body: 'RPC, SDK plans and a signing playground', href: '/developers' },
  { title: 'Documentation', body: 'Specifications, decisions and open questions', href: '/docs' },
];

const SIZES = [
  { label: 'Public key', pq: PROTOCOL.publicKeyBytes, ec: 33 },
  { label: 'Signature', pq: PROTOCOL.signatureBytes, ec: 65 },
  { label: 'Transfer', pq: PROTOCOL.transferBytes, ec: 110 },
];

const lead = 'font-display text-[1.75rem] leading-[1.2] text-marble sm:text-[2.1rem]';
const row = 'border-t border-rim/45';

function NetworkRow({ snapshot }: { snapshot: NetworkSnapshot }) {
  const live = snapshot.state === 'live';
  return (
    <div className={`grid grid-cols-2 gap-4 py-5 sm:grid-cols-[1.2fr_1fr_1fr_1.2fr] sm:items-center ${row}`}>
      <span className="font-display text-2xl text-starlight">{snapshot.network.name}</span>
      <span className="text-right text-sm sm:order-last sm:text-left">
        <NetworkStatusPill snapshot={snapshot} />
      </span>
      <span className="grid gap-0.5">
        <span className="text-xs text-dusk">Chain ID</span>
        <span className="font-mono text-starlight">{snapshot.network.chainId}</span>
      </span>
      <span className="grid gap-0.5">
        <span className="text-xs text-dusk">{live ? 'Block height' : 'Blocks'}</span>
        <span className="font-mono text-starlight">{live ? formatInt(snapshot.blockNumber) : '—'}</span>
      </span>
    </div>
  );
}

export default async function HomePage() {
  const [mainnet, testnet] = await Promise.all([getNetworkSnapshot('mainnet'), getNetworkSnapshot('testnet')]);
  const live = [testnet, mainnet].find((s) => s.state === 'live');
  const done = ROADMAP.filter((p) => p.status === 'completed').length;
  const current = ROADMAP.find((p) => p.status === 'in-progress');

  return (
    <>
      <section className="mx-auto w-full max-w-none">
        <div className="relative isolate overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/hero-temple-1280.webp"
            srcSet="/brand/hero-temple-768.webp 768w, /brand/hero-temple-1280.webp 1280w, /brand/hero-temple-1920.webp 1920w"
            sizes="100vw"
            alt=""
            width={1920}
            height={1081}
            fetchPriority="high"
            className="absolute inset-0 -z-20 h-full w-full select-none object-cover object-[72%_18%]"
            draggable={false}
          />
          {/* Readability: darker on the text side, fading into the data strip below. */}
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(4,6,12,0.55)_0%,rgba(4,6,12,0.82)_55%,#04060c_100%)] md:hidden" />
          <div className="absolute inset-0 -z-10 hidden bg-[linear-gradient(90deg,#04060c_0%,rgba(4,6,12,0.86)_30%,rgba(4,6,12,0.3)_62%,rgba(4,6,12,0.1)_100%)] md:block" />
          <div className="absolute inset-0 -z-10 hidden bg-[linear-gradient(180deg,rgba(4,6,12,0.45)_0%,transparent_20%,transparent_72%,#04060c_100%)] md:block" />
          <div className="grid min-h-[560px] px-5 md:min-h-[680px] md:grid-cols-12 md:gap-10 md:px-10 xl:px-16">
            <div className="grid content-center gap-8 pb-14 pt-20 md:col-span-7 md:py-24 lg:col-span-6">
              <Pill tone="aether">Phase 1, protocol research. No network is live yet.</Pill>
              <h1 className="font-display text-[3rem] font-medium leading-[1] text-marble sm:text-7xl lg:text-[5.4rem]">
                The next era of blockchain security
              </h1>
              <p className="max-w-lg text-lg leading-relaxed text-starlight/85">
                A decentralized Layer 1 built with Proof of Work and post-quantum cryptographic authentication.
              </p>
              <div className="flex flex-wrap gap-3">
                <LinkButton href="/network">
                  Explore Network <ArrowRight size={16} />
                </LinkButton>
                <LinkButton href="/wallet" variant="secondary" className="bg-void/40 backdrop-blur-sm">
                  Download Wallet
                </LinkButton>
                <LinkButton href="/docs" variant="secondary" className="bg-void/40 backdrop-blur-sm">
                  Read Documentation
                </LinkButton>
              </div>
            </div>
          </div>
        </div>
        {/* gap-px over a rule-coloured ground gives exact 1px grid lines that meet the frame */}
        <dl className="grid grid-cols-2 gap-px border-t border-rim/45 bg-rim/45 md:grid-cols-4">
          {FACTS.map((f, i) => (
            <div key={f.k} className={`grid gap-1 bg-void py-6 ${i % 2 === 0 ? 'pl-5 pr-4' : 'px-4'} md:px-10 xl:px-16 ${i === 0 ? 'md:pl-10 xl:pl-16' : ''}`}>
              <dt className="text-xs text-dusk">{f.k}</dt>
              <dd className="text-lg text-marble">{f.v}</dd>
              <dd className="text-xs text-dusk">{f.d}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="quantum-era" className="relative isolate overflow-hidden border-t border-rim/45">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/hero-ruins-1280.webp"
          srcSet="/brand/hero-ruins-768.webp 768w, /brand/hero-ruins-1280.webp 1280w, /brand/hero-ruins-1920.webp 1920w"
          sizes="100vw"
          alt=""
          width={1920}
          height={1081}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 -z-20 h-full w-full select-none object-cover object-[78%_25%]"
          draggable={false}
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(4,6,12,0.5)_0%,rgba(4,6,12,0.85)_60%,#04060c_100%)] md:hidden" />
        <div className="absolute inset-0 -z-10 hidden bg-[linear-gradient(90deg,#04060c_0%,rgba(4,6,12,0.88)_28%,rgba(4,6,12,0.35)_58%,rgba(4,6,12,0.12)_100%)] md:block" />
        <div className="absolute inset-0 -z-10 hidden bg-[linear-gradient(180deg,#04060c_0%,transparent_18%,transparent_78%,#04060c_100%)] md:block" />
        <div className="grid min-h-[520px] px-5 md:min-h-[640px] md:grid-cols-12 md:gap-10 md:px-10 xl:px-16">
          <div className="grid content-center gap-6 py-20 md:col-span-7 lg:col-span-5">
            <p className="font-brand text-sm tracking-[0.3em] text-mist">PALLAS</p>
            <h2 id="quantum-era" className="font-display text-[2.6rem] font-medium leading-[1.04] text-marble sm:text-6xl">
              Built for the quantum era.
            </h2>
            <p className="max-w-md text-lg leading-relaxed text-starlight/85">
              Pallas is designed so that every account is protected by a NIST-standardised post-quantum signature from its first
              block. There are no elliptic-curve keys to retire later.
            </p>
            <Link href="/docs/cryptography" className="inline-flex w-fit items-center gap-1.5 text-sm text-marble underline decoration-mist/50 underline-offset-4 hover:decoration-marble">
              Read the security model <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      <Section label="Networks" id="networks">
        <p className={`${lead} mb-10 max-w-2xl`}>Mainnet and testnet are not running yet. Their figures appear here once a node responds.</p>
        <div className="border-b border-rim/45">
          <NetworkRow snapshot={mainnet} />
          <NetworkRow snapshot={testnet} />
        </div>
      </Section>

      <Section label="Protocol design" id="design">
        <p className={`${lead} mb-10 max-w-2xl`}>Pallas changes how transactions are signed and how blocks are produced. Execution is a standard EVM.</p>
        <div className="border-b border-rim/45">
          {DESIGN.map((d) => (
            <article key={d.title} className={`grid gap-3 py-7 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:gap-10 ${row}`}>
              <h3 className="font-display text-2xl leading-tight text-starlight">{d.title}</h3>
              <div className="grid gap-3">
                <p className="leading-relaxed text-mist">{d.body}</p>
                <Link href={d.href} className="inline-flex w-fit items-center gap-1.5 text-sm text-aether hover:text-marble">
                  Read the specification <ArrowRight size={14} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </Section>

      <Section
        label="Key and signature size"
        id="sizes"
        aside={
          <Link href="/developers#playground" className="inline-flex w-fit items-center gap-1.5 text-sm text-aether hover:text-marble">
            Sign one in your browser <ArrowRight size={14} />
          </Link>
        }
      >
        <p className={`${lead} mb-10 max-w-2xl`}>
          A Pallas transfer is 5,344 bytes, about 48 times an ECDSA transfer. The fee schedule prices the extra bytes.
        </p>
        <div className="border-b border-rim/45">
          {SIZES.map((s) => (
            <div key={s.label} className={`grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-6 gap-y-2 py-5 sm:grid-cols-[9rem_minmax(0,1fr)] ${row}`}>
              <span className="row-span-2 text-sm text-starlight">{s.label}</span>
              <div className="grid grid-cols-[minmax(0,1fr)_4.5rem] items-center gap-4">
                <span className="h-[3px] bg-aether" style={{ width: `${(s.pq / PROTOCOL.transferBytes) * 100}%` }} />
                <span className="text-right font-mono text-sm text-starlight">{formatInt(s.pq)}</span>
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_4.5rem] items-center gap-4">
                <span className="h-[3px] min-w-[2px] bg-dusk" style={{ width: `${(s.ec / PROTOCOL.transferBytes) * 100}%` }} />
                <span className="text-right font-mono text-sm text-dusk">≈{s.ec}</span>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-xs text-dusk">
          <span className="inline-flex items-center gap-2">
            <span className="h-[3px] w-4 bg-aether" />
            ML-DSA-65 (bytes)
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-[3px] w-4 bg-dusk" />
            ECDSA, for comparison
          </span>
        </p>
      </Section>

      <Section label="Infrastructure" id="ecosystem">
        <ul className="border-b border-rim/45">
          {ECOSYSTEM.map((e) => (
            <li key={e.title} className={row}>
              <Link href={e.href} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 py-5 sm:grid-cols-[15rem_minmax(0,1fr)_auto]">
                <span className="font-display text-2xl text-starlight transition-colors group-hover:text-marble">{e.title}</span>
                <span className="col-start-1 text-sm text-dusk sm:col-start-auto">{e.body}</span>
                <ArrowUpRight
                  size={18}
                  className="col-start-2 row-span-2 row-start-1 text-dusk transition-colors group-hover:text-aether sm:col-start-auto sm:row-span-1 sm:row-start-auto"
                />
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        label="Roadmap"
        id="roadmap"
        aside={
          <Link href="/roadmap" className="inline-flex w-fit items-center gap-1.5 text-sm text-aether hover:text-marble">
            Full roadmap <ArrowRight size={14} />
          </Link>
        }
      >
        <p className={`${lead} mb-10 max-w-2xl`}>
          {current ? `${current.title} is in progress.` : 'Development has not started.'}{' '}
          {done > 0 ? `${done} of ${ROADMAP.length} phases are complete.` : `None of the ${ROADMAP.length} phases is complete yet.`}
        </p>
        <ol className="border-b border-rim/45">
          {ROADMAP.map((p) => (
            <li key={p.id} className={`grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-baseline gap-4 py-4 ${row}`}>
              <span className="font-mono text-xs text-dusk">{p.id}</span>
              <span className={p.status === 'in-progress' ? 'text-marble' : 'text-mist'}>{p.title}</span>
              <Pill tone={MILESTONE_TONE[p.status]}>{STATUS_LABEL[p.status]}</Pill>
            </li>
          ))}
        </ol>
      </Section>

      <Section label="Recent blocks" id="activity">
        {live && live.state === 'live' ? (
          <ul className="border-b border-rim/45">
            {live.latestBlocks.slice(0, 6).map((b) => (
              <li key={b.hash} className={`grid grid-cols-2 gap-3 py-4 text-sm sm:grid-cols-4 ${row}`}>
                <Link href={`/explorer/block/${b.number}?net=${live.network.key}`} className="font-mono text-aether hover:text-marble">
                  #{formatInt(b.number)}
                </Link>
                <span className="font-mono text-xs text-dusk">{shortHash(b.hash)}</span>
                <span className="text-mist">{b.txCount} txs</span>
                <span className="text-dusk">{timeAgo(b.timestamp)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={`${lead} max-w-2xl text-mist`}>No blocks yet. The first ones will come from the public testnet.</p>
        )}
      </Section>

      <Section label="Documentation" id="docs">
        <div className="grid gap-8">
          <p className={`${lead} max-w-2xl`}>
            The specification records every parameter, decision and open question, with the alternatives that were rejected.
          </p>
          <LinkButton href="/docs" className="w-fit">
            Open the documentation <ArrowRight size={16} />
          </LinkButton>
        </div>
      </Section>
    </>
  );
}
