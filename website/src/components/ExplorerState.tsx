import Link from 'next/link';
import type { NetworkKey } from '@/lib/config';
import type { ExplorerResult } from '@/lib/explorer';
import { Pill } from './ui';

// Non-ok explorer results rendered as explicit states, set as plain text on the grid.
export function ExplorerState({ result, net, what }: { result: Exclude<ExplorerResult<unknown>, { status: 'ok' }>; net: NetworkKey; what: string }) {
  const name = net === 'mainnet' ? 'Mainnet' : 'Testnet';
  if (result.status === 'not-launched') {
    return (
      <div className="grid max-w-2xl gap-3">
        <Pill tone="neutral">{name} has not launched</Pill>
        <p className="text-mist">There is no chain to look this {what} up on yet.</p>
      </div>
    );
  }
  if (result.status === 'not-found') {
    return (
      <div className="grid max-w-2xl gap-3">
        <Pill tone="caution">No such {what} on {name}</Pill>
        <p className="text-mist">
          Check the value, or try the{' '}
          <Link href={`?net=${net === 'mainnet' ? 'testnet' : 'mainnet'}`} className="text-aether hover:text-marble">
            other network
          </Link>
          .
        </p>
      </div>
    );
  }
  return (
    <div className="grid max-w-2xl gap-3">
      <Pill tone="fault">Could not read the node</Pill>
      <p className="text-mist">{result.message}</p>
    </div>
  );
}
