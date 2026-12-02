import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { SCHEMA_VERSION, type TraceGraph } from '../../src/model/graph.ts';
import { dependencyView, type DependencyView } from '../../src/view/dependencies.ts';
import { fixtureSource } from '../helpers/fs-source.ts';
import { link, node } from './fixture-graph.ts';

function graphOf(files: string[], deps: [string, string][]): TraceGraph {
  return {
    schemaVersion: SCHEMA_VERSION,
    source: { kind: 'fs', label: 't' },
    features: [],
    nodes: files.map((f) => node(`file:${f}`, 'file', { lines: 10 })),
    links: deps.map(([a, b]) => link('imports', `file:${a}`, `file:${b}`, 'derived')),
    gaps: [], unparsed: [], checks: [], warnings: [],
  };
}

const levels = (v: DependencyView) => Object.fromEntries(v.nodes.map((n) => [n.id, n.level]));
const edges = (v: DependencyView) => v.edges.map((e) => [e.from, e.to, e.count, e.cycle]).sort();

describe('dependencyView', () => {
  const files = ['a/api/h1.ts', 'a/api/h2.ts', 'a/data/repo.ts', 'a/models/m.ts', 'a/util.ts', 'b/lib/x.ts'];
  const g = graphOf(files, [
    ['a/api/h1.ts', 'a/data/repo.ts'],
    ['a/api/h2.ts', 'a/data/repo.ts'],
    ['a/api/h1.ts', 'a/models/m.ts'],
    ['a/data/repo.ts', 'a/models/m.ts'],
    ['a/data/repo.ts', 'a/util.ts'],
    ['a/util.ts', 'b/lib/x.ts'],
  ]);

  it('shows the focus children and one node per outside folder, with aggregated edges', () => {
    const v = dependencyView(g, 'a');
    expect(v.nodes.map((n) => [n.id, n.kind, n.name]).sort()).toEqual([
      ['dir:a/api', 'folder', 'api'],
      ['dir:a/data', 'folder', 'data'],
      ['dir:a/models', 'folder', 'models'],
      ['file:a/util.ts', 'file', 'util.ts'],
      ['out:b', 'outside', 'b'],
    ]);
    expect(edges(v)).toEqual([
      ['dir:a/api', 'dir:a/data', 2, false],
      ['dir:a/api', 'dir:a/models', 1, false],
      ['dir:a/data', 'dir:a/models', 1, false],
      ['dir:a/data', 'file:a/util.ts', 1, false],
      ['file:a/util.ts', 'out:b', 1, false],
    ]);
    expect(v.edges.find((e) => e.from === 'dir:a/api' && e.to === 'dir:a/data')!.linkIds).toHaveLength(2);
  });

  it('lays out by levels: what uses others above what it uses', () => {
    const v = dependencyView(g, 'a');
    expect(levels(v)).toEqual({ 'out:b': 0, 'dir:a/models': 0, 'file:a/util.ts': 1, 'dir:a/data': 2, 'dir:a/api': 3 });
    expect(v.levels).toBe(4);
    for (let l = 0; l < v.levels; l++) {
      const orders = v.nodes.filter((n) => n.level === l).map((n) => n.order).sort();
      expect(orders).toEqual(orders.map((_, i) => i));
    }
  });

  it('names outside folders at the level where they meet the focus, both ways', () => {
    const v = dependencyView(g, 'a/data');
    expect(v.nodes.map((n) => n.id).sort()).toEqual(['file:a/data/repo.ts', 'out:a/api', 'out:a/models', 'out:a/util.ts']);
    expect(edges(v)).toContainEqual(['out:a/api', 'file:a/data/repo.ts', 2, false]);
  });

  it('keeps a cycle on one level and marks its edges', () => {
    const v = dependencyView(graphOf(['x/a.ts', 'x/c.ts', 'y/b.ts'], [['x/a.ts', 'y/b.ts'], ['y/b.ts', 'x/c.ts']]), '');
    expect(levels(v)).toEqual({ 'dir:x': 0, 'dir:y': 0 });
    expect(edges(v)).toEqual([['dir:x', 'dir:y', 1, true], ['dir:y', 'dir:x', 1, true]]);
    expect(v.nodes.every((n) => n.cycle)).toBe(true);
  });

  it('groups the least connected nodes beyond the cap into "other"', () => {
    const many = Array.from({ length: 70 }, (_, i) => `f/n${String(i).padStart(2, '0')}.ts`);
    const v = dependencyView(graphOf(many, [['f/n00.ts', 'f/n01.ts']]), 'f', { maxNodes: 60 });
    expect(v.nodes).toHaveLength(60);
    expect(v.nodes.find((n) => n.id === 'other')).toMatchObject({ kind: 'other', members: 11 });
    expect(v.nodes.some((n) => n.id === 'file:f/n00.ts')).toBe(true);
  });
});

describe('dependencyView on relego', () => {
  it('puts Endpoints above Data, and Data above Models, inside Relego.Server', async () => {
    const v = dependencyView(await analyze(fixtureSource('relego')), 'src/Relego.Server');
    const lv = levels(v);
    expect(lv['dir:src/Relego.Server/Endpoints']!).toBeGreaterThan(lv['dir:src/Relego.Server/Data']!);
    expect(lv['dir:src/Relego.Server/Data']!).toBeGreaterThan(lv['dir:src/Relego.Server/Models']!);
    expect(v.edges.some((e) => e.from === 'dir:src/Relego.Server/Endpoints' && e.to === 'dir:src/Relego.Server/Data')).toBe(true);
  });
});
