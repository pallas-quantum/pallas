import type { Metadata } from 'next';
import { AddrLink, Card, PageTitle, PAL, Table, td } from '@/components/scan/ui';
import { formatInt } from '@/lib/format';
import { minersPage } from '@/lib/scan/data';
import { scanNet } from '@/lib/scan/net';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Miners' };

export default async function MinersPage() {
  const data = await minersPage(await scanNet());
  return (
    <div className="grid gap-6">
      <PageTitle title="Miners" sub={`last ${formatInt(data.window)} blocks`}>
        <p className="max-w-2xl text-sm text-mist">Share of recent blocks by coinbase address. Rewards are the block subsidy plus tips; the base fee is burned until the fee-split fork, after which the miner receives 30% of it.</p>
      </PageTitle>
      <Card>
        <Table head={['Rank', 'Miner', 'Blocks', 'Share', 'Rewards', 'Last block']}>
          {data.rows.map((m, i) => (
            <tr key={m.miner}>
              <td className={`${td} text-mist`}>{i + 1}</td>
              <td className={td}>
                <AddrLink address={m.miner} full />
              </td>
              <td className={`${td} font-mono text-starlight`}>{formatInt(m.blocks)}</td>
              <td className={td}>
                <span className="flex items-center gap-3">
                  <span className="h-1.5 w-28 overflow-hidden rounded-full bg-rim">
                    <span className="block h-full bg-marble" style={{ width: `${(m.share * 100).toFixed(1)}%` }} />
                  </span>
                  <span className="font-mono text-mist">{(m.share * 100).toFixed(1)}%</span>
                </span>
              </td>
              <td className={`${td} font-mono text-starlight`}>{PAL(m.reward, 4)}</td>
              <td className={`${td} text-right font-mono text-mist`}>{formatInt(m.last)}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
