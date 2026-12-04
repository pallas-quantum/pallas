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
          className="w-full rounded-lg border border-rim-strong bg-abyss py-3 pl-10 pr-3 font-mono text-sm text-starlight placeholder:text-dusk focus:border-aether focus:outline-none"
        />
      </div>
      <button type="submit" className="rounded-lg bg-gradient-to-r from-aether-deep to-volt px-5 text-sm font-medium text-white hover:brightness-110 active:scale-[0.97]">
        Search
      </button>
    </form>
  );
}
