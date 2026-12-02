#!/usr/bin/env python3
"""Compliance inventory for SC-009 (research.md R14), written apart from the TypeScript parser.

usage: scripts/constitution_inventory.py > packages/core/test/expected/constitution.json  (reviewed by hand)
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOTS = {
    'relego': os.path.join(HERE, '..', 'fixtures', 'repos', 'relego'),
    'paper-repo': os.path.join(HERE, '..', 'fixtures', 'repos', 'paper-repo'),
    'product-api': os.path.join(HERE, '..', 'fixtures', 'repos', 'product-api'),
    'spectra': os.path.join(HERE, '..'),
}
STOP = {'the', 'and', 'with', 'over', 'for', 'its', 'are', 'not', 'all', 'any', 'per'}
NUMERAL = re.compile(r'^\s*([IVXLC]+)\.\s*(.*)$')


def slug(name):
    return re.sub(r'-+', '-', re.sub(r'[^a-z0-9]+', '-', name.lower())).strip('-')


def name_words(text):
    text = re.sub(r'\*\*|__|`', '', text).strip()
    m = NUMERAL.match(text)
    if m:
        text = m.group(2)
    return {w for w in re.findall(r'[a-z]+', text.lower()) if len(w) >= 3 and w not in STOP}


def principles(root):
    path = os.path.join(root, '.specify', 'memory', 'constitution.md')
    if not os.path.exists(path):
        return []
    out, inside = [], False
    for line in open(path, encoding='utf-8'):
        if line.startswith('## '):
            inside = 'principles' in line.lower()
            continue
        m = re.match(r'^###\s+([IVXLC]+)\.\s+(.+?)\s*(\(NON-NEGOTIABLE\))?\s*$', line)
        if inside and m:
            out.append({'numeral': m.group(1), 'name': m.group(2).strip(), 'slug': slug(m.group(2).strip())})
    return out


def status(cell):
    c = cell.lower()
    if 'fail' in c:
        return 'fail'
    if 'deviation' in c:
        return 'deviation'
    if 'deferred' in c:
        return 'deferred'
    if 'simplified' in c:
        return 'simplified'
    if 'pass' in c and 'note' in c:
        return 'pass-with-note'
    if 'pass' in c or '✅' in cell:
        return 'pass'
    return 'other'


def check(plan_path, prins):
    lines = open(plan_path, encoding='utf-8').read().split('\n')
    start = next((i for i, l in enumerate(lines) if l.startswith('#') and 'constitution check' in l.lower()), None)
    if start is None:
        return None
    rows = []
    i = start + 1
    while i < len(lines) and not lines[i].startswith('|'):
        if lines[i].startswith('#'):
            return None
        i += 1
    while i < len(lines) and lines[i].startswith('|'):
        rows.append([c.strip() for c in lines[i].strip().strip('|').split('|')])
        i += 1
    if len(rows) < 2:
        return None
    header, body = rows[0], rows[2:]
    scol = next((k for k, h in enumerate(header) if 'status' in h.lower()), len(header) - 1)
    links, stale = [], []
    for r in body:
        label = re.sub(r'\*\*|__|`', '', r[0]).strip()
        words = name_words(label)
        best, score = None, 0.0
        for p in prins:
            pw = name_words(p['name'])
            if not words or not pw:
                continue
            s = len(words & pw) / min(len(words), len(pw))
            num = NUMERAL.match(label)
            tie = num and num.group(1) == p['numeral']
            if s > score or (s == score and s > 0 and tie):
                best, score = p, s
        if best and score >= 0.5:
            if best['slug'] not in [l[0] for l in links]:
                links.append([best['slug'], status(r[scol] if scol < len(r) else '')])
        elif NUMERAL.match(label):
            stale.append(label)
    return {'links': links, 'stale': stale}


def inventory(root):
    prins = principles(root)
    feats = {}
    specs = os.path.join(root, 'specs')
    for d in sorted(os.listdir(specs)):
        m = re.match(r'^(\d+)-', d)
        if not m:
            continue
        plan = os.path.join(specs, d, 'plan.md')
        c = check(plan, prins) if os.path.exists(plan) else None
        feats[m.group(1)] = {'check': c is not None, **(c or {'links': [], 'stale': []})}
    return {'principles': [p['slug'] for p in prins], 'features': feats}


if __name__ == '__main__':
    json.dump({'generatedBy': 'scripts/constitution_inventory.py, reviewed by hand',
               **{name: inventory(root) for name, root in ROOTS.items()}}, sys.stdout, indent=1, ensure_ascii=False)
    sys.stdout.write('\n')
