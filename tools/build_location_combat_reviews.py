"""Build sourced creature/location combat facts from retained captures, offline.

Table facts stay scoped to their assignment and named location. Broad regions,
mixed rooms and special engagement rules are never inferred to be uniform multi.
"""
import csv
import argparse
import json
import re
from urllib.parse import quote
from capture_location_sources import ROOT, retained_pages
from location_combat_tables import combat_rows
from location_combat_rules import RULES
from location_combat_map import map_rectangles, mapped_spawns, MAP_TITLE, MAP_SOURCE
from combat_source_titles import TASK_SOURCE_TITLES


def normal(value):
    return re.sub(r'\s+', ' ', value.replace('_', ' ').replace('’', "'").replace('‘', "'")).strip().casefold()


def build():
    pages = retained_pages()
    # Refreshes belong to this review, without moving other generators' pinned
    # source choices. The newest explicit combat capture wins only here.
    for file in sorted((ROOT / 'data/combat-sources').glob('*.json')):
        page = json.loads(file.read_text(encoding='utf8'))
        if isinstance(page, dict) and page.get('revisions'):
            previous = pages.get(normal(page['title']))
            if not previous or page['revisions'][0]['revid'] >= previous['revisions'][0]['revid']:
                pages[normal(page['title'])] = page
    locations = json.loads((ROOT / 'data/location-reviews.json').read_text(encoding='utf8'))
    catalogue = json.loads((ROOT / 'data/catalogue.json').read_text(encoding='utf8'))
    guide = json.loads((ROOT / 'data/creature-guide.json').read_text(encoding='utf8'))
    extra = json.loads((ROOT / 'data/creature-location-additions.json').read_text(encoding='utf8'))
    excluded = {k for k, v in json.loads((ROOT / 'data/creature-access.json').read_text(encoding='utf8'))['rules'].items() if v['mode'] == 'excluded'}
    aliases = {normal(k): normal(v) for k, v in locations['aliases'].items()}

    def canonical(value):
        value = normal(value).split('#')[0]
        for _ in range(5):
            value = aliases.get(value, value)
        return value

    sources = {}
    rectangles = map_rectangles()

    def source(title):
        page = pages.get(normal(title))
        if not page:
            raise ValueError('Missing combat evidence: ' + title)
        key = page['title']
        revision = page['revisions'][0]
        sources[key] = dict(title=key, url='https://oldschool.runescape.wiki/w/' + quote(key.replace(' ', '_'), safe='/:'),
                            revision=revision['revid'], timestamp=revision['timestamp'])
        return key

    task_pages = {}
    for assignment in catalogue['assignments']:
        requested = assignment.get('source', {}).get('title', '')
        page = pages.get(normal(TASK_SOURCE_TITLES.get(requested, requested)))
        if page:
            task_pages[assignment['id']] = list(combat_rows(page))
            for row in task_pages[assignment['id']]:
                row['source'] = source(page['title'])
    supplementary = []
    for title in ['Defence pure']:
        page = pages.get(normal(title))
        if page:
            for row in combat_rows(page):
                row['source'] = source(page['title'])
                supplementary.append(row)
    rules = []
    for rule in RULES:
        rules.append({**rule, 'key': canonical(rule['location']), 'source': source(rule['source'])})
    records = {}
    audit = []
    for record in guide['records'].values():
        if record['id'] in excluded:
            continue
        monster_page = pages.get(normal(record['source']['title']))
        mapped = mapped_spawns(monster_page, normal, rectangles) if monster_page else {}
        candidates = list(record['locations']) or [dict(name=n, page=None) for n in extra.get(record['id'], [])]
        if record['id'] == 'werewolf':
            candidates.append(dict(name='Canifis (transformed townsfolk)', page='Canifis'))
        if record['id'].startswith('reanimated-') and not candidates:
            candidates = [dict(name='Arceuus Dark Altar (reanimation area)', page='Dark Altar')]
        for loc in candidates:
            name, key = normal(loc['name']), canonical(loc.get('page') or loc['name'])
            applicable = [r for r in rules if r['key'] == key
                          and (not r['label'] or re.search(r['label'], name, re.I))
                          and (r['creatures'] is None or '*' in r['creatures'] or record['id'] in r['creatures'])]
            creature = [r for r in applicable if r['creatures'] is not None]
            uniform = [r for r in applicable if r['creatures'] is None and r['mode'] in ['single', 'multi', 'singles-plus']]
            general = [r for r in applicable if r['creatures'] is None]
            rule = (creature or uniform or general or [None])[-1]
            evidence = [r for a in record['assignmentIds'] for r in task_pages.get(a, [])
                        if any(canonical(ref) == key for ref in r['refs']) or normal(r['name']) == name]
            evidence.extend(r for r in supplementary
                            if any(normal(monster) in [normal(record['name']), normal(record['source']['title'])] for monster in r['monsterRefs'])
                            and (any(canonical(ref) == key for ref in r['refs']) or canonical(r['name']) == key or normal(r['name']) == name))
            exact = [r for r in evidence if normal(r['name']) == name]
            evidence = exact or evidence
            if rule:
                mode, note, refs = rule['mode'], rule['note'], [rule['source']]
            elif evidence:
                values = {r['multi'] for r in evidence}
                mode = ('multi' if next(iter(values)) else 'single') if len(values) == 1 else 'mixed'
                note = 'Confirmed for this assignment’s listed monster area; this is not a claim about every room in the surrounding region.' if len(values) == 1 else 'The retained location table lists both single- and multi-combat sections. The exact room is required for an area-damage assumption.'
                refs = sorted({r['source'] for r in evidence})
            else:
                mode, note, refs = 'unknown', 'No unambiguous retained combat-area evidence for this creature and location.', []
            if mode == 'unknown' and name in mapped and not loc.get('limited'):
                proof = mapped[name]
                mode = 'multi'
                note = f'All {proof["points"]} published ground-floor spawn tiles are inside the pinned normal-world multi boundaries ({", ".join(proof["areas"])}). This confirms listed spawn tiles, not roaming across the boundary or surrounding rooms. Map absence is never treated as singles.'
                sources[MAP_TITLE] = MAP_SOURCE
                refs = [source(monster_page['title']), MAP_TITLE]
            fact = dict(mode=mode, note=note, sources=refs)
            records.setdefault(record['id'], {})[name] = fact
            audit.append([record['id'], loc['name'], mode, note, '; '.join(sources[s]['url'] for s in refs)])
    return dict(schemaVersion=1, version='2026-12-04.2', reviewedOn='2026-12-04',
                scope='Creature-specific listed spawn areas; mixed rooms and special engagement are explicit, not blanket multi.',
                sources=sources, records=records), audit


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Verify generated facts without writing')
    args = parser.parse_args()
    data, audit = build()
    compact = dict(version=data['version'], records={id: {name: fact['mode'] for name, fact in rows.items()} for id, rows in data['records'].items()})
    header = ['Creature', 'Location', 'Combat mode', 'Scope / caveat', 'Sources']
    if args.check:
        for name, expected in [('reviews', data), ('rules', compact)]:
            actual = json.loads((ROOT / f'data/location-combat-{name}.json').read_text(encoding='utf8'))
            if actual != expected:
                raise ValueError('Combat index needs regeneration: ' + name)
        with (ROOT / 'docs/reference/location-combat-audit.csv').open(encoding='utf8', newline='') as stream:
            if list(csv.reader(stream)) != [header, *audit]:
                raise ValueError('Combat audit CSV needs regeneration')
    else:
        for name, output in [('reviews', data), ('rules', compact)]:
            (ROOT / f'data/location-combat-{name}.json').write_text(json.dumps(output, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
        with (ROOT / 'docs/reference/location-combat-audit.csv').open('w', encoding='utf8', newline='') as stream:
            writer = csv.writer(stream)
            writer.writerow(header)
            writer.writerows(audit)
    counts = {mode: sum(row[2] == mode for row in audit) for mode in ['multi','single','singles-plus','mixed','special','unknown']}
    print(json.dumps(dict(creatures=len(data['records']), locations=len(audit), **counts)))
