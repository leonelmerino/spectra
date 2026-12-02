import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { explicitLinks, resolveTaskPath } from '../../src/links/explicit.ts';
import type { TraceGraph, TraceNode } from '../../src/model/graph.ts';
import { FIXTURE_NAMES, fixtureSource, REPO_ROOT } from '../helpers/fs-source.ts';

const schema = JSON.parse(
  readFileSync(fileURLToPath(new URL('../../../../specs/001-traceability-matrix/contracts/graph.schema.json', import.meta.url)), 'utf8'),
);
const validate = new Ajv2020({ allErrors: true, strict: false }).compile(schema);

/** Explicit (row, file) pairs: a story through `implements` + `touches`, or "shared" for untagged tasks. */
function explicitPairs(g: TraceGraph, featureId: string): string[][] {
  const storyOf = new Map(g.links.filter((l) => l.kind === 'implements').map((l) => [l.from, l.to.split('/')[1]!]));
  const tasks = new Map(g.nodes.filter((n) => n.kind === 'task' && n.featureId === featureId).map((n) => [n.id, n]));
  const pairs = new Set<string>();
  for (const l of g.links) {
    const task = tasks.get(l.from);
    if (l.kind !== 'touches' || !task) continue;
    expect(l.provenance).toBe('explicit');
    const row = storyOf.get(l.from) ?? (task.attrs.storyRef ? null : 'shared');
    if (row) pairs.add(JSON.stringify([row, l.to.slice('file:'.length)]));
  }
  return [...pairs].map((p) => JSON.parse(p)).sort((a, b) => (a.join() < b.join() ? -1 : 1));
}

describe.each(FIXTURE_NAMES)('explicit links in %s', (name) => {
  const expected = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/core/test/expected', `${name}.json`), 'utf8'));

  it('match the inventory exactly (SC-002) and the graph satisfies the contract', async () => {
    const g = await analyze(fixtureSource(name));
    expect(validate(g), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
    for (const f of expected.features) {
      expect(explicitPairs(g, f.id), `feature ${f.id}`).toEqual(
        [...f.explicitLinks].sort((a: string[], b: string[]) => (a.join() < b.join() ? -1 : 1)),
      );
    }
  });
});

describe('resolveTaskPath', () => {
  const files = new Set(['src/Relego.Server/Program.cs', 'src/a/util.ts', 'src/b/util.ts', 'README.md']);

  it.each([
    ['src/Relego.Server/Program.cs', { kind: 'file', path: 'src/Relego.Server/Program.cs' }],
    ['./src/Relego.Server/Program.cs', { kind: 'file', path: 'src/Relego.Server/Program.cs' }],
    ['Program.cs', { kind: 'file', path: 'src/Relego.Server/Program.cs' }],
    ['Relego.Server/Program.cs', { kind: 'file', path: 'src/Relego.Server/Program.cs' }],
    ['src/Relego.Server/', { kind: 'folder' }],
    ['src/a', { kind: 'folder' }],
    ['util.ts', { kind: 'ambiguous' }],
    ['src/c/missing.ts', { kind: 'missing' }],
  ])('%s', (p, expected) => {
    expect(resolveTaskPath(p, files)).toEqual(expected);
  });
});

describe('explicitLinks', () => {
  const task = (id: string, storyRef: string | null, paths: string[]): TraceNode => ({
    id: `001/${id}`, kind: 'task', featureId: '001', label: id, text: `do ${paths.join(' ')}`,
    loc: { path: 'specs/001-x/tasks.md', line: 7 }, attrs: { storyRef, paths, done: true, parallel: false, phase: null },
  });
  const story: TraceNode = {
    id: '001/US1', kind: 'story', featureId: '001', label: 'Search', loc: { path: 'specs/001-x/spec.md', line: 3 }, attrs: {},
  };

  it('links tasks to their story and to the code files they name, with evidence', () => {
    const files = [{ path: 'src/search.ts', size: 1 }, { path: 'README.md', size: 1 }];
    const { links, missing } = explicitLinks(
      [story, task('T001', 'US1', ['src/search.ts', 'README.md', 'src/gone.ts']), task('T002', 'US9', [])],
      files,
    );
    expect(links.map((l) => [l.kind, l.from, l.to, l.provenance])).toEqual([
      ['implements', '001/T001', '001/US1', 'explicit'],
      ['touches', '001/T001', 'file:src/search.ts', 'explicit'],
    ]);
    expect(links[1]!.evidence).toEqual([{ path: 'specs/001-x/tasks.md', line: 7, excerpt: 'do src/search.ts README.md src/gone.ts' }]);
    expect(missing).toEqual([{ taskId: '001/T001', path: 'src/gone.ts', loc: { path: 'specs/001-x/tasks.md', line: 7 } }]);
  });
});
