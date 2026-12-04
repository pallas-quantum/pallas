---
title: Introduction
status: specified
summary: What Pallas is, what it is not, and where the project stands.
---

# Introduction

Pallas is an independent Layer 1 blockchain with three defining properties:

- **Proof of Work consensus.** Blocks are produced by permissionless miners using Ethash, with a 15-second target block time.
- **EVM compatibility.** Solidity contracts, gas accounting, receipts and logs work as on other EVM chains.
- **Post-quantum transaction authentication.** Every transaction is signed with **ML-DSA-65** (NIST FIPS 204). No ECDSA-authenticated transaction is valid on any Pallas network, from the genesis block onward.

## Project status

Pallas is in **Phase 1: protocol research** and **Phase 2: local development network**. The specifications, a reference implementation of the transaction format and the economic and difficulty models exist. A node implementing ASERT difficulty, the reward schedule and type-0x50 transactions mines on a private local devnet. No public testnet or mainnet is running, and the PAL coin does not exist yet. See the [roadmap](/roadmap).

## What "post-quantum" means here

Pallas uses a NIST-standardised post-quantum signature scheme to authenticate transactions. That protects accounts against an attacker who can break elliptic-curve signatures with a quantum computer. It does **not** make the whole system "quantum-proof":

- Smart contracts that verify ECDSA signatures through the `ecrecover` precompile stay as weak as ECDSA.
- ML-DSA is a young standard. Its security rests on lattice problems that are still being studied.
- Proof of Work and hashing face only quadratic (Grover-type) speedups, which is a much smaller concern.

## Principles

1. No premine, no hidden allocation, no admin keys.
2. No feature is described as available before it is released.
3. No statistic is shown that does not come from a real node.
4. Every protocol decision is documented with its alternatives.

## Where to go next

- [Architecture](/docs/architecture) for the layer-by-layer design.
- [Transactions](/docs/transactions) for the type `0x50` format.
- [Tokenomics](/docs/tokenomics) for the issuance schedule.
