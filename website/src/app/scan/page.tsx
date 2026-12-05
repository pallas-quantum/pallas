import Link from 'next/link';
import { AutoRefresh } from '@/components/AutoRefresh';
import { AddrLink, ago, BlockLink, Card, Method, PAL, SearchBar, Status, TxChart, TxLink, gwei } from '@/components/scan/ui';
import { formatDifficulty, formatHashrate, formatInt } from '@/lib/format';
import { overview } from '@/lib/scan/data';
import { SITE } from '@/lib/site';
import { NET_NAME, scanNet } from '@/lib/scan/net';
import { NETWORKS } from '@/lib/networks';
import { AddNetworkButton } from '@/components/AddNetwork';

export const dynamic = 'force-dynamic';

function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="grid content-start gap-1 px-5 py-4">
      <span className="text-xs uppercase tracking-[0.12em] text-dusk">{label}</span>
      <span className="font-mono text-lg text-marble">{value}</span>
      {sub && <span className="text-xs text-mist">{sub}</span>}
    </div>
  );
}

export default async function ScanHome() {
  const net = await scanNet();
  const o = await overview(net);
  const info = NETWORKS[net];
  const head = o.head;
  const viewAll = 'rounded-[4px] border border-rim-strong px-3 py-1 text-xs text-mist hover:border-mist hover:text-starlight';

  return (
    <div className="grid gap-6">
      <AutoRefresh seconds={8} />
      <section className="grid gap-4 rounded-[6px] border border-rim bg-[radial-gradient(120%_140%_at_0%_0%,#1a0909_0%,#080404_60%)] px-5 py-8 sm:px-8">
        <h1 className="font-display text-3xl text-marble sm:text-4xl">The Pallas {NET_NAME[net]} Explorer</h1>
        <p className="max-w-2xl text-sm text-mist">Every transaction here is signed with ML-DSA-65 and verified by the node. Search a block, a transaction or an account.</p>
        <div className="max-w-3xl">
          <SearchBar big />
        </div>
      </section>

      {o.error && !o.ready ? (
        <Card title="Node unavailable">
          <p className="px-5 py-5 text-sm text-mist">The explorer cannot reach the {net} node right now ({o.error}). It retries every few seconds.</p>
        </Card>
      ) : null}

      <Card>
        <div className="grid divide-y divide-rim/60 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)] md:divide-x md:divide-y-0">
          <div className="grid divide-y divide-rim/60">
            <Stat label="PAL supply" value={PAL(o.supply, 2)} sub={`${PAL(o.issued, 0)} mined, ${PAL(o.burned, 6)} burned`} />
            <Stat label="Transactions" value={formatInt(o.totalTxs)} sub={`${formatInt(o.addresses)} addresses seen`} />
          </div>
          <div className="grid divide-y divide-rim/60">
            <Stat label="Latest block" value={head ? formatInt(head.number) : '—'} sub={o.avgBlockTime ? `${o.avgBlockTime.toFixed(1)} s average, target 15 s` : undefined} />
            <Stat label="Hash rate" value={o.hashrate ? formatHashrate(o.hashrate) : '—'} sub={head ? `difficulty ${formatDifficulty(head.difficulty)} · base fee ${gwei(head.baseFee)}` : undefined} />
          </div>
          <div className="grid content-start gap-2 px-5 py-4">
            <span className="text-xs uppercase tracking-[0.12em] text-dusk">Transactions, last 14 days</span>
            <TxChart data={o.daily} />
          </div>
        </div>
      </Card>

      <Card title="Connect">
        <div className="grid gap-5 px-5 py-4 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] md:items-center">
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]">
            <dt className="text-dusk">RPC URL</dt>
            <dd className="break-all font-mono text-starlight">{info.rpcUrl}</dd>
            <dt className="text-dusk">Chain ID</dt>
            <dd className="font-mono text-starlight">{info.chainId}</dd>
            <dt className="text-dusk">Currency</dt>
            <dd className="font-mono text-starlight">{info.symbol}</dd>
          </dl>
          <div className="grid gap-2">
            <AddNetworkButton chainId={info.chainId} name={info.name} symbol={info.symbol} rpcUrl={info.rpcUrl} explorerUrl={info.explorerUrl} />
            <p className="text-xs text-mist">Ethereum wallets can show balances. Sending needs a Pallas wallet, because only ML-DSA-65 transactions are valid.</p>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Latest blocks" action={<Link href="/blocks" className={viewAll}>View all blocks</Link>}>
          <ul className="divide-y divide-rim/50">
            {o.latestBlocks.map((b) => (
              <li key={b.number} className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)_auto] items-center gap-4 px-5 py-3 text-sm">
                <div className="grid gap-0.5">
                  <BlockLink n={b.number} />
                  <span className="text-xs text-dusk">{ago(b.timestamp)}</span>
                </div>
                <div className="grid min-w-0 gap-0.5">
                  <span className="truncate text-xs text-mist">
                    Miner <AddrLink address={b.miner} />
                  </span>
                  <span className="text-xs text-dusk">
                    {b.txCount} txn{b.txCount === 1 ? '' : 's'} · {formatInt(b.gasUsed)} gas
                  </span>
                </div>
                <span className="rounded-[4px] border border-rim-strong px-2 py-0.5 font-mono text-xs text-starlight" title="Block reward">
                  {PAL(b.reward, 4)}
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Latest transactions" action={<Link href="/txs" className={viewAll}>View all transactions</Link>}>
          {o.latestTxs.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-mist">
              No transactions yet. <a href={`${SITE.url}/wallet/try?net=${net}`} className="text-volt hover:text-marble">Send the first one from the web wallet.</a>
            </p>
          ) : (
            <ul className="divide-y divide-rim/50">
              {o.latestTxs.map((t) => (
                <li key={t.hash} className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)_auto] items-center gap-4 px-5 py-3 text-sm">
                  <div className="grid min-w-0 gap-0.5">
                    <TxLink hash={t.hash} />
                    <span className="text-xs text-dusk">{ago(t.timestamp)}</span>
                  </div>
                  <div className="grid min-w-0 gap-0.5 text-xs text-mist">
                    <span className="truncate">
                      From <AddrLink address={t.from} />
                    </span>
                    <span className="truncate">
                      To {t.to ? <AddrLink address={t.to} /> : t.created ? <AddrLink address={t.created} label="Contract creation" /> : '—'}
                    </span>
                  </div>
                  <div className="grid justify-items-end gap-1">
                    <span className="rounded-[4px] border border-rim-strong px-2 py-0.5 font-mono text-xs text-starlight">{PAL(t.value, 4)}</span>
                    <span className="flex items-center gap-1.5">
                      <Method name={t.method} />
                      {t.status === 'failed' && <Status status="failed" />}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
