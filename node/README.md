# Pallas node

| Path | Contents |
|---|---|
| `pqtx/` | Go implementation of the type-0x50 PQ transaction (tested against the JS reference vectors and NIST ACVP) |
| `client/` | Fork of `etclabscore/core-geth` v1.12.23 on branch `pallas` (its own git repository, ignored by this repo) |
| `PATCHES.md` | Every change made to the upstream client, in order |

## Getting the client

```sh
git clone --depth 1 --branch v1.12.23 https://github.com/etclabscore/core-geth.git node/client
cd node/client && git checkout -b pallas
# then apply the patches listed in PATCHES.md (until the fork is published as its own repository)
go build -o ../bin/geth ./cmd/geth
```

Requires Go >= 1.27 (for `crypto/mldsa`). Builds with `CGO_ENABLED=0`.

## Running the devnet

```sh
bash node/start-devnet.sh   # chain 3829100, RPC on 127.0.0.1:8545, mines to the public test key
```

The devnet wallet at `/wallet/try` on the website connects to this RPC from the browser.

## Status

Phase 2 in progress. See PATCHES.md for what is implemented.
