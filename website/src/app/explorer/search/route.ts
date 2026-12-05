import { NextResponse, type NextRequest } from 'next/server';
import { DEFAULT_NETWORK, isNetworkKey } from '@/lib/config';
import { resolveHash } from '@/lib/explorer';
import { classifySearch } from '@/lib/search';

// GET /explorer/search?q=...&net=... → redirect to the matching detail page.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const netParam = params.get('net');
  const net = isNetworkKey(netParam) ? netParam : DEFAULT_NETWORK;
  const target = classifySearch(params.get('q') ?? '');
  const go = (path: string) => NextResponse.redirect(new URL(`${path}${path.includes('?') ? '&' : '?'}net=${net}`, request.nextUrl), 303);

  switch (target.kind) {
    case 'block':
      return go(`/explorer/block/${target.id}`);
    case 'address':
      return go(`/explorer/address/${target.address}`);
    case 'hash': {
      const kind = await resolveHash(net, target.hash);
      return go(kind === 'block' ? `/explorer/block/${target.hash}` : `/explorer/tx/${target.hash}`);
    }
    case 'invalid':
      return go(`/explorer/no-result?reason=${encodeURIComponent(target.reason)}`);
  }
}
