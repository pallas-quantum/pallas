#!/usr/bin/env bash
# Run a three-node Pallas devnet on this machine: every node mines (one thread,
# each to its own PUBLIC test key), they peer over 127.0.0.1, and the script
# prints each node's head so you can see them agree.
#
# Usage: bash node/devnet-multinode.sh start|status|stop   (from the repository root)
# Data lives in node/devnet/multi/n{1,2,3}; HTTP RPC on 127.0.0.1:8551-8553 is for
# local testing only (it includes the admin API used to connect the peers).
set -euo pipefail
cd "$(dirname "$0")"
GETH=./bin/geth
DIR=devnet/multi
# coinbases: public test keys 0, 1 and 2 (seed 0x00..0x3f)
COINBASE=(0x9f30edd45538aeab242d95805bce99ebbbb28f7c 0x7de44cdf247638bc74aa17b6d90442ccc5eac5f2 0x7277dad7ebd1307f39714ad17ff6c91f8fc7238d)

rpc() { curl -s -X POST -H 'content-type: application/json' --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"$2\",\"params\":${3:-[]}}" "http://127.0.0.1:855$1"; }

start() {
  for i in 1 2 3; do
    if [ ! -d "$DIR/n$i/geth/chaindata" ]; then
      mkdir -p "$DIR/n$i"
      "$GETH" init --datadir "$DIR/n$i" genesis/devnet.json >/dev/null 2>&1
    fi
    "$GETH" --datadir "$DIR/n$i" --networkid 3829100 \
      --port $((30310 + i)) --nodiscover --maxpeers 10 --netrestrict 127.0.0.1/32 \
      --ipcpath "pallas-devnet-n$i.ipc" --authrpc.port $((8560 + i)) \
      --http --http.addr 127.0.0.1 --http.port $((8550 + i)) --http.api eth,net,web3,admin \
      --mine --miner.threads 1 --miner.etherbase "${COINBASE[$((i - 1))]}" \
      --ethash.dagdir devnet/ethash > "$DIR/n$i.log" 2>&1 &
    echo $! > "$DIR/n$i.pid"
  done
  for i in 1 2 3; do until rpc $i net_version >/dev/null 2>&1 && [ -n "$(rpc $i net_version)" ]; do sleep 1; done; done
  # Connect n2 and n3 to n1, and n3 to n2.
  enode() { rpc $1 admin_nodeInfo | sed -E 's/.*"enode":"([^"]+)".*/\1/' | sed -E 's/@[^:]+:/@127.0.0.1:/'; }
  E1=$(enode 1); E2=$(enode 2)
  rpc 2 admin_addPeer "[\"$E1\"]" >/dev/null; rpc 3 admin_addPeer "[\"$E1\"]" >/dev/null; rpc 3 admin_addPeer "[\"$E2\"]" >/dev/null
  echo "started; run: bash node/devnet-multinode.sh status"
}

status() {
  for i in 1 2 3; do
    peers=$(rpc $i net_peerCount | grep -o '"result":"[^"]*"' | cut -d'"' -f4)
    block=$(rpc $i eth_getBlockByNumber '["latest",false]')
    number=$(echo "$block" | grep -o '"number":"[^"]*"' | cut -d'"' -f4)
    hash=$(echo "$block" | grep -o '"hash":"[^"]*"' | head -1 | cut -d'"' -f4)
    echo "n$i  peers $((peers))  block $((number))  ${hash:0:18}"
  done
}

stop() {
  for i in 1 2 3; do [ -f "$DIR/n$i.pid" ] && kill "$(cat "$DIR/n$i.pid")" 2>/dev/null || true; rm -f "$DIR/n$i.pid"; done
  echo stopped
}

"${1:-status}"
