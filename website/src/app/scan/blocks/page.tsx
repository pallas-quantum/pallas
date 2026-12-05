import type { Metadata } from 'next';
import { AutoRefresh } from '@/components/AutoRefresh';
import { AddrLink, ago, BlockLink, Card, PageTitle, PAL, Pager, Table, td, gwei } from '@/components/scan/ui';
import { formatInt } from '@/lib/format';
import { blocksPage } from '@/lib/scan/data';
import { scanNet } from '@/lib/scan/net';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Blocks' };

export default async function BlocksPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { p } = await searchParams;
  const data = await blocksPage(await scanNet(), Number(p) || 1);
  return (
    <div className="grid gap-6">
      {data.page === 1 && <AutoRefresh seconds={10} />}
      <PageTitle title="Blocks" sub={`${formatInt(data.total)} in total`} />
      <Card>
        <Table head={['Block', 'Age', 'Txns', 'Miner', 'Gas used', 'Base fee', 'Reward']}>
          {data.rows.map((b) => (
            <tr key={b.number}>
              <td className={td}>
                <BlockLink n={b.number} />
              </td>
              <td className={`${td} text-mist`}>{ago(b.timestamp)}</td>
              <td className={`${td} text-mist`}>{b.txCount}</td>
              <td className={td}>
                <AddrLink address={b.miner} />
              </td>
              <td className={`${td} font-mono text-mist`}>
                {formatInt(b.gasUsed)}{' '}
                <span className="text-dusk">({b.gasLimit ? ((Number(b.gasUsed) / Number(b.gasLimit)) * 100).toFixed(2) : '0'}%)</span>
              </td>
              <td className={`${td} font-mono text-mist`}>{gwei(b.baseFee)}</td>
              <td className={`${td} text-right font-mono text-starlight`}>{PAL(b.reward, 6)}</td>
            </tr>
          ))}
        </Table>
        <Pager page={data.page} pages={data.pages} base="/blocks" />
      </Card>
    </div>
  );
}
