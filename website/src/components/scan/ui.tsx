// Building blocks for the devnet block explorer (devnet.pallas.re).
// Server components; links are host-relative because the explorer host
// rewrites every path into app/scan.

import Link from 'next/link';
import { Search } from 'lucide-react';
import { formatAet, formatInt, shortHash } from '@/lib/format';

export const PAL = (wei: bigint, decimals = 6) => `${formatAet(wei, decimals)} PAL`;

export function gwei(wei: bigint | null): string {
  if (wei === null) return '—';
  if (wei > 0n && wei < 100_000n) return `${formatInt(wei)} wei`;
  const whole = wei / 1_000_000_000n;
  const frac = (wei % 1_000_000_000n).toString().padStart(9, '0').slice(0, 4).replace(/0+$/, '');
  return `${formatInt(whole)}${frac ? '.' + frac : ''} gwei`;
}

export function ago(ts: number, now = Math.floor(Date.now() / 1000)): string {
  const s = Math.max(0, now - ts);
  if (s < 60) return `${s} sec${s === 1 ? '' : 's'} ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min${m === 1 ? '' : 's'} ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr${h === 1 ? '' : 's'} ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d === 1 ? '' : 's'} ago`;
}

export const utc = (ts: number) => new Date(ts * 1000).toISOString().replace('T', ' ').replace('.000Z', ' UTC');

export function SearchBar({ big = false, defaultValue = '' }: { big?: boolean; defaultValue?: string }) {
  return (
    <form action="/search" method="get" role="search" className="flex w-full min-w-0">
      <label htmlFor={big ? 'scan-q-hero' : 'scan-q'} className="sr-only">
        Search by address, transaction hash or block
      </label>
      <div className="relative flex min-w-0 flex-1 items-center">
        <Search size={big ? 18 : 15} className="pointer-events-none absolute left-3.5 text-dusk" aria-hidden="true" />
        <input
          id={big ? 'scan-q-hero' : 'scan-q'}
          name="q"
          defaultValue={defaultValue}
          autoComplete="off"
          spellCheck={false}
          placeholder="Search by address / tx hash / block number"
          className={`w-full min-w-0 rounded-l-[4px] border border-r-0 border-rim-strong bg-abyss font-mono text-starlight placeholder:text-dusk focus:border-mist focus:outline-none ${big ? 'h-12 pl-11 pr-3 text-sm' : 'h-9 pl-9 pr-3 text-xs'}`}
        />
      </div>
      <button type="submit" className={`shrink-0 rounded-r-[4px] bg-marble font-medium text-void hover:bg-white ${big ? 'px-5 text-sm' : 'px-3.5 text-xs'}`}>
        Search
      </button>
    </form>
  );
}

export function Card({ title, action, children, className = '' }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-[6px] border border-rim bg-deep/60 ${className}`}>
      {title && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-rim px-5 py-3.5">
          <h2 className="text-[0.95rem] font-medium text-starlight">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

// Overview rows: label column, value column, like a ledger entry.
type Row = { label: string; value: React.ReactNode; hint?: string };
export function Rows({ rows }: { rows: (Row | null | false | undefined | '')[] }) {
  return (
    <dl className="divide-y divide-rim/60 px-5">
      {rows.filter((r): r is Row => !!r).map((row) => {
        return (
          <div key={row.label} className="grid gap-1 py-3.5 text-sm sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-6">
            <dt className="text-dusk" title={row.hint}>
              {row.label}
            </dt>
            <dd className="min-w-0 break-words text-starlight">{row.value}</dd>
          </div>
        );
      })}
    </dl>
  );
}

// Addresses everyone on the devnet will run into.
export const KNOWN: Record<string, string> = {
  '0x000000000000000000000000000000000000ae01': 'KeyRegistry',
  '0x000000000000000000000000000000000000ae02': 'ML-DSA-65 verify',
  '0x6960a65388355d63606530b54ec8b3f6052b01d9': 'Devnet miner & faucet',
};

export function AddrLink({ address, label, full = false }: { address: string; label?: string | null; full?: boolean }) {
  const known = KNOWN[address.toLowerCase()];
  return (
    <Link href={`/address/${address}`} className="font-mono text-volt hover:text-marble" title={address}>
      {label ?? (known && !full ? known : full ? address : shortHash(address, 8, 6))}
    </Link>
  );
}

export function TxLink({ hash, full = false }: { hash: string; full?: boolean }) {
  return (
    <Link href={`/tx/${hash}`} className="font-mono text-volt hover:text-marble" title={hash}>
      {full ? hash : shortHash(hash, 10, 6)}
    </Link>
  );
}

export function BlockLink({ n }: { n: number }) {
  return (
    <Link href={`/block/${n}`} className="font-mono text-volt hover:text-marble">
      {n}
    </Link>
  );
}

export function Status({ status }: { status: 'success' | 'failed' | 'pending' }) {
  const tone = status === 'success' ? 'border-ok/40 text-ok' : status === 'failed' ? 'border-fault/40 text-fault' : 'border-caution/40 text-caution';
  return <span className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 text-xs ${tone}`}>{status === 'success' ? 'Success' : status === 'failed' ? 'Failed' : 'Pending'}</span>;
}

