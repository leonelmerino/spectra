import { describe, expect, it } from 'vitest';
import { taskTree } from '../../src/view/tasks.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { ALL, twoFeatures } from './fixture-graph.ts';

describe('taskTree', () => {
  it('groups tasks by feature and story, with Shared for untagged tasks, in order of first appearance', () => {
    const g = twoFeatures();
    g.gaps.push({ kind: 'missing-file', featureId: '001', nodeId: '001/T002', path: 'src/gone.ts', message: 'x' });
    const tree = taskTree(indexTrace(g, { feature: null, provenance: ALL }));
    expect(tree.map((f) => [f.featureId, f.groups.map((gr) => [gr.storyId, gr.label, gr.title, gr.tasks.map((t) => t.id)])])).toEqual([
      ['001', [['001/US1', 'US1', 'Search', ['001/T001']], [null, 'Shared', 'Tasks without a story tag', ['001/T002']]]],
      ['002', [['002/US1', 'US1', 'Docs', ['002/T001']]]],
    ]);
    expect(tree[0]!.groups[1]!.tasks[0]).toMatchObject({ label: 'T002', done: false, phase: 'Phase 1: Setup', files: ['file:src/main.ts'], missing: ['src/gone.ts'] });
  });

  it('follows the feature filter', () => {
    expect(taskTree(indexTrace(twoFeatures(), { feature: '002', provenance: ALL })).map((f) => f.featureId)).toEqual(['002']);
  });
});
