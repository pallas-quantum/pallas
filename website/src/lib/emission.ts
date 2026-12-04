// AET issuance schedule. Mirrors research/tokenomics/emission.py and
// docs/specs/tokenomics.md; the unit tests pin the same exact totals.
// These are PROPOSED protocol parameters, computed here, not observed on a chain.

export const WEI_PER_AET = 10n ** 18n;
export const INITIAL_REWARD_WEI = WEI_PER_AET;
export const HALVING_INTERVAL = 8_409_600n;
export const TARGET_BLOCK_TIME_S = 15;
export const REWARD_ERAS = 60;
const SECONDS_PER_YEAR = 365 * 24 * 3600;

export function blockReward(height: bigint): bigint {
  if (height <= 0n) return 0n;
  const era = (height - 1n) / HALVING_INTERVAL;
  return era < 256n ? INITIAL_REWARD_WEI >> era : 0n;
}

// Total wei issued by blocks 1..height inclusive.
export function cumulativeIssuance(height: bigint): bigint {
  if (height <= 0n) return 0n;
  const fullEras = height / HALVING_INTERVAL;
  const remainder = height % HALVING_INTERVAL;
  let total = 0n;
  for (let era = 0n; era < fullEras && era < 256n; era++) total += (INITIAL_REWARD_WEI >> era) * HALVING_INTERVAL;
  if (fullEras < 256n) total += (INITIAL_REWARD_WEI >> fullEras) * remainder;
  return total;
}

export function totalScheduledIssuance(): bigint {
  return cumulativeIssuance(BigInt(REWARD_ERAS) * HALVING_INTERVAL);
}

export type EraRow = {
  era: number;
  firstBlock: bigint;
  lastBlock: bigint;
  rewardWei: bigint;
  cumulativeWei: bigint;
  endsAfterYears: number;
};

export function eraTable(count = REWARD_ERAS): EraRow[] {
  const rows: EraRow[] = [];
  for (let i = 0; i < Math.min(count, REWARD_ERAS); i++) {
    const era = BigInt(i);
    const lastBlock = (era + 1n) * HALVING_INTERVAL;
    rows.push({
      era: i,
      firstBlock: era * HALVING_INTERVAL + 1n,
      lastBlock,
      rewardWei: INITIAL_REWARD_WEI >> era,
      cumulativeWei: cumulativeIssuance(lastBlock),
      endsAfterYears: (Number(lastBlock) * TARGET_BLOCK_TIME_S) / SECONDS_PER_YEAR,
    });
  }
  return rows;
}

export const BLOCKS_PER_DAY = 86400 / TARGET_BLOCK_TIME_S;
