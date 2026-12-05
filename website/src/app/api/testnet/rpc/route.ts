import { publicRpcHandlers } from '@/lib/publicRpc';

export const dynamic = 'force-dynamic';

// Public JSON-RPC for the testnet; also served at https://testnet.pallas.re/rpc.
const h = publicRpcHandlers('testnet');
export const POST = h.POST;
export const OPTIONS = h.OPTIONS;
export const GET = h.GET;
