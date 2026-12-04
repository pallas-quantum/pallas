---
title: Node Setup
status: planned
summary: Running an Aetherion full node. The node software has not been released.
---

# Node Setup

> **Planned.** The Aetherion node is being built in Phase 2. There is no release to install yet. This page describes the intended setup so operators can prepare; commands will be confirmed when binaries ship.

## Intended requirements

Hardware requirements will be published **after benchmarking**. They are not estimated here, because PQ transactions are larger than Ethereum's and change storage and bandwidth needs.

Planned platforms: Linux x86_64 and arm64 binaries, and a Docker image.

## Intended operation

1. Download a release and verify its SHA-256 checksum and signature.
2. Initialise the data directory with the published genesis file for the chosen network.
3. Start the node with the network's bootnodes.
4. Optionally enable JSON-RPC on a local interface and the mining RPC.

## Service management

A `systemd` unit and a Docker Compose example will ship with the first release. Backup and recovery instructions will cover the keystore separately from chain data, because chain data can always be re-synced.

## Running the website against your node

This website reads network data from JSON-RPC. Point `AETHERION_TESTNET_RPC` or `AETHERION_MAINNET_RPC` at your node. The site refuses to show data if the node reports a different chain ID than expected.
