import type { ConstitutionView, Related, TaskFeature } from '@spectra/core';
import { describe, expect, it } from 'vitest';
import { allOpen, axisEdges, defaultOpen, groupKey, revealSelection } from './axes.ts';

const task = (id: string, storyId: string | null, done = true) => ({
  id, featureId: id.slice(0, 3), label: id.slice(4), title: id, phase: 'P', done, storyId, files: [], missing: [],
});
const tasks: TaskFeature[] = [
  {
    featureId: '001', title: 'One',
    groups: [
      { storyId: '001/US1', label: 'US1', title: 'Search', tasks: [task('001/T001', '001/US1'), task('001/T002', '001/US1', false)] },
      { storyId: null, label: 'Shared', title: 'Tasks without a story tag', tasks: [task('001/T003', null)] },
    ],
  },
  { featureId: '002', title: 'Two', groups: [{ storyId: '002/US1', label: 'US1', title: 'Docs', tasks: [task('002/T001', '002/US1')] }] },
  { featureId: '003', title: 'Empty', groups: [] },
];
const cview = { principles: [], features: [], stale: [], edges: [{ principle: 'principle:p', feature: '001', status: 'pass', linkId: 'x' }] } as unknown as ConstitutionView;
const none = { features: new Set<string>(), groups: new Set<string>() };

describe('axisEdges (014 FR-003)', () => {
  it('joins collapsed features with one edge each, and skips features without tasks', () => {
    expect(axisEdges(cview, tasks, none, null)).toEqual([
      { from: 'principle:p', to: '001', cls: 'pass' },
      { from: '001', to: 'tasks:001', cls: 'story' },
      { from: '002', to: 'tasks:002', cls: 'story' },
    ]);
  });

  it('joins stories to collapsed groups, and to each task of an open group; shared tasks get no edge', () => {
    const open = { features: new Set(['001']), groups: new Set<string>() };
    expect(axisEdges(cview, tasks, open, null).slice(1, 2)).toEqual([{ from: '001/US1', to: 'group:001/US1', cls: 'story' }]);
    const openGroup = { features: new Set(['001']), groups: new Set([groupKey('001', '001/US1')]) };
    expect(axisEdges(cview, tasks, openGroup, null).filter((e) => e.from === '001/US1').map((e) => e.to)).toEqual(['001/T001', '001/T002']);
  });

  it('highlights the edges that carry related items and dims the others', () => {
    const rel: Related = { elements: new Set(['001/US1']), files: new Set(), tasks: new Set(['001/T001']), features: new Set(['001']), principles: new Set(['principle:p']) };
    const e = axisEdges(cview, tasks, none, rel);
    expect(e.map((x) => x.cls)).toEqual(['pass hl', 'story hl', 'story dim']);
    const g = axisEdges(cview, tasks, { features: new Set(['001']), groups: new Set() }, rel);
    expect(g.find((x) => x.to === 'group:001/US1')!.cls).toBe('story hl');
  });
});

describe('constitution exceptions (015 FR-001)', () => {
  it('marks every principle edge that is not a plain pass as an exception', () => {
    const view = { ...cview, edges: [
      { principle: 'principle:p', feature: '001', status: 'pass', linkId: 'a' },
      { principle: 'principle:q', feature: '001', status: 'deferred', linkId: 'b' },
      { principle: 'principle:r', feature: '002', status: 'pass-with-note', linkId: 'c' },
    ] } as unknown as ConstitutionView;
    expect(axisEdges(view, [], none, null).map((e) => e.cls)).toEqual(['pass', 'deferred exception', 'pass-with-note exception']);
  });
});

describe('open state (014 FR-004, FR-006)', () => {
  it('starts collapsed for all features, and fully open for one filtered feature', () => {
    expect(defaultOpen(tasks, false)).toEqual(none);
    expect(defaultOpen(tasks.slice(0, 1), true)).toEqual({ features: new Set(['001']), groups: new Set(['001/001/US1', '001/shared']) });
    expect(allOpen(tasks).features.size).toBe(3);
    expect(allOpen(tasks).groups).toEqual(new Set(['001/001/US1', '001/shared', '002/002/US1']));
  });
});

describe('revealSelection (014 FR-005)', () => {
  it('opens the feature and group of a selected task, and the feature of a selected element', () => {
    expect(revealSelection({ kind: 'task', id: '001/T002' }, tasks, none)).toEqual({ features: new Set(['001']), groups: new Set(['001/001/US1']) });
    expect(revealSelection({ kind: 'element', id: '002/FR-003' }, tasks, none)).toEqual({ features: new Set(['002']), groups: new Set() });
    expect(revealSelection({ kind: 'element', id: '001/US1' }, tasks, none)).toEqual({ features: new Set(['001']), groups: new Set(['001/001/US1']) });
  });

  it('returns the same state when nothing needs opening', () => {
    const open = { features: new Set(['001']), groups: new Set(['001/001/US1']) };
    expect(revealSelection({ kind: 'task', id: '001/T001' }, tasks, open)).toBe(open);
    expect(revealSelection({ kind: 'file', id: 'file:a.ts' }, tasks, none)).toBe(none);
    expect(revealSelection(null, tasks, none)).toBe(none);
  });
});
