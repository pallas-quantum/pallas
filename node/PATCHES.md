# Patches to core-geth v1.12.23

Upstream: https://github.com/etclabscore/core-geth, tag `v1.12.23` (commit 96b2afc).
Fork branch: `pallas` in `node/client`.

| # | Status | Change | Why |
|---|---|---|---|
| 0001 | done | Remove Lyra2 engine, EVMC interpreters, memsize debug handler | Unused by Pallas; need cgo or break on Go >= 1.23. Smaller consensus surface. |
| 0002 | in progress | Devnet genesis (chain 3829100, London at 0, KeyRegistry at 0x…AE01) runs and mines. Testnet/mainnet genesis files come at launch, with the launch time as timestamp (ASERT anchors to it) | Own networks |
| 0003 | done | ASERT difficulty anchored at genesis (`consensus/pallas`); equals the Python model on 49 vectors | 15 s target |
| 0004 | done | 1 PAL halving every 8,409,600 blocks; uncles invalid and never mined. Devnet pays exactly 1 PAL per block | tokenomics.md §2 |
| 0005 | done | Type 0x50 (PallasTx, PallasSigner), only type on Pallas; binding via KeyRegistry slot; auth gas; RPC fields. First devnet transfer mined, gasUsed 45,044 | pq-transactions.md |
| 0006 | done | KeyRegistry predeploy at 0x…AE01 in the devnet genesis (`contracts/keyregistry`, solc 0.8.28, London EVM): `rotate` with an ML-DSA proof by the new key, `freeze`. Node-side binding was already in 0005 | ADR-0004 |
| 0007 | done | ML-DSA-65 verify precompile at 0x…AE02, Pallas chain IDs only; 4,500 gas + 6 per message word (155 µs vs 128 µs for ecrecover) | pq-transactions.md §8 |
| 0008 | pending (not on testnet or devnet) | Base-fee split: the miner gets floor(gasUsed · baseFee · 3000 / 10000), the rest is burned (`pallas.BaseFeeMinerShareBps`) | ADR-0003 |

## Verification log

| Date | Check | Result |
|---|---|---|
| 2026-12-04 | `consensus/pallas` vs research/difficulty and research/tokenomics | 49/49 ASERT vectors, exact total issuance |
| 2026-12-04 | `core/types` PallasTx vs reference/pq-tx/vectors/pqtx-v1.json | decode, sender, binding and deterministic re-signing identical |
| 2026-12-04 | Upstream tests: core/types, core/txpool/..., consensus/ethash, params/mutations, miner | pass (TestEthashCaches fails identically on unmodified upstream on Windows) |
| 2026-12-05 | `core/vm` precompile tests (valid, flipped bit, wrong context, malformed, Pallas-only) | pass |
| 2026-12-05 | Base-fee split on the devnet (`reference/pq-tx/scripts/feesplit-devnet.mjs`) | miner +1 PAL + tip + 30 % of the base fee, exact to the wei |
| 2026-12-05 | Three-node devnet (`node/devnet-multinode.sh`): all three mine, 2 peers each, same block hash 3 behind the tip across 124 blocks; a transfer sent to node 3 mined and seen by all | pass. Blocks came about 1 s apart because ASERT is anchored to the genesis timestamp (a day old): testnet and mainnet genesis must carry the launch time |
| 2026-12-05 | Key rotation end-to-end (`reference/pq-tx/scripts/rotate-devnet.mjs`) | wrong-key and corrupted proofs revert; rotation 198,405 gas; old key rejected, new key accepted |
| 2026-12-04 | Devnet end-to-end (`reference/pq-tx/scripts/send-devnet.mjs`) | 2.5 PAL transfer mined, gasUsed 45,044; wrong chain, bad signature, unauthorised key, low gas and type-0x02 rejected |

Notes: the running testnet and devnet were built from 0001–0007 (the binary predates the 0008 commit by six minutes). `node/patches` therefore stops at 0007 and 0008 waits in `node/pending/` until it is reworked to activate at a fork block. Checked on 2026-12-07: a node built from upstream plus `node/patches` synced the testnet from genesis to block 10,119 with identical block hashes and state roots; the same node with 0008 rejects block 11.

`go.mod` raised to go 1.27 (loop-variable semantics change from go 1.22 applies module-wide).
