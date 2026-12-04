"""Explicitly fill the fixed catalogue's missing combat references via Wiki API.

Reuses retained pages. Sequential batches of at most ten, at least five seconds
apart; no crawl, HTML scraping, runtime fetch or build-time network access.
"""
import argparse
import hashlib
import json
import time
import urllib.parse
import urllib.request
from capture_location_sources import ROOT, retained_pages
from combat_source_titles import TASK_SOURCE_TITLES


def capture(fetch, refresh=()):
    catalogue = json.loads((ROOT / 'data/catalogue.json').read_text(encoding='utf8'))
    titles = {TASK_SOURCE_TITLES.get(a['source']['title'], a['source']['title']) for a in catalogue['assignments'] if a.get('source')}
    titles.discard('Slayer task/Boss')
    titles.update(['Multicombat area', 'Single-way combat', 'Singles-plus combat', 'Defence pure'])
    existing = retained_pages()
    destination = ROOT / 'data/combat-sources'
    seen = {json.loads(p.read_text(encoding='utf8'))['title'].casefold() for p in destination.glob('*.json') if not p.name.startswith('redirects-')}
    needed = sorted(set(refresh)) if refresh else sorted(t for t in titles if t.casefold() not in existing and t.casefold() not in seen)
    if len(needed) > 120:
        raise ValueError('Explicit capture is limited to 120 named references')
    print(f'{len(needed)} missing combat references', flush=True)
    if not fetch:
        return
    destination.mkdir(exist_ok=True)
    for start in range(0, len(needed), 10):
        if start:
            time.sleep(5)
        params = dict(action='query', format='json', formatversion=2, redirects=1,
                      prop='revisions', rvprop='ids|timestamp|content', rvslots='main',
                      titles='|'.join(needed[start:start + 10]))
        request = urllib.request.Request('https://oldschool.runescape.wiki/api.php?' + urllib.parse.urlencode(params), headers={
            'User-Agent': 'SlayerTargetPlanner/4.1.5 (bounded combat-source review; github.com/Lolager23/slayer-target-planner)'})
        with urllib.request.urlopen(request, timeout=45) as response:
            content = response.read(5_000_001)
        if len(content) > 5_000_000:
            raise ValueError('Combat capture exceeds five MB')
        result = json.loads(content)
        if 'error' in result:
            raise ValueError(result['error'])
        for page in result['query']['pages']:
            name = hashlib.sha256(page['title'].encode()).hexdigest()[:16] + '.json'
            (destination / name).write_text(json.dumps(page, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
        if result['query'].get('redirects'):
            identity = hashlib.sha256('|'.join(needed[start:start + 10]).encode()).hexdigest()[:12]
            (destination / f'redirects-{identity}.json').write_text(json.dumps(result['query']['redirects'], indent=2) + '\n', encoding='utf8')
        print(f'Captured batch {start // 10 + 1}: {len(result["query"]["pages"])} pages', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch-missing', action='store_true')
    parser.add_argument('--refresh-title', action='append', default=[], help='Explicitly refresh a named review reference')
    args = parser.parse_args()
    capture(args.fetch_missing, args.refresh_title)
