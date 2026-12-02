#!/usr/bin/env python3
"""Independent inventory of Spec Kit features (research.md R8).

Deliberately written apart from the TypeScript parser so tests compare two
implementations. Output is reviewed by hand before it is committed.

usage: scripts/inventory.py <repo-root> <name>  > packages/core/test/expected/<name>.json
"""
import json
import os
import re
import sys

STORY = re.compile(r'^#{2,4}\s+User Story\s+(\d+)\s*[-—–:]\s*(.+?)\s*\((?:Priority:\s*)?(P\d+)\)\s*$')
REQ = re.compile(r'^\s*[-*]\s+(?:\*\*)?((?:FR|NFR)-\d+(?:-\d+)?[a-zA-Z]?)\b')
CRIT = re.compile(r'^\s*[-*]\s+(?:\*\*)?(SC-\d+(?:-\d+)?[a-zA-Z]?)\b')
SCEN = re.compile(r'^\s*\d+\.\s+.*\bgiven\b', re.I)
TASK = re.compile(r'^\s*- \[([ xX])\] (T\d+[a-zA-Z]?)\b(.*)$')
HEADING = re.compile(r'^(#{1,6})\s')
CODE_EXT = {'ts', 'tsx', 'mts', 'cts', 'js', 'jsx', 'mjs', 'cjs', 'svelte', 'vue', 'astro', 'go', 'py',
            'java', 'kt', 'kts', 'scala', 'swift', 'm', 'mm', 'rb', 'rs', 'dart', 'c', 'h', 'cc', 'cpp',
            'cxx', 'hpp', 'cs', 'fs', 'vb', 'php', 'ex', 'exs', 'erl', 'clj', 'lua', 'html', 'htm',
            'cshtml', 'razor', 'css', 'scss', 'sass', 'less', 'sql', 'sh', 'bash', 'zsh', 'ps1', 'psm1'}


def spec_inventory(path):
    stories, reqs, crits = [], [], []
    title = None
    current = None
    for n, line in enumerate(open(path, encoding='utf-8'), 1):
        line = line.rstrip('\n')
        if title is None and line.startswith('# '):
            title = re.sub(r'^#\s+(Feature Specification:\s*)?', '', line).strip()
        m = STORY.match(line)
        if m:
            if any(x['id'] == 'US' + m.group(1) for x in stories):
                current = None  # duplicate story id: first one wins
                continue
            current = {'id': 'US' + m.group(1), 'title': m.group(2).strip(), 'priority': m.group(3), 'line': n, 'scenarios': 0}
            stories.append(current)
            continue
        h = HEADING.match(line)
        if h and len(h.group(1)) <= 3:
            current = None
        if current is not None and SCEN.match(line):
            current['scenarios'] += 1
        m = REQ.match(line)
        if m:
            reqs.append(m.group(1))
        m = CRIT.match(line)
        if m:
            crits.append(m.group(1))
    return title, stories, reqs, crits


def tasks_inventory(path):
    tasks = []
    for line in open(path, encoding='utf-8'):
        m = TASK.match(line)
        if m and all(t['id'] != m.group(2) for t in tasks):  # duplicate task id: first one wins
            story = re.search(r'\[(US\d+)\]', m.group(3))
            tasks.append({'id': m.group(2), 'done': m.group(1) != ' ',
                          'parallel': '[P]' in m.group(3), 'story': story.group(1) if story else None})
    return tasks


def has_code(root):
    for d, dirs, files in os.walk(root):
        rel = os.path.relpath(d, root)
        parts = [] if rel == '.' else rel.split(os.sep)
        dirs[:] = [x for x in dirs if not x.startswith('.') and x != 'node_modules']
        if parts and parts[0] == 'specs':
            continue
        for f in files:
            if f.rsplit('.', 1)[-1].lower() in CODE_EXT:
                return True
    return False


def main(root, name):
    specs = os.path.join(root, 'specs')
    features = []
    checks = []
    dirs = sorted(d for d in os.listdir(specs) if re.match(r'^\d+-', d)) if os.path.isdir(specs) else []
    for d in dirs:
        fid = re.match(r'^(\d+)-', d).group(1)
        spec = os.path.join(specs, d, 'spec.md')
        tasks = os.path.join(specs, d, 'tasks.md')
        title, stories, reqs, crits = spec_inventory(spec) if os.path.exists(spec) else (None, [], [], [])
        tl = tasks_inventory(tasks) if os.path.exists(tasks) else []
        scen = sum(s['scenarios'] for s in stories)
        tagged = sum(1 for t in tl if t['story'])
        features.append({
            'id': fid, 'dir': f'specs/{d}', 'title': title or d,
            'artifacts': {'spec': f'specs/{d}/spec.md' if os.path.exists(spec) else None,
                          'tasks': f'specs/{d}/tasks.md' if os.path.exists(tasks) else None},
            'counts': {'stories': len(stories), 'scenarios': scen, 'requirements': len(set(reqs)),
                       'criteria': len(set(crits)), 'tasks': len(tl), 'taggedTasks': tagged},
            'stories': [{k: s[k] for k in ('id', 'priority', 'line', 'scenarios')} for s in stories],
            'requirementIds': sorted(set(reqs)),
            'criterionIds': sorted(set(crits)),
        })
        checks += [
            {'id': 'R2', 'featureId': fid, 'met': len(stories) > 0},
            {'id': 'R3', 'featureId': fid, 'met': bool(reqs) and bool(crits) and scen > 0},
            {'id': 'R4', 'featureId': fid, 'met': len(tl) > 0 and tagged > 0},
        ]
    checks = [{'id': 'R1', 'met': len(features) > 0}] + checks + [{'id': 'R5', 'met': has_code(root)}]
    json.dump({'fixture': name, 'generatedBy': 'scripts/inventory.py, reviewed by hand',
               'features': features, 'checks': checks}, sys.stdout, indent=2, ensure_ascii=False)
    sys.stdout.write('\n')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
