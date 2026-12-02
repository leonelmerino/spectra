import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { related } from '../../src/view/selection.ts';
import { taskStrip } from '../../src/view/tasks.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { fixtureSource } from '../helpers/fs-source.ts';
import { ALL, twoFeatures } from './fixture-graph.ts';

const sorted = (s: Set<string>) => [...s].sort();
const all = indexTrace(twoFeatures(), { feature: null, provenance: ALL });

describe('related', () => {
  it('story → its files, tasks and feature', () => {
    const r = related(all, { kind: 'element', id: '001/US1' });
    expect(sorted(r.files)).toEqual(['file:src/api/add.ts', 'file:src/api/search.ts']);
    expect(sorted(r.tasks)).toEqual(['001/T001']);
    expect(sorted(r.elements)).toEqual(['001/US1']);
    expect(sorted(r.features)).toEqual(['001']);
  });

  it('requirement → its files and the tasks that touch them', () => {
    const r = related(all, { kind: 'element', id: '001/FR-001' });
    expect(sorted(r.files)).toEqual(['file:src/api/search.ts']);
    expect(sorted(r.tasks)).toEqual(['001/T001']);
  });

  it('file → the elements that reach it and the tasks that touch it', () => {
    const r = related(all, { kind: 'file', id: 'file:src/api/search.ts' });
    expect(sorted(r.elements)).toEqual(['001/FR-001', '001/US1']);
    expect(sorted(r.tasks)).toEqual(['001/T001']);
    expect(sorted(r.files)).toEqual(['file:src/api/search.ts']);
  });

  it('folder → everything related to the files below it', () => {
    const r = related(all, { kind: 'folder', id: 'src' });
    expect(sorted(r.elements)).toEqual(['001/FR-001', '001/FR-002', '001/US1']);
    expect(sorted(r.tasks)).toEqual(['001/T001', '001/T002']);
    expect(sorted(r.files)).toEqual(['file:src/api/add.ts', 'file:src/api/search.ts', 'file:src/main.ts']);
  });

  it('task → its story and its files', () => {
    const r = related(all, { kind: 'task', id: '001/T001' });
    expect(sorted(r.elements)).toEqual(['001/US1']);
    expect(sorted(r.files)).toEqual(['file:src/api/search.ts']);
    expect(sorted(r.tasks)).toEqual(['001/T001']);
  });

  it('respects the filters', () => {
    const ix = indexTrace(twoFeatures(), { feature: null, provenance: new Set(['explicit']) });
    expect(sorted(related(ix, { kind: 'element', id: '001/US1' }).files)).toEqual(['file:src/api/search.ts']);
  });
});

describe('taskStrip', () => {
  it('groups the filtered tasks by feature and phase, in file order, with story and files', () => {
    const groups = taskStrip(all);
    expect(groups.map((g) => [g.featureId, g.phase, g.tasks.map((t) => t.id)])).toEqual([
      ['001', 'Phase 3: US1', ['001/T001']],
      ['001', 'Phase 1: Setup', ['001/T002']],
      ['002', 'Phase 3: US1', ['002/T001']],
    ]);
    expect(groups[0]!.tasks[0]).toMatchObject({ label: 'T001', done: true, storyId: '001/US1', files: ['file:src/api/search.ts'] });
    expect(taskStrip(indexTrace(twoFeatures(), { feature: '002', provenance: ALL })).map((g) => g.featureId)).toEqual(['002']);
  });
});

describe('relego', () => {
  it('004/US1 reaches SyncRepository.cs, and the file reaches 004/US1', async () => {
    const ix = indexTrace(await analyze(fixtureSource('relego')), { feature: null, provenance: ALL });
    expect(related(ix, { kind: 'element', id: '004/US1' }).files.has('file:src/Relego.Server/Data/SyncRepository.cs')).toBe(true);
    expect(related(ix, { kind: 'file', id: 'file:src/Relego.Server/Data/SyncRepository.cs' }).elements.has('004/US1')).toBe(true);
  });
});
