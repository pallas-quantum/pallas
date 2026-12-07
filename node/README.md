# Pallas node

| Path | Contents |
|---|---|
| `pqtx/` | Go implementation of the type-0x50 PQ transaction (tested against the JS reference vectors and NIST ACVP) |
| `patches/` | The fork as patch files against upstream core-geth v1.12.23 (LGPL-3.0 / GPL-3.0) |
| `pending/` | Written but not active on any network (the base-fee split, waiting for a fork block) |
| `build-client.sh` | Clones upstream, applies `patches/`, builds a static `geth` |
| `client/` | Local working copy of the fork (its own git repository, ignored by this repo) |
| `PATCHES.md` | Every change made to the upstream client, in order |

## Getting the node

Download a build from the [releases](https://github.com/pallas-quantum/pallas/releases)
(Linux x86_64 / arm64, Windows, macOS arm64, with `SHA256SUMS`), or build it:

```sh
bash node/build-client.sh                 # node/bin/geth for this machine
bash node/build-client.sh dist linux/amd64 linux/arm64
```

Requires git and Go >= 1.27 (for `crypto/mldsa`). Builds with `CGO_ENABLED=0`.
Releases come from `.github/workflows/node.yml` on a `node-v*` tag.
Running a testnet node: https://pallas.re/docs/node-setup

## Running the devnet

```sh
bash node/start-devnet.sh   # chain 3829100, RPC on 127.0.0.1:8545, mines to the public test key
```

The devnet wallet at `/wallet/try` on the website connects to this RPC from the browser.

## Status

Phase 2 in progress. See PATCHES.md for what is implemented.
