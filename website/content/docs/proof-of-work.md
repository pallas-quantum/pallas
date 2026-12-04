---
title: Proof of Work
status: specified
summary: Why Ethash, what it costs, and the 51% risk for a young chain.
---

# Proof of Work

Aetherion uses **Ethash**, the memory-hard PoW function used by Ethereum before the Merge and by Ethereum Classic today.

## Why Ethash

- Mature, well-tested implementations in EVM clients.
- Existing mining software and pool software work without changes.
- Miners already understand its hardware economics.

## What Ethash does not provide

Ethash is **not ASIC-resistant**. Ethash ASICs exist, and large GPU and ASIC fleets mine other Ethash chains.

## 51% attack risk

A new chain with a small share of the global Ethash hash rate can be attacked with rented or redirected hash power. Ethereum Classic suffered several deep reorganisations of this kind in 2020. This is the most serious consensus risk for Aetherion, and it is documented, not hidden:

- Exchanges and services must wait for confirmations scaled to the value at risk.
- Confirmation guidance will be computed from the network's hash rate compared with rentable Ethash hash rate.
- Any change to the PoW algorithm requires a documented protocol decision and testnet validation.

## Quantum computers and mining

Grover's algorithm offers at most a quadratic speedup for hash-based mining, and practical quantum miners are not foreseen. Aetherion's post-quantum work targets signatures, where the quantum threat is exponential.
