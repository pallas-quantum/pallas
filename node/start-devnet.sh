#!/usr/bin/env bash
# Start the single-node Pallas devnet (chain 3829100) and mine to the PUBLIC test
# key (seed 0x00..0x3f, index 0), so the devnet wallet's faucet has PAL to hand out.
# The RPC accepts browser calls from the local website and pallas.re (the devnet
# wallet at /wallet/try talks to it directly from the browser).
#
# Usage: bash node/start-devnet.sh        (from the repository root)
# First run on a fresh datadir: bin/geth init --datadir node/devnet/node1 node/genesis/devnet.json
set -euo pipefail
cd "$(dirname "$0")"

exec ./bin/geth \
  --datadir devnet/node1 \
  --networkid 3829100 \
  --nodiscover --maxpeers 0 \
  --http --http.addr 127.0.0.1 --http.port 8545 \
  --http.api eth,net,web3 \
  --http.corsdomain "http://localhost:3000,https://pallas.re" \
  --mine --miner.threads 1 \
  --miner.etherbase 0x9f30edd45538aeab242d95805bce99ebbbb28f7c \
  --ethash.dagdir devnet/ethash \
  "$@"
