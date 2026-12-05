# Consensus Specification

Status: **Draft — Phase 1.** Simulator: `research/difficulty/simulate.py`.

## 1. Summary

| Parameter | Value | Status |
|---|---|---|
| Consensus | Proof of Work, Nakamoto longest-chain by total difficulty | decided |
| PoW function | Ethash (unmodified; DAG epoch length 30,000) | proposed, see §7 risks |
| Target block time | 15 s | decided |
| Difficulty rule | ASERT, half-life 3,600 s, anchor = genesis | **proposed** (ADR-0002) |
| Minimum difficulty | 131,072 | proposed |
| Uncles / ommers | not allowed (`MaxUncles = 0`) | accepted for devnet/testnet, ADR-0009 (§6) |
| Difficulty bomb | none | decided |
| Future timestamp tolerance | 15 s (node rejects blocks further ahead of local clock) | proposed |
| Finality | probabilistic; confirmation guidance in §8 | — |

## 2. Block validity (consensus-critical checks)

A block is valid iff:
1. Its parent is known and valid; `number = parent.number + 1`.
2. `timestamp > parent.timestamp`, and on receipt `timestamp ≤ localTime + 15 s`. The second check is a non-consensus admission check; the block is re-evaluated later.
3. `difficulty == ASERT(parent)` exactly (§4).
4. The Ethash `mixHash`/`nonce` are valid for `difficulty` (Ethash hashimoto ≤ 2^256 / difficulty).
5. `uncles` is empty.
6. `gasUsed ≤ gasLimit`, and gas limit is within the EIP-1559 bound of parent ±1/1024. Base fee follows EIP-1559.
7. Every transaction is type `0x50` and valid per `pq-transactions.md`. Execution of the state transition yields the header's `stateRoot`, `receiptsRoot` and `logsBloom`.
8. The coinbase balance increase equals `blockReward(number) + Σ tips + baseFeeMinerShare` (§5, `tokenomics.md`).

## 3. Fork choice

Heaviest chain by total difficulty (sum of block difficulties), ties broken by first-seen. Same rule as pre-Merge Ethereum and ETC.

## 4. Difficulty: ASERT

For block `h` with parent `p` and anchor `a` (the genesis block: height 0, timestamp `ts_a`, difficulty `D_a`):

```
exponent  = floor( ((p.timestamp − ts_a) − 15 · (p.number − 0)) · 65536 / 3600 )
shifts    = exponent >> 16             # arithmetic (floor) shift
frac      = exponent & 0xFFFF
factor    = 65536 + ((195766423245049·frac + 971821376·frac² + 5127·frac³ + 2^47) >> 48)
target    = ((2^256 / D_a) · factor  <<  shifts)  >> 16      # >> −shifts if shifts < 0
target    = clamp(target, 1, 2^256 / 131072)
difficulty(h) = max(2^256 / target, 131072)
```

All arithmetic is integer, and division is floor division on non-negative values. The polynomial approximates 2^x on [0,1) (Bitcoin Cash `aserti3-2d`, max relative error < 2·10⁻⁴, unit-tested). Behaviour: every 3,600 s the chain falls behind its absolute schedule, difficulty halves; every 3,600 s it runs ahead, difficulty doubles.

### Simulation results (`python research/difficulty/simulate.py`, fixed seeds)

| Rule | Mean interval | Recovery after ×10 hash (blocks) | Recovery after ÷10 hash | 30 % miner, timestamps +15 s | 30 % miner, earliest timestamps |
|---|---|---|---|---|---|
| EIP-100, divisor 9 (Ethereum) | 12.68 s | 8,770 | 1,607 | 12.44 s | 11.96 s |
| EIP-100, divisor 10 | 14.10 s | 5,848 | 2,164 | 13.68 s | 13.27 s |
| **ASERT, 1 h** | **15.01 s** | **1,183** | **529** | **14.99 s** | **14.99 s** |
| ASERT, 4 h | 15.02 s | 4,792 | 2,724 | 15.00 s | 15.00 s |

The EIP-100 equilibrium is ≈ divisor/ln 2, so no integer divisor gives exactly 15 s. ASERT meets the target, recovers fastest, and is unaffected by a minority miner's timestamp games. This is because each block's difficulty depends only on its parent's timestamp against an absolute schedule. Not yet simulated: hash-rate hopping between Pallas and other Ethash chains, majority-miner timestamp attacks, network partitions. These are Phase 4 items.

## 5. Rewards

`blockReward(h) = 10^18 >> ((h−1) / 8,409,600)` wei for `h ≥ 1`, 0 for genesis. No uncle or nephew rewards. Fee handling is in `tokenomics.md` §3.

## 6. Uncles (ADR-0009)

Ethash-era Ethereum and ETC reward uncles to reduce the advantage that well-connected large miners get from low stale rates. Pallas blocks may reach ≈1 MB (`pq-transactions.md` §9), which raises stale rates. Options:
- **A (current proposal):** no uncles. Supply schedule stays exact, but small miners face a stale-rate disadvantage.
- **B:** uncles counted for fork choice/difficulty, with no reward. Fairness improves partly and supply stays exact.
- **C:** uncle rewards as in Ethereum. Best fairness, but issuance becomes variable and the supply figures change.

Decision: **A** for devnet and testnet (ADR-0009). The Phase 4 propagation benchmark measures the stale rate; above about 5 %, option B is reconsidered before the mainnet freeze.

## 7. Known PoW risks (see threat model)

Ethash is not ASIC-resistant: Ethash ASICs exist, and large GPU and ASIC fleets mine ETC and other Ethash chains. A new chain with low hash rate can be 51 %-attacked using rented or redirected hash power. Ethereum Classic suffered several deep reorganisations of this kind in 2020. Choosing Ethash buys tooling compatibility at the cost of this risk. Exchanges and users must be given explicit confirmation guidance.

## 8. Confirmation guidance (placeholder)

To be computed from the observed hash rate against the rentable Ethash hash rate before mainnet. Until then, no confirmation count is published as "safe".
