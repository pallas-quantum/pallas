import type { Metadata } from 'next';
import { AutoRefresh } from '@/components/AutoRefresh';
import { BlocksTable, NetworkNotice, NetworkStatusPill, NetworkTabs, TxTable } from '@/components/network';
import { KeyValueList, PageHeader, Section, StatGrid } from '@/components/ui';
import { networkConfig } from '@/lib/config';
import { formatDifficulty, formatHashrate, formatInt, formatUtc } from '@/lib/format';
import { getNetworkSnapshot } from '@/lib/network';
import { networkFromParams, type SearchParams } from '@/lib/params';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Network',
  description: 'Status, chain parameters and recent activity of the Pallas devnet, testnet and mainnet, read from node RPC.',
};

export default async function NetworkPage({ searchParams }: { searchParams: SearchParams }) {
  const net = await networkFromParams(searchParams);
  const snapshot = await getNetworkSnapshot(net);
  const config = networkConfig(net);
  const live = snapshot.state === 'live';

  return (
    <>
      <PageHeader
        eyebrow="Network"
        title="Network status"
        intro="Every figure on this page is read from a Pallas node over JSON-RPC. When a network is not running, this page says so instead of showing numbers."
      >
        <div className="flex flex-wrap items-center gap-5 pt-2">
          <NetworkTabs active={net} basePath="/network" />
          <NetworkStatusPill snapshot={snapshot} />
        </div>
      </PageHeader>

      <Section label="Status" id="status">
        {snapshot.state === 'live' ? (
          <div className="grid gap-4">
            <StatGrid
              items={[
                { label: 'Latest block', value: formatInt(snapshot.blockNumber) },
                {
                  label: 'Average block time',
                  value: snapshot.averageBlockTime ? `${snapshot.averageBlockTime.toFixed(2)} s` : '—',
                  hint: `last ${snapshot.latestBlocks.length} blocks`,
                },
                { label: 'Difficulty', value: formatDifficulty(snapshot.difficulty) },
                {
                  label: 'Hash rate',
                  value: snapshot.estimatedHashrate ? formatHashrate(snapshot.estimatedHashrate) : '—',
                  hint: 'estimated from difficulty and block time',
                },
                { label: 'Peers', value: snapshot.peerCount ?? '—', hint: 'of the RPC node' },
                {
                  label: 'Total transactions',
                  value: snapshot.totalTransactions !== null ? formatInt(snapshot.totalTransactions) : '—',
                  hint: snapshot.totalTransactions !== null ? 'from the indexer' : 'needs the explorer indexer',
                },
              ]}
            />
            <p className="text-xs text-dusk">Updated {formatUtc(Math.floor(snapshot.fetchedAt / 1000))}. Refreshes every 15 s.</p>
            <AutoRefresh seconds={15} />
          </div>
        ) : (
          <>
            <NetworkNotice snapshot={snapshot} />
            {snapshot.state === 'unreachable' && <AutoRefresh seconds={30} />}
          </>
        )}
      </Section>

      <Section label="Parameters" id="parameters">
        <KeyValueList
          framed
          rows={[
            { label: 'Network', value: config.name },
            { label: 'Chain ID', value: config.chainId, hint: live ? 'Confirmed by the node' : 'Proposed' },
            { label: 'Network ID', value: live ? snapshot.networkId : config.chainId, hint: live ? undefined : 'Proposed, equal to the chain ID' },
            { label: 'Coin', value: config.symbol },
            { label: 'Consensus', value: 'Proof of Work (Ethash)' },
            { label: 'Target block time', value: '15 s' },
            { label: 'Transaction type', value: '0x50, signed with ML-DSA-65' },
          ]}
        />
      </Section>

      {snapshot.state === 'live' && (
        <>
          <Section label="Latest blocks" id="blocks">
            <BlocksTable blocks={snapshot.latestBlocks} net={net} />
          </Section>
          <Section label="Latest transactions" id="txs">
            <TxTable txs={snapshot.latestTransactions} net={net} symbol={config.symbol} />
          </Section>
        </>
      )}
    </>
  );
}
