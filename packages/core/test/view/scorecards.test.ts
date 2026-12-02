import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { featureScorecards, orderScorecards } from '../../src/view/scorecards.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { FIXTURE_NAMES, fixtureSource, REPO_ROOT } from '../helpers/fs-source.ts';
import { ALL, node, twoFeatures } from './fixture-graph.ts';

describe('featureScorecards', () => {
  it('scores every feature from the graph, whatever the feature filter', () => {
    const g = twoFeatures();
    const cards = featureScorecards(indexTrace(g, { feature: '002', provenance: ALL }));
    expect(cards.map((c) => c.id)).toEqual(['001', '002']);
    expect(cards[0]).toMatchObject({
      title: 'First',
      counts: { stories: 2, requirements: 2, criteria: 1, tasks: 2 },
      requirements: { explicit: 0, derived: 0, inferred: 2, none: 0 },
      coverage: 1,
      stories: { total: 2, withCode: 1 },
      tasks: { total: 2, done: 1 },
      files: { explicit: 2, derived: 0, inferred: 1 },
      checks: [],
      constitutionCheck: null,
      issues: { absentPaths: 0, stalePrinciples: 0, unparsed: 0, missingArtifacts: 0 },
      issueCount: 0,
    });
    expect(cards[1]).toMatchObject({ counts: { requirements: 0 }, coverage: null, stories: { total: 1, withCode: 1 }, tasks: { total: 1, done: 0 } });
  });

  it('follows the provenance filter', () => {
    const cards = featureScorecards(indexTrace(twoFeatures(), { feature: null, provenance: new Set(['explicit'] as const) }));
    expect(cards[0]).toMatchObject({ requirements: { inferred: 0, none: 2 }, coverage: 0, files: { explicit: 2, inferred: 0 } });
  });

  it('counts issues and unmet checks', () => {
    const g = twoFeatures();
    g.nodes.push(node('principle:simplicity', 'principle', {}, 'I. Simplicity'));
    g.gaps.push(
      { kind: 'missing-file', featureId: '001', nodeId: '001/T002', path: 'src/gone.ts', message: 'x' },
      { kind: 'missing-file', featureId: '001', nodeId: '001/T001', path: 'src/old.ts', message: 'x' },
      { kind: 'stale-principle', featureId: '002', loc: { path: 'specs/002-y/plan.md', line: 3 }, message: 'II. Old is not in the constitution' },
      { kind: 'missing-artifact', featureId: '002', message: 'no tasks.md' },
      { kind: 'feature-without-check', featureId: '002', message: 'no Constitution Check' },
    );
    g.unparsed.push({ path: 'specs/001-x/spec.md', line: 4, text: '?', reason: 'x' }, { path: 'specs/001-xy/spec.md', line: 1, text: '?', reason: 'x' });
    g.checks.push({ id: 'R3', featureId: '002', met: false, detail: 'no requirements' }, { id: 'R2', featureId: '002', met: true, detail: '1 story' });
    const [a, b] = featureScorecards(indexTrace(g, { feature: null, provenance: ALL }));
    expect(a).toMatchObject({ constitutionCheck: true, issues: { absentPaths: 2, unparsed: 1 }, issueCount: 3 });
    expect(b).toMatchObject({
      constitutionCheck: false,
      checks: [{ id: 'R2', met: true, detail: '1 story' }, { id: 'R3', met: false, detail: 'no requirements' }],
      issues: { stalePrinciples: 1, missingArtifacts: 1 },
      issueCount: 4, // stale, missing artifact, R3, no Constitution Check
    });
  });

  it('orders by build order, least covered first, or most issues first; ties keep build order', () => {
    const card = (id: string, coverage: number | null, issueCount: number) => ({ id, coverage, issueCount }) as never;
    const cards = [card('001', 0.5, 1), card('002', null, 4), card('003', 0.2, 1), card('004', 0.5, 0)];
    expect(orderScorecards(cards, 'build').map((c: { id: string }) => c.id)).toEqual(['001', '002', '003', '004']);
    expect(orderScorecards(cards, 'coverage').map((c: { id: string }) => c.id)).toEqual(['003', '001', '004', '002']);
    expect(orderScorecards(cards, 'issues').map((c: { id: string }) => c.id)).toEqual(['002', '001', '003', '004']);
  });
});

describe.each(FIXTURE_NAMES)('SC-001: scorecards of %s match the inventory', (name) => {
  it('counts, absent paths and stories with explicit code', async () => {
    const inv = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/core/test/expected', `${name}.json`), 'utf8'));
    const g = await analyze(fixtureSource(name));
    const cards = featureScorecards(indexTrace(g, { feature: null, provenance: new Set(['explicit'] as const) }));
    expect(cards.map((c) => c.id)).toEqual(inv.features.map((f: { id: string }) => f.id));
    for (const f of inv.features as { id: string; counts: Record<string, number>; missingFiles: unknown[]; explicitLinks: string[][] }[]) {
      const c = cards.find((x) => x.id === f.id)!;
      expect(c.counts, f.id).toEqual({ stories: f.counts.stories, requirements: f.counts.requirements, criteria: f.counts.criteria, tasks: f.counts.tasks });
      expect(c.issues.absentPaths, f.id).toBe(f.missingFiles.length);
      expect(c.stories.withCode, f.id).toBe(new Set(f.explicitLinks.map((l) => l[0]).filter((s) => s !== 'shared')).size);
    }
  });
});
