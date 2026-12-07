---
title: Testnet
status: implemented
summary: The public Pallas testnet, chain 382910. Live since 5 December 2026.
---

# Testnet

> **Live.** The public testnet launched on 5 December 2026. tPAL has no value, and the chain may be reset before mainnet.

| Parameter | Value |
|---|---|
| Chain ID / network ID | 382910 |
| Coin | tPAL, with no monetary value now or later |
| Public RPC | `https://testnet.pallas.re/rpc` |
| Explorer | [testnet.pallas.re](https://testnet.pallas.re) |
| Faucet | [testnet.pallas.re/faucet](https://testnet.pallas.re/faucet), 5 tPAL per address per hour |
| Genesis | [genesis.json](/networks/testnet/genesis.json), hash `0xf6d78bd8de98069037cabc4271faf5a704c96f63e79048e46819b757ce4a7fe0` |
| Consensus | Proof of Work (Ethash), ASERT difficulty, 15 s target |
| Transactions | Type 0x50 only, signed with ML-DSA-65 |

## Adding the network to a wallet

Any Ethereum wallet (MetaMask, OKX, Rabby and others) can add the network with the values above, or with the **Add to MetaMask** button on the [network page](/network?net=testnet). It can then show tPAL balances and read contracts.

Ethereum wallets cannot send on Pallas: they sign with ECDSA, and the chain accepts only ML-DSA-65 type-0x50 transactions. Send with the [web wallet](/wallet/try?net=testnet), the Windows wallet or the SDK.

## Public RPC

`https://testnet.pallas.re/rpc` takes JSON-RPC 2.0 over POST, with CORS open to any origin. It serves the read methods of the `eth_`, `net_` and `web3_` namespaces, `txpool_status` and `eth_sendRawTransaction`. Batches hold up to 20 requests; `eth_getLogs` covers up to 5,000 blocks per request; each IP may send 600 requests a minute. A GET request to the URL lists every allowed method.

## Running a node

The testnet is open: anyone can sync, mine and serve RPC. Download the node from [GitHub releases](https://github.com/pallas-quantum/pallas/releases) (or build it with `node/build-client.sh`); full steps are in [Node Setup](/docs/node-setup). In short:

```sh
geth init --datadir ./pallas-testnet genesis-testnet.json
geth --datadir ./pallas-testnet --networkid 382910 --syncmode full \
  --bootnodes enode://e471dd97669862d9a1b5a9a41f0b7fe56e3d4c4f6a423d26ecfc02e5e56e0aadae03c6636cb87fe7fa8eec30b3eb4a0d4f993aef3057fe2b82e54a67123f7623@179.197.81.158:30303 \
  --mine --miner.etherbase <your Pallas address>
```

Today the project runs the only bootnode. Phase 3 is complete when at least three independent operators run nodes.

## Getting tPAL

The faucet pays from the address the project's testnet miner mines to. Nothing is premined: the genesis allocates only the KeyRegistry contract code.

## Resets

The testnet may be reset while the protocol changes. Resets are announced on this website and [@pallasquantum](https://x.com/pallasquantum) with the new genesis hash.
