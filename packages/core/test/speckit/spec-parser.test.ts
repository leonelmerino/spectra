import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { parseSpec } from '../../src/speckit/spec-parser.ts';
import type { TraceGraph } from '../../src/model/graph.ts';
import { FIXTURE_NAMES, fixtureSource, REPO_ROOT, type FixtureName } from '../helpers/fs-source.ts';

interface InventoryFeature {
  id: string;
  dir: string;
  title: string;
  artifacts: { spec: string | null; tasks: string | null };
  counts: Record<'stories' | 'scenarios' | 'requirements' | 'criteria' | 'tasks' | 'taggedTasks', number>;
  stories: { id: string; priority: string; line: number; scenarios: number }[];
  requirementIds: string[];
  criterionIds: string[];
}
interface Inventory {
  features: InventoryFeature[];
  checks: { id: string; featureId?: string; met: boolean }[];
}

function inventory(name: FixtureName): Inventory {
  const p = join(REPO_ROOT, 'packages/core/test/expected', `${name}.json`);
  return JSON.parse(readFileSync(p, 'utf8'));
}

function summarize(g: TraceGraph, featureId: string) {
  const of = (kind: string) => g.nodes.filter((n) => n.featureId === featureId && n.kind === kind);
  const stories = of('story');
  const tasks = of('task');
  return {
    counts: {
      stories: stories.length,
      scenarios: of('scenario').length,
      requirements: of('requirement').length,
      criteria: of('criterion').length,
      tasks: tasks.length,
      taggedTasks: tasks.filter((t) => t.attrs.storyRef).length,
    },
    stories: stories.map((s) => ({
      id: s.id.split('/')[1],
      priority: s.attrs.priority,
      line: s.loc!.line,
      scenarios: g.nodes.filter((n) => n.kind === 'scenario' && n.id.startsWith(`${s.id}/`)).length,
    })),
    requirementIds: of('requirement').map((n) => n.id.split('/')[1]).sort(),
    criterionIds: of('criterion').map((n) => n.id.split('/')[1]).sort(),
  };
}

describe.each(FIXTURE_NAMES)('fixture %s matches its inventory', (name) => {
  const expected = inventory(name);
  let graph: TraceGraph;

  it('discovers the same features', async () => {
    graph = await analyze(fixtureSource(name));
    expect(graph.features.map(({ id, dir, title, artifacts }) => ({ id, dir, title, artifacts }))).toEqual(
      expected.features.map(({ id, dir, title, artifacts }) => ({ id, dir, title, artifacts })),
    );
  });

  it.each(expected.features.map((f) => [f.id, f] as const))('feature %s has the same elements', (_id, f) => {
    const got = summarize(graph, f.id);
    expect(got.counts).toEqual(f.counts);
    expect(got.stories).toEqual(f.stories);
    expect(got.requirementIds).toEqual(f.requirementIds);
    expect(got.criterionIds).toEqual(f.criterionIds);
  });

  it('evaluates the Repository Requirements the same way', () => {
    const got = graph.checks.map(({ id, featureId, met }) => ({ id, ...(featureId ? { featureId } : {}), met }));
    expect(got).toEqual(expected.checks);
    for (const c of graph.checks) {
      expect(c.detail.length).toBeGreaterThan(0);
      expect(c.detail).not.toMatch(/storys|criterions/);
    }
  });
});

describe('parseSpec', () => {
  const path = 'specs/007-x/spec.md';

  it('accepts template and variant story headings and keeps line numbers', () => {
    const text = [
      '# Feature Specification: Demo',
      '',
      '### User Story 1 - Search Papers (Priority: P1)',
      '1. **Given** a term, **When** I search, **Then** results appear.',
      '### User Story 2 — Add Paper (P2)',
      '1. Given no papers, when POST /papers, then it returns 201.',
      '2. Given an invalid DOI, when I add, then an error is shown.',
    ].join('\n');
    const r = parseSpec(path, text, '007');
    expect(r.title).toBe('Demo');
    const stories = r.nodes.filter((n) => n.kind === 'story');
    expect(stories.map((s) => [s.id, s.label, s.attrs.priority, s.loc!.line])).toEqual([
      ['007/US1', 'Search Papers', 'P1', 3],
      ['007/US2', 'Add Paper', 'P2', 5],
    ]);
    const scen = r.nodes.filter((n) => n.kind === 'scenario');
    expect(scen.map((s) => s.id)).toEqual(['007/US1/AS1', '007/US2/AS1', '007/US2/AS2']);
    expect(scen[1]!.attrs).toMatchObject({ given: 'no papers', when: 'POST /papers', then: 'it returns 201.' });
  });

  it('reads bold and plain requirement and criterion ids, including composite and suffixed ids', () => {
    const text = [
      '## Requirements',
      '- **FR-001**: System MUST search.',
      '- FR-010 The API MUST provide POST /auth/login.',
      '- **FR-006-01**: CLI MUST use CommandApp.',
      '- **FR-012a**: Extra.',
      '- **NFR-001**: Fast.',
      '## Success Criteria',
      '- **SC-001**: Under 2 s.',
    ].join('\n');
    const r = parseSpec(path, text, '007');
    expect(r.nodes.filter((n) => n.kind === 'requirement').map((n) => [n.id, n.attrs.nonFunctional, n.loc!.line])).toEqual([
      ['007/FR-001', false, 2],
      ['007/FR-010', false, 3],
      ['007/FR-006-01', false, 4],
      ['007/FR-012a', false, 5],
      ['007/NFR-001', true, 6],
    ]);
    expect(r.nodes.filter((n) => n.kind === 'criterion').map((n) => n.id)).toEqual(['007/SC-001']);
    expect(r.nodes.find((n) => n.id === '007/FR-010')!.text).toBe('The API MUST provide POST /auth/login.');
  });

  it('reports unrecognized items in requirement sections, malformed story headings and duplicate ids', () => {
    const text = [
      '### User Story 3: missing priority',
      '## Requirements',
      '- **FR-001**: A.',
      '- System must do something without an id',
      '  - nested detail is fine',
      '- **FR-001**: duplicated.',
      '## Success Criteria',
      '- Users are happy',
    ].join('\n');
    const r = parseSpec(path, text, '007');
    expect(r.unparsed.map((u) => [u.line, u.reason])).toEqual([
      [1, 'story heading without a recognizable number, title and priority'],
      [4, 'list item in a requirements section without an FR/NFR id'],
      [6, 'duplicate id FR-001'],
      [8, 'list item in a success criteria section without an SC id'],
    ]);
    expect(r.unparsed.every((u) => u.path === path)).toBe(true);
  });
});
