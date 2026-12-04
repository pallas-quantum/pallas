"""Fee-split and security-budget model for the open base-fee decision (ADR-0003).

Run: python research/tokenomics/fees.py

Compares the proposed split (70 % of base fee burned, 30 % to the miner) with
standard EIP-1559 (100 % burned). All fee levels below are ASSUMPTIONS for
illustration, not forecasts: there is no Aetherion fee market yet.
"""

from emission import (
    HALVING_INTERVAL,
    INITIAL_REWARD_WEI,
    TARGET_BLOCK_TIME_S,
    WEI_PER_AET,
)

GWEI = 10**9
BLOCKS_PER_DAY = 86400 // TARGET_BLOCK_TIME_S
BASE_FEE_MAX_CHANGE_DENOMINATOR = 8  # EIP-1559
ELASTICITY_MULTIPLIER = 2  # EIP-1559


def next_base_fee(parent_base_fee: int, parent_gas_used: int, parent_gas_limit: int) -> int:
    """EIP-1559 base fee update (unchanged on Aetherion)."""
    target = parent_gas_limit // ELASTICITY_MULTIPLIER
    if parent_gas_used == target:
        return parent_base_fee
    if parent_gas_used > target:
        delta = max(parent_base_fee * (parent_gas_used - target) // target // BASE_FEE_MAX_CHANGE_DENOMINATOR, 1)
        return parent_base_fee + delta
    delta = parent_base_fee * (target - parent_gas_used) // target // BASE_FEE_MAX_CHANGE_DENOMINATOR
    return parent_base_fee - delta


def split_base_fee(base_fee_total_wei: int, miner_share_bps: int):
    """Integer split as the node must compute it: miner part rounds down, remainder burned."""
    to_miner = base_fee_total_wei * miner_share_bps // 10_000
    return to_miner, base_fee_total_wei - to_miner


def miner_revenue_per_block(era: int, gas_used: int, base_fee: int, tip: int, miner_share_bps: int):
    subsidy = INITIAL_REWARD_WEI >> era
    base_total = gas_used * base_fee
    base_to_miner, burned = split_base_fee(base_total, miner_share_bps)
    tips = gas_used * tip
    return {"subsidy": subsidy, "base_to_miner": base_to_miner, "tips": tips, "burned": burned,
            "total": subsidy + base_to_miner + tips}


def self_stuffing_cost_per_gas(base_fee: int, miner_share_bps: int) -> int:
    """Net cost to a miner of filling its own block with its own transactions.

    With 100 % burn the miner loses the whole base fee; with a miner share the
    miner gets part of it back, so manipulating the base fee is cheaper.
    """
    to_miner, _ = split_base_fee(base_fee, miner_share_bps)
    return base_fee - to_miner


SCENARIOS = {
    # name: (gas used per block, base fee wei, tip wei)  -- illustrative only
    "quiet": (2_000_000, 1 * GWEI, 1 * GWEI // 10),
    "busy": (15_000_000, 20 * GWEI, 2 * GWEI),
}


def main():
    print("Miner revenue per day (AET) under illustrative fee scenarios")
    print(f"{'era':>3} {'scenario':>8} {'split':>9} {'subsidy':>10} {'base->miner':>12} {'tips':>9} "
          f"{'burned':>10} {'fee share of revenue':>21}")
    for era in (0, 1, 2, 4, 8):
        for name, (gas, base, tip) in SCENARIOS.items():
            for label, bps in (("100%burn", 0), ("70/30", 3000)):
                r = miner_revenue_per_block(era, gas, base, tip, bps)
                day = {k: v * BLOCKS_PER_DAY / WEI_PER_AET for k, v in r.items()}
                fee_share = (r["base_to_miner"] + r["tips"]) / r["total"]
                print(f"{era:>3} {name:>8} {label:>9} {day['subsidy']:>10.1f} {day['base_to_miner']:>12.2f} "
                      f"{day['tips']:>9.2f} {day['burned']:>10.2f} {100 * fee_share:>20.1f}%")
    print()
    base = 20 * GWEI
    print(f"Self-stuffing cost at base fee {base // GWEI} gwei: "
          f"100% burn = {self_stuffing_cost_per_gas(base, 0) / GWEI:.1f} gwei/gas, "
          f"70/30 = {self_stuffing_cost_per_gas(base, 3000) / GWEI:.1f} gwei/gas")
    print(f"Era {HALVING_INTERVAL:,}-block subsidy halves every ~4 years; long-run security must come from fees.")


if __name__ == "__main__":
    main()
