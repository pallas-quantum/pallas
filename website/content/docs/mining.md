---
title: Mining
status: implemented
summary: Mining on the public testnet with the Pallas node.
---

# Mining

> **Open on the testnet.** Anyone can mine tPAL with the Pallas node: see [Node Setup](/docs/node-setup), step 4. tPAL has no value. No pool or external miner has been tested yet.

## What miners do

Miners assemble blocks of valid type-`0x50` transactions and search for an Ethash proof that meets the current difficulty. The first valid block extends the chain, and its miner receives:

- the block reward (1 PAL in the first era, proposed);
- all priority fees in the block;
- after the fee-split fork, 30% of the base fee (proposed; not active yet, the whole base fee is burned today).

## Software

Because Pallas uses unmodified Ethash, existing Ethash miners will work through:

- `eth_getWork` / `eth_submitWork` against your own node (solo mining), or
- a stratum pool connected to a full node.

Supported miners and a reference pool will be listed on the [Mining](/mining) page when they have been tested against the testnet.

## Difficulty

Difficulty follows the ASERT rule ([Consensus](/docs/consensus)). It adjusts every block towards a 15-second average and halves or doubles for each hour the chain falls behind or runs ahead of schedule.

## Profitability

A mining calculator will be published only after the network has real hash-rate and difficulty data. Estimates made before launch would be guesses.
