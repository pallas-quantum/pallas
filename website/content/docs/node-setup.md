---
title: Node Setup
status: implemented
summary: Run a Pallas full node on the public testnet, and mine with it.
---

# Node Setup

> **Testnet.** Node builds are published for the public testnet (chain 382910) and devnet (chain 3829100). The software has not been audited. Hardware requirements will be published after benchmarking.

## 1. Download and verify

Get the latest **Pallas node** pre-release from [GitHub releases](https://github.com/pallas-quantum/pallas/releases). Each release has:

| File | Platform |
|---|---|
| `geth-linux-amd64` | Linux x86_64 |
| `geth-linux-arm64` | Linux arm64 |
| `geth-windows-amd64.exe` | Windows x64 |
| `geth-darwin-arm64` | macOS, Apple silicon |
| `genesis-testnet.json`, `genesis-devnet.json` | Genesis files |
| `SHA256SUMS` | Checksums of all of the above |

```sh
sha256sum -c SHA256SUMS --ignore-missing     # Linux
shasum -a 256 -c SHA256SUMS --ignore-missing # macOS
```

On Windows, compare `Get-FileHash geth-windows-amd64.exe` with the line in `SHA256SUMS`. The binaries are static and not code-signed. Each release names the GitHub Actions run that built it from upstream core-geth v1.12.23 plus the patches in [node/patches](https://github.com/pallas-quantum/pallas/tree/main/node/patches); you can rebuild it yourself with `bash node/build-client.sh`.

## 2. Initialise the testnet

```sh
chmod +x geth-linux-amd64 && mv geth-linux-amd64 geth
./geth init --datadir ./pallas-testnet genesis-testnet.json
```

The genesis hash must be `0xf6d78bd8de98069037cabc4271faf5a704c96f63e79048e46819b757ce4a7fe0`.

## 3. Run

```sh
./geth --datadir ./pallas-testnet --networkid 382910 --syncmode full \
  --bootnodes enode://e471dd97669862d9a1b5a9a41f0b7fe56e3d4c4f6a423d26ecfc02e5e56e0aadae03c6636cb87fe7fa8eec30b3eb4a0d4f993aef3057fe2b82e54a67123f7623@179.197.81.158:30303
```

Open TCP and UDP port 30303 if you want other nodes to reach yours. Sync from genesis takes a few minutes at the current height. Check progress against the [explorer](https://testnet.pallas.re):

```sh
./geth attach --exec 'eth.blockNumber + " blocks, " + net.peerCount + " peers"' ./pallas-testnet/geth.ipc
```

On Windows the node listens on the named pipe `\\.\pipe\geth.ipc`, so run `geth-windows-amd64.exe attach --exec "..."` without the path.

If the node shows 0 peers after a minute, add the bootnode by hand: `./geth attach --exec 'admin.addPeer("enode://e471…@179.197.81.158:30303")' ./pallas-testnet/geth.ipc` with the full enode above.

## 4. Mine (optional)

Add `--mine --miner.threads 1 --miner.etherbase <your Pallas address>`. Create the address in the [desktop or web wallet](/wallet). The first start builds the Ethash dataset, which takes a while and about 1 GB of disk. Blocks you mine show your address on the [miners page](https://testnet.pallas.re/miners). See [Mining](/docs/mining) for rewards.

## Serving RPC

Add `--http --http.addr 127.0.0.1 --http.api eth,net,web3`. Keep it on localhost or behind a proxy; do not expose `admin` or `personal`. This website reads network data from JSON-RPC and can point at your node with `PALLAS_TESTNET_RPC`; it refuses to show data from a node with the wrong chain ID.

## Devnet

The devnet serves the website's preview wallet and has no public bootnode. Use the testnet.
