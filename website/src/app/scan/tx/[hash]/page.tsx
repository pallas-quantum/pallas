import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CopyButton } from '@/components/CopyButton';
import { AddrLink, ago, Card, Method, PageTitle, PAL, Rows, Status, utc, gwei } from '@/components/scan/ui';
import { formatInt } from '@/lib/format';
import { getTx, KEY_REGISTRY } from '@/lib/scan/data';
import { minerShareBps } from '@/lib/feeSplit';
import { scanNet } from '@/lib/scan/net';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Transaction' };

const bytes = (hex: string | null) => (hex ? (hex.length - 2) / 2 : 0);

function Blob({ label, hex }: { label: string; hex: string }) {
  return (
    <details className="group min-w-0">
      <summary className="cursor-pointer list-none font-mono text-sm text-starlight">
        {formatInt(bytes(hex))} bytes · <span className="text-mist">{hex.slice(0, 18)}…{hex.slice(-10)}</span>{' '}
        <span className="text-xs text-volt group-open:hidden">show</span>
        <span className="hidden text-xs text-volt group-open:inline">hide</span>
      </summary>
      <div className="mt-2 grid gap-2">
        <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-[4px] border border-rim bg-abyss p-3 font-mono text-[0.7rem] leading-relaxed text-mist">{hex}</pre>
        <div>
          <CopyButton text={hex} label={`Copy ${label}`} />
        </div>
      </div>
    </details>
  );
}

export default async function TxPage({ params }: { params: Promise<{ hash: string }> }) {
  const { hash } = await params;
  if (!/^0x[0-9a-f]{64}$/i.test(hash)) notFound();
  const net = await scanNet();
  const data = await getTx(net, hash);
  if (!data) notFound();
  const t = data.row;
  const raw = data.raw;
  const from = t?.from ?? raw?.from ?? '';
  const to = t ? t.to : (raw?.to ?? null);
  const isPq = (t?.type ?? raw?.type) === '0x50';

  return (
    <div className="grid gap-6">
      <PageTitle title="Transaction details" sub={hash.toLowerCase()} />
      <Card title="Overview">
        <Rows
          rows={[
            { label: 'Transaction hash', value: <span className="flex flex-wrap items-center gap-2 font-mono"><span className="break-all">{hash.toLowerCase()}</span><CopyButton text={hash.toLowerCase()} label="Copy hash" /></span> },
            { label: 'Status', value: <Status status={data.pending ? 'pending' : (t?.status ?? 'pending')} /> },
            t && {
              label: 'Block',
              value: (
                <span className="flex items-center gap-2">
                  <Link href={`/block/${t.block}`} className="font-mono text-volt hover:text-marble">{t.block}</Link>
                  <span className="text-xs text-dusk">{formatInt(data.head - t.block + 1)} block confirmations</span>
                </span>
              ),
            },
            t && { label: 'Timestamp', value: `${ago(t.timestamp)} (${utc(t.timestamp)})` },
            t && { label: 'Method', value: <Method name={t.method} /> },
            { label: 'From', value: <span className="flex flex-wrap items-center gap-2"><AddrLink address={from} full /><CopyButton text={from} label="Copy address" /></span> },
            {
              label: to === KEY_REGISTRY ? 'Interacted with' : 'To',
              value: to ? <AddrLink address={to} full label={to === KEY_REGISTRY ? `KeyRegistry (${to})` : null} /> : t?.created ? <span>Contract <AddrLink address={t.created} full /> created</span> : '—',
            },
            { label: 'Value', value: <span className="font-mono">{PAL(t?.value ?? raw?.value ?? 0n, 18)}</span> },
            t && { label: 'Transaction fee', value: <span className="font-mono">{PAL(t.fee, 18)}</span> },
            t && { label: 'Gas price', value: <span className="font-mono">{gwei(t.effectiveGasPrice)}</span> },
            {
              label: 'Gas limit & usage',
              value: <span className="font-mono">{formatInt(t?.gasLimit ?? raw?.gas ?? 0n)}{t ? ` | ${formatInt(t.gasUsed)} (${((Number(t.gasUsed) / Number(t.gasLimit || 1n)) * 100).toFixed(2)}%)` : ''}</span>,
            },
            {
              label: 'Gas fees',
              value: (
                <span className="font-mono text-sm">
                  Base {gwei(data.baseFee)} · Max {gwei(data.maxFeePerGas)} · Max priority {gwei(data.maxPriorityFeePerGas)}
                </span>
              ),
            },
            t && data.baseFee !== null && (() => {
              const share = minerShareBps(net, t.block);
              return {
                label: 'Burned',
                value: <span className="font-mono">{PAL((t.gasUsed * data.baseFee * (10000n - share)) / 10000n, 18)}</span>,
                hint: share ? `${Number(10000n - share) / 100}% of the base fee; the miner receives the rest` : 'The whole base fee',
              };
            })(),
            { label: 'Transaction type', value: <span className="font-mono">{t?.type ?? raw?.type}{isPq ? ' (Pallas post-quantum transaction)' : ''}</span> },
            { label: 'Nonce', value: <span className="font-mono">{t?.nonce ?? raw?.nonce}</span> },
          ]}
        />
      </Card>

      {isPq && (
        <Card title="Post-quantum authentication">
          <Rows
            rows={[
              { label: 'Signature scheme', value: 'ML-DSA-65 (NIST FIPS 204), signing context PALLAS-TX-v1' },
              data.publicKey && { label: 'Public key', value: <Blob label="public key" hex={data.publicKey} /> },
              data.signature && { label: 'Signature', value: <Blob label="signature" hex={data.signature} /> },
              {
                label: 'How it was checked',
                value: (
                  <span className="text-mist">
                    The node verified this signature over the transaction, and checked that the public key hashes to the sender address, or matches the key the sender registered in{' '}
                    <AddrLink address={KEY_REGISTRY} label="KeyRegistry" />.
                  </span>
                ),
              },
            ]}
          />
        </Card>
      )}

      {data.input && data.input !== '0x' && (
        <Card title="Input data">
          <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all px-5 py-4 font-mono text-xs text-mist">{data.input}</pre>
        </Card>
      )}
    </div>
  );
}
