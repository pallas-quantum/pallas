import { publicRpcHandlers } from '@/lib/publicRpc';

export const dynamic = 'force-dynamic';

// Public JSON-RPC for the devnet; also served at https://devnet.pallas.re/rpc.
const h = publicRpcHandlers('devnet');
export const POST = h.POST;
export const OPTIONS = h.OPTIONS;
export const GET = h.GET;
