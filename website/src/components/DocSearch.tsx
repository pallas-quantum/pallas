'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';

export type DocIndexEntry = { slug: string; title: string; group: string; text: string };

function snippet(text: string, term: string): string {
  const at = text.toLowerCase().indexOf(term);
  if (at < 0) return text.slice(0, 110) + '…';
  const start = Math.max(0, at - 50);
  return (start > 0 ? '…' : '') + text.slice(start, at + 80) + '…';
}

export function DocSearch({ index }: { index: DocIndexEntry[] }) {
  const [query, setQuery] = useState('');
  const terms = query.toLowerCase().split(/\s+/).filter((t) => t.length > 1);

  const results = useMemo(() => {
    if (terms.length === 0) return [];
    return index
      .map((doc) => {
        const title = doc.title.toLowerCase();
        const body = doc.text.toLowerCase();
        let score = 0;
        for (const t of terms) {
          if (!title.includes(t) && !body.includes(t)) return null;
          score += (title.includes(t) ? 10 : 0) + Math.min(body.split(t).length - 1, 10);
        }
        return { doc, score };
      })
      .filter((r): r is { doc: DocIndexEntry; score: number } => r !== null)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);
  }, [query, index]);

  return (
    <div className="relative">
      <label htmlFor="doc-search" className="sr-only">
        Search documentation
      </label>
      <Search size={15} className="pointer-events-none absolute left-3 top-[1.15rem] -translate-y-1/2 text-dusk" />
      <input
        id="doc-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search docs"
        autoComplete="off"
        className="w-full rounded-[3px] border border-rim bg-abyss py-2 pl-9 pr-3 text-sm text-starlight placeholder:text-dusk focus:border-aether focus:outline-none"
      />
      {terms.length > 0 && (
        <div className="mt-2 grid gap-1 rounded-[3px] border border-rim bg-deep p-2">
          {results.length === 0 ? (
            <p className="px-2 py-1.5 text-xs text-dusk">No pages match “{query}”.</p>
          ) : (
            results.map(({ doc }) => (
              <Link key={doc.slug} href={`/docs/${doc.slug}`} onClick={() => setQuery('')} className="grid gap-0.5 rounded-[3px] px-2 py-1.5 hover:bg-shelf">
                <span className="text-sm text-starlight">{doc.title}</span>
                <span className="line-clamp-2 text-xs text-dusk">{snippet(doc.text, terms[0] ?? '')}</span>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}
