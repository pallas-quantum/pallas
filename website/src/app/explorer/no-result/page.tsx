import { SearchBox } from '@/components/SearchBox';
import { Container, PageHeader } from '@/components/ui';
import { networkFromParams, type SearchParams } from '@/lib/params';

export const metadata = { title: 'Search', robots: { index: false } };

export default async function ExplorerSearchError({ searchParams }: { searchParams: SearchParams }) {
  const net = await networkFromParams(searchParams);
  const reasonRaw = (await searchParams).reason;
  const reason = typeof reasonRaw === 'string' ? reasonRaw : 'Nothing matched that search.';
  return (
    <>
      <PageHeader eyebrow="Explorer" title="Search could not be completed" intro={reason} />
      <Container className="py-12">
        <SearchBox net={net} />
      </Container>
    </>
  );
}
