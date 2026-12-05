# Tokenomics Specification

Status: **Draft — Phase 1.** Calculator: `research/tokenomics/emission.py`, `fees.py` (tests: `test_tokenomics.py`).

## 1. Native coin

| | Mainnet | Testnet |
|---|---|---|
| Symbol | PAL (availability **not yet checked**) | tPAL (no monetary value, ever) |
| Decimals | 18 (1 PAL = 10^18 wei) | 18 |
| Premine / ICO / team / treasury allocation | **0** | 0 (faucet is funded by mining, see testnet guide) |
| Issuance | 100 % to miners via block reward | same schedule |

Genesis `alloc` contains only predeployed system contracts (KeyRegistry) with **zero balance**. Anyone can verify this by reading the published genesis file, and the genesis hash commits to it.

## 2. Block reward schedule

```
reward(0) = 0
reward(h) = 10^18 >> floor((h − 1) / 8,409,600)    for h ≥ 1   (wei)
```

8,409,600 blocks × 15 s = 126,144,000 s = exactly 4 × 365 days. Real halving dates drift with actual block times; ASERT keeps the long-run average at 15 s.

**Computed results (exact integer arithmetic):**

| Quantity | Value |
|---|---|
| Era-0 issuance | 5,760 PAL/day (at 15 s blocks) |
| Eras with non-zero reward | 60 (`10^18 >> 59 = 1 wei`; `>> 60 = 0`) |
| Last rewarded block | 504,576,000 (≈ 240 years) |
| **Total scheduled issuance** | **16,819,199.999999999798169600 PAL** |
| Geometric limit 2 × 1 PAL × 8,409,600 | 16,819,200 PAL |
| Shortfall from rounding | 201,830,400 wei (≈ 2·10⁻¹⁰ PAL) |

| Era | First block | Reward (PAL) | Cumulative (PAL) | % of total | Ends ~year |
|---|---|---|---|---|---|
| 0 | 1 | 1 | 8,409,600 | 50.00 % | 4 |
| 1 | 8,409,601 | 0.5 | 12,614,400 | 75.00 % | 8 |
| 2 | 16,819,201 | 0.25 | 14,716,800 | 87.50 % | 12 |
| 3 | 25,228,801 | 0.125 | 15,768,000 | 93.75 % | 16 |
| 4 | 33,638,401 | 0.0625 | 16,293,600 | 96.88 % | 20 |

**Supply wording.** The figure above is the *scheduled mining issuance* under the rules in this document. It must not be marketed as a "hard cap" until (a) the node implementation is verified against this calculator on a long-running devnet, (b) it is confirmed that no other issuance path exists (uncles, precompiles, system calls, genesis), and (c) the governance policy states how a change would be handled. Circulating supply will be *lower* because of fee burning.

## 3. Transaction fees (EIP-1559 mechanics)

- Base fee: standard EIP-1559 update (target = gasLimit/2, max change 1/8 per block). Unit-tested.
- Priority fee (tip): 100 % to the miner.
- Base fee: **proposed** 70 % burned / 30 % to the miner (`baseFeeMinerShareBps = 3000`). Integer split: `minerPart = baseFeeTotal · 3000 / 10000` (floor), remainder burned. Implemented for devnet and testnet (patch 0008); the mainnet value is set at the parameter freeze — see ADR-0003.

### Illustrative model (`python research/tokenomics/fees.py`)

Assumed fee levels (not forecasts): *quiet* = 2 M gas/block at 1 gwei base fee; *busy* = 15 M gas/block at 20 gwei base fee + 2 gwei tip.

| Era | Scenario | Fee share of miner revenue, 100 % burn | Fee share, 70/30 |
|---|---|---|---|
| 0 | busy | 2.9 % | 10.7 % |
| 2 | busy | 10.7 % | 32.4 % |
| 4 | busy | 32.4 % | 65.8 % |
| 8 | busy | 88.5 % | 96.8 % |
| 8 | quiet | 4.9 % | 17.0 % |

Take-aways:
1. For the first ~8 years the security budget is almost entirely subsidy. At era 0 the subsidy is 5,760 PAL/day. That buys real security only if PAL has a market value, which is itself a risk to document, not assume.
2. In a quiet fee market, the security budget collapses towards zero after a few halvings under either split. The fee split changes the picture only moderately.
3. Under 70/30, a miner can fill its own blocks for 70 % of the base fee in place of 100 % (self-stuffing cost 14 vs 20 gwei/gas at 20 gwei). This weakens one of EIP-1559's protections against fee manipulation.

## 4. What is explicitly absent

No mint function, no admin key, no treasury, no developer fee, no foundation allocation. Any future treasury requires the governance process (planned document 16) and a hard fork that node operators must choose to run.
