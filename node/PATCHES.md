# Patches to core-geth v1.12.23

Upstream: https://github.com/etclabscore/core-geth, tag `v1.12.23` (commit 96b2afc).
Fork branch: `pallas` in `node/client`.

| # | Status | Change | Why |
|---|---|---|---|
| 0001 | done | Remove Lyra2 engine, EVMC interpreters, memsize debug handler | Unused by Pallas; need cgo or break on Go >= 1.23. Smaller consensus surface. |
| 0002 | in progress | Pallas chain configs and genesis. Devnet genesis (chain 3829100, London at 0, empty alloc) runs and mines on the unmodified engine | Own networks |
| 0003 | planned | ASERT difficulty (consensus.md §4) | 15 s target |
| 0004 | planned | Reward schedule: 1 PAL halving every 8,409,600 blocks, no uncles | tokenomics.md §2 |
| 0005 | planned | Type 0x50 transactions; reject all other types | pq-transactions.md |
| 0006 | planned | KeyRegistry predeploy + sender binding | ADR-0004 |
| 0007 | planned | ML-DSA-65 verify precompile at 0x…AE02 | pq-transactions.md §8 |
| 0008 | planned | Base-fee split (baseFeeMinerShareBps) | ADR-0003 |
