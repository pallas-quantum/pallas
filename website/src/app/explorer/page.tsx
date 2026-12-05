import type { Metadata } from 'next';
import { BlocksTable, NetworkNotice, NetworkTabs, TxTable } from '@/components/network';
import { SearchBox } from '@/components/SearchBox';
import { KeyValueList, PageHeader, Section } from '@/components/ui';
import { networkConfig } from '@/lib/config';
import { cumulativeIssuance } from '@/lib/emission';
import { formatAet, formatInt } from '@/lib/format';
import { getNetworkSnapshot } from '@/lib/network';
import { networkFromParams, type SearchParams } from '@/lib/params';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Explorer',
  description: 'Search Pallas blocks, transactions and accounts.',
};

const CAPABILITIES = [
  { label: 'Blocks', body: 'Header, miner, difficulty, gas and base fee' },
  { label: 'Transactions', body: 'Status, fees, and ML-DSA-65 key and signature sizes' },
  { label: 'Accounts', body: 'Balance, nonce, and whether the address holds code' },
  { label: 'Miners', body: 'Coinbase address and the reward of each block' },
  { label: 'Contracts', body: 'Bytecode today; source verification once the indexer runs' },
  { label: 'Supply', body: 'Scheduled issuance at the current height' },
];

export default async function ExplorerPage({ searchParams }: { searchParams: SearchParams }) {
  const net = await networkFromParams(searchParams);
  const snapshot = await getNetworkSnapshot(net);
  const config = networkConfig(net);

  return (
    <>
      <PageHeader
        eyebrow="Explorer"
        title="Pallas Explorer"
        intro="Look up blocks, transactions and accounts directly from a Pallas node. The public devnet is live today."
      >
        <div className="grid gap-4 pt-2">
          <NetworkTabs active={net} basePath="/explorer" />
          <SearchBox net={net} />
          {net === 'devnet' && (
            <p className="max-w-2xl text-sm text-dusk">
              The devnet is a preview: its PAL has no value and the chain may be reset. Testnet and mainnet appear under their own tabs once they launch.
            </p>
          )}
        </div>
      </PageHeader>

      {snapshot.state === 'live' ? (
        <>
          <Section label="Supply" id="supply">
            <KeyValueList
              framed
              rows={[
                { label: 'Height', value: formatInt(snapshot.blockNumber) },
                {
                  label: 'Scheduled issuance',
                  value: `${formatAet(cumulativeIssuance(BigInt(snapshot.blockNumber)), 4)} ${config.symbol}`,
                  hint: 'From the reward schedule. Burned fees are subtracted once the indexer runs.',
                },
                { label: 'Transactions, last 12 blocks', value: snapshot.latestBlocks.reduce((n, b) => n + b.txCount, 0) },
                { label: 'Total transactions', value: snapshot.totalTransactions !== null ? formatInt(snapshot.totalTransactions) : 'Needs the indexer' },
              ]}
            />
          </Section>
          <Section label="Latest blocks" id="blocks">
            <BlocksTable blocks={snapshot.latestBlocks} net={net} />
          </Section>
          <Section label="Latest transactions" id="txs">
            <TxTable txs={snapshot.latestTransactions} net={net} symbol={config.symbol} />
          </Section>
        </>
      ) : (
        <Section label="Status" id="status">
          <NetworkNotice snapshot={snapshot} />
        </Section>
      )}

      <Section label="What the explorer reads" id="capabilities">
        <dl className="border-y border-rim/45">
          {CAPABILITIES.map((c) => (
            <div key={c.label} className="grid gap-1 border-b border-rim/45 py-4 last:border-0 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6">
              <dt className="text-starlight">{c.label}</dt>
              <dd className="text-sm text-mist">{c.body}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </>
  );
}
