import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Pill, type PillTone } from '@/components/ui';
import { DOC_SLUGS, loadAllDocs, loadDoc, type DocStatus } from '@/lib/docs';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return DOC_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const doc = await loadDoc((await params).slug);
  return doc ? { title: doc.title, description: doc.summary } : {};
}

const STATUS: Record<DocStatus, { tone: PillTone; label: string }> = {
  implemented: { tone: 'ok', label: 'Implemented' },
  specified: { tone: 'info', label: 'Specified' },
  planned: { tone: 'caution', label: 'Planned' },
  draft: { tone: 'neutral', label: 'Draft' },
};

export default async function DocPage({ params }: Props) {
  const { slug } = await params;
  const doc = await loadDoc(slug);
  if (!doc) notFound();
  const all = await loadAllDocs();
  const at = all.findIndex((d) => d.slug === slug);
  const prev = all[at - 1];
  const next = all[at + 1];
  const status = STATUS[doc.status];

  return (
    <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_13rem]">
      <article className="grid min-w-0 gap-6">
        <div className="flex flex-wrap items-center gap-3 text-xs text-dusk">
          <span className="uppercase tracking-[0.14em]">{doc.group}</span>
          <Pill tone={status.tone}>{status.label}</Pill>
        </div>
        <div className="prose-pallas" dangerouslySetInnerHTML={{ __html: doc.html }} />
        <nav aria-label="Pagination" className="mt-6 grid gap-3 border-t border-rim pt-6 sm:grid-cols-2">
          {prev ? (
            <Link href={`/docs/${prev.slug}`} className="grid gap-1 rounded-[3px] border border-rim p-4 hover:border-aether/60">
              <span className="flex items-center gap-1 text-xs text-dusk">
                <ArrowLeft size={12} /> Previous
              </span>
              <span className="text-sm text-starlight">{prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={`/docs/${next.slug}`} className="grid gap-1 rounded-[3px] border border-rim p-4 text-right hover:border-aether/60">
              <span className="flex items-center justify-end gap-1 text-xs text-dusk">
                Next <ArrowRight size={12} />
              </span>
              <span className="text-sm text-starlight">{next.title}</span>
            </Link>
          )}
        </nav>
      </article>
      {doc.headings.length > 1 && (
        <nav aria-label="On this page" className="hidden xl:block">
          <div className="sticky top-24 grid gap-2">
            <h2 className="text-[0.7rem] font-medium uppercase tracking-[0.16em] text-dusk">On this page</h2>
            <ul className="grid gap-1.5 text-sm">
              {doc.headings.map((h) => (
                <li key={h.id} className={h.depth === 3 ? 'pl-3' : ''}>
                  <a href={`#${h.id}`} className="text-mist hover:text-starlight">
                    {h.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      )}
    </div>
  );
}
