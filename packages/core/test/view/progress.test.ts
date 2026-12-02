import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { taskProgress } from '../../src/view/progress.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { FIXTURE_NAMES, fixtureRoot, fixtureSource } from '../helpers/fs-source.ts';
import { ALL, node, twoFeatures } from './fixture-graph.ts';

describe('taskProgress', () => {
  it('groups tasks by phase in file order, counts them, and finds where each feature stopped', () => {
    const g = twoFeatures();
    // 001: T002 (Phase 1: Setup, open) comes before T001 in the graph; add T003 under Phase 3 (done, [P]) and T004 without a phase.
    g.nodes.push(
      node('001/T003', 'task', { storyRef: 'US1', done: true, parallel: true, phase: 'Phase 3: US1' }, 'T003'),
      node('001/T004', 'task', { storyRef: null, done: true, parallel: false, phase: null }, 'T004'),
    );
    const p = taskProgress(indexTrace(g, { feature: null, provenance: ALL }));
    const f1 = p.features[0]!;
    expect(f1).toMatchObject({ id: '001', total: 4, done: 3, parallel: 1, state: 'in-progress', stoppedAt: 'Phase 1: Setup' });
    expect(f1.phases.map((ph) => [ph.name, ph.total, ph.done, ph.parallel])).toEqual([
      ['Phase 3: US1', 2, 2, 1],
      ['Phase 1: Setup', 1, 0, 0],
      ['(no phase)', 1, 1, 0],
    ]);
    expect(f1.phases[0]!.tasks.map((t) => t.label)).toEqual(['T001', 'T003']);
    expect(p.features[1]).toMatchObject({ id: '002', total: 1, done: 0, state: 'not-started', stoppedAt: 'Phase 3: US1' });
    expect(p.totals).toEqual({ done: 0, inProgress: 1, notStarted: 1, noTasks: 0 });
  });

  it('marks finished features and features without tasks, and follows the feature filter', () => {
    const g = twoFeatures();
    for (const n of g.nodes) if (n.kind === 'task' && n.featureId === '001') n.attrs.done = true;
    g.nodes = g.nodes.filter((n) => !(n.kind === 'task' && n.featureId === '002'));
    const p = taskProgress(indexTrace(g, { feature: null, provenance: ALL }));
    expect(p.features.map((f) => [f.id, f.state, f.stoppedAt])).toEqual([['001', 'done', null], ['002', 'no-tasks', null]]);
    expect(taskProgress(indexTrace(g, { feature: '002', provenance: ALL })).features.map((f) => f.id)).toEqual(['002']);
  });
});

describe.each(FIXTURE_NAMES)('SC-001: phases of %s match an independent count of tasks.md', (name) => {
  it('total and done per phase', async () => {
    const g = await analyze(fixtureSource(name));
    const p = taskProgress(indexTrace(g, { feature: null, provenance: ALL }));
    for (const f of g.features) {
      const expected: [string, number, number][] = [];
      if (f.artifacts.tasks) {
        let phase = '(no phase)';
        const seen = new Set<string>();
        for (const line of readFileSync(join(fixtureRoot(name), f.artifacts.tasks), 'utf8').split(/\r?\n/)) {
          const h = /^##\s+(.*)$/.exec(line);
          if (h) { phase = h[1]!.trim(); continue; }
          const t = /^\s*- \[([ xX])\] (T\d+[a-zA-Z]?)\b/.exec(line);
          if (!t || seen.has(t[2]!)) continue;
          seen.add(t[2]!);
          let row = expected.find((e) => e[0] === phase);
          if (!row) expected.push((row = [phase, 0, 0]));
          row[1] += 1;
          if (t[1] !== ' ') row[2] += 1;
        }
      }
      const got = p.features.find((x) => x.id === f.id)!.phases.map((ph) => [ph.name, ph.total, ph.done]);
      expect(got, f.id).toEqual(expected);
    }
  });
});
