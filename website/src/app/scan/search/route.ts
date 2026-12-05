import { NextResponse, type NextRequest } from 'next/server';
import { resolveHash } from '@/lib/scan/data';
import { classifySearch } from '@/lib/search';
import { scanNet } from '@/lib/scan/net';

// GET /search?q=... on the explorer host: jump to the matching page.
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q') ?? '';
  const target = classifySearch(q);
  let path: string;
  switch (target.kind) {
    case 'block':
      path = `/block/${target.id}`;
      break;
    case 'address':
      path = `/address/${target.address}`;
      break;
    case 'hash':
      path = (await resolveHash(await scanNet(), target.hash)) === 'block' ? `/block/${target.hash}` : `/tx/${target.hash}`;
      break;
    default:
      path = `/miss?q=${encodeURIComponent(q)}`;
  }
  // Relative Location keeps the visitor on whichever host they used.
  return new NextResponse(null, { status: 303, headers: { Location: path } });
}
