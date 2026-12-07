# Architecture Decision Records

Each record states the context, the options, the decision (or *open*), and what would change it. Status values: **Accepted**, **Proposed** (default for Phase 2, revisit before testnet), **Open** (must be decided before the named gate).

---

## ADR-0001 — Execution client foundation · Proposed

**Context.** Pallas needs a full EVM and JSON-RPC stack, plus PoW (Ethash, total-difficulty fork choice, sealing and mining RPC). Upstream go-ethereum removed PoW after the Merge.

| Option | For | Against |
|---|---|---|
| **A. Fork `etclabscore/core-geth`** (Go) | Still has Ethash, TD fork choice, mining RPC and configurable EIP activation. Go 1.27 ships `crypto/mldsa`. | Described as being in maintenance mode. A disputed, unreviewed "v1.13.0" appeared in Sept 2026; the ETC ecosystem is moving to Besu. Lags upstream geth. |
| B. Upstream go-ethereum + re-add Ethash | Best upstream security fixes | Re-implementing PoW consensus, sealing and fork choice is large consensus-critical work |
| C. Hyperledger Besu (Java) | Actively maintained for ETC (Ethash/Etchash) | Java toolchain. PQ libraries less established on the JVM (BouncyCastle has ML-DSA). Larger codebase to patch. |
| D. Reth (Rust), custom consensus | Modern, modular | No PoW; most work of all options |

**Decision.** A for the Phase 2 devnet. Pin to a tag from the official `etclabscore/core-geth` repository, **not** the disputed v1.13.0. Keep Pallas changes as a small, documented patch series (`node/PATCHES.md`). **Gate before public testnet:** re-assess core-geth maintenance. If it is unmaintained, port the patch series to Besu (C).

**Verify in Phase 2:** core-geth builds with Go ≥ 1.27 (needed for `crypto/mldsa`); otherwise use Cloudflare CIRCL `sign/mldsa/mldsa65`.

## ADR-0002 — Difficulty algorithm: ASERT (1 h half-life) · Proposed

EIP-100 cannot hit 15 s (equilibrium ≈ divisor/ln 2) and recovers slowly from hash-rate shocks. ASERT hits 15.01 s, recovers 5–7× faster, and is unaffected by minority timestamp manipulation (`consensus.md` §4). Cost: a non-standard rule in an Ethash client, which is a contained patch to `CalcDifficulty`. Revisit if Phase 4 hash-hopping simulations show oscillation.

## ADR-0003 — Base-fee split · Open (gate: mainnet parameter freeze)

Proposal from the project brief: 70 % burned / 30 % to the miner.
- *For:* adds fee revenue to a PoW security budget that halves every 4 years.
- *Against:* the full burn is what makes EIP-1559 resistant to miner–user collusion and fee manipulation (Roughgarden, "Transaction Fee Mechanism Design for the Ethereum Blockchain", 2020). With a 30 % kickback, self-stuffing costs 70 % of the base fee. The effect on the security budget is modest when fees are low (`tokenomics.md` §3).
- *Alternative:* 100 % burn of the base fee, with tips and subsidy only.

**Plan.** Implement as chain-config `baseFeeMinerShareBps` (range 0–10000). Devnet and testnet run at 3000 as proposed. Decide the mainnet value from testnet fee data and Phase 4 simulations.

**Status (2026-12-05).** Implemented as patch 0008 (`pallas.BaseFeeMinerShareBps`, 3000 on every Pallas chain ID) and verified to the wei on the devnet (`reference/pq-tx/scripts/feesplit-devnet.mjs`). Decided for devnet and testnet. Owner of the mainnet value: the project owner, at the parameter freeze (Phase 5), from testnet fee data.

**Correction (2026-12-07).** The testnet and devnet binaries were built before patch 0008 was committed, so both networks burn the whole base fee. Releasing a node with 0008 would fork them at the first block with a transaction. Patch 0008 is therefore held back (`node/pending/`) and will be activated at a scheduled fork block on each network.

## ADR-0004 — Account authentication via KeyRegistry predeploy · Proposed

Options: (a) address = hash(pk), no rotation; (b) new account-RLP field `authKey` (changes the state trie format and breaks tooling); (c) **ownerless predeploy contract storing `authKeyHash` per address, read by the node during validation**; (d) smart-contract wallets only (ERC-4337 style).

Decision: (c) for native accounts, plus (d) for recovery and multisig. (c) keeps the state format unchanged, makes rotation a normal transaction, and remains readable through standard RPC (`eth_getStorageAt`).

## ADR-0005 — 20-byte addresses · Accepted (with documented risk)

