#!/bin/sh
# Initialise the chain on first start, then run one mining node. The RPC is
# reachable only on the private "pallas" Docker network (the website proxies it).
set -eu
: "${ETHERBASE:?set ETHERBASE to the faucet address}"
if [ ! -d /data/geth/chaindata ]; then
  geth init --datadir /data /genesis.json
fi
exec geth \
  --datadir /data \
  --networkid 3829100 \
  --nodiscover --maxpeers 0 \
  --http --http.addr 0.0.0.0 --http.port 8545 --http.vhosts '*' \
  --http.api eth,net,web3 \
  --mine --miner.threads 1 --miner.etherbase "$ETHERBASE" \
  --ethash.dagdir /data/ethash \
  --verbosity 3
