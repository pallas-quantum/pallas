import type { Metadata } from 'next';
import { AutoRefresh } from '@/components/AutoRefresh';
import { BlocksTable, NetworkNotice, NetworkStatusPill, NetworkTabs, TxTable } from '@/components/network';
import { Card, Container, KeyValueList, PageHeader, SectionHeading, Stat } from '@/components/ui';
import { networkConfig } from '@/lib/config';
import { formatDifficulty, formatHashrate, formatInt, formatUtc } from '@/lib/format';
import { getNetworkSnapshot } from '@/lib/network';
import { networkFromParams, type SearchParams } from '@/lib/params';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Network',
  description: 'Status, chain parameters and recent activity of Aetherion mainnet and testnet, read from node RPC.',
};

export default async function NetworkPage({ searchParams }: { searchParams: SearchParams }) {
  const net = await networkFromParams(searchParams);
  const snapshot = await getNetworkSnapshot(net);
  const config = networkConfig(net);

  return (
    <>
      <PageHeader
        eyebrow="Network"
        title="Network status"
        intro="Every figure on this page is read from an Aetherion node over JSON-RPC. When a network is not running, this page says so instead of showing numbers."
      >
        <div className="flex flex-wrap items-center gap-4 pt-2">
          <NetworkTabs active={net} basePath="/network" />
          <NetworkStatusPill snapshot={snapshot} />
        </div>
      </PageHeader>

      <Container className="grid gap-14 py-14">
        <section className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Card>
            <h2 className="mb-2 text-sm font-medium uppercase tracking-[0.12em] text-dusk">Parameters</h2>
            <KeyValueList
              rows={[
                { label: 'Network', value: config.name },
                { label: 'Chain ID', value: config.chainId, hint: snapshot.state === 'live' ? 'Confirmed by the node' : 'Proposed' },
                { label: 'Network ID', value: snapshot.state === 'live' ? snapshot.networkId : config.chainId, hint: snapshot.state === 'live' ? undefined : 'Proposed (equal to chain ID)' },
                { label: 'Coin', value: config.symbol },
                { label: 'Consensus', value: 'Proof of Work (Ethash)' },
                { label: 'Target block time', value: '15 s' },
                { label: 'Transaction type', value: '0x50 · ML-DSA-65' },
              ]}
            />
          </Card>

          {snapshot.state === 'live' ? (
            <Card className="grid content-start gap-6">
              <h2 className="text-sm font-medium uppercase tracking-[0.12em] text-dusk">Live statistics</h2>
              <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
                <Stat label="Latest block" value={formatInt(snapshot.blockNumber)} />
                <Stat
                  label="Avg block time"
                  value={snapshot.averageBlockTime ? `${snapshot.averageBlockTime.toFixed(2)} s` : '—'}
                  hint={`last ${snapshot.latestBlocks.length} blocks`}
                />
                <Stat label="Difficulty" value={formatDifficulty(snapshot.difficulty)} />
                <Stat
                  label="Hash rate"
                  value={snapshot.estimatedHashrate ? formatHashrate(snapshot.estimatedHashrate) : '—'}
                  hint="estimated: difficulty ÷ block time"
                />
                <Stat label="Peers" value={snapshot.peerCount ?? '—'} hint="of the RPC node" />
                <Stat
                  label="Total transactions"
                  value={snapshot.totalTransactions !== null ? formatInt(snapshot.totalTransactions) : '—'}
                  hint={snapshot.totalTransactions !== null ? 'from indexer' : 'requires the explorer indexer'}
                />
              </div>
              <p className="text-xs text-dusk">Updated {formatUtc(Math.floor(snapshot.fetchedAt / 1000))}; refreshes every 15 s.</p>
              <AutoRefresh seconds={15} />
            </Card>
          ) : (
            <div className="grid content-start gap-4">
              <NetworkNotice snapshot={snapshot} />
              {snapshot.state === 'unreachable' && <AutoRefresh seconds={30} />}
            </div>
          )}
        </section>

        {snapshot.state === 'live' && (
          <>
            <section className="grid gap-5">
              <SectionHeading title="Latest blocks" />
              <BlocksTable blocks={snapshot.latestBlocks} net={net} />
            </section>
            <section className="grid gap-5">
              <SectionHeading title="Latest transactions" />
              <TxTable txs={snapshot.latestTransactions} net={net} symbol={config.symbol} />
            </section>
          </>
        )}
      </Container>
    </>
  );
}
