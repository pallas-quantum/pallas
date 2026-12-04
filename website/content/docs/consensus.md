---
title: Consensus
status: specified
summary: Block validity, fork choice and the ASERT difficulty rule.
---

# Consensus

| Parameter | Value | Status |
|---|---|---|
| Consensus | Proof of Work, heaviest chain by total difficulty | Decided |
| PoW function | Ethash | Proposed |
| Target block time | 15 s | Decided |
| Difficulty rule | ASERT, half-life 3,600 s, anchored at genesis | Proposed |
| Minimum difficulty | 131,072 | Proposed |
| Uncles | Not allowed | Open decision |
| Difficulty bomb | None | Decided |

## Block validity

A block is valid when:

1. Its parent is known and valid, and `number = parent.number + 1`.
2. `timestamp > parent.timestamp`. Nodes also refuse blocks more than 15 s ahead of their clock.
3. `difficulty` equals the ASERT value computed from the parent.
4. The Ethash proof is valid for that difficulty.
5. The uncle list is empty.
6. Gas usage and base fee follow EIP-1559.
7. Every transaction is type `0x50` and valid.
8. The coinbase receives exactly the block reward, the tips and the miner's share of the base fee.

## Fork choice

Nodes follow the chain with the greatest total difficulty. Ties go to the block seen first.

## Difficulty: ASERT

The difficulty of block *h* depends on how far its parent is ahead of or behind an absolute 15-second schedule:

```
exponent   = floor(((parent.timestamp - genesis.timestamp) - 15 * parent.number) * 65536 / 3600)
target     = (2^256 / genesis.difficulty) * 2^(exponent / 65536)    # integer fixed point
difficulty = max(2^256 / target, 131072)
```

When the chain runs one hour behind schedule, difficulty halves. When it runs one hour ahead, difficulty doubles. The 2^x term uses Bitcoin Cash's `aserti3-2d` integer polynomial, so every node computes the same result.

## Why ASERT

Simulated over 30,000 blocks:

| Rule | Mean block time | Blocks to recover after hash rate ÷10 |
|---|---|---|
| EIP-100 (Ethereum, divisor 9) | 12.68 s | 1,607 |
| EIP-100, divisor 10 | 14.10 s | 2,164 |
| **ASERT, 1 h half-life** | **15.01 s** | **529** |

EIP-100 settles near *divisor / ln 2* seconds and cannot hit 15 s exactly. ASERT also ignores timestamp games by a minority miner, because each block is judged against an absolute schedule.

## Finality

Finality is probabilistic. Confirmation guidance will be published from observed hash rate before mainnet. Until then, no confirmation count is described as safe.
