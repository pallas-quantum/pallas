#!/usr/bin/env bash
# Build and (re)start the public devnet node on the VPS.
# Usage: bash node/devnet-public/deploy.sh   (from the repository root, after building
#        node/bin/geth-linux-amd64 with CGO_ENABLED=0 GOOS=linux GOARCH=amd64)
# The faucet seed lives only on the server (/opt/pallas/secrets/website.env); its
# address is written to /opt/pallas/devnet/.env as ETHERBASE on first deploy.
set -euo pipefail
cd "$(dirname "$0")"
HOST="${PALLAS_HOST:-root@179.197.81.158}"
KEY="${PALLAS_KEY:-$HOME/.ssh/pallas_vps}"
SSH=(ssh -i "$KEY" -o BatchMode=yes "$HOST")

STAGE="$(mktemp -d)"
cp Dockerfile entrypoint.sh compose.yml "$STAGE/"
cp ../genesis/devnet.json ../bin/geth-linux-amd64 "$STAGE/"

echo "==> uploading node"
tar -czf - -C "$STAGE" . | "${SSH[@]}" 'mkdir -p /opt/pallas/devnet && tar -xzf - -C /opt/pallas/devnet'
rm -rf "$STAGE"

echo "==> building and starting container"
"${SSH[@]}" 'cd /opt/pallas/devnet && test -f .env || { echo "missing /opt/pallas/devnet/.env (ETHERBASE)"; exit 1; }
  docker compose up -d --build 2>&1 | tail -5'
echo "==> done"
