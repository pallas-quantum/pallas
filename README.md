# Pallas

An independent, EVM-compatible, Proof-of-Work Layer 1 with post-quantum (ML-DSA-65, FIPS 204) transaction authentication.

> **Status: Phases 1–2 (protocol research, local development network).** A fork of core-geth implements ASERT difficulty, the reward schedule and type-0x50 ML-DSA-65 transactions, and runs a single-node public devnet (chain 3829100) behind the [devnet wallet](https://pallas.re/wallet/try). There is no testnet or mainnet, devnet PAL has no value, and nothing has been audited. See [docs/protocol-design.md](docs/protocol-design.md) and the [roadmap](https://pallas.re/roadmap).

## What is here

| Path | Contents |
|---|---|
| `docs/` | protocol design, specs (consensus, tokenomics, PQ transactions), decision records, threat model |
| `reference/pq-tx/` | reference codec for the `0x50` PQ transaction type, key derivation, NIST ACVP + Pallas test vectors |
| `node/` | Go `pqtx` package, the core-geth patch list (`PATCHES.md`), devnet scripts and the public-devnet Docker package. The fork itself (`node/client`) is a separate repository |
| `contracts/keyregistry/` | KeyRegistry system contract (key rotation, freeze) and its London-EVM build |
| `wallet/desktop/` | Desktop wallet (Electron) for the devnet: password-encrypted keystore, signing in the main process, Windows installer |
| `research/tokenomics/` | exact issuance calculator and fee-split model |
| `research/difficulty/` | ASERT vs EIP-100 difficulty simulator |
| `tools/` | chain-ID collision check, ACVP vector extraction |
| `website/` | official website: network dashboard, explorer, docs, wallet/mining pages (see `website/README.md`) |
| `web/` | single-file in-browser PQ lab |

Artwork, photographs and brand image files (the `brand/` folder and `website/public/brand/`) are not part of this repository. The site runs without them; the images are served only on pallas.re.

## Running the tests

Requirements: Node.js ≥ 22, Python ≥ 3.11.

```sh
# PQ transaction reference (39 tests, incl. 25 NIST keyGen + 15 NIST sigVer vectors)
cd reference/pq-tx && npm ci && npm test

# Tokenomics (13 tests) and difficulty (10 tests)
python -m unittest discover -s research/tokenomics
python -m unittest discover -s research/difficulty

# Reports
python research/tokenomics/emission.py
python research/tokenomics/fees.py
python research/difficulty/simulate.py
python tools/check_chain_ids.py          # needs network access
```

## Principles

No premine, no hidden allocations, no admin keys. No claim of "quantum-proof" security. Unimplemented features are marked as planned.

## License

Copyright 2026 Pallas contributors. Licensed under the [Apache License 2.0](LICENSE).

The node is core-geth plus the patches in `node/patches` and `node/pending`. Those patches and the binaries built from them keep core-geth's licenses (LGPL-3.0 for the library code, GPL-3.0 for the binaries) and are not covered by the Apache-2.0 license.
