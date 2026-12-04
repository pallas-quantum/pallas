# Security & Threat Model (Phase 1 draft)

Aetherion uses post-quantum *signatures* for transaction authentication. It is **not** "quantum-proof": the claims below are limited to what each mechanism provides, and nothing here has been independently audited.

## Assets

Account balances and contract state; correct consensus (no invalid blocks, no unexpected reorgs); monetary policy; wallet secret keys; availability of the network.

## Adversaries

| Adversary | Capabilities assumed |
|---|---|
| A1 Future quantum attacker | Can run Shor against ECDSA/secp256k1 and other discrete-log/RSA systems; Grover-type speedups on hashing |
| A2 Hash-power attacker | Rents or redirects Ethash hash power (NiceHash, ETC miners, ASIC farms) |
| A3 Network attacker | Controls many IPs or peers; can eclipse nodes, flood the p2p layer and RPC |
| A4 Malicious transaction sender | Crafts malformed or expensive transactions and contracts |
| A5 Supply-chain attacker | Compromises dependencies, build pipeline, release binaries, bootnode config |
| A6 Wallet-side attacker | Malware, phishing, malicious RPC provider, side channels on the signing device |

## Threats and mitigations

| # | Threat | Mitigation | Residual risk / status |
|---|---|---|---|
| T1 | A1 forges transactions by breaking ECDSA | Only ML-DSA-65 type `0x50` txs are valid from genesis; no ECDSA accounts exist | **`ecrecover`-based contract auth stays vulnerable** (permits, ECDSA multisigs). Must be warned about. |
| T2 | A1 breaks ML-DSA | Use NIST-standardised ML-DSA (Cat. 3); scheme ID and registry allow migration (to ML-DSA-87 / SLH-DSA) by hard fork | Lattice cryptanalysis advances. Migration plan required before mainnet. |
| T3 | A1 uses Grover on PoW / hashes | Quadratic speedup only; Keccak-256 preimage stays ≥ 128-bit | Theoretical; no practical quantum miner foreseen |
| T4 | A2 51 % attack / deep reorg / double spend | Total-difficulty fork choice; confirmation guidance; monitoring for reorgs | **High for a young Ethash chain** (ETC had several deep reorgs in 2020). Main consensus risk. |
| T5 | A2 selfish mining | none specific (same as Bitcoin/ETC) | Profitable above ~25–33 % hash share |
| T6 | Timestamp manipulation to change difficulty | ASERT plus strictly increasing timestamps and 15 s future limit; simulated as having no effect for a 30 % miner | Majority-miner manipulation not yet simulated |
| T7 | Invalid rewards / extra issuance | Exact reward rule; coinbase-delta check; issuance calculator to be cross-checked against devnet | Implementation bugs; testing in Phase 2/4 |
| T8 | A4 tx flooding with 5.3 KB transactions | Auth bytes priced in gas; txpool size/count limits; fee floor | Bandwidth heavier than Ethereum; needs benchmarking |
| T9 | A4 verification DoS (invalid signatures) | Cheap checks first (size, chainId, binding, balance) before ML-DSA verify; peer scoring/disconnect on invalid tx | ML-DSA verify is fast but not free; benchmark needed |
| T10 | Encoding malleability / hash ambiguity | Canonical RLP, re-encode check, strict integer rules (tested) | Owner can re-sign (hedged) → track by (from, nonce) |
| T11 | Cross-chain replay (testnet↔mainnet, forks) | chainId inside signed payload + ML-DSA context string (tested) | A contentious fork must change chainId |
| T12 | A3 eclipse / partition | discv5, multiple independent bootnodes, outbound peer diversity | Few operators at launch is a centralisation risk. Do not claim decentralisation without data. |
| T13 | Consensus bug causes chain split | Single client at launch avoids client-disagreement splits but is a monoculture; extensive test vectors | A bug in the one client has no second implementation as backstop |
| T14 | A5 malicious dependency / binary | Pinned versions, lockfiles, reproducible builds, signed releases, minimal deps | To be set up in Phase 3/5 |
| T15 | A6 key theft / weak randomness | Keys generated and kept client-side; hedged signing; encrypted keystore; no keys sent to RPC | Browser wallets are a weak environment; hardware-wallet ML-DSA support is immature |
| T16 | Loss of key → loss of funds | Smart-contract wallets with recovery | Plain accounts cannot be recovered (documented) |
| T17 | 20-byte address collisions (2^80) | EIP-3607; same exposure as Ethereum | Accepted risk, ADR-0005 |
| T18 | Rotation to a key nobody holds | Registry requires a proof signed by the new key (planned) | Not yet implemented |

## Out of scope for v1

Privacy (all transactions are public), MEV protection, light-client security, bridge security (no bridges planned).
