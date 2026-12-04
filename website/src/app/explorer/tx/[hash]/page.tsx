import Link from 'next/link';
import { ExplorerState } from '@/components/ExplorerState';
import { KeyValueList, PageHeader, Pill, Section } from '@/components/ui';
import { networkConfig } from '@/lib/config';
import { getTransaction } from '@/lib/explorer';
import { formatAet, formatInt, shortHash } from '@/lib/format';
import { networkFromParams, type SearchParams } from '@/lib/params';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ hash: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props) {
  return { title: `Transaction ${shortHash((await params).hash)}` };
}

export default async function TxPage({ params, searchParams }: Props) {
  const { hash } = await params;
  const net = await networkFromParams(searchParams);
  const config = networkConfig(net);
  const result = await getTransaction(net, hash);

  return (
    <>
      <PageHeader eyebrow={`Explorer · ${config.name}`} title="Transaction" />
      <Section label="Details" id="details">
        <div className="grid gap-10">
        {result.status !== 'ok' ? (
          <ExplorerState result={result} net={net} what="transaction" />
        ) : (
          <KeyValueList
                framed
              rows={[
                { label: 'Hash', value: result.data.hash },
                {
                  label: 'Status',
                  value: !result.data.receipt ? (
                    <Pill tone="info">Pending</Pill>
                  ) : result.data.receipt.status === 'success' ? (
                    <Pill tone="ok">Success</Pill>
                  ) : result.data.receipt.status === 'reverted' ? (
                    <Pill tone="fault">Reverted</Pill>
                  ) : (
                    <Pill>Unknown</Pill>
                  ),
                },
                {
                  label: 'Block',
                  value:
                    result.data.blockNumber !== null ? (
                      <Link href={`/explorer/block/${result.data.blockNumber}?net=${net}`} className="text-aether hover:text-marble">
                        {formatInt(result.data.blockNumber)}
                      </Link>
                    ) : (
                      'Not yet included'
                    ),
                },
                {
                  label: 'From',
                  value: (
                    <Link href={`/explorer/address/${result.data.from}?net=${net}`} className="text-aether hover:text-marble">
                      {result.data.from}
                    </Link>
                  ),
                },
                {
                  label: 'To',
                  value: result.data.to ? (
                    <Link href={`/explorer/address/${result.data.to}?net=${net}`} className="text-aether hover:text-marble">
                      {result.data.to}
                    </Link>
                  ) : (
                    `Contract creation${result.data.receipt?.contractAddress ? ` → ${result.data.receipt.contractAddress}` : ''}`
                  ),
                },
                { label: 'Value', value: `${formatAet(result.data.value, 18)} ${config.symbol}` },
                { label: 'Type', value: result.data.type || '—' },
                { label: 'Nonce', value: result.data.nonce ?? '—' },
                { label: 'Gas limit', value: formatInt(result.data.gas) },
                { label: 'Gas used', value: result.data.receipt ? formatInt(result.data.receipt.gasUsed) : '—' },
                {
                  label: 'Fee',
                  value:
                    result.data.receipt?.effectiveGasPrice != null
                      ? `${formatAet(result.data.receipt.gasUsed * result.data.receipt.effectiveGasPrice, 18)} ${config.symbol}`
                      : '—',
                },
                {
                  label: 'Post-quantum authentication',
                  value:
                    result.data.publicKeyBytes !== null && result.data.signatureBytes !== null
                      ? `ML-DSA-65 · public key ${formatInt(result.data.publicKeyBytes)} B · signature ${formatInt(result.data.signatureBytes)} B`
                      : 'Not reported by the node',
                },
                { label: 'Logs', value: result.data.receipt ? result.data.receipt.logCount : '—' },
                { label: 'Input data', value: result.data.input === '0x' ? '(none)' : `${formatInt((result.data.input.length - 2) / 2)} bytes` },
              ]}
            />
        )}
        </div>
      </Section>
    </>
  );
}
