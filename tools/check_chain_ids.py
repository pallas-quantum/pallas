"""Check proposed Aetherion chain IDs against the public chainlist registry.

Usage: python tools/check_chain_ids.py [id ...]
With no arguments, checks the IDs proposed in docs/protocol-design.md.

A clean result only means no collision in chainid.network *today*. Re-run
before every public launch and consider registering the IDs via a PR to
github.com/ethereum-lists/chains.
"""
import json
import sys
import urllib.request

REGISTRY_URL = "https://chainid.network/chains.json"
PROPOSED = {"mainnet": 38291, "testnet": 382910, "devnet": 3829100}


def fetch_registry():
    with urllib.request.urlopen(REGISTRY_URL, timeout=30) as resp:
        return json.load(resp)


def main(argv):
    ids = {f"arg{i}": int(a) for i, a in enumerate(argv)} or PROPOSED
    registry = fetch_registry()
    by_chain = {c.get("chainId"): c for c in registry}
    by_net = {}
    for c in registry:
        by_net.setdefault(c.get("networkId"), []).append(c)
    print(f"registry entries: {len(registry)}")
    clean = True
    for label, cid in ids.items():
        hit = by_chain.get(cid)
        net_hits = by_net.get(cid, [])
        if hit or net_hits:
            clean = False
            names = {hit["name"]} if hit else set()
            names |= {c["name"] for c in net_hits}
            print(f"COLLISION {label}={cid}: {sorted(names)}")
        else:
            print(f"ok        {label}={cid}")
    return 0 if clean else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
