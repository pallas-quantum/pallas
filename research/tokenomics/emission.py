"""Exact AET issuance schedule, using the integer arithmetic the node must use.

Spec: docs/specs/tokenomics.md. Run: python research/tokenomics/emission.py

Consensus rule modelled here:
    reward(h) = 0                                      if h == 0 (genesis)
    reward(h) = INITIAL_REWARD_WEI >> ((h - 1) // HALVING_INTERVAL)
The right shift is integer division by 2^era, so the reward reaches exactly
zero after 60 eras (2^59 < 10^18 < 2^60). There are no uncle rewards and no
other issuance path (see docs/specs/consensus.md §6).
"""

WEI_PER_AET = 10**18
INITIAL_REWARD_WEI = 1 * WEI_PER_AET
HALVING_INTERVAL = 8_409_600
TARGET_BLOCK_TIME_S = 15
SECONDS_PER_YEAR = 365 * 24 * 3600


def block_reward(height: int) -> int:
    if height < 0:
        raise ValueError("negative height")
    if height == 0:
        return 0
    era = (height - 1) // HALVING_INTERVAL
    return INITIAL_REWARD_WEI >> era if era < 256 else 0


def era_count() -> int:
    """Number of eras with a non-zero reward."""
    return INITIAL_REWARD_WEI.bit_length()


def cumulative_issuance(height: int) -> int:
    """Total wei issued by blocks 1..height inclusive."""
    if height <= 0:
        return 0
    full_eras, remainder = divmod(height, HALVING_INTERVAL)
    total = sum((INITIAL_REWARD_WEI >> e) * HALVING_INTERVAL for e in range(min(full_eras, 256)))
    if full_eras < 256:
        total += (INITIAL_REWARD_WEI >> full_eras) * remainder
    return total


def total_issuance() -> int:
    return cumulative_issuance(era_count() * HALVING_INTERVAL)


def last_rewarded_height() -> int:
    return era_count() * HALVING_INTERVAL


def era_table():
    rows = []
    for era in range(era_count()):
        start = era * HALVING_INTERVAL + 1
        end = (era + 1) * HALVING_INTERVAL
        reward = INITIAL_REWARD_WEI >> era
        rows.append(
            {
                "era": era,
                "first_block": start,
                "last_block": end,
                "reward_wei": reward,
                "era_issuance_wei": reward * HALVING_INTERVAL,
                "cumulative_wei": cumulative_issuance(end),
                "ends_after_years": end * TARGET_BLOCK_TIME_S / SECONDS_PER_YEAR,
            }
        )
    return rows


def fmt_aet(wei: int) -> str:
    whole, frac = divmod(wei, WEI_PER_AET)
    return f"{whole:,}.{frac:018d}"


def main():
    total = total_issuance()
    geometric_limit = 2 * HALVING_INTERVAL * INITIAL_REWARD_WEI
    blocks_per_day = 86400 // TARGET_BLOCK_TIME_S
    print("AET emission schedule (exact integer arithmetic)")
    print(f"  halving interval       {HALVING_INTERVAL:,} blocks = "
          f"{HALVING_INTERVAL * TARGET_BLOCK_TIME_S / SECONDS_PER_YEAR:.4f} years at {TARGET_BLOCK_TIME_S}s")
    print(f"  blocks/day at target   {blocks_per_day:,} -> era-0 issuance {blocks_per_day:,} AET/day")
    print(f"  eras with reward > 0   {era_count()}")
    print(f"  last rewarded block    {last_rewarded_height():,} "
          f"(~{last_rewarded_height() * TARGET_BLOCK_TIME_S / SECONDS_PER_YEAR:.0f} years)")
    print(f"  total issuance         {fmt_aet(total)} AET")
    print(f"  geometric limit 2*R*H  {fmt_aet(geometric_limit)} AET")
    print(f"  shortfall (rounding)   {geometric_limit - total:,} wei")
    print()
    print(f"{'era':>3} {'first block':>14} {'reward AET':>24} {'cumulative AET':>32} {'% of total':>11} {'~year end':>9}")
    for r in era_table()[:12]:
        print(f"{r['era']:>3} {r['first_block']:>14,} {fmt_aet(r['reward_wei']):>24} "
              f"{fmt_aet(r['cumulative_wei']):>32} {100 * r['cumulative_wei'] / total:>10.4f}% "
              f"{r['ends_after_years']:>9.1f}")
    print("  ... (eras 12-59 omitted; reward reaches 0 after era 59)")


if __name__ == "__main__":
    main()
