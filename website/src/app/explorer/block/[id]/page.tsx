import Link from 'next/link';
import { ExplorerState } from '@/components/ExplorerState';
import { KeyValueList, PageHeader, Section } from '@/components/ui';
import { networkConfig } from '@/lib/config';
import { blockReward } from '@/lib/emission';
import { getBlock } from '@/lib/explorer';
import { formatAet, formatInt, formatUtc, shortHash } from '@/lib/format';
import { networkFromParams, type SearchParams } from '@/lib/params';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return { title: `Block ${/^\d+$/.test(id) ? id : shortHash(id)}` };
}

export default async function BlockPage({ params, searchParams }: Props) {
  const { id } = await params;
  const net = await networkFromParams(searchParams);
  const config = networkConfig(net);
  const result = await getBlock(net, decodeURIComponent(id));

  return (
    <>
      <PageHeader eyebrow={`Explorer · ${config.name}`} title={result.status === 'ok' ? `Block ${formatInt(result.data.number)}` : 'Block'} />
      <Section label="Details" id="details">
        <div className="grid gap-10">
        {result.status !== 'ok' ? (
          <ExplorerState result={result} net={net} what="block" />
        ) : (
          <>
            <KeyValueList
                framed
                rows={[
                  { label: 'Hash', value: result.data.hash },
                  {
                    label: 'Parent',
                    value: (
                      <Link href={`/explorer/block/${result.data.parentHash}?net=${net}`} className="text-aether hover:text-marble">
                        {result.data.parentHash}
                      </Link>
                    ),
                  },
                  { label: 'Timestamp', value: formatUtc(result.data.timestamp) },
                  {
                    label: 'Miner',
                    value: (
                      <Link href={`/explorer/address/${result.data.miner}?net=${net}`} className="text-aether hover:text-marble">
                        {result.data.miner}
                      </Link>
                    ),
                  },
                  {
                    label: 'Block reward',
                    value: `${formatAet(blockReward(BigInt(result.data.number)), 18)} ${config.symbol}`,
                    hint: 'From the reward schedule; excludes fees.',
                  },
                  { label: 'Difficulty', value: formatInt(result.data.difficulty) },
                  { label: 'Total difficulty', value: result.data.totalDifficulty !== null ? formatInt(result.data.totalDifficulty) : '—' },
                  { label: 'Gas used / limit', value: `${formatInt(result.data.gasUsed)} / ${formatInt(result.data.gasLimit)}` },
                  { label: 'Base fee', value: result.data.baseFeePerGas !== null ? `${formatInt(result.data.baseFeePerGas)} wei` : '—' },
                  { label: 'Size', value: result.data.size !== null ? `${formatInt(result.data.size)} bytes` : '—' },
                  { label: 'Nonce', value: result.data.nonce },
                  { label: 'Extra data', value: result.data.extraData },
                ]}
              />
            <section className="grid gap-3">
              <h2 className="text-lg font-medium text-starlight">Transactions ({result.data.transactions.length})</h2>
              {result.data.transactions.length === 0 ? (
                <p className="text-sm text-dusk">This block contains no transactions.</p>
              ) : (
                <ul className="grid gap-1.5">
                  {result.data.transactions.map((hash) => (
                    <li key={hash}>
                      <Link href={`/explorer/tx/${hash}?net=${net}`} className="break-all font-mono text-sm text-aether hover:text-marble">
                        {hash}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
        </div>
      </Section>
    </>
  );
}
