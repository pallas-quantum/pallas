---
title: SDK
status: planned
summary: The TypeScript SDK for building and signing Aetherion transactions.
---

# SDK

> **Planned.** The TypeScript SDK ships with the public testnet. The reference implementation it will be built from already exists in the repository (`reference/pq-tx`).

## Planned scope

- Connect to an RPC endpoint (HTTP and WebSocket).
- Read blocks, balances, transaction status and contract state.
- Derive ML-DSA-65 keys from a recovery phrase.
- Build, sign and verify type-`0x50` transactions.
- Deploy contracts and subscribe to events.

## Planned API shape

```ts
import { createClient, deriveAccount } from '@aetherion/sdk';

const client = createClient({ rpcUrl: process.env.AETHERION_TESTNET_RPC });
const account = deriveAccount(mnemonic, 0);

const hash = await client.sendTransaction({
  account,
  to: '0x00000000000000000000000000000000000a0e01',
  value: 1_500_000_000_000_000_000n,
});
```

The names above are a design sketch and may change before release.

## Interoperability

ABI encoding, contract calls and log decoding will reuse an established EVM library (viem). Only transaction serialisation and signing are Aetherion-specific.
