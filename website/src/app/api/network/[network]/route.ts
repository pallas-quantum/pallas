import { NextResponse } from 'next/server';
import { isNetworkKey } from '@/lib/config';
import { getNetworkSnapshot, serializeSnapshot } from '@/lib/network';

export const dynamic = 'force-dynamic';

// GET /api/network/{devnet|testnet|mainnet}: read-only snapshot backed by node RPC.
export async function GET(_request: Request, { params }: { params: Promise<{ network: string }> }) {
  const { network } = await params;
  if (!isNetworkKey(network)) {
    return NextResponse.json({ error: 'Unknown network. Use "devnet", "testnet" or "mainnet".' }, { status: 404 });
  }
  const snapshot = await getNetworkSnapshot(network);
  return NextResponse.json(serializeSnapshot(snapshot), {
    headers: { 'cache-control': 'public, max-age=5, stale-while-revalidate=10' },
  });
}
