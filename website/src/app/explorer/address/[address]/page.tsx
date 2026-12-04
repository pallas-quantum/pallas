import { ExplorerState } from '@/components/ExplorerState';
import { KeyValueList, PageHeader, Pill, Section } from '@/components/ui';
import { networkConfig } from '@/lib/config';
import { getAddress } from '@/lib/explorer';
import { formatAet, formatInt, shortHash } from '@/lib/format';
import { networkFromParams, type SearchParams } from '@/lib/params';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ address: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props) {
  return { title: `Address ${shortHash((await params).address, 8, 6)}` };
}

export default async function AddressPage({ params, searchParams }: Props) {
  const { address } = await params;
  const net = await networkFromParams(searchParams);
  const config = networkConfig(net);
  const result = await getAddress(net, address);

  return (
    <>
      <PageHeader eyebrow={`Explorer · ${config.name}`} title={result.status === 'ok' && result.data.isContract ? 'Contract' : 'Account'} />
      <Section label="Details" id="details">
        <div className="grid gap-10">
        {result.status !== 'ok' ? (
          <ExplorerState result={result} net={net} what="address" />
        ) : (
          <>
            <KeyValueList
                framed
                rows={[
                  { label: 'Address', value: result.data.address },
                  { label: 'Balance', value: `${formatAet(result.data.balance, 18)} ${config.symbol}` },
                  { label: 'Type', value: result.data.isContract ? <Pill tone="info">Contract</Pill> : <Pill>Account</Pill> },
                  {
                    label: result.data.isContract ? 'Contract nonce' : 'Transactions sent',
                    value: formatInt(result.data.nonce),
                  },
                  ...(result.data.isContract ? [{ label: 'Bytecode', value: `${formatInt(result.data.codeBytes)} bytes` }] : []),
                ]}
              />
            <p className="text-sm text-dusk">
              Full transaction history, token balances and contract source verification require the explorer indexer, which is planned
              for the public testnet.
            </p>
          </>
        )}
        </div>
      </Section>
    </>
  );
}
