import Link from 'next/link';
import { AlertTriangle, CircleDashed, SearchX } from 'lucide-react';
import type { NetworkKey } from '@/lib/config';
import type { ExplorerResult } from '@/lib/explorer';
import { Card } from './ui';

// Non-ok explorer results rendered as explicit states.
export function ExplorerState({ result, net, what }: { result: Exclude<ExplorerResult<unknown>, { status: 'ok' }>; net: NetworkKey; what: string }) {
  const name = net === 'mainnet' ? 'Mainnet' : 'Testnet';
  if (result.status === 'not-launched') {
    return (
      <Card className="grid gap-2 border-dashed">
        <p className="flex items-center gap-2 font-medium text-starlight">
          <CircleDashed size={18} className="text-aether" /> {name} has not launched
        </p>
        <p className="text-sm text-mist">There is no chain to look this {what} up on yet.</p>
      </Card>
    );
  }
  if (result.status === 'not-found') {
    return (
      <Card className="grid gap-2">
        <p className="flex items-center gap-2 font-medium text-starlight">
          <SearchX size={18} className="text-caution" /> No such {what} on {name}
        </p>
        <p className="text-sm text-mist">
          Check the value, or try the{' '}
          <Link href={`?net=${net === 'mainnet' ? 'testnet' : 'mainnet'}`} className="text-volt hover:underline">
            other network
          </Link>
          .
        </p>
      </Card>
    );
  }
  return (
    <Card className="grid gap-2 border-fault/40">
      <p className="flex items-center gap-2 font-medium text-fault">
        <AlertTriangle size={18} /> Could not read the node
      </p>
      <p className="text-sm text-mist">{result.message}</p>
    </Card>
  );
}
