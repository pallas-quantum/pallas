#!/bin/sh
# Initialise the chain on first start, then run the testnet bootnode and miner.
# P2P (30303) is public so anyone can join; the RPC stays on the private
# "pallas" Docker network and is published through the website's RPC proxy.
set -eu
: "${ETHERBASE:?set ETHERBASE to the faucet address}"
: "${PUBLIC_IP:?set PUBLIC_IP to the host's public address}"
if [ ! -d /data/geth/chaindata ]; then
  geth init --datadir /data /genesis.json
fi
exec geth \
  --datadir /data \
  --networkid 382910 \
  --port 30303 --nat "extip:${PUBLIC_IP}" --maxpeers 50 \
  --http --http.addr 0.0.0.0 --http.port 8545 --http.vhosts '*' \
  --http.api eth,net,web3,txpool \
  --mine --miner.threads 1 --miner.etherbase "$ETHERBASE" \
  --ethash.dagdir /data/ethash \
  --verbosity 3
