#!/usr/bin/env bash
# Build and (re)start the public testnet node on the VPS, then print its enode.
# Usage: bash node/testnet-public/deploy.sh   (from the repository root, after building
#        node/bin/geth-linux-amd64 with CGO_ENABLED=0 GOOS=linux GOARCH=amd64)
# /opt/pallas/testnet/.env must hold ETHERBASE (the testnet faucet address) and PUBLIC_IP.
set -euo pipefail
cd "$(dirname "$0")"
HOST="${PALLAS_HOST:-root@179.197.81.158}"
KEY="${PALLAS_KEY:-$HOME/.ssh/pallas_vps}"
SSH=(ssh -i "$KEY" -o BatchMode=yes "$HOST")

STAGE="$(mktemp -d)"
cp Dockerfile entrypoint.sh compose.yml "$STAGE/"
cp ../genesis/testnet.json ../bin/geth-linux-amd64 "$STAGE/"

echo "==> uploading node"
tar -czf - -C "$STAGE" . | "${SSH[@]}" 'mkdir -p /opt/pallas/testnet && tar -xzf - -C /opt/pallas/testnet'
rm -rf "$STAGE"

echo "==> building and starting container"
"${SSH[@]}" 'cd /opt/pallas/testnet && test -f .env || { echo "missing /opt/pallas/testnet/.env"; exit 1; }
  docker compose up -d --build 2>&1 | tail -5
  sleep 8
  docker exec pallas-testnet geth attach --exec admin.nodeInfo.enode /data/geth.ipc 2>/dev/null || true'
echo "==> done"
