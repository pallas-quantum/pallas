'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

type Group = { group: string; items: { slug: string; title: string }[] };

export function DocsNav({ groups }: { groups: Group[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const current = groups.flatMap((g) => g.items).find((i) => pathname === `/docs/${i.slug}`);

  return (
    <nav aria-label="Documentation">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="docs-nav-list"
        className="flex w-full items-center justify-between rounded-[3px] border border-rim px-3 py-2 text-sm text-starlight lg:hidden"
      >
        {current?.title ?? 'Browse documentation'}
        <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <div id="docs-nav-list" className={`${open ? 'grid' : 'hidden'} mt-3 gap-5 lg:mt-0 lg:grid`}>
        {groups.map((g) => (
          <div key={g.group} className="grid gap-1">
            <h2 className="px-3 text-[0.7rem] font-medium uppercase tracking-[0.16em] text-dusk">{g.group}</h2>
            <ul className="grid">
              {g.items.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={`/docs/${item.slug}`}
                    onClick={() => setOpen(false)}
                    aria-current={pathname === `/docs/${item.slug}` ? 'page' : undefined}
                    className="block rounded-[3px] border-l-2 border-transparent px-3 py-1.5 text-sm text-mist hover:text-starlight aria-[current=page]:border-aether aria-[current=page]:bg-shelf/60 aria-[current=page]:text-starlight"
                  >
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
