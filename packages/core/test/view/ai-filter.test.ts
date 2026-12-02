import { describe, expect, it } from 'vitest';
import type { TraceGraph, TraceLink } from '../../src/model/graph.ts';
import { detailFor } from '../../src/view/evidence.ts';
import { toMatrix } from '../../src/view/matrix.ts';
import { indexTrace, type LinkClass } from '../../src/view/trace-index.ts';
import { link, twoFeatures } from './fixture-graph.ts';

const ALL = new Set<LinkClass>(['explicit', 'derived', 'inferred', 'ai']);
const files = (g: TraceGraph, from: string, filter: ReadonlySet<LinkClass> = ALL) =>
  (indexTrace(g, { feature: '001', provenance: filter }).chainsFrom.get(from) ?? []).map((c) => c.file).sort();

/** After an AI run: FR-001 → search.ts confirmed (AI link + name link), FR-002 → add.ts discarded, FR-002 → main.ts added by AI. */
function afterRun(): TraceGraph {
  const g = twoFeatures();
  const ai = (from: string, to: string): TraceLink => ({
    ...link('traces', from, to, 'inferred', 0.9), id: `ai:${from}->${to}`, method: 'ai', rationale: 'because', matched: undefined,
    evidence: [{ path: 'specs/001-x/spec.md', line: 20, excerpt: 'spec' }, { path: to.slice(5), line: 3, excerpt: 'code' }],
  });
  for (const l of g.links) {
    if (l.kind === 'traces') l.method = 'names';
    if (l.from === '001/FR-002' && l.to === 'file:src/api/add.ts') l.discarded = { by: 'ai', reason: 'not about adding' };
  }
  g.links.push(ai('001/FR-001', 'file:src/api/search.ts'), ai('001/FR-002', 'file:src/main.ts'));
  return g;
}

describe('views with AI links', () => {
  it('ignore discarded links, and a confirmed name link gives way to its AI link', () => {
    const g = afterRun();
    expect(files(g, '001/FR-002')).toEqual(['file:src/main.ts']);
    const fr1 = indexTrace(g, { feature: '001', provenance: ALL }).chainsFrom.get('001/FR-001')!;
    expect(fr1.map((c) => c.linkIds[0])).toEqual(['ai:001/FR-001->file:src/api/search.ts']);
  });

  it('turning AI off shows the name links as before the run, discarded ones included', () => {
    const g = afterRun();
    const noAi = new Set<LinkClass>(['explicit', 'derived', 'inferred']);
    expect(files(g, '001/FR-002', noAi)).toEqual(['file:src/api/add.ts']);
    expect(files(g, '001/FR-001', noAi)).toEqual(['file:src/api/search.ts']);
    expect(indexTrace(g, { feature: '001', provenance: noAi }).chainsFrom.get('001/FR-001')![0]!.linkIds[0]).toBe('traces:001/FR-001->file:src/api/search.ts');
  });

  it('turning names off keeps only AI links among the inferred', () => {
    const g = afterRun();
    const aiOnly = new Set<LinkClass>(['explicit', 'derived', 'ai']);
    expect(files(g, '001/FR-002', aiOnly)).toEqual(['file:src/main.ts']);
    expect(files(g, '001/US1', aiOnly)).toEqual(['file:src/api/search.ts']); // explicit, via T001
  });

  it('the matrix follows the same rules', () => {
    const g = afterRun();
    const cols = (filter: ReadonlySet<LinkClass>) => {
      const m = toMatrix(g, '001', { expanded: new Set(['src', 'src/api']), provenance: filter });
      return m.cells.filter((c) => c.rowId === '001/FR-002').map((c) => c.columnId).sort();
    };
    expect(cols(ALL)).toEqual(['file:src/main.ts']);
    expect(cols(new Set<LinkClass>(['explicit', 'derived', 'inferred']))).toEqual(['file:src/api/add.ts']);
  });

  it('the detail shows the AI rationale, and the discarded links with their reason', () => {
    const g = afterRun();
    const ix = indexTrace(g, { feature: '001', provenance: ALL });
    const d = detailFor(ix, { kind: 'element', id: '001/FR-002' });
    expect(d.items).toHaveLength(1);
    expect(d.items[0]).toMatchObject({ file: 'file:src/main.ts', method: 'ai', label: 'Inferred by AI', rationale: 'because', confidence: 0.9 });
    expect(d.items[0]!.code).toMatchObject({ path: 'src/main.ts', line: 3, excerpt: 'code' });
    expect(d.discarded).toEqual([{ from: '001/FR-002', file: 'file:src/api/add.ts', reason: 'not about adding' }]);

    const file = detailFor(ix, { kind: 'file', id: 'file:src/api/add.ts' });
    expect(file.discarded).toEqual([{ from: '001/FR-002', file: 'file:src/api/add.ts', reason: 'not about adding' }]);

    const noAi = detailFor(indexTrace(g, { feature: '001', provenance: new Set<LinkClass>(['explicit', 'derived', 'inferred']) }), { kind: 'element', id: '001/FR-002' });
    expect(noAi.discarded).toEqual([]);
    expect(noAi.items[0]).toMatchObject({ file: 'file:src/api/add.ts', method: 'names' });
  });
});
