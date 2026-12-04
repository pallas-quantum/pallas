---
title: Mining
status: planned
summary: How Aetherion mining will work. Mining opens with the public testnet.
---

# Mining

> **Planned.** Mining opens on the public testnet in Phase 3. No mining software or pool is released yet.

## What miners do

Miners assemble blocks of valid type-`0x50` transactions and search for an Ethash proof that meets the current difficulty. The first valid block extends the chain, and its miner receives:

- the block reward (1 AET in the first era, proposed);
- all priority fees in the block;
- the miner's share of the base fee (30%, proposed).

## Software

Because Aetherion uses unmodified Ethash, existing Ethash miners will work through:

- `eth_getWork` / `eth_submitWork` against your own node (solo mining), or
- a stratum pool connected to a full node.

Supported miners and a reference pool will be listed on the [Mining](/mining) page when they have been tested against the testnet.

## Difficulty

Difficulty follows the ASERT rule ([Consensus](/docs/consensus)). It adjusts every block towards a 15-second average and halves or doubles for each hour the chain falls behind or runs ahead of schedule.

## Profitability

A mining calculator will be published only after the network has real hash-rate and difficulty data. Estimates made before launch would be guesses.
