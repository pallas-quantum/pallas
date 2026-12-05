import { faucetHandlers } from '@/lib/faucet';

export const dynamic = 'force-dynamic';

const h = faucetHandlers('testnet');
export const POST = h.POST;
