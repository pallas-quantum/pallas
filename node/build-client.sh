#!/usr/bin/env bash
# Builds the Pallas node (geth) from upstream core-geth v1.12.23 plus node/patches.
# Usage: bash node/build-client.sh [out-dir] [os/arch ...]     (needs git and Go >= 1.27)
#   bash node/build-client.sh                      # this machine, into node/bin/geth
#   bash node/build-client.sh dist linux/amd64 linux/arm64
# Binaries are static (CGO_ENABLED=0). Cross builds are named geth-<os>-<arch>.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="${1:-$here/bin}"; shift || true
mkdir -p "$out" && out="$(cd "$out" && pwd)" # absolute: the build runs inside the upstream checkout
src="${PALLAS_CLIENT_SRC:-$here/.build/core-geth}"
UPSTREAM=https://github.com/etclabscore/core-geth.git
TAG=v1.12.23
COMMIT=96b2afc

# Always start from a clean upstream checkout so the patches apply exactly.
rm -rf "$src"
git clone --quiet --depth 1 --branch "$TAG" -c advice.detachedHead=false "$UPSTREAM" "$src"
cd "$src"
test "$(git rev-parse --short=7 HEAD^{commit})" = "$COMMIT" || { echo "unexpected upstream commit"; exit 1; }
git -c user.name=Pallas -c user.email=dev@pallas.re am --quiet --keep-cr "$here"/patches/*.patch
echo "source tree $(git rev-parse HEAD^{tree})"

if [ $# -eq 0 ]; then
  CGO_ENABLED=0 go build -trimpath -ldflags "-s -w" -o "$out/geth$(go env GOEXE)" ./cmd/geth
  echo "built $out/geth$(go env GOEXE)"
  exit 0
fi
for target in "$@"; do
  os="${target%/*}"; arch="${target#*/}"
  ext=""; [ "$os" = windows ] && ext=".exe"
  CGO_ENABLED=0 GOOS="$os" GOARCH="$arch" go build -trimpath -ldflags "-s -w" -o "$out/geth-$os-$arch$ext" ./cmd/geth
  echo "built $out/geth-$os-$arch$ext"
done
