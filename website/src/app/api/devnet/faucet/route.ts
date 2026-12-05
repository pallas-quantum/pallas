import { faucetHandlers } from '@/lib/faucet';

export const dynamic = 'force-dynamic';

const h = faucetHandlers('devnet');
export const POST = h.POST;
