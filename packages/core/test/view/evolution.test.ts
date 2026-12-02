import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { specEvolution } from '../../src/view/evolution.ts';
import { FIXTURE_NAMES, fixtureSource, REPO_ROOT } from '../helpers/fs-source.ts';
import { link, twoFeatures } from './fixture-graph.ts';

describe('specEvolution', () => {
  it('splits each feature into introduced, modified and absent, with arcs from the introducing feature', () => {
    const g = twoFeatures();
    g.links.push(link('touches', '002/T001', 'file:src/main.ts'));
    g.gaps.push({ kind: 'missing-file', featureId: '001', nodeId: '001/T002', path: 'src/gone.ts', message: 'x' });
    const v = specEvolution(g);
    expect(v.features.map((f) => f.id)).toEqual(['001', '002']);
    expect(v.features[0]).toMatchObject({
      tasks: { done: 1, total: 2 },
      introduced: [
        { file: 'file:src/api/search.ts', laterBy: [] },
        { file: 'file:src/main.ts', laterBy: ['002'] },
      ],
      modified: [],
      absent: [{ path: 'src/gone.ts', taskId: '001/T002' }],
    });
    expect(v.features[1]).toMatchObject({
      tasks: { done: 0, total: 1 },
      introduced: [{ file: 'file:README.sh', laterBy: [] }],
      modified: [{ file: 'file:src/main.ts', from: '001' }],
      absent: [],
    });
    expect(v.arcs).toEqual([{ from: '001', to: '002', files: ['file:src/main.ts'] }]);
  });

  it('ignores inferred links: only what tasks name counts', () => {
    const v = specEvolution(twoFeatures());
    expect(v.features[0]!.introduced.map((x) => x.file)).not.toContain('file:src/api/add.ts');
  });
});

describe.each(FIXTURE_NAMES)('SC-001: evolution of %s matches the inventory', (name) => {
  it('introduced, modified, absent and arcs', async () => {
    const inv = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/core/test/expected', `${name}.json`), 'utf8'));
    const origin = new Map<string, string>();
    const expected = inv.features.map((f: { id: string; explicitLinks: string[][]; missingFiles: string[][] }) => {
      const files = [...new Set(f.explicitLinks.map((l) => `file:${l[1]}`))].sort();
      const introduced: string[] = [];
      const modified: { file: string; from: string }[] = [];
      for (const file of files) {
        if (origin.has(file)) modified.push({ file, from: origin.get(file)! });
        else {
          origin.set(file, f.id);
          introduced.push(file);
        }
      }
      return { id: f.id, introduced, modified, absent: f.missingFiles.map(([t, p]) => ({ path: p, taskId: `${f.id}/${t}` })) };
    });
    const arcs = new Map<string, string[]>();
    for (const f of expected) for (const m of f.modified) arcs.set(`${m.from}>${f.id}`, [...(arcs.get(`${m.from}>${f.id}`) ?? []), m.file]);

    const v = specEvolution(await analyze(fixtureSource(name)));
    expect(v.features.map((f) => ({ id: f.id, introduced: f.introduced.map((x) => x.file), modified: f.modified, absent: f.absent }))).toEqual(expected);
    expect(v.arcs).toEqual([...arcs].map(([k, files]) => ({ from: k.split('>')[0]!, to: k.split('>')[1]!, files })).sort((a, b) => (a.from + a.to < b.from + b.to ? -1 : 1)));
  });
});
