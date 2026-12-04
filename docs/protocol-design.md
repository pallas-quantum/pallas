# Aetherion Protocol Design (Phase 1 deliverable)

Status: **Draft, 2026-12-04.** Nothing in this document describes a running network. No node, testnet or mainnet exists yet. Items are marked **[done]** (implemented and tested in this repo), **[spec]** (specified, not implemented) or **[planned]**.

Detailed specs: [consensus](specs/consensus.md) · [tokenomics](specs/tokenomics.md) · [PQ transactions & accounts](specs/pq-transactions.md) · [decisions](decisions.md) · [threat model](threat-model.md).

---

## 1. System architecture

```
                 ┌──────────── Wallet (web / ext / desktop / android) ──────────────┐
                 │  key derivation · ML-DSA-65 signing · encrypted keystore          │
                 └───────────────┬─────────────────────────────┬─────────────────────┘
                     TypeScript SDK (signer, tx codec, RPC)    │
                                 │ JSON-RPC (eth_* + aet_*)    │
┌────────────────────────────────▼─────────────────────────────▼──────────────────────┐
│ Aetherion node (core-geth fork, Go)                                                  │
│  RPC layer ── txpool ──────────── Transaction layer (type 0x50 decode/validate)      │
│      │          │                         │                                         │
│      │          ▼                         ▼                                         │
│      │   Execution layer (EVM, EIP-1559, fee split) ◄── Cryptography layer          │
│      │          │                         (crypto/mldsa, keccak, KeyRegistry read)  │
│      │          ▼                                                                    │
│      │   State layer (MPT, LevelDB/Pebble) ── Consensus layer (Ethash PoW, ASERT,   │
│      │                                         TD fork choice, reward rule)          │
│      └── Networking layer (devp2p, discv5, eth protocol, bootnodes)                  │
└──────────────────────────────────────────────────────────────────────────────────────┘
        ▲ mining RPC (eth_getWork/submitWork, stratum via pool)     ▲ blocks/txs (RPC)
   Miners / pools (Ethash GPU/ASIC software)          Explorer (Blockscout fork) · Faucet
```

| Layer | Responsibility | Aetherion-specific change vs. upstream |
|---|---|---|
| Consensus | PoW validation, difficulty, fork choice, rewards | ASERT difficulty, reward schedule, no uncles, coinbase fee split |
| Networking | devp2p/discv5 peer discovery, block/tx gossip | own bootnodes/genesis; larger tx size limits |
| Execution | EVM, gas, receipts, logs | intrinsic gas for PQ auth; ML-DSA verify precompile |
| Cryptography | ML-DSA-65, Keccak | new (`crypto/mldsa`) |
| Transaction | encoding, signing payload, sender recovery | new type `0x50`; all other types invalid |
| State | accounts, storage, trie | unchanged format; KeyRegistry predeploy |
| RPC | `eth_*`, `net_*`, `web3_*`, mining | tx objects carry `publicKey`/`signature`; `aet_*` helpers |
| Wallet / SDK / Explorer | user and developer access | must understand type `0x50` |

## 2. Technology stack

| Component | Choice | Why |
|---|---|---|
| Node | Go, fork of `etclabscore/core-geth` (ADR-0001) | only maintained Go client still carrying Ethash + EVM |
| PQ crypto (node) | Go 1.27 `crypto/mldsa`; CIRCL as fallback and cross-check | standard library, FIPS 204 |
| PQ crypto (reference/tests) | `@noble/post-quantum` 0.7.1 **[done]** | passes NIST ACVP vectors |
| Mining | existing Ethash miners via `eth_getWork`/stratum; open-source pool (fork of open-ethereum-pool or similar) | unmodified Ethash → existing software works |
| Contracts | Solidity + Foundry (KeyRegistry, PQ smart wallet) | standard tooling |
| SDK | TypeScript; viem for RPC/ABI + custom `0x50` serializer/signer | familiar to EVM developers |
| Wallet | React web app first; WebExtension; Tauri desktop; React Native Android | one TS codebase reused |
| Explorer | Blockscout fork | open-source; supports custom EVM chains; needs `0x50` decoding |
| Infra | Docker, systemd, Prometheus + Grafana, Ansible | standard, reproducible |
| Research | Python 3.11 (stdlib only) **[done]** | simple, auditable simulations |

## 3. Repository structure

```
aetherion/
├── docs/                    # this design, specs, decisions, threat model, (later) guides
├── research/
│   ├── tokenomics/          # emission + fee model [done]
│   └── difficulty/          # ASERT vs EIP-100 simulator [done]
├── reference/pq-tx/         # JS reference codec, key derivation, NIST + Aetherion vectors [done]
├── tools/                   # chain-ID collision check, ACVP extraction [done]
├── genesis/                 # devnet/testnet/mainnet genesis + verification script [planned, Phase 2]
├── node/                    # core-geth fork as submodule + PATCHES.md [planned, Phase 2]
├── contracts/               # KeyRegistry, PQ smart wallet (Foundry) [planned, Phase 2]
├── sdk/                     # TypeScript SDK [planned, Phase 3]
├── wallet/                  # web wallet, then extension/desktop/android [planned, Phase 3]
├── explorer/                # Blockscout configuration/patches [planned, Phase 3]
├── faucet/                  # rate-limited testnet faucet [planned, Phase 3]
└── infra/                   # docker, systemd, monitoring, ansible [planned, Phase 2–3]
```

