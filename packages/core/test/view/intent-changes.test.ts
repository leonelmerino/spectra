import { beforeAll, describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import type { TraceGraph } from '../../src/model/graph.ts';
import type { CodeChanges } from '../../src/sources/source.ts';
import { changeImpact, codeChangeDelta, declaredChanges, draftAmendments, impactOfChange } from '../../src/view/changes.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { INTENT_REPO, MemSource } from '../helpers/mem-source.ts';

let g: TraceGraph;
const ix = () => indexTrace(g, { feature: null, provenance: new Set(['explicit', 'derived'] as const) });
beforeAll(async () => {
  g = await analyze(new MemSource(INTENT_REPO));
});

const changes: CodeChanges = {
  base: 'v1', head: 'b'.repeat(40), commits: 2, truncated: false,
  files: [
    { path: 'src/beta.ts', status: 'modified' },
    { path: 'src/gamma.ts', status: 'modified' },
    { path: 'specs/001-base/intent.md', status: 'modified' },
    { path: '.specify/memory/intent.md', status: 'modified' },
    { path: 'specs/002-change/spec.md', status: 'modified' },
  ],
};

describe('intent in the estimated impact (018 FR-006)', () => {
  it('lists the intent behind the starting set', () => {
    expect(changeImpact(ix(), ['001/FR-001']).intents.map((i) => i.id)).toEqual(['001/I1', '001/I2', '001/I4']);
  });

  it('includes the change\'s own intent', () => {
    const c = declaredChanges(g).find((x) => x.featureId === '002')!;
    const imp = impactOfChange(ix(), c);
    expect(imp.intents.map((i) => i.id)).toEqual(['001/I1', '001/I2', '001/I4', '002/I0', '002/Q1']);
    expect(imp.intents[0]).toEqual({ id: '001/I1', featureId: '001', step: 'specify', text: 'Show the alpha total.' });
  });
});

describe('intent in the code changes (018 FR-006)', () => {
  it('names the intent behind each reached element and the features whose intent changed', () => {
    const d = codeChangeDelta(ix(), changes);
    const el = (id: string) => d.features.flatMap((f) => f.elements).find((e) => e.id === id)!;
    expect(el('001/US1').intents).toEqual(['001/I1']);
    expect(el('002/US1').intents).toEqual(['001/I4']);
    expect(d.intentChanged).toEqual(['project', '001']);
    expect(d.specFeatures).toEqual(['002']);
    expect(d.features.find((f) => f.featureId === '001')!.specChanged).toBe(false);
  });

  it('asks in the draft to check the intent behind amended elements, and says the intent moved', () => {
    const draft = draftAmendments(codeChangeDelta(ix(), changes));
    expect(draft).toContain('- **MODIFIES 001/US1**');
    expect(draft).toContain('<!-- Intent behind these elements; check it still holds: 001/I1 "Show the alpha total." -->');
    expect(draft).toContain('<!-- The user\'s intent changed in this range: project, 001. -->');
  });
});
