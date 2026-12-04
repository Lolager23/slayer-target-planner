"""Positive-only spawn checks against a pinned normal-world boundary map.

No inference from absent rectangles: coverage is incomplete. No DMM, Wilderness,
moving ships, instances, unknown planes or coordinate-free location labels.
The map is offline source evidence, never part of the application's runtime.
"""
import hashlib
import json
import re
from guide_wikitext import templates, fields, plain
from capture_location_sources import ROOT

MAP_COMMIT = '694b258744a4dcb2c9d19b18a7aae38875eb9113'
MAP_BLOB = 'bcdcb6145ed26f82170809fce1005e1d66a73e13'
MAP_TITLE = 'Multi Lines normal-world boundary map'
MAP_SOURCE = dict(title=MAP_TITLE, revision=None, commit=MAP_COMMIT,
                  url=f'https://github.com/tsbreuer/Multi-Lines/blob/{MAP_COMMIT}/src/main/java/com/tsbreuer/multilines/MultiLinesData.json')


def map_rectangles(content=None):
    if content is None:
        content = (ROOT / 'data/combat-map-sources/multi-lines.json').read_bytes()
    actual = hashlib.sha1(b'blob ' + str(len(content)).encode() + b'\0' + content).hexdigest()
    if actual != MAP_BLOB:
        raise ValueError('Combat map differs from the reviewed upstream Git blob')
    areas = json.loads(content)['MultiLines']['Areas']
    return [(area['Name'], tile) for area in areas
            if area.get('Enabled') is True and area.get('Removed') is False and area.get('Wilderness') is False
            for tile in area['Tiles']]


def mapped_spawns(page, normal, rectangles):
    grouped, rejected = {}, set()
    for body in templates(page['revisions'][0]['slots']['main']['content'], 'LocLine'):
        values = fields(body)
        name = normal(plain(values.get('location', '')))
        if not name:
            continue
        points = [tuple(map(int, match)) for match in re.findall(r'\|\s*(?:x:)?(\d{3,5}),\s*(?:y:)?(\d{3,5})(?=\s*[|\n]|$)', body)]
        if values.get('plane') != '0' or not points or re.search(r'lady zay|ship|nightmare zone|quest|cutscene|instance', name):
            rejected.add(name)
        grouped.setdefault(name, set()).update(points)
    result = {}
    for name, points in grouped.items():
        if name in rejected or not points:
            continue
        matched = set()
        for x, y in points:
            hits = {area for area, t in rectangles if t['x'] <= x < t['x'] + t['width'] and t['y'] <= y < t['y'] + t['height']}
            if not hits:
                break
            matched.update(hits)
        else:
            result[name] = dict(points=len(points), areas=sorted(matched))
    return result
