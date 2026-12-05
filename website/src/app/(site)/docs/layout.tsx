import { DocSearch } from '@/components/DocSearch';
import { DocsNav } from '@/components/DocsNav';
import { Container } from '@/components/ui';
import { DOC_GROUPS, loadAllDocs } from '@/lib/docs';

export default async function DocsLayout({ children }: { children: React.ReactNode }) {
  const docs = await loadAllDocs();
  const index = docs.map(({ slug, title, group, text }) => ({ slug, title, group, text }));
  const groups = DOC_GROUPS.map(({ group, slugs }) => ({
    group,
    items: slugs.map((slug) => ({ slug, title: docs.find((d) => d.slug === slug)?.title ?? slug })),
  }));

  return (
    <Container className="grid gap-10 py-12 lg:grid-cols-12 lg:py-16">
      <aside className="grid content-start gap-5 lg:sticky lg:top-24 lg:col-span-3 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pb-8 lg:pr-6">
        <DocSearch index={index} />
        <DocsNav groups={groups} />
      </aside>
      <div className="min-w-0 lg:col-span-9">{children}</div>
    </Container>
  );
}
