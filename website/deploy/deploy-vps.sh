#!/usr/bin/env bash
# Ship the website to the VPS, build and start it, and register it with the host Caddy.
# Usage: bash deploy/deploy-vps.sh   (from the website directory)
set -euo pipefail
HOST="${PALLAS_HOST:-root@179.197.81.158}"
KEY="${PALLAS_KEY:-$HOME/.ssh/pallas_vps}"
SSH=(ssh -i "$KEY" -o BatchMode=yes "$HOST")

echo "==> uploading source"
tar --exclude=node_modules --exclude=.next --exclude='*.tsbuildinfo' --exclude=.env --exclude=.env.local -czf - . \
  | "${SSH[@]}" 'rm -rf /opt/pallas/website.new && mkdir -p /opt/pallas/website.new && tar -xzf - -C /opt/pallas/website.new \
                 && rm -rf /opt/pallas/website && mv /opt/pallas/website.new /opt/pallas/website'

echo "==> building and starting container"
"${SSH[@]}" 'cd /opt/pallas/website && docker compose -f deploy/compose.vps.yml up -d --build 2>&1 | tail -15'

echo "==> registering pallas.re with host Caddy"
"${SSH[@]}" 'set -e
  F=/etc/caddy/Caddyfile
  cp "$F" "$F.bak-$(date +%Y%m%d-%H%M%S)-before-pallas"
  # replace an existing pallas block, or append one; other sites are left untouched
  awk "/^# >>> pallas/{skip=1} !skip{print} /^# <<< pallas/{skip=0}" "$F" > /tmp/Caddyfile.new
  printf "\n" >> /tmp/Caddyfile.new
  cat /opt/pallas/website/deploy/Caddyfile.pallas >> /tmp/Caddyfile.new
  caddy validate --config /tmp/Caddyfile.new --adapter caddyfile
  cp /tmp/Caddyfile.new "$F"
  systemctl reload caddy
  echo "caddy reloaded"'
echo "==> done"
