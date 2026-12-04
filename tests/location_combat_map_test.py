import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from location_combat_map import mapped_spawns, map_rectangles


def page(*rows):
    return {'revisions': [{'slots': {'main': {'content': '\n'.join('{{LocLine\n' + row + '\n}}' for row in rows)}}}]}


def row(name='Place', points='|x:1000,y:2000', plane='0'):
    return f'|location={name}\n|plane={plane}\n{points}'


class PositiveMapEvidence(unittest.TestCase):
    rectangles = [('Verified area', {'x': 1000, 'y': 2000, 'width': 2, 'height': 2})]

    def match(self, *rows):
        return mapped_spawns(page(*rows), str.lower, self.rectangles)

    def test_all_spawn_points_must_be_inside_with_half_open_boundaries(self):
        self.assertEqual(self.match(row(points='|x:1000,y:2000|x:1001,y:2001'))['place']['points'], 2)
        self.assertEqual(self.match(row(points='|x:1000,y:2000|x:1002,y:2001')), {})

    def test_absence_never_produces_a_single_combat_classification(self):
        self.assertEqual(self.match(row(points='|x:9000,y:9000')), {})

    def test_duplicate_location_rows_are_checked_together_not_cherry_picked(self):
        self.assertEqual(self.match(row(), row(points='|x:9000,y:9000')), {})
        self.assertEqual(self.match(row(), row(points='')), {})

    def test_unknown_or_upper_planes_and_moving_or_instanced_locations_are_rejected(self):
        for value in ['', '1', '2', '3']:
            self.assertEqual(self.match(row(plane=value)), {})
        for name in ['Lady Zay', 'A ship', 'Nightmare Zone', 'Quest instance']:
            self.assertEqual(self.match(row(name=name)), {})

    def test_pinned_dataset_is_verified_and_historical_wilderness_data_is_excluded(self):
        actual = map_rectangles()
        self.assertTrue(any(name == 'Kourend Sand crabs' for name, _ in actual))
        self.assertFalse(any(name in ['Rev caves', 'KBD', 'Ferox Enclave'] for name, _ in actual))
        with self.assertRaisesRegex(ValueError, 'Git blob'):
            map_rectangles(b'{"MultiLines":{"Areas":[]}}')


if __name__ == '__main__':
    unittest.main()
