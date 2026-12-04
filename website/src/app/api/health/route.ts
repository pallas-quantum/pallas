import { NextResponse } from 'next/server';
import { explorerApiUrl, networkConfig } from '@/lib/config';

export const dynamic = 'force-dynamic';

// Liveness for the container/reverse proxy. Reports configuration, never URLs.
export function GET() {
  return NextResponse.json({
    status: 'ok',
    networks: {
      mainnet: { chainId: networkConfig('mainnet').chainId, rpcConfigured: Boolean(networkConfig('mainnet').rpcUrl) },
      testnet: { chainId: networkConfig('testnet').chainId, rpcConfigured: Boolean(networkConfig('testnet').rpcUrl) },
    },
    explorerApiConfigured: Boolean(explorerApiUrl()),
  });
}
