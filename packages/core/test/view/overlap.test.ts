import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { featureOverlap } from '../../src/view/overlap.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { FIXTURE_NAMES, fixtureSource, REPO_ROOT } from '../helpers/fs-source.ts';
import { ALL, link, twoFeatures } from './fixture-graph.ts';

const EXPLICIT = new Set(['explicit'] as const);

function shared() {
  const g = twoFeatures();
  g.links.push(link('touches', '002/T001', 'file:src/main.ts'));
  return g;
}

describe('featureOverlap', () => {
  it('counts the files each feature reaches and the files each pair shares', () => {
    const v = featureOverlap(indexTrace(shared(), { feature: null, provenance: ALL }));
    expect(v.features.map((f) => [f.id, f.files])).toEqual([['001', 3], ['002', 2]]);
    expect(v.cells).toEqual([{ a: '001', b: '002', shared: ['file:src/main.ts'] }]);
    expect(v.hotspots).toEqual([{ file: 'file:src/main.ts', features: ['001', '002'] }]);
  });

  it('follows the provenance filter and ignores the feature filter', () => {
    const v = featureOverlap(indexTrace(shared(), { feature: '002', provenance: EXPLICIT }));
    expect(v.features.map((f) => [f.id, f.files])).toEqual([['001', 2], ['002', 2]]);
  });
});

describe.each(FIXTURE_NAMES)('SC-001: explicit overlap in %s matches the inventory', (name) => {
  it('per-feature counts, shared files and hotspots', async () => {
    const inv = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/core/test/expected', `${name}.json`), 'utf8'));
    const files = new Map<string, Set<string>>(
      inv.features.map((f: { id: string; explicitLinks: string[][] }) => [f.id, new Set(f.explicitLinks.map((l) => `file:${l[1]}`))]),
    );
    const ids = [...files.keys()];
    const expectedCells = ids.flatMap((a, i) =>
      ids.slice(i + 1).flatMap((b) => {
        const s = [...files.get(a)!].filter((f) => files.get(b)!.has(f)).sort();
        return s.length ? [{ a, b, shared: s }] : [];
      }),
    );
    const owners = new Map<string, string[]>();
    for (const [id, fs] of files) for (const f of fs) owners.set(f, [...(owners.get(f) ?? []), id]);
    const expectedHotspots = [...owners]
      .filter(([, fs]) => fs.length >= 2)
      .sort(([a, x], [b, y]) => y.length - x.length || (a < b ? -1 : 1))
      .map(([file, features]) => ({ file, features }));

    const v = featureOverlap(indexTrace(await analyze(fixtureSource(name)), { feature: null, provenance: EXPLICIT }));
    expect(v.features.map((f) => [f.id, f.files])).toEqual(ids.map((id) => [id, files.get(id)!.size]));
    expect(v.cells).toEqual(expectedCells);
    expect(v.hotspots).toEqual(expectedHotspots);
  });
});
