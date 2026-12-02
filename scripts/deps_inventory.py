#!/usr/bin/env python3
"""Dependency inventory for SC-007 (research.md R11), written apart from the TypeScript extractors.

- paper-repo: every JS relative import, resolved to a file.
- product-api: every Go import of a package of the module, to the files declaring the used identifiers.
- relego: a fixed sample of 20 C# files. Here the reference is stricter than the extractor:
  comments and string literals are removed before looking for used types.

usage: scripts/deps_inventory.py > packages/core/test/expected/deps.json   (output is reviewed by hand)
"""
import json
import os
import re
import sys

ROOT = os.path.join(os.path.dirname(__file__), '..', 'fixtures', 'repos')


def files(repo, exts):
    out = {}
    base = os.path.join(ROOT, repo)
    for d, ds, fs in os.walk(base):
        ds[:] = [x for x in ds if not x.startswith('.') and x not in ('node_modules', 'bin', 'obj', 'dist')]
        for f in fs:
            if f.rsplit('.', 1)[-1] in exts:
                p = os.path.relpath(os.path.join(d, f), base).replace(os.sep, '/')
                out[p] = open(os.path.join(d, f), encoding='utf-8', errors='replace').read().lstrip('﻿')
    return out


def norm(path):
    parts = []
    for seg in path.split('/'):
        if seg in ('', '.'):
            continue
        if seg == '..':
            if parts:
                parts.pop()
        else:
            parts.append(seg)
    return '/'.join(parts)


JS_EXT = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs', '.svelte', '.vue']


def js_inventory():
    fs = files('paper-repo', {'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'svelte', 'vue', 'html', 'css'})
    code = {p for p in fs}
    edges = set()
    for p, text in fs.items():
        if p.rsplit('.', 1)[-1] not in ('js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'svelte', 'vue'):
            continue
        for spec in re.findall(r"""(?:\bfrom|\bimport|\brequire\(|\bimport\()\s*['"](\.{1,2}/[^'"]+)['"]""", text):
            base = norm(os.path.dirname(p) + '/' + spec)
            cands = [base] + [base + e for e in JS_EXT] + [base + '/index' + e for e in JS_EXT]
            m = re.match(r'(.*)\.(m|c)?js$', base)
            if m:
                cands += [m.group(1) + e for e in ('.ts', '.tsx', '.mts', '.cts')]
            hit = next((c for c in cands if c in code), None)
            if hit:
                edges.add((p, hit))
    return sorted(edges)


def go_inventory():
    fs = files('product-api', {'go'})
    module = re.search(r'^module\s+(\S+)', open(os.path.join(ROOT, 'product-api', 'go.mod')).read(), re.M).group(1)
    declared = {}
    for p, text in fs.items():
        names = set(re.findall(r'^func\s+(?:\([^)]*\)\s*)?([A-Z]\w*)', text, re.M))
        names |= set(re.findall(r'^(?:type|var|const)\s+([A-Z]\w*)', text, re.M))
        for block in re.findall(r'^(?:var|const|type)\s*\((.*?)^\)', text, re.M | re.S):
            names |= set(re.findall(r'^\s+([A-Z]\w*)', block, re.M))
        declared[p] = names
    edges = set()
    for p, text in fs.items():
        imports = re.findall(r'^\s*import\s+(?:(\w+)\s+)?"([^"]+)"', text, re.M)
        for block in re.findall(r'^import\s*\((.*?)^\)', text, re.M | re.S):
            imports += re.findall(r'^\s*(?:(\w+)\s+)?"([^"]+)"', block, re.M)
        for alias, path in imports:
            if not path.startswith(module + '/'):
                continue
            pkg_dir = path[len(module) + 1:]
            name = alias or pkg_dir.rsplit('/', 1)[-1]
            members = [f for f in fs if os.path.dirname(f) == pkg_dir and not f.endswith('_test.go')]
            used = set(re.findall(r'\b' + re.escape(name) + r'\.([A-Z]\w*)', text))
            hits = [f for f in members if used & declared[f]]
            for f in (hits or members):
                if f != p:
                    edges.add((p, f))
    return sorted(edges)


def strip_cs(text):
    text = re.sub(r'/\*.*?\*/', ' ', text, flags=re.S)
    text = re.sub(r'//[^\n]*', ' ', text)
    text = re.sub(r'@?\$?"(?:[^"\\\n]|\\.)*"', '""', text)
    return text


CS_SAMPLE_DIRS = ['src/Relego.Server/Endpoints', 'src/Relego.Cli/Commands']


def top_level_types(text):
    """Types declared at namespace level (brace depth 0 for file-scoped namespaces, 1 for block ones)."""
    body = strip_cs(text)
    block_ns = re.search(r'^\s*namespace\s+[\w.]+\s*(\{|$)', body, re.M) and not re.search(r'^\s*namespace\s+[\w.]+\s*;', body, re.M)
    level = 1 if block_ns else 0
    out, depth = set(), 0
    for m in re.finditer(r'[{}]|\b(?:class|record|interface|enum|struct)\s+([A-Z]\w*)', body):
        tok = m.group(0)
        if tok == '{':
            depth += 1
        elif tok == '}':
            depth -= 1
        elif depth == level:
            out.add(m.group(1))
    return out


def cs_inventory():
    fs = files('relego', {'cs'})
    types = {}
    ns_of = {}
    own = {}
    for p, text in fs.items():
        m = re.search(r'^\s*namespace\s+([\w.]+)', text, re.M)
        ns_of[p] = m.group(1) if m else ''
        own[p] = set(re.findall(r'\b(?:class|record|interface|enum|struct)\s+([A-Z]\w*)', strip_cs(text)))
        for t in top_level_types(text):
            types.setdefault(t, set()).add((ns_of[p], p))
    sample = []
    for d in CS_SAMPLE_DIRS:
        sample += sorted(p for p in fs if p.startswith(d + '/'))
    sample = sample[:20]
    edges = set()
    for p in sample:
        text = fs[p]
        ns = ns_of[p]
        cands = {ns} | {'.'.join(ns.split('.')[:i]) for i in range(1, ns.count('.') + 1)}
        cands |= set(re.findall(r'^\s*(?:global\s+)?using\s+(?:static\s+)?([\w.]+)\s*;', text, re.M))
        body = strip_cs(re.sub(r'^\s*(?:global\s+)?using\s+[^;]*;', ' ', text, flags=re.M))
        words = set(re.findall(r'\b[A-Z]\w*\b', body))
        for t in (words & types.keys()) - own[p]:
            for tns, tp in types[t]:
                if tns in cands and tp != p:
                    edges.add((p, tp))
    return sample, sorted(edges)


if __name__ == '__main__':
    sample, cs_edges = cs_inventory()
    json.dump({
        'generatedBy': 'scripts/deps_inventory.py, reviewed by hand',
        'paper-repo': [list(e) for e in js_inventory()],
        'product-api': [list(e) for e in go_inventory()],
        'relego-cs-sample': {'files': sample, 'edges': [list(e) for e in cs_edges]},
    }, sys.stdout, indent=1)
    sys.stdout.write('\n')
