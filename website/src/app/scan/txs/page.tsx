import type { Metadata } from 'next';
import { AutoRefresh } from '@/components/AutoRefresh';
import { TxTableRows } from '@/components/scan/TxRows';
import { Card, PageTitle, Pager } from '@/components/scan/ui';
import { formatInt } from '@/lib/format';
import { txsPage } from '@/lib/scan/data';
import { scanNet } from '@/lib/scan/net';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Transactions' };

export default async function TxsPage({ searchParams }: { searchParams: Promise<{ p?: string; block?: string }> }) {
  const { p, block } = await searchParams;
  const b = block && /^\d+$/.test(block) ? Number(block) : undefined;
  const data = await txsPage(await scanNet(), Number(p) || 1, b);
  return (
    <div className="grid gap-6">
      {data.page === 1 && b === undefined && <AutoRefresh seconds={10} />}
      <PageTitle title="Transactions" sub={b !== undefined ? `in block ${b}` : `${formatInt(data.total)} in total`} />
      <Card>
        <TxTableRows rows={data.rows} />
        <Pager page={data.page} pages={data.pages} base="/txs" extra={b !== undefined ? `&block=${b}` : ''} />
      </Card>
    </div>
  );
}
