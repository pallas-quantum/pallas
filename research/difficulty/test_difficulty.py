"""Run: python -m unittest discover -s research/difficulty"""
import math
import unittest

import simulate as sim


class AsertTest(unittest.TestCase):
    HALFLIFE = 3600
    D0 = 15_000_000

    def diff(self, parent_height, parent_ts):
        return sim.asert_difficulty(0, 0, self.D0, parent_height, parent_ts, self.HALFLIFE)

    def test_factor_polynomial_matches_exp2(self):
        for frac in range(0, 65536, 257):
            exact = 65536 * 2 ** (frac / 65536)
            self.assertLess(abs(sim._asert_factor_16(frac) - exact) / exact, 2e-4, frac)

    def test_on_schedule_keeps_anchor_difficulty(self):
        for h in (0, 1, 100, 10_000):
            self.assertAlmostEqual(self.diff(h, 15 * h) / self.D0, 1, delta=1e-6)

    def test_one_halflife_behind_halves_difficulty(self):
        self.assertAlmostEqual(self.diff(1000, 15_000 + self.HALFLIFE) / self.D0, 0.5, delta=1e-4)

    def test_one_halflife_ahead_doubles_difficulty(self):
        self.assertAlmostEqual(self.diff(1000, 15_000 - self.HALFLIFE) / self.D0, 2.0, delta=1e-3)

    def test_floor_at_min_difficulty(self):
        self.assertEqual(self.diff(1, 10**9), sim.MIN_DIFFICULTY)

    def test_deterministic_integer_output(self):
        self.assertIsInstance(self.diff(12345, 185_000), int)
        self.assertEqual(self.diff(12345, 185_000), self.diff(12345, 185_000))


class Eip100Test(unittest.TestCase):
    def test_adjustment_steps(self):
        d = 2048 * 1000
        self.assertEqual(sim.eip100_difficulty(d, 0, 5, 9), d + 1000)       # fast block: +1/2048
        self.assertEqual(sim.eip100_difficulty(d, 0, 9, 9), d)              # [9,18): unchanged
        self.assertEqual(sim.eip100_difficulty(d, 0, 18, 9), d - 1000)      # slow block: -1/2048
        self.assertEqual(sim.eip100_difficulty(d, 0, 10_000, 9), d - 99_000)  # clamp at -99/2048


class SimulationTest(unittest.TestCase):
    def test_asert_hits_15s_target(self):
        s = sim.summarize(sim.steady(sim.RULES["asert-1h"], blocks=20_000))
        self.assertAlmostEqual(s["mean_interval"], 15, delta=0.5)

    def test_eip100_d9_undershoots_target(self):
        s = sim.summarize(sim.steady(sim.RULES["eip100-d9"], blocks=20_000))
        self.assertLess(s["mean_interval"], 9 / math.log(2) + 0.5)
        self.assertLess(s["mean_interval"], 14)

    def test_asert_recovers_faster_than_eip100_after_hashrate_drop(self):
        asert, ah = sim.step(sim.RULES["asert-1h"], 0.1)
        eip, eh = sim.step(sim.RULES["eip100-d10"], 0.1)
        self.assertLess(sim.recovery_blocks(asert, ah), sim.recovery_blocks(eip, eh))


if __name__ == "__main__":
    unittest.main()
