"""Run: python -m unittest discover -s research/tokenomics"""
import unittest

import emission as em
import fees


class EmissionTest(unittest.TestCase):
    def test_genesis_has_no_reward(self):
        self.assertEqual(em.block_reward(0), 0)

    def test_first_era_reward_is_one_aet(self):
        self.assertEqual(em.block_reward(1), 10**18)
        self.assertEqual(em.block_reward(em.HALVING_INTERVAL), 10**18)

    def test_halving_boundary(self):
        self.assertEqual(em.block_reward(em.HALVING_INTERVAL + 1), 5 * 10**17)
        self.assertEqual(em.block_reward(2 * em.HALVING_INTERVAL + 1), 25 * 10**16)

    def test_halving_interval_is_four_365_day_years_at_15s(self):
        self.assertEqual(em.HALVING_INTERVAL * 15, 4 * 365 * 24 * 3600)

    def test_reward_reaches_zero_after_60_eras(self):
        self.assertEqual(em.era_count(), 60)
        self.assertEqual(em.block_reward(em.last_rewarded_height()), 1)  # 10^18 >> 59 == 1 wei
        self.assertEqual(em.block_reward(em.last_rewarded_height() + 1), 0)

    def test_total_issuance_exact(self):
        # Sum over eras of (10^18 >> e) * 8,409,600; checked independently by brute force over eras.
        expected = sum((10**18 >> e) for e in range(60)) * 8_409_600
        self.assertEqual(em.total_issuance(), expected)
        self.assertEqual(em.total_issuance(), 16_819_199_999_999_999_798_169_600)

    def test_total_issuance_is_below_geometric_limit(self):
        self.assertLess(em.total_issuance(), 2 * em.HALVING_INTERVAL * em.INITIAL_REWARD_WEI)

    def test_cumulative_matches_block_by_block_sum_near_boundary(self):
        h = em.HALVING_INTERVAL
        for height in (h - 2, h - 1, h, h + 1, h + 2):
            brute = em.cumulative_issuance(h - 3) + sum(em.block_reward(x) for x in range(h - 2, height + 1))
            self.assertEqual(em.cumulative_issuance(height), brute, height)


class FeeTest(unittest.TestCase):
    def test_split_conserves_value(self):
        for total in (0, 1, 7, 10**18 + 3):
            miner, burned = fees.split_base_fee(total, 3000)
            self.assertEqual(miner + burned, total)

    def test_split_rounds_in_favour_of_burn(self):
        self.assertEqual(fees.split_base_fee(9, 3000), (2, 7))

    def test_full_burn(self):
        self.assertEqual(fees.split_base_fee(10**9, 0), (0, 10**9))

    def test_base_fee_rule_matches_eip1559(self):
        self.assertEqual(fees.next_base_fee(10**9, 15_000_000, 30_000_000), 10**9)
        self.assertEqual(fees.next_base_fee(10**9, 30_000_000, 30_000_000), 1_125_000_000)
        self.assertEqual(fees.next_base_fee(10**9, 0, 30_000_000), 875_000_000)

    def test_miner_share_lowers_self_stuffing_cost(self):
        self.assertEqual(fees.self_stuffing_cost_per_gas(100, 0), 100)
        self.assertEqual(fees.self_stuffing_cost_per_gas(100, 3000), 70)


if __name__ == "__main__":
    unittest.main()
