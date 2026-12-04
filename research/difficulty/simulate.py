"""Difficulty-adjustment simulator: EIP-100 (Ethereum/ETC Ethash rule) vs ASERT.

Spec: docs/specs/consensus.md §4. Run: python research/difficulty/simulate.py

Model: with difficulty D and network hash rate H (hashes/s), the time to the
next block is exponential with mean D / H (Ethash: expected hashes per block
equals the difficulty). Timestamps are integer seconds and strictly
increasing, as the node enforces. Random seeds are fixed so results are
reproducible.
"""
import math
import random
import statistics

TARGET_BLOCK_TIME = 15
MIN_DIFFICULTY = 131_072
TWO_256 = 1 << 256

# ---------------------------------------------------------------- EIP-100 ----


def eip100_difficulty(parent_difficulty, parent_ts, ts, divisor):
    """Byzantium rule without uncles and without the difficulty bomb.

    Ethereum uses divisor 9; the equilibrium mean block time is about
    divisor / ln 2, so 9 -> ~13 s and 10 -> ~14.4 s. It cannot hit 15 s exactly.
    """
    adjustment = max(1 - (ts - parent_ts) // divisor, -99)
    return max(parent_difficulty + parent_difficulty // 2048 * adjustment, MIN_DIFFICULTY)


# ------------------------------------------------------------------- ASERT ---
# Absolutely Scheduled Exponentially Rising Targets, adapted from Bitcoin Cash
# aserti3-2d (Mark Lundeberg / Jonathan Toomim) to Ethash difficulty.
# Difficulty for block h, with anchor block a:
#     D_h = D_a * 2^( -(ts_{h-1} - ts_a - T * (h - 1 - a)) / halflife )
# computed in 16.16 fixed point with BCH's cubic approximation of 2^x, which
# is deterministic integer arithmetic suitable for consensus.


def _asert_factor_16(frac):
    """2^(frac/65536) * 65536 for 0 <= frac < 65536 (BCH aserti3-2d polynomial)."""
    return 65536 + ((195_766_423_245_049 * frac + 971_821_376 * frac**2 + 5_127 * frac**3 + (1 << 47)) >> 48)


def asert_difficulty(anchor_height, anchor_ts, anchor_difficulty, parent_height, parent_ts, halflife):
    """Computed via the Ethash target (2^256 / D) so the BCH target formula applies unchanged."""
    time_delta = parent_ts - anchor_ts
    height_delta = parent_height - anchor_height
    exponent = ((time_delta - TARGET_BLOCK_TIME * height_delta) * 65536) // halflife
    shifts, frac = exponent >> 16, exponent & 0xFFFF  # arithmetic shift: floor for negatives
    anchor_target = TWO_256 // anchor_difficulty
    target = anchor_target * _asert_factor_16(frac)
    target = target << shifts if shifts >= 0 else target >> -shifts
    target >>= 16
    target = max(min(target, TWO_256 // MIN_DIFFICULTY), 1)
    return max(TWO_256 // target, MIN_DIFFICULTY)


# -------------------------------------------------------------- simulation ---


def simulate(rule, hashrate_fn, blocks, seed, start_difficulty, manipulator=None):
    """Returns a list of (height, timestamp, difficulty, interval).

    manipulator(height, honest_ts, parent_ts) may return a replacement timestamp
    for blocks it mines (timestamp-manipulation attacks).
    """
    rng = random.Random(seed)
    anchor = (0, 0, start_difficulty)
    chain = [(0, 0, start_difficulty, 0)]
    clock = 0.0
    for height in range(1, blocks + 1):
        p_height, p_ts, p_diff, _ = chain[-1]
        if rule[0] == "eip100":
            # EIP-100 needs this block's timestamp, so the difficulty is chosen when
            # the block is found: miners always set ts = now and use the matching difficulty.
            difficulty = None
        else:
            difficulty = asert_difficulty(*anchor, p_height, p_ts, rule[1])
        if difficulty is None:
            # Mine against the difficulty implied by the current time; the
            # dependency is weak (adjustment per block <= 1/2048), so using the
            # difficulty at ts = parent + 1 for the draw is a close approximation.
            difficulty = eip100_difficulty(p_diff, p_ts, p_ts + 1, rule[1])
            clock += rng.expovariate(hashrate_fn(clock) / difficulty)
            ts = max(int(clock), p_ts + 1)
            if manipulator:
                ts = manipulator(height, ts, p_ts)
            difficulty = eip100_difficulty(p_diff, p_ts, ts, rule[1])
        else:
            clock += rng.expovariate(hashrate_fn(clock) / difficulty)
            ts = max(int(clock), p_ts + 1)
            if manipulator:
                ts = manipulator(height, ts, p_ts)
        chain.append((height, ts, difficulty, ts - p_ts))
    return chain


def summarize(chain, skip=2000):
    intervals = [c[3] for c in chain[skip:]]
    span = chain[-1][1] - chain[skip][1]
    return {
        "mean_interval": span / (len(chain) - 1 - skip),
        "stdev_interval": statistics.pstdev(intervals),
        "p99_interval": sorted(intervals)[int(0.99 * len(intervals))],
    }


def recovery_blocks(chain, shock_height, window=200, tolerance=0.10):
    """Blocks after the shock until the rolling mean interval stays within ±tolerance of target."""
    for h in range(shock_height, len(chain) - window):
        mean = (chain[h + window][1] - chain[h][1]) / window
        if abs(mean - TARGET_BLOCK_TIME) <= tolerance * TARGET_BLOCK_TIME:
            return h - shock_height
    return None


RULES = {
    "eip100-d9": ("eip100", 9),
    "eip100-d10": ("eip100", 10),
    "asert-1h": ("asert", 3600),
    "asert-4h": ("asert", 4 * 3600),
}


def steady(rule, seed=1, blocks=30_000):
    h = 1e6
    return simulate(rule, lambda t: h, blocks, seed, start_difficulty=int(h * TARGET_BLOCK_TIME))


def step(rule, factor, seed=2, blocks=30_000, shock_block=10_000):
    base = 1e6
    shock_time = shock_block * TARGET_BLOCK_TIME
    chain = simulate(rule, lambda t: base * factor if t >= shock_time else base, blocks, seed,
                     start_difficulty=int(base * TARGET_BLOCK_TIME))
    shock_height = next(c[0] for c in chain if c[1] >= shock_time)
    return chain, shock_height


def timestamp_attack(rule, share, mode, seed=3, blocks=30_000):
    """A miner with `share` of hash power always lies about timestamps.

    mode 'late': ts = parent + 15 s further in the future than honest (max node drift)
    mode 'early': ts = parent + 1 (minimum allowed)
    Returns the mean real-time interval, i.e. the effect on actual block rate.
    """
    rng = random.Random(seed + 99)
    real = {}

    def manip(height, honest_ts, parent_ts):
        real[height] = honest_ts
        if rng.random() >= share:
            return max(honest_ts, parent_ts + 1)
        return honest_ts + 15 if mode == "late" else parent_ts + 1

    h = 1e6
    chain = simulate(rule, lambda t: h, blocks, seed, int(h * TARGET_BLOCK_TIME), manipulator=manip)
    return (real[blocks] - real[2000]) / (blocks - 2000)


def main():
    print(f"Target block time {TARGET_BLOCK_TIME}s, constant hash rate (30,000 blocks)")
    print(f"{'rule':>11} {'mean s':>8} {'stdev s':>8} {'p99 s':>6}")
    for name, rule in RULES.items():
        s = summarize(steady(rule))
        print(f"{name:>11} {s['mean_interval']:>8.2f} {s['stdev_interval']:>8.2f} {s['p99_interval']:>6}")
    print(f"  (theory, exponential block times: EIP-100 equilibrium ~ divisor/ln2 = "
          f"{9 / math.log(2):.2f}s for d9, {10 / math.log(2):.2f}s for d10)")

    print("\nHash-rate shock at block 10,000: blocks until rolling-200 mean is within 10% of target")
    print(f"{'rule':>11} {'x10 up':>8} {'/10 down':>9} {'/10: mean interval, 1st 200 blocks':>36}")
    for name, rule in RULES.items():
        up, up_h = step(rule, 10)
        down, down_h = step(rule, 0.1)
        first = (down[down_h + 200][1] - down[down_h][1]) / 200
        print(f"{name:>11} {str(recovery_blocks(up, up_h)):>8} {str(recovery_blocks(down, down_h)):>9} {first:>35.1f}s")

    print("\nTimestamp manipulation by a 30% miner: resulting real mean block interval (s)")
    print(f"{'rule':>11} {'honest':>7} {'late+15s':>9} {'earliest':>9}")
    for name, rule in RULES.items():
        honest = summarize(steady(rule, seed=3))["mean_interval"]
        print(f"{name:>11} {honest:>7.2f} {timestamp_attack(rule, 0.3, 'late'):>9.2f} "
              f"{timestamp_attack(rule, 0.3, 'early'):>9.2f}")


if __name__ == "__main__":
    main()
