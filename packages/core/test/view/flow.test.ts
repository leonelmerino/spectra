import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { specFlow } from '../../src/view/flow.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { FIXTURE_NAMES, fixtureSource, REPO_ROOT } from '../helpers/fs-source.ts';
import { ALL, link, node, twoFeatures } from './fixture-graph.ts';

function graph() {
  const g = twoFeatures();
  g.nodes.push(node('principle:simplicity', 'principle', {}, 'I. Simplicity'));
  g.links.push({ ...link('complies', 'feature:001', 'principle:simplicity'), status: 'pass' });
  return g;
}
const value = (f: ReturnType<typeof specFlow>, s: string, t: string) => f.links.find((l) => l.source === s && l.target === t)?.value;

describe('specFlow', () => {
  it('flows from principles to features, story groups and folders, in distinct files', () => {
    const f = specFlow(indexTrace(graph(), { feature: null, provenance: ALL }), 2);
    expect(f.nodes.map((n) => [n.column, n.id])).toEqual([
      [0, 'principle:simplicity'],
      [1, 'feature:001'], [1, 'feature:002'],
      [2, 'group:001/US1'], [2, 'group:001/other'], [2, 'group:002/US1'],
      [3, 'folder:'], [3, 'folder:src'], [3, 'folder:src/api'],
    ]);
    expect(f.nodes.find((n) => n.id === 'group:001/US1')).toMatchObject({ kind: 'group', label: 'US1 Search', ref: '001/US1' });
    expect(f.nodes.find((n) => n.id === 'group:001/other')).toMatchObject({ label: 'Other items', ref: null });
    expect(f.nodes.find((n) => n.id === 'folder:')).toMatchObject({ label: '(root)', ref: '' });
    expect(value(f, 'principle:simplicity', 'feature:001')).toBe(3);
    expect(value(f, 'feature:001', 'group:001/US1')).toBe(2); // search.ts, add.ts (US1 and FR-001)
    expect(value(f, 'feature:001', 'group:001/other')).toBe(2); // add.ts (FR-002), main.ts (T002)
    expect(value(f, 'group:001/US1', 'folder:src/api')).toBe(2);
    expect(value(f, 'group:001/other', 'folder:src/api')).toBe(1);
    expect(value(f, 'group:001/other', 'folder:src')).toBe(1);
    expect(value(f, 'group:002/US1', 'folder:')).toBe(1);
    expect(f.nodes.some((n) => n.id === 'group:001/US2')).toBe(false); // no code
  });

  it('regroups folders by depth and follows the filters', () => {
    const shallow = specFlow(indexTrace(graph(), { feature: null, provenance: ALL }), 1);
    expect(shallow.nodes.filter((n) => n.column === 3).map((n) => n.id)).toEqual(['folder:', 'folder:src']);
    const f = specFlow(indexTrace(graph(), { feature: '001', provenance: new Set(['explicit'] as const) }), 2);
    expect(f.nodes.filter((n) => n.column === 1).map((n) => n.id)).toEqual(['feature:001']);
    expect(value(f, 'feature:001', 'group:001/US1')).toBe(1);
    expect(value(f, 'group:001/other', 'folder:src')).toBe(1);
  });
});

describe.each(FIXTURE_NAMES)('SC-001: story flows of %s match the inventory (explicit links, depth 2)', (name) => {
  it('files per story and folder', async () => {
    const inv = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/core/test/expected', `${name}.json`), 'utf8'));
    const f = specFlow(indexTrace(await analyze(fixtureSource(name)), { feature: null, provenance: new Set(['explicit'] as const) }), 2);
    const folderOf = (p: string) => p.split('/').slice(0, -1).slice(0, 2).join('/');
    const expected = new Map<string, number>();
    for (const feat of inv.features as { id: string; explicitLinks: string[][] }[]) {
      const byGroup = new Map<string, Set<string>>();
      for (const [story, path] of feat.explicitLinks) {
        const group = story === 'shared' ? `group:${feat.id}/other` : `group:${feat.id}/${story}`;
        byGroup.set(group, (byGroup.get(group) ?? new Set()).add(path!));
      }
      for (const [group, paths] of byGroup) for (const p of paths) expected.set(`${group}>folder:${folderOf(p)}`, (expected.get(`${group}>folder:${folderOf(p)}`) ?? 0) + 1);
    }
    const actual = new Map(f.links.filter((l) => l.source.startsWith('group:')).map((l) => [`${l.source}>${l.target}`, l.value]));
    expect(actual).toEqual(expected);
  });
});
