---
title: Tokenomics
status: specified
summary: PAL issuance, halving schedule and fee mechanism (proposed parameters).
---

# Tokenomics

All parameters below are **proposed** and will be frozen only in Phase 5.

| Parameter | Proposed value |
|---|---|
| Native coin | PAL (testnet: tPAL, no monetary value) |
| Decimals | 18 |
| Initial block reward | 1 PAL |
| Halving interval | 8,409,600 blocks (4 × 365 days at 15 s) |
| Premine, ICO, team, treasury | 0 PAL |
| Issuance recipients | Miners only |

## Reward rule

```
reward(h) = 10^18 >> floor((h - 1) / 8,409,600) wei, for h >= 1
```

The right shift halves the reward each era and reaches exactly zero after 60 eras, at block 504,576,000 (about 240 years).

## Scheduled issuance

Computed with exact integer arithmetic:

- **Total scheduled issuance: 16,819,199.999999999798169600 PAL**
- The geometric limit 2 × 8,409,600 PAL is 16,819,200 PAL; integer rounding leaves the schedule 201,830,400 wei short of it.
- 50% is issued in the first 4 years and 75% in the first 8.

This is a schedule, not a verified hard cap. It will be described as a cap only after the node is verified against the calculator and every other issuance path is ruled out.

## Fees

Pallas uses EIP-1559 base-fee mechanics:

- **Priority fee (tip):** 100% to the miner.
- **Base fee:** proposed 70% burned, 30% to the miner.

The 30% miner share is implemented (patch 0008) but **not active yet**: the testnet and devnet launched without it and burn the whole base fee. It switches on at a scheduled fork block, announced in advance. The mainnet value is fixed at the parameter freeze (ADR-0003). It adds revenue to a security budget that halves every four years. It also lets a miner fill its own blocks for 70% of the base fee instead of 100%, which weakens one of EIP-1559's protections against fee manipulation. Testnet data will inform the final value.

## Nothing else

There is no mint function, admin key, treasury or developer fee.
