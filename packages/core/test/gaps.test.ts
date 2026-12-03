import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyze } from '../src/analyze.ts';
import { gapSummary } from '../src/gaps.ts';
import type { TraceGraph } from '../src/model/graph.ts';
import { indexTrace } from '../src/view/trace-index.ts';
import { FIXTURE_NAMES, fixtureSource, REPO_ROOT } from './helpers/fs-source.ts';

const ALL = new Set(['explicit', 'derived', 'inferred'] as const);

describe.each(FIXTURE_NAMES)('gaps in %s', (name) => {
  const expected = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/core/test/expected', `${name}.json`), 'utf8'));
  let g: TraceGraph;

  it('reports the missing files named by tasks, as in the inventory', async () => {
    g = await analyze(fixtureSource(name));
    for (const f of expected.features) {
      const got = g.gaps
        .filter((x) => x.kind === 'missing-file' && x.featureId === f.id)
        .map((x) => [x.nodeId!.split('/')[1], x.path]);
      expect(got, `feature ${f.id}`).toEqual(f.missingFiles);
    }
  });

  it('reports features missing spec.md or tasks.md', () => {
    const missing = g.gaps.filter((x) => x.kind === 'missing-artifact').map((x) => x.featureId).sort();
    const exp = expected.features.filter((f: { artifacts: Record<string, unknown> }) => !f.artifacts.spec || !f.artifacts.tasks).map((f: { id: string }) => f.id).sort();
    expect(missing).toEqual(exp);
  });

  it('lists exactly the requirements and files no link reaches', () => {
    const traced = new Set(g.links.filter((l) => l.kind === 'traces').map((l) => l.from));
    const reqs = g.nodes.filter((n) => n.kind === 'requirement').map((n) => n.id);
    expect(g.gaps.filter((x) => x.kind === 'unlinked-requirement').map((x) => x.nodeId).sort()).toEqual(reqs.filter((r) => !traced.has(r)).sort());
    const reached = new Set(g.links.filter((l) => l.kind === 'touches' || l.kind === 'traces').map((l) => l.to));
    const files = g.nodes.filter((n) => n.kind === 'file').map((n) => n.id);
    expect(g.gaps.filter((x) => x.kind === 'unlinked-file').map((x) => `file:${x.path}`).sort()).toEqual(files.filter((f) => !reached.has(f)).sort());
  });
});

describe('gapSummary', () => {
  it('paper-repo with explicit links only: the three performance-test files are unlinked', async () => {
    const g = await analyze(fixtureSource('paper-repo'));
    const s = gapSummary(indexTrace(g, { feature: null, provenance: new Set(['explicit']) }));
    expect(s.files.sort()).toEqual([
      'file:backend/test-performance.js',
      'file:backend/tests/performance/baseline.js',
      'file:backend/tests/performance/stress.js',
    ]);
    expect(s.missingFiles.map((x) => x.path)).toContain('backend/src/services/cache.js');
    expect(s.requirements.length).toBe(g.nodes.filter((n) => n.kind === 'requirement').length);
  });

  it('follows the feature filter', async () => {
    const g = await analyze(fixtureSource('relego'));
    const s = gapSummary(indexTrace(g, { feature: '002', provenance: ALL }));
    expect(s.missingFiles.every((x) => x.featureId === '002')).toBe(true);
    expect(s.missingFiles.map((x) => x.path)).toContain('src/Relego.Core/Models/Highlight.cs');
    expect(s.requirements.every((id) => id.startsWith('002/'))).toBe(true);
    const unfiltered = gapSummary(indexTrace(g, { feature: null, provenance: ALL }));
    expect(s.files).toEqual(unfiltered.files);
  });

  it('lists the lines not understood in the filtered features, and all of them with all features (015)', async () => {
    const { twoFeatures, ALL: all } = await import('./view/fixture-graph.ts');
    const g = twoFeatures();
    g.unparsed.push(
      { path: 'specs/001-x/spec.md', line: 12, text: '### User Story 1 - X', reason: 'duplicate id US1' },
      { path: 'specs/002-y/tasks.md', line: 4, text: '- [ ] no id', reason: 'checkbox without a task id' },
      { path: '.specify/memory/constitution.md', line: 9, text: '?', reason: 'principle without a numeral' },
      { path: 'specs/001-xy/spec.md', line: 1, text: '?', reason: 'other folder' },
    );
    expect(gapSummary(indexTrace(g, { feature: '001', provenance: all })).unparsed.map((u) => u.path)).toEqual(['specs/001-x/spec.md']);
    expect(gapSummary(indexTrace(g, { feature: null, provenance: all })).unparsed).toHaveLength(4);
  });
});
