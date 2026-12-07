# Pallas node patches

The Pallas node is upstream [core-geth](https://github.com/etclabscore/core-geth)
`v1.12.23` (commit `96b2afc`) with these patches applied in order:

| File | Change |
|---|---|
| 0001 | Remove Lyra2, EVMC and memsize |
| 0002 | ASERT difficulty, reward schedule, no uncles |
| 0003 | Type-0x50 ML-DSA-65 transactions, KeyRegistry binding |
| 0004 | ML-DSA-65 verify precompile at `0x…AE02` |

`bash node/build-client.sh` clones upstream, applies them and builds `geth`. This is
exactly the code the public testnet (chain 382910) and devnet (chain 3829100) run.
The base-fee split (patch 0008 in `PATCHES.md`) is held in `../pending/` until it
activates at a fork block.

These files modify core-geth and keep its licences: LGPL-3.0 for the library
code and GPL-3.0 for the `geth` binary. The Apache-2.0 licence at the root of
this repository does not apply to them.
