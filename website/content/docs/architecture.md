---
title: Architecture
status: specified
summary: The layers of an Aetherion node and what changes relative to an Ethereum client.
---

# Architecture

An Aetherion node is a modified Ethereum execution client. It keeps the EVM, state trie and JSON-RPC, and changes consensus and transaction authentication.

| Layer | Responsibility | Aetherion change |
|---|---|---|
| Consensus | PoW validation, difficulty, fork choice, rewards | ASERT difficulty, reward schedule, no uncles, fee split |
| Networking | devp2p / discv5 discovery, block and tx gossip | Own genesis and bootnodes; larger transaction size limits |
| Execution | EVM, gas, receipts, logs | Intrinsic gas for PQ authentication; ML-DSA verify precompile |
| Cryptography | ML-DSA-65, Keccak-256 | New: ML-DSA-65 from Go `crypto/mldsa` |
| Transaction | Encoding, signing payload, sender authentication | New type `0x50`; all other types invalid |
| State | Accounts, storage, trie | Unchanged format; KeyRegistry system contract |
| RPC | `eth_*`, `net_*`, `web3_*`, mining | Transactions expose `publicKey` and `signature` |

## Client foundation

The proposed foundation is a fork of **core-geth**, the Go client that still carries Ethash, total-difficulty fork choice and mining RPC. Upstream go-ethereum removed Proof of Work after the Merge. core-geth's maintenance status is a known risk. It will be reassessed before the public testnet, with Hyperledger Besu as the fallback.

All changes to the upstream client will be kept as a documented patch series.

## Components outside the node

- **Wallets** generate keys and sign locally. Secret keys never go to an RPC provider.
- **TypeScript SDK** builds, signs and submits type `0x50` transactions.
- **Explorer** indexes blocks and transactions and understands the PQ transaction fields.
- **Mining** uses existing Ethash software through `eth_getWork` / `eth_submitWork` or a stratum pool.
