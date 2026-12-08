"""Offline extraction regression tests; no external requests."""
import importlib.util
import json
import sys
import unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import build_creature_rewards as rewards
class RewardExtractionTest(unittest.TestCase):
    def test_quantities_and_probabilities_are_numeric_only(self):
        self.assertEqual(rewards.quantity("15-35"), 25)
        self.assertEqual(rewards.quantity("6 (noted)"), 6)
        self.assertIsNone(rewards.quantity("{{untrusted|999}}"))
        self.assertEqual(rewards.probability("Always"), 1)
        self.assertEqual(rewards.probability("1/1,000"), .001)
        self.assertIsNone(rewards.probability("1/0"))
        self.assertIsNone(rewards.probability("Common"))
    def test_snapshot_rebuild_is_identical_and_xp_is_not_assumed_from_hp(self):
        built = rewards.build()
        expected = json.loads((ROOT / "data/creature-rewards.json").read_text(encoding="utf-8"))
        self.assertEqual(built, expected)
        self.assertEqual(built["records"]["cerberus"]["forms"]["base"]["value"], 690)
        self.assertEqual(built["records"]["tztok-jad"]["forms"]["base"]["value"], 25250)
        self.assertTrue(all(r["lootGpPerKill"] is None for r in built["records"].values() if r["conditional"]))
if __name__ == "__main__":
    unittest.main()
