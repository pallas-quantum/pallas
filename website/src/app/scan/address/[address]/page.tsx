import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CopyButton } from '@/components/CopyButton';
import { TxTableRows } from '@/components/scan/TxRows';
import { ago, BlockLink, Card, PageTitle, PAL, Pager, Rows, Table, td, TxLink } from '@/components/scan/ui';
import { formatInt } from '@/lib/format';
import { getAddress } from '@/lib/scan/data';
import { scanNet } from '@/lib/scan/net';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ address: string }> }): Promise<Metadata> {
  const { address } = await params;
  return { title: `Address ${address.slice(0, 10)}…` };
}

const KEY_TEXT = {
  original: { label: 'Original key', body: 'Signs with the ML-DSA-65 key its address was derived from.' },
  rotated: { label: 'Rotated', body: 'Signs with a newer key registered in KeyRegistry; the address stayed the same.' },
  frozen: { label: 'Frozen', body: 'Permanently disabled through KeyRegistry.freeze(). No key can sign for it.' },
} as const;

export default async function AddressPage({ params, searchParams }: { params: Promise<{ address: string }>; searchParams: Promise<{ tab?: string; p?: string }> }) {
  const { address } = await params;
  const { tab = 'txs', p } = await searchParams;
  if (!/^0x[0-9a-f]{40}$/i.test(address)) notFound();
  const a = await getAddress(await scanNet(), address, tab, Number(p) || 1);
  const isContract = a.codeBytes > 0;
  const key = KEY_TEXT[a.keyStatus];
  const tabCls = (on: boolean) =>
    `rounded-[4px] px-3 py-1.5 text-sm ${on ? 'bg-shelf text-marble' : 'text-mist hover:text-starlight'}`;

  return (
    <div className="grid gap-6">
      <PageTitle title={isContract ? 'Contract' : 'Address'} sub={<span className="inline-flex flex-wrap items-center gap-2">{a.address}<CopyButton text={a.address} label="Copy address" /></span>}>
        {a.label && <span className="w-fit rounded-[4px] border border-rim-strong px-2 py-0.5 text-xs text-mist">{a.label}</span>}
      </PageTitle>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Overview">
          <Rows
            rows={[
              { label: 'Balance', value: <span className="font-mono">{PAL(a.balance, 18)}</span> },
              { label: 'Transactions', value: <span className="font-mono">{formatInt(a.txCount)}</span> },
              a.minedCount > 0 && { label: 'Blocks mined', value: <span className="font-mono">{formatInt(a.minedCount)}</span> },
              isContract && { label: 'Bytecode', value: <span className="font-mono">{formatInt(a.codeBytes)} bytes</span> },
            ]}
          />
        </Card>
        <Card title={isContract ? 'More info' : 'Signing key'}>
          <Rows
            rows={[
              !isContract && { label: 'Key status', value: <span><span className="text-starlight">{key.label}</span><span className="block text-xs text-mist">{key.body}</span></span> },
              !isContract && a.authKey && { label: 'Registered key hash', value: <span className="break-all font-mono text-xs">{a.authKey}</span> },
              !isContract && a.rotations > 0 && { label: 'Rotations', value: <span className="font-mono">{a.rotations}</span> },
              { label: 'Nonce', value: <span className="font-mono">{a.nonce}</span> },
              a.lastSeen && { label: 'Last transaction', value: <span><TxLink hash={a.lastSeen.hash} /> <span className="text-xs text-dusk">{ago(a.lastSeen.timestamp)}</span></span> },
              a.firstSeen && { label: 'First transaction', value: <span><TxLink hash={a.firstSeen.hash} /> <span className="text-xs text-dusk">{ago(a.firstSeen.timestamp)}</span></span> },
            ]}
          />
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap gap-1 border-b border-rim px-4 py-2.5" role="tablist">
          <Link role="tab" aria-selected={tab !== 'mined'} href={`/address/${a.address}`} className={tabCls(tab !== 'mined')}>
            Transactions
          </Link>
          {a.minedCount > 0 && (
            <Link role="tab" aria-selected={tab === 'mined'} href={`/address/${a.address}?tab=mined`} className={tabCls(tab === 'mined')}>
              Mined blocks
            </Link>
          )}
        </div>
        {a.txPage && (
          <>
            <TxTableRows rows={a.txPage.rows} self={a.address} />
            <Pager page={a.txPage.page} pages={a.txPage.pages} base={`/address/${a.address}`} />
          </>
        )}
        {a.minedPage && (
          <>
            <Table head={['Block', 'Age', 'Txns', 'Gas used', 'Reward']}>
              {a.minedPage.rows.map((b) => (
                <tr key={b.number}>
                  <td className={td}><BlockLink n={b.number} /></td>
                  <td className={`${td} text-mist`}>{ago(b.timestamp)}</td>
                  <td className={`${td} text-mist`}>{b.txCount}</td>
                  <td className={`${td} font-mono text-mist`}>{formatInt(b.gasUsed)}</td>
                  <td className={`${td} text-right font-mono text-starlight`}>{PAL(b.reward, 6)}</td>
                </tr>
              ))}
            </Table>
            <Pager page={a.minedPage.page} pages={a.minedPage.pages} base={`/address/${a.address}`} extra="&tab=mined" />
          </>
        )}
      </Card>
    </div>
  );
}