export function Method({ name }: { name: string }) {
  return <span className="inline-block max-w-[8rem] truncate rounded-[4px] border border-rim-strong bg-abyss px-2 py-0.5 font-mono text-[0.7rem] text-mist">{name}</span>;
}

export function Table({ head, children, empty }: { head: string[]; children: React.ReactNode; empty?: string }) {
  const hasRows = Array.isArray(children) ? children.length > 0 : !!children;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[44rem] text-sm">
        <thead>
          <tr className="border-b border-rim text-left text-xs text-dusk">
            {head.map((h, i) => (
              <th key={h + i} className={`px-5 py-3 font-medium ${i === head.length - 1 ? 'text-right' : ''}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-rim/50">
          {hasRows ? (
            children
          ) : (
            <tr>
              <td colSpan={head.length} className="px-5 py-8 text-center text-mist">
                {empty ?? 'Nothing here yet.'}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export const td = 'px-5 py-3 align-middle whitespace-nowrap';

export function Pager({ page, pages, base, extra = '' }: { page: number; pages: number; base: string; extra?: string }) {
  if (pages <= 1) return null;
  const href = (p: number) => `${base}?p=${p}${extra}`;
  const btn = 'rounded-[4px] border border-rim-strong px-3 py-1.5 text-xs text-mist hover:border-mist hover:text-starlight';
  const off = 'rounded-[4px] border border-rim px-3 py-1.5 text-xs text-dusk/50';
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-end gap-2 border-t border-rim px-5 py-3">
      {page > 1 ? <Link className={btn} href={href(1)}>First</Link> : <span className={off}>First</span>}
      {page > 1 ? <Link className={btn} href={href(page - 1)}>‹</Link> : <span className={off}>‹</span>}
      <span className="px-2 text-xs text-mist">
        Page {formatInt(page)} of {formatInt(pages)}
      </span>
      {page < pages ? <Link className={btn} href={href(page + 1)}>›</Link> : <span className={off}>›</span>}
      {page < pages ? <Link className={btn} href={href(pages)}>Last</Link> : <span className={off}>Last</span>}
    </nav>
  );
}

export function PageTitle({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="grid gap-2 border-b border-rim/60 pb-5">
      <h1 className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xl font-medium text-starlight">
        {title}
        {sub && <span className="min-w-0 break-all font-mono text-sm font-normal text-mist">{sub}</span>}
      </h1>
      {children}
    </div>
  );
}

// 14-day transactions chart, drawn to one scale. Bars for blocks would dwarf
// transactions on a quiet devnet, so only transactions are plotted.
export function TxChart({ data }: { data: { day: number; txs: number; blocks: number }[] }) {
  const W = 560, H = 150, padL = 34, padR = 22, padB = 22, padT = 10;
  const max = Math.max(4, ...data.map((d) => d.txs));
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const top = Math.ceil(max / step) * step;
  const x = (i: number) => padL + (i * (W - padL - padR)) / (data.length - 1);
  const y = (v: number) => padT + (1 - v / top) * (H - padT - padB);
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d.txs).toFixed(1)}`).join(' ');
  const area = `${line} L${x(data.length - 1).toFixed(1)} ${y(0)} L${x(0).toFixed(1)} ${y(0)} Z`;
  const label = (day: number) => new Date(day * 86400000).toISOString().slice(5, 10).replace('-', '/');
  const ticks = [0, top / 2, top];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Transactions per day, last 14 days">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="var(--color-rim)" strokeWidth="1" />
          <text x={padL - 6} y={y(t) + 3} textAnchor="end" fontSize="9" fill="var(--color-dusk)" fontFamily="var(--font-mono)">
            {Number.isInteger(t) ? t : t.toFixed(1)}
          </text>
        </g>
      ))}
      <path d={area} fill="var(--color-mist)" fillOpacity="0.08" />
      <path d={line} fill="none" stroke="var(--color-marble)" strokeWidth="1.5" />
      {data.map((d, i) => (
        <circle key={d.day} cx={x(i)} cy={y(d.txs)} r={i === data.length - 1 ? 3 : 1.6} fill="var(--color-marble)">
          <title>{`${label(d.day)}: ${d.txs} transactions, ${d.blocks} blocks`}</title>
        </circle>
      ))}
      {data.map((d, i) =>
        i % 3 === 0 || i === data.length - 1 ? (
          <text key={'l' + d.day} x={x(i)} y={H - 6} textAnchor="middle" fontSize="9" fill="var(--color-dusk)" fontFamily="var(--font-mono)">
            {label(d.day)}
          </text>
        ) : null,
      )}
    </svg>
  );
}
