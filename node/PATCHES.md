# Patches to core-geth v1.12.23

Upstream: https://github.com/etclabscore/core-geth, tag `v1.12.23` (commit 96b2afc).
Fork branch: `pallas` in `node/client`.

| # | Status | Change | Why |
|---|---|---|---|
| 0001 | done | Remove Lyra2 engine, EVMC interpreters, memsize debug handler | Unused by Pallas; need cgo or break on Go >= 1.23. Smaller consensus surface. |
| 0002 | in progress | Devnet genesis (chain 3829100, London at 0, empty alloc) runs and mines. Testnet/mainnet genesis files come at launch | Own networks |
| 0003 | done | ASERT difficulty anchored at genesis (`consensus/pallas`); equals the Python model on 49 vectors | 15 s target |
| 0004 | done | 1 PAL halving every 8,409,600 blocks; uncles invalid and never mined. Devnet pays exactly 1 PAL per block | tokenomics.md §2 |
| 0005 | done | Type 0x50 (PallasTx, PallasSigner), only type on Pallas; binding via KeyRegistry slot; auth gas; RPC fields. First devnet transfer mined, gasUsed 45,044 | pq-transactions.md |
| 0006 | planned | KeyRegistry predeploy + sender binding | ADR-0004 |
| 0007 | planned | ML-DSA-65 verify precompile at 0x…AE02 | pq-transactions.md §8 |
| 0008 | planned | Base-fee split (baseFeeMinerShareBps) | ADR-0003 |

## Verification log

| Date | Check | Result |
|---|---|---|
| 2026-12-04 | `consensus/pallas` vs research/difficulty and research/tokenomics | 49/49 ASERT vectors, exact total issuance |
| 2026-12-04 | `core/types` PallasTx vs reference/pq-tx/vectors/pqtx-v1.json | decode, sender, binding and deterministic re-signing identical |
| 2026-12-04 | Upstream tests: core/types, core/txpool/..., consensus/ethash, params/mutations, miner | pass (TestEthashCaches fails identically on unmodified upstream on Windows) |
| 2026-12-04 | Devnet end-to-end (`reference/pq-tx/scripts/send-devnet.mjs`) | 2.5 PAL transfer mined, gasUsed 45,044; wrong chain, bad signature, unauthorised key, low gas and type-0x02 rejected |

Notes: `go.mod` raised to go 1.27 (loop-variable semantics change from go 1.22 applies module-wide).