32-byte addresses would raise collision resistance from 80 bits (classical birthday bound) but would break `ADDRESS`/`CALLER`, ABI encoding and every EVM tool. A generic collision at 2^80 is the same exposure Ethereum has today (e.g. EOA/contract address collision). EIP-3607 rejects transactions from addresses with code. Revisit if the cost of 2^80 work drops materially.

## ADR-0006 — Chain IDs · Proposed

Mainnet **38291**, testnet **382910**, devnet **3829100**; `networkId = chainId`. No collision in chainid.network (2,934 entries) on 2026-12-04 (`tools/check_chain_ids.py`). Before launch: re-run the check and register via a PR to `ethereum-lists/chains`.

## ADR-0007 — Reference implementation library: `@noble/post-quantum` 0.7.1 · Accepted for reference/tests only

Passes NIST ACVP keyGen and sigVer vectors. Not recommended for production key custody without its own audit review. Node uses Go `crypto/mldsa` (stdlib). Wallet choice to be made in Phase 3.

## ADR-0008 — Project name PALLAS, ticker PAL · Accepted (2026-12-04)

Renamed from "Aetherion" / AET before any network existed. The signature-domain strings changed with it (`PALLAS-TX-v1`, `PALLAS-AUTHKEY-v1`, `PALLAS-KDF-v1`), so `vectors/pqtx-v1.json` was regenerated. This was safe only because nothing has launched; after testnet launch these strings are consensus-critical.

Known naming risks, accepted by the project owner:
- "Pallas" is the name of a well-known elliptic curve (Pallas/Vesta, used by Zcash Halo 2 and Mina), and of a Cardano Rust library. Elliptic curves are exactly what Pallas avoids, so docs should say "Pallas network" where confusion is possible.
- The ticker PAL has **not** been checked against token registries or exchanges. Check before any public announcement (risk R8).
- KeyRegistry / precompile addresses (`0x…AE01`, `0x…AE02`) keep their values; they are arbitrary hex and carry no name.

## ADR-0009 — Uncles: none (option A) · Accepted for devnet and testnet (2026-12-05)

Blocks carry no uncles (`MaxUncles = 0`), uncles are invalid, and there are no uncle or nephew rewards (`consensus.md` §6, option A). This keeps the supply schedule exact and is what patch 0004 implements.

Risk accepted: with blocks of up to about 1 MB, small or poorly connected miners lose more blocks to staleness than large ones. Gate: the Phase 4 propagation benchmark measures the stale rate on the testnet; if it is above about 5 %, option B (uncles counted for fork choice, no reward) is reconsidered before the mainnet freeze. Owner: the project owner.

## ADR-0010 — Gas pricing for post-quantum data · Provisional (2026-12-05)

Testnet launches with the measured values: a plain type-0x50 transfer costs 45,044 gas (signature and key bytes priced as calldata plus the authentication cost) and the `MLDSA65_VERIFY` precompile costs 4,500 gas + 6 per message word (155 µs per verification against 128 µs for `ecrecover`). Final values and the block gas limit are set from the Phase 4 throughput benchmarks before the mainnet freeze. Owner: the project owner.

## ADR-0011 — Bridge from mainnet PAL to $PAL on Elysium · Proposed (2026-12-07)

**Context.** $PAL is a fixed-supply ERC-20 on Kinetiq's Elysium L2 (chain 99901, `0xac0f97f99169a5c3bf332d304f173bd3202dfb20`), launched on Montra. PAL is the native Pallas coin, which has no mainnet yet. The testnet publishes that tPAL has no monetary value now or later, and the testnet faucet address holds most of the tPAL ever mined.

| Option | For | Against |
|---|---|---|
| **A. One-way bridge for mainnet PAL only** | Keeps the tPAL promise. No premine-like conversion of faucet coins. Time to build and audit it. | Nothing to offer before mainnet |
| B. One-off testnet snapshot | Rewards early testers | The project holds most tPAL; requires excluding it, per-address caps and revising published statements |
| C. Permanent testnet bridge | — | Turns the faucet into a money source; contradicts "no value now or later" and the zero-premine stance |

**Decision.** A. The bridge is one-way (PAL → $PAL), mainnet only, custodial, and pays from a fixed, published $PAL quota held by a multisig treasury. PAL received is burned. tPAL and devnet PAL are never eligible. Rate, quota, confirmation depth and caps are fixed and announced before mainnet launch; the service is audited before it holds $PAL. Design: `website/content/docs/bridge.md`. Owner: the project owner.

**Would change it.** A trust-minimised bridge (for example a light client of Pallas PoW verified on Elysium) becoming practical, which would replace the custodial operator.
