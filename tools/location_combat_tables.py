"""Read explicit combat columns from retained Slayer tables; no network I/O.

Only complete rows with a named location and an explicit Yes/No value qualify.
Nested template/link pipes do not delimit cells. Ambiguous/rowspan rows are kept
out of the evidence set instead of guessed from adjacent cells.
"""
import re
from guide_wikitext import plain, templates, fields


def split_cells(text, header=False):
    cells, start, braces, links, cursor = [], 0, 0, 0, 0
    marker = '!' if header else '|'
    while cursor < len(text):
        token = text[cursor:cursor + 2]
        if token in ('{{', '[['):
            braces += token == '{{'
            links += token == '[['
            cursor += 2
        elif token in ('}}', ']]'):
            braces = max(0, braces - (token == '}}'))
            links = max(0, links - (token == ']]'))
            cursor += 2
        elif not braces and not links and (token == marker * 2 or text[cursor] == marker and (cursor == 0 or text[cursor - 1] == '\n')):
            cells.append(text[start:cursor].strip())
            cursor += 2 if token == marker * 2 else 1
            start = cursor
        else:
            cursor += 1
    cells.append(text[start:].strip())
    return cells[1:] if cells and not cells[0] else cells


def cell_text(cell):
    # Attributes precede a single pipe, never a link/template's internal pipe.
    return re.sub(r'^\s*(?:style|class|rowspan|colspan|data-sort-value)\s*=.*?\|', '', cell, count=1, flags=re.S)


def combat_rows(page):
    text = re.sub(r'<!--.*?-->', '', page['revisions'][0]['slots']['main']['content'], flags=re.S)
    for table in re.findall(r'(?ms)^\{\|(.*?)^\|\}\s*$', text):
        yield from table_rows(table)


def table_rows(table):
    sections = re.split(r'(?m)^\|-.*\n', table)
    header_start = re.search(r'(?m)^!', sections[0])
    if not header_start:
        return
    headers = [plain(cell_text(c)).lower() for c in split_cells(sections[0][header_start.start():], True)]
    multi = next((i for i, h in enumerate(headers) if re.fullmatch(r'multi[- ]?combat(?: area)?\??', h)), None)
    location = next((i for i, h in enumerate(headers) if h == 'location'), None)
    if multi is None or location is None:
        return
    for section in sections[1:]:
        cells = split_cells(section)
        if len(cells) != len(headers) or any(re.search(r'rowspan\s*=', c) for c in cells):
            continue
        loc = cell_text(cells[location])
        value = cell_text(cells[multi]).strip()
        boolean = re.fullmatch(r'\{\{\s*(yes|no)\s*(?:\|[^{}]*)?\}\}|(Yes|No)', value, re.I)
        # Ambiguous "Yes, partly" or "Maybe" cells are not global facts.
        if not boolean:
            continue
        name = plain(loc)
        refs = re.findall(r'\[\[([^]|]+)(?:\|[^]]+)?\]\]', loc)
        for mapping in templates(section, 'Map'):
            refs.extend(re.findall(r'\[\[([^]|]+)(?:\|[^]]+)?\]\]', fields(mapping).get('location', '')))
        if not name:
            continue
        note = cells[-1] if headers[-1] == 'notes' else ''
        monster_column = next((i for i, h in enumerate(headers) if h in ['monster', 'ideal monster']), None)
        monster = cell_text(cells[monster_column]) if monster_column is not None else ''
        yield dict(name=name, refs=refs, multi=(boolean[1] or boolean[2]).lower() == 'yes', rawNote=note, rawLocation=loc,
                   monsterRefs=re.findall(r'\[\[([^]|]+)(?:\|[^]]+)?\]\]', monster), monster=plain(monster))
