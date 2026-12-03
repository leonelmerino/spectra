import { beforeAll, describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import type { TraceGraph } from '../../src/model/graph.ts';
import type { CodeChanges } from '../../src/sources/source.ts';
import { codeChangeDelta, compareEstimate, declaredChanges, draftAmendments, impactOfChange } from '../../src/view/changes.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { CHANGE_REPO, MemSource } from '../helpers/mem-source.ts';

const REPO = {
  ...CHANGE_REPO,
  'specs/001-base/tasks.md': `${CHANGE_REPO['specs/001-base/tasks.md']}- [X] T003 [US1] Old helper in src/old.ts\n`,
  'src/delta.ts': 'export const delta = 1;\n',
};
const changes: CodeChanges = {
  base: 'v1',
  head: 'a'.repeat(40),
  commits: 3,
  truncated: false,
  files: [
    { path: 'src/beta.ts', status: 'modified' },
    { path: 'src/gamma.ts', status: 'modified' },
    { path: 'src/delta.ts', status: 'added' },
    { path: 'src/old.ts', status: 'removed' },
    { path: 'specs/002-change/spec.md', status: 'modified' },
    { path: 'README.md', status: 'modified' },
  ],
};

let g: TraceGraph;
const ix = () => indexTrace(g, { feature: null, provenance: new Set(['explicit', 'derived'] as const) });
beforeAll(async () => {
  g = await analyze(new MemSource(REPO));
});

describe('codeChangeDelta (017 FR-008)', () => {
  it('attributes changed code to the elements and tasks that reach it, by feature', () => {
    const d = codeChangeDelta(ix(), changes);
    expect(d.features.map((f) => [f.featureId, f.elements.map((e) => [e.id, e.files]), f.tasks.map((t) => t.id), f.specChanged])).toEqual([
      ['001', [['001/US1', ['src/beta.ts']]], ['001/T002'], false],
      ['002', [['002/US1', ['src/gamma.ts']]], ['002/T001'], true],
    ]);
  });

  it('lists changed code nothing reaches, removed code tasks still name, and other files', () => {
    const d = codeChangeDelta(ix(), changes);
    expect(d.unspecified).toEqual([{ path: 'src/delta.ts', status: 'added' }]);
    expect(d.removed).toEqual([{ path: 'src/old.ts', status: 'removed', tasks: ['001/T003'] }]);
    expect(d.otherFiles).toBe(1);
  });
});

describe('draftAmendments (017 FR-009)', () => {
  it('writes MODIFIES lines for features whose spec did not move with the code, and notes for the rest', () => {
    expect(draftAmendments(codeChangeDelta(ix(), changes))).toBe(`## Amendments

<!-- Draft by Spectra from the code changes v1...aaaaaaa (3 commits). Each line names an element whose code changed; describe the change, or delete the line. -->

- **MODIFIES 001/US1**: … (code changed: src/beta.ts)
- **REMOVES 001/T003**: … (src/old.ts was removed)

<!-- Changed code no specification reaches: src/delta.ts (added). Specify it in this feature, or name it in a task. -->
<!-- Already specified in this range: 002. -->
`);
  });
});

describe('compareEstimate (017 FR-010)', () => {
  it("compares a declared change's estimate with the code that changed", () => {
    const c = declaredChanges(g)[0]!;
    const est = compareEstimate(impactOfChange(ix(), c), changes);
    expect(est).toEqual({
      anticipatedChanged: ['src/gamma.ts'],
      anticipatedUnchanged: [],
      unanticipated: ['src/beta.ts', 'src/delta.ts'],
      precision: 1,
      recall: 1 / 3,
    });
  });
});

describe('shared files (017 FR-009)', () => {
  it('summarizes elements reached only through files many features share', async () => {
    const shared = await analyze(new MemSource({ ...REPO, 'specs/002-change/tasks.md': `${CHANGE_REPO['specs/002-change/tasks.md']}- [ ] T002 [US1] Reuse src/beta.ts\n` }));
    const d = codeChangeDelta(indexTrace(shared, { feature: null, provenance: new Set(['explicit'] as const) }), { ...changes, files: [{ path: 'src/beta.ts', status: 'modified' }] }, { sharedMin: 2 });
    expect(d.shared).toEqual([{ path: 'src/beta.ts', features: 2 }]);
    expect(d.features.flatMap((f) => f.elements.map((e) => [e.id, e.viaShared]))).toEqual([['001/US1', true], ['002/US1', true]]);
    const draft = draftAmendments(d);
    expect(draft).not.toContain('MODIFIES');
    expect(draft).toContain('<!-- Shared files changed, reached by many features; check whether these need amending: 001/US1, 002/US1 (src/beta.ts, 2 features). -->');
  });
});
