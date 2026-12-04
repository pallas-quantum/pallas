---
title: Mainnet
status: planned
summary: Conditions for the Aetherion mainnet launch.
---

# Mainnet

> **Planned.** Mainnet has not launched and has no launch date.

| Parameter | Value |
|---|---|
| Chain ID / network ID | 38291 (proposed) |
| Coin | AET |
| Genesis | Published at launch; never reused from testnet |
| Genesis allocation | System contracts only, zero balance |

## Launch conditions

Mainnet launches only after all of the following:

1. Consensus, cryptography and multi-node synchronisation tests pass.
2. Economic simulations are complete and parameters are frozen.
3. The public testnet has run with independent operators.
4. Recovery from network partitions has been tested.
5. An independent security audit is complete and its findings are published.

## Fair launch

The genesis block will commit to a recent public block hash from another chain. That proves nobody mined Aetherion blocks before the genesis was announced.
