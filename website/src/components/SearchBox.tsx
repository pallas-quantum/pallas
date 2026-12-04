import { Search } from 'lucide-react';
import type { NetworkKey } from '@/lib/config';

// Plain GET form: works without JavaScript; /explorer/search classifies and redirects.
export function SearchBox({ net, defaultValue = '' }: { net: NetworkKey; defaultValue?: string }) {
  return (
    <form action="/explorer/search" method="get" role="search" className="flex w-full max-w-2xl gap-2">
      <input type="hidden" name="net" value={net} />
      <label htmlFor="explorer-q" className="sr-only">
        Search by block number, transaction hash or address
      </label>
      <div className="relative min-w-0 flex-1">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-dusk" />
        <input
          id="explorer-q"
          name="q"
          defaultValue={defaultValue}
          placeholder="Block number, tx hash or address"
          autoComplete="off"
          spellCheck={false}
          className="h-11 w-full rounded-[3px] border border-rim-strong bg-transparent pl-10 pr-3 font-mono text-sm text-starlight placeholder:text-dusk focus:border-mist focus:outline-none"
        />
      </div>
      <button type="submit" className="h-11 rounded-[3px] bg-marble px-5 text-sm font-medium text-void hover:bg-white">
        Search
      </button>
    </form>
  );
}
