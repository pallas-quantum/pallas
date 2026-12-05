import { AddrLink, ago, BlockLink, Method, PAL, Status, Table, td, TxLink } from './ui';
import type { TxRow } from '@/lib/scan/data';

const plain = (a: string) => <span className="font-mono text-mist" title={a}>{`${a.slice(0, 10)}…${a.slice(-6)}`}</span>;

// Transaction list shared by the transactions, block and address pages.
// With `self`, rows show IN / OUT relative to that address.
export function TxTableRows({ rows, self }: { rows: TxRow[]; self?: string }) {
  return (
    <Table head={['Transaction hash', 'Method', 'Block', 'Age', 'From', '', 'To', 'Value', 'Fee (PAL)']} empty="No transactions yet.">
      {rows.map((t) => {
        const dir = self ? (t.from === self && (t.to === self || t.created === self) ? 'SELF' : t.from === self ? 'OUT' : 'IN') : null;
        const tone = dir === 'OUT' ? 'border-caution/40 text-caution' : dir === 'IN' ? 'border-ok/40 text-ok' : 'border-rim-strong text-mist';
        return (
          <tr key={t.hash}>
            <td className={td}>
              <span className="flex items-center gap-2">
                <TxLink hash={t.hash} />
                {t.status === 'failed' && <Status status="failed" />}
              </span>
            </td>
            <td className={td}>
              <Method name={t.method} />
            </td>
            <td className={td}>
              <BlockLink n={t.block} />
            </td>
            <td className={`${td} text-mist`}>{ago(t.timestamp)}</td>
            <td className={td}>{t.from === self ? plain(t.from) : <AddrLink address={t.from} />}</td>
            <td className={td}>{dir && <span className={`rounded-[4px] border px-1.5 py-0.5 text-[0.65rem] font-medium ${tone}`}>{dir}</span>}</td>
            <td className={td}>
              {t.to ? t.to === self ? plain(t.to) : <AddrLink address={t.to} /> : t.created ? <AddrLink address={t.created} label="Contract creation" /> : '—'}
            </td>
            <td className={`${td} font-mono text-starlight`}>{PAL(t.value, 6)}</td>
            <td className={`${td} text-right font-mono text-dusk`}>{PAL(t.fee, 8).replace(' PAL', '')}</td>
          </tr>
        );
      })}
    </Table>
  );
}
