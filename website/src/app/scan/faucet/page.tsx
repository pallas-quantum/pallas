import type { Metadata } from 'next';
import { Card, PageTitle } from '@/components/scan/ui';
import { FaucetForm } from '@/components/scan/FaucetForm';
import { NETWORKS } from '@/lib/networks';
import { scanNet } from '@/lib/scan/net';
import { SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Faucet' };

export default async function FaucetPage() {
  const net = await scanNet();
  const info = NETWORKS[net];
  return (
    <div className="grid max-w-3xl gap-6">
      <PageTitle title="Faucet" sub={info.name}>
        <p className="max-w-2xl text-sm text-mist">
          Free {info.symbol} for testing: 5 per address each hour. {info.symbol} has no value. The faucet is refilled by the network&apos;s own miner, so there is
          no premine behind it.
        </p>
      </PageTitle>
      <Card>
        <div className="px-5 py-5">
          <FaucetForm net={net} symbol={info.symbol} />
        </div>
      </Card>
      <p className="text-sm text-mist">
        No address yet? Create one in the{' '}
        <a href={`${SITE.url}/wallet/try?net=${net}`} className="text-volt hover:text-marble">
          web wallet
        </a>{' '}
        or the{' '}
        <a href={`${SITE.url}/wallet#releases`} className="text-volt hover:text-marble">
          Windows wallet
        </a>
        . Ethereum wallets cannot hold the keys: Pallas addresses come from ML-DSA-65 keys.
      </p>
    </div>
  );
}
