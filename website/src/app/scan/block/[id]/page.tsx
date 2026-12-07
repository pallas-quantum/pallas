import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TxTableRows } from '@/components/scan/TxRows';
import { AddrLink, ago, Card, PageTitle, PAL, Rows, utc, gwei } from '@/components/scan/ui';
import { formatDifficulty, formatInt } from '@/lib/format';
import { getBlock } from '@/lib/scan/data';
import { minerShareBps } from '@/lib/feeSplit';
import { scanNet } from '@/lib/scan/net';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: /^\d+$/.test(id) ? `Block #${id}` : 'Block' };
}

export default async function BlockPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const net = await scanNet();
  const data = await getBlock(net, id);
  if (!data) notFound();
  const { block: b, head, txs, extra } = data;
  const nav = 'rounded-[4px] border border-rim-strong px-2 py-0.5 text-xs text-mist hover:border-mist hover:text-starlight';
  const pct = b.gasLimit ? (Number(b.gasUsed) / Number(b.gasLimit)) * 100 : 0;

  return (
    <div className="grid gap-6">
      <PageTitle title="Block" sub={`#${formatInt(b.number)}`} />
      <Card title="Overview">
        <Rows
          rows={[
            {
              label: 'Block height',
              value: (
                <span className="flex items-center gap-2 font-mono">
                  {formatInt(b.number)}
                  {b.number > 0 && <Link className={nav} href={`/block/${b.number - 1}`} aria-label="Previous block">‹</Link>}
                  {b.number < head && <Link className={nav} href={`/block/${b.number + 1}`} aria-label="Next block">›</Link>}
                  <span className="text-xs text-dusk">{formatInt(head - b.number)} confirmations</span>
                </span>
              ),
            },
            { label: 'Timestamp', value: `${ago(b.timestamp)} (${utc(b.timestamp)})` },
            {
              label: 'Transactions',
              value: b.txCount ? <Link href={`/txs?block=${b.number}`} className="text-volt hover:text-marble">{b.txCount} transaction{b.txCount === 1 ? '' : 's'}</Link> : '0 transactions',
            },
            { label: 'Mined by', value: <AddrLink address={b.miner} full /> },
            { label: 'Block reward', value: <span className="font-mono">{PAL(b.reward, 18)}</span>, hint: minerShareBps(net, b.number) ? 'Subsidy, plus tips, plus 30% of the base fee' : 'Subsidy plus tips; the base fee is burned' },
            { label: 'Difficulty', value: <span className="font-mono">{formatInt(b.difficulty)} ({formatDifficulty(b.difficulty)})</span> },
            extra?.totalDifficulty != null && { label: 'Total difficulty', value: <span className="font-mono">{formatInt(extra.totalDifficulty)}</span> },
            { label: 'Size', value: <span className="font-mono">{formatInt(b.size)} bytes</span> },
            {
              label: 'Gas used',
              value: (
                <span className="flex flex-wrap items-center gap-3 font-mono">
                  {formatInt(b.gasUsed)} ({pct.toFixed(2)}%)
                  <span className="h-1 w-32 overflow-hidden rounded-full bg-rim">
                    <span className="block h-full bg-marble" style={{ width: `${Math.min(100, pct)}%` }} />
                  </span>
                </span>
              ),
            },
            { label: 'Gas limit', value: <span className="font-mono">{formatInt(b.gasLimit)}</span> },
            { label: 'Base fee per gas', value: <span className="font-mono">{gwei(b.baseFee)}</span> },
            { label: 'Burned fees', value: <span className="font-mono">{PAL(b.burned, 18)}</span>, hint: '70% of base fee × gas used' },
            { label: 'Hash', value: <span className="break-all font-mono">{b.hash}</span> },
            { label: 'Parent hash', value: b.number > 0 ? <Link href={`/block/${b.number - 1}`} className="break-all font-mono text-volt hover:text-marble">{b.parentHash}</Link> : <span className="break-all font-mono">{b.parentHash}</span> },
            extra && { label: 'State root', value: <span className="break-all font-mono text-mist">{extra.stateRoot}</span> },
            extra && { label: 'Nonce (Ethash)', value: <span className="font-mono text-mist">{extra.nonce}</span> },
            extra && { label: 'Extra data', value: <span className="break-all font-mono text-mist">{extra.extraData}</span> },
          ]}
        />
      </Card>
      {txs.length > 0 && (
        <Card title={`Transactions in block ${formatInt(b.number)}`}>
          <TxTableRows rows={txs} />
        </Card>
      )}
    </div>
  );
}