## 4. Consensus

Ethash PoW, 15 s target, ASERT difficulty (half-life 1 h, anchor = genesis), total-difficulty fork choice, no uncles (open), no difficulty bomb. Simulated: ASERT holds 15.01 s against EIP-100's 12.7–14.1 s. Full formula and results: [specs/consensus.md](specs/consensus.md). **[spec + simulator done]**

## 5. Tokenomics

1 AET block reward, halving every 8,409,600 blocks (exactly 4 × 365 days at 15 s), right-shift arithmetic → 60 reward eras, **16,819,199.999999999798169600 AET** total scheduled issuance, 0 premine. EIP-1559 fees with a proposed 70/30 base-fee burn/miner split (open, ADR-0003). Details and fee model: [specs/tokenomics.md](specs/tokenomics.md). **[calculator done]**

## 6. PQ transaction design

New EIP-2718 type `0x50`. 13 RLP fields including explicit `from`, `scheme`, the 1952-byte ML-DSA-65 public key and 3309-byte signature. The full unsigned encoding is signed with ctx `AETHERION-TX-v1`. Sender binding uses `address = keccak256("AETHERION-AUTHKEY-v1"‖scheme‖pk)[12:]` or the KeyRegistry entry after rotation. All other transaction types are invalid. A transfer is 5,344 bytes. Full spec: [specs/pq-transactions.md](specs/pq-transactions.md). **[reference codec + 39 tests done]**

## 7. Testnet / mainnet configuration strategy

| | Devnet (local) | Testnet | Mainnet |
|---|---|---|---|
| chainId = networkId | 3829100 | 382910 | 38291 |
| Coin | tAET | tAET | AET |
| Genesis | per-developer, low difficulty | own genesis, published | own genesis, published only at launch |
| Genesis `extraData` | free | commitment to a recent public block hash (proves no earlier mining) | same, chosen at launch |
| Bootnodes | none / local | ≥ 3, operated by different people/jurisdictions | ≥ 5 independent operators |
| Parameters | may change freely | may be reset | frozen after Phase 5 review |
| Faucet | prefunded dev key | rate-limited, funded by mining | none |

Each network has its own config file, genesis hash and fork ID (EIP-2124). Replay protection between them comes from chainId inside the signed payload. Wallet and SDK ship a network registry keyed by chainId *and* genesis hash. Chain IDs were collision-checked on 2026-12-04 (ADR-0006).

## 8. Security threat model

See [threat-model.md](threat-model.md). Highest risks:
- 51 % attacks on a young Ethash chain (T4).
- `ecrecover`-based contract authentication staying quantum-vulnerable (T1).
- Bandwidth and DoS from 5.3 KB transactions (T8, T9).
- Single-client monoculture (T13).

## 9. Milestones

| Phase | Deliverable | Exit criteria |
|---|---|---|
| 1 Protocol research | this document + specs + reference vectors **[in progress]** | specs reviewed; open decisions listed; vectors published |
| 2 Local devnet | core-geth fork: `0x50` tx, ASERT, rewards, fee split, KeyRegistry, precompile; 3+ local nodes mining and syncing | node passes `pqtx-v1.json` and ACVP vectors via `crypto/mldsa`; issuance on devnet equals calculator; legacy txs rejected; multi-node sync and reorg tests green |
| 3 Public testnet | testnet genesis, independent bootnodes, miner guide, SDK, web wallet, faucet, explorer | external developers deploy contracts with SDK; ≥ 3 independent node operators |
| 4 Security & optimisation | fuzzing (decoder, RLP, p2p), adversarial and partition tests, propagation and throughput benchmarks, economic simulations | gas constants and block limit set from data; uncle and fee-split decisions closed |
| 5 Mainnet preparation | parameter freeze, reproducible builds, external audit(s), mainnet docs | audit findings resolved and published |
| 6 Mainnet launch | genesis published, bootnodes, mining open, wallet and explorer | — |

## 10. Technical risks and unresolved decisions

| # | Item | Type | Needed by |
|---|---|---|---|
| R1 | Ethash hash-rental 51 % risk; no ASIC resistance | risk | before mainnet, with confirmation guidance |
| R2 | core-geth maintenance status (ADR-0001) | risk/decision | before public testnet |
| R3 | Base-fee split 70/30 vs 100 % burn (ADR-0003) | open | mainnet freeze |
| R4 | Uncles: none / unrewarded / rewarded (`consensus.md` §6) | open | Phase 4 |
| R5 | Gas price of PQ auth bytes and verify; block gas limit | open (placeholders) | Phase 4 benchmarks |
| R6 | Tooling breakage: MetaMask/Foundry/Hardhat cannot sign `0x50`; RPC lacks `v,r,s` | risk | Phase 3 (SDK signer, Hardhat plugin) |
| R7 | `ecrecover` contracts are not PQ-secure | risk (documentation) | testnet |
| R8 | Ticker "AET" availability not checked | open | before any public announcement |
| R9 | Wallet ML-DSA library choice and keystore format | open | Phase 3 |
| R10 | ML-DSA migration path (ML-DSA-87 / SLH-DSA) and governance | open | Phase 5 |
| R11 | Security budget depends on AET having market value | risk | documented, not solvable by protocol |
| R12 | Single client implementation | risk | long-term |
