import type { Metadata } from 'next';
import { Boxes, Coins, FileCode2, Hash, Pickaxe, Wallet } from 'lucide-react';
import { BlocksTable, NetworkNotice, NetworkTabs, TxTable } from '@/components/network';
import { SearchBox } from '@/components/SearchBox';
import { Card, Container, KeyValueList, PageHeader, SectionHeading } from '@/components/ui';
import { networkConfig } from '@/lib/config';
import { cumulativeIssuance } from '@/lib/emission';
import { formatAet, formatInt } from '@/lib/format';
import { getNetworkSnapshot } from '@/lib/network';
import { networkFromParams, type SearchParams } from '@/lib/params';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Explorer',
  description: 'Search Aetherion blocks, transactions and accounts.',
};

const CAPABILITIES = [
  { icon: Boxes, label: 'Blocks', body: 'Header, miner, difficulty, gas and base fee.' },
  { icon: Hash, label: 'Transactions', body: 'Status, fees, and ML-DSA-65 key and signature sizes.' },
  { icon: Wallet, label: 'Accounts', body: 'Balance, nonce, and whether the address holds code.' },
  { icon: Pickaxe, label: 'Miners', body: 'Coinbase address and rewards per block.' },
  { icon: FileCode2, label: 'Contracts', body: 'Bytecode presence today; source verification with the indexer.' },
  { icon: Coins, label: 'Supply', body: 'Scheduled issuance at the current height.' },
];

export default async function ExplorerPage({ searchParams }: { searchParams: SearchParams }) {
  const net = await networkFromParams(searchParams);
  const snapshot = await getNetworkSnapshot(net);
  const config = networkConfig(net);

  return (
    <>
      <PageHeader eyebrow="Explorer" title="Aetherion Explorer" intro="Look up blocks, transactions and accounts directly from an Aetherion node.">
        <div className="grid gap-4 pt-2">
          <NetworkTabs active={net} basePath="/explorer" />
          <SearchBox net={net} />
        </div>
      </PageHeader>

      <Container className="grid gap-14 py-14">
        {snapshot.state === 'live' ? (
          <>
            <section className="grid gap-5 lg:grid-cols-2">
              <Card>
                <h2 className="mb-2 text-sm font-medium uppercase tracking-[0.12em] text-dusk">Supply at current height</h2>
                <KeyValueList
                  rows={[
                    { label: 'Height', value: formatInt(snapshot.blockNumber) },
                    {
                      label: 'Scheduled issuance',
                      value: `${formatAet(cumulativeIssuance(BigInt(snapshot.blockNumber)), 4)} ${config.symbol}`,
                      hint: 'Computed from the reward schedule. Burned fees are subtracted once the indexer is available.',
                    },
                  ]}
                />
              </Card>
              <Card>
                <h2 className="mb-2 text-sm font-medium uppercase tracking-[0.12em] text-dusk">Activity</h2>
                <KeyValueList
                  rows={[
                    { label: 'Transactions in last 12 blocks', value: snapshot.latestBlocks.reduce((n, b) => n + b.txCount, 0) },
                    { label: 'Total transactions', value: snapshot.totalTransactions !== null ? formatInt(snapshot.totalTransactions) : 'Requires indexer' },
                  ]}
                />
              </Card>
            </section>
            <section className="grid gap-5">
              <SectionHeading title="Latest blocks" />
              <BlocksTable blocks={snapshot.latestBlocks} net={net} />
            </section>
            <section className="grid gap-5">
              <SectionHeading title="Latest transactions" />
              <TxTable txs={snapshot.latestTransactions} net={net} symbol={config.symbol} />
            </section>
          </>
        ) : (
          <NetworkNotice snapshot={snapshot} />
        )}

        <section className="grid gap-6">
          <SectionHeading eyebrow="Capabilities" title="What the explorer reads" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map(({ icon: Icon, label, body }) => (
              <div key={label} className="flex gap-3 rounded-xl border border-rim bg-deep/60 p-4">
                <Icon size={18} className="mt-0.5 shrink-0 text-volt" />
                <div className="grid gap-1">
                  <h3 className="text-sm font-medium text-starlight">{label}</h3>
                  <p className="text-sm text-mist">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </Container>
    </>
  );
}
