import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { jsDependencies, jsImports, resolveJsImport } from '../../src/deps/js.ts';
import { fixtureSource } from '../helpers/fs-source.ts';

describe('jsImports', () => {
  it('reads relative specifiers from import, export, require and dynamic import, with lines', () => {
    const src = [
      "import express from 'express';",
      "import config from './config.js';",
      "import type { Paper } from '../models/paper';",
      'import {',
      '  a,',
      "} from './multi';",
      "import './styles.css';",
      "export { x } from './re-export';",
      "const s = require('../services/storage.js');",
      "const lazy = await import('./lazy');",
    ].join('\n');
    expect(jsImports(src)).toEqual([
      { specifier: './config.js', line: 2 },
      { specifier: '../models/paper', line: 3 },
      { specifier: './multi', line: 6 },
      { specifier: './styles.css', line: 7 },
      { specifier: './re-export', line: 8 },
      { specifier: '../services/storage.js', line: 9 },
      { specifier: './lazy', line: 10 },
    ]);
  });
});

describe('resolveJsImport', () => {
  const paths = new Set(['src/x.ts', 'src/lib/util.ts', 'src/comp/index.tsx', 'src/style.css', 'src/a.js', 'src/b.svelte']);
  it.each([
    ['./x', 'src/x.ts'],
    ['./lib/util.js', 'src/lib/util.ts'],
    ['./comp', 'src/comp/index.tsx'],
    ['./style.css', 'src/style.css'],
    ['./a.js', 'src/a.js'],
    ['./b.svelte', 'src/b.svelte'],
    ['../src/x', 'src/x.ts'],
    ['./missing', null],
  ])('%s from src/main.ts → %s', (spec, expected) => {
    expect(resolveJsImport('src/main.ts', spec, paths)).toBe(expected);
  });
});

describe('jsDependencies', () => {
  it('links each file to the files it imports, once per target, with the import line as evidence', () => {
    const code = [
      { path: 'src/main.ts', content: "import { a } from './x';\nimport { b } from './x.js';\nimport 'node:fs';" },
      { path: 'src/x.ts', content: 'export const a = 1;' },
    ];
    const links = jsDependencies(code, new Set(code.map((c) => c.path)));
    expect(links).toEqual([
      {
        id: 'imports:file:src/main.ts->file:src/x.ts', kind: 'imports', from: 'file:src/main.ts', to: 'file:src/x.ts',
        provenance: 'derived', matched: ['./x', './x.js'],
        evidence: [{ path: 'src/main.ts', line: 1, excerpt: "import { a } from './x';" }],
      },
    ]);
  });

  it('finds paper-repo backend imports', async () => {
    const g = await analyze(fixtureSource('paper-repo'));
    const deps = g.links.filter((l) => l.kind === 'imports').map((l) => `${l.from} -> ${l.to}`);
    expect(deps).toContain('file:backend/src/server.js -> file:backend/src/config.js');
  });
});
