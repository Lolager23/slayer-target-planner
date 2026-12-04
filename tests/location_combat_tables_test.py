import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from location_combat_tables import combat_rows


def page(rows):
    text = '''{| class="wikitable"
!Location !! Maplink !! Amount !! Multicombat !! Cannonable !! Safespottable !! Notes
|-
''' + rows + '\n|}'
    return {'revisions': [{'slots': {'main': {'content': text}}}]}


class CombatTables(unittest.TestCase):
    def test_question_mark_header_preserves_the_exact_monster_scope(self):
        value = page('|[[Place]] || Map || 1 || {{No}} || {{Yes}} || {{No}} || Note')
        text = value['revisions'][0]['slots']['main']['content']
        text = text.replace('!Location !! Maplink', '!Ideal Monster !! Location !! Maplink')
        text = text.replace('Multicombat', 'Multi-Combat?').replace('|[[Place]]', '|[[Cave bug|Cave Bug]] (Level-6) || [[Place]]')
        value['revisions'][0]['slots']['main']['content'] = text
        facts = list(combat_rows(value))
        self.assertEqual(len(facts), 1)
        self.assertEqual(facts[0]['monsterRefs'], ['Cave bug'])
        self.assertFalse(facts[0]['multi'])

    def test_nested_map_pipes_do_not_shift_the_combat_column(self):
        rows = '''|[[A|Room A]]
|{{Map|location=[[B|Room B]]|name=Monster|1,2|mtype=pin}}
|10
|{{No}}
|{{Yes}}
|{{Yes}}
|Cannonable does not mean multi.
|-
|[[C]] || {{Map|3,4}} || 5 || {{Yes}} || {{No}} || {{No}} || Note'''
        facts = list(combat_rows(page(rows)))
        self.assertEqual([(r['name'], r['multi']) for r in facts], [('Room A', False), ('C', True)])
        self.assertIn('B', facts[0]['refs'])

    def test_ambiguous_and_rowspan_values_are_not_guessed(self):
        rows = '''|[[A]] || Map || 1 || {{Maybe|Depends}} || {{Yes}} || {{No}} || Note
|-
|rowspan="2"|[[B]] || Map || 1 || {{Yes}} || {{No}} || {{No}} || Note'''
        self.assertEqual(list(combat_rows(page(rows))), [])

    def test_missing_column_or_incomplete_row_is_not_a_combat_fact(self):
        self.assertEqual(list(combat_rows(page('|[[A]] || Map || {{Yes}}'))), [])
        value = page('|[[A]] || Map || 1 || {{No}} || {{Yes}} || {{No}} || Note')
        value['revisions'][0]['slots']['main']['content'] = value['revisions'][0]['slots']['main']['content'].replace('Multicombat', 'Not a combat flag')
        self.assertEqual(list(combat_rows(value)), [])


if __name__ == '__main__':
    unittest.main()
