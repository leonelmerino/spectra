import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { isCodeFile } from '../../src/code/classify.ts';
import { elementText } from '../../src/links/infer.ts';
import { fileTerms, specTerms } from '../../src/links/terms.ts';
import { CODE_ONLY_LIMIT, packVocabulary, unpackVocabulary, vocabularyOf } from '../../src/links/vocabulary.ts';
import type { TraceNode } from '../../src/model/graph.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { vocabularyView } from '../../src/view/vocabulary.ts';
import { FIXTURE_NAMES, fixtureSource } from '../helpers/fs-source.ts';
import { ALL, twoFeatures } from '../view/fixture-graph.ts';

const spec = (id: string, kind: TraceNode['kind'], text: string): TraceNode => ({
  id, kind, featureId: id.slice(0, 3), label: id, text, loc: { path: 's.md', line: 1 }, attrs: {},
});

describe('vocabularyOf', () => {
  it('records each spec term with its items and files, and caps the code-only terms by spread', () => {
    const nodes = [
      spec('001/FR-001', 'requirement', 'Users search papers with POST /search'),
      spec('001/FR-002', 'requirement', 'Users export citations'),
    ];
    const code = [
      { path: 'src/search.ts', content: 'export function searchPapers(q) { router.post("/search", h); logger.info() }' },
      { path: 'src/util.ts', content: 'export const logger = createLogger()' },
    ];
    const v = vocabularyOf(nodes, code, 1);
    const term = (t: string) => v.find((x) => x.term === t);
    expect(term('search')).toEqual({ term: 'search', items: ['001/FR-001'], files: ['file:src/search.ts'] });
    expect(term('route:post:/search')).toEqual({ term: 'route:post:/search', items: ['001/FR-001'], files: ['file:src/search.ts'] });
    expect(term('citation')).toEqual({ term: 'citation', items: ['001/FR-002'], files: [] });
    expect(term('logger')).toEqual({ term: 'logger', items: [], files: ['file:src/search.ts', 'file:src/util.ts'] });
    expect(v.filter((x) => x.items.length === 0)).toHaveLength(1); // cap of 1 code-only term, the widest
    expect(v.map((x) => x.term)).toEqual([...v.map((x) => x.term)].sort());
  });
});

describe('vocabularyView', () => {
  it('splits terms into only-spec, shared and only-code, following the feature filter, with routes displayed', () => {
    const g = twoFeatures();
    g.vocabulary = packVocabulary([
      { term: 'citation', items: ['001/FR-002'], files: [] },
      { term: 'route:post:/search', items: ['001/FR-001', '001/US1'], files: ['file:src/api/search.ts'] },
      { term: 'search', items: ['001/FR-001'], files: ['file:src/api/search.ts', 'file:src/main.ts'] },
      { term: 'doc', items: ['002/US1'], files: ['file:README.sh'] },
      { term: 'logger', items: [], files: ['file:src/main.ts'] },
    ]);
    const v = vocabularyView(indexTrace(g, { feature: '001', provenance: ALL }));
    expect(v.specOnly.map((t) => t.term)).toEqual(['citation']);
    expect(v.shared.map((t) => [t.term, t.display, t.items.length])).toEqual([
      ['route:post:/search', 'POST /search', 2],
      ['search', 'search', 1],
    ]);
    expect(v.codeOnly.map((t) => t.term)).toEqual(['logger']); // 'doc' belongs to 002: not shown, and not code-only
    expect(vocabularyView(indexTrace(twoFeatures(), { feature: null, provenance: ALL }))).toEqual({ specOnly: [], shared: [], codeOnly: [] });
  });
});

describe.each(FIXTURE_NAMES)('SC-001: vocabulary of %s agrees with the inference terms', (name) => {
  it('items and files per term, every spec term, and the code-only cap', async () => {
    const src = fixtureSource(name);
    const g = await analyze(src);
    const files = (await src.list()).filter((f) => isCodeFile(f.path, f.size));
    const code = await Promise.all(files.map(async (f) => ({ id: `file:${f.path}`, terms: fileTerms(f.path, await src.read(f.path)) })));
    const elements = g.nodes.filter((n) => (n.kind === 'requirement' || n.kind === 'criterion' || n.kind === 'story') && n.loc);
    const specOf = new Map(elements.map((e) => [e.id, specTerms(elementText(e, g.nodes))]));
    const vocab = unpackVocabulary(g.vocabulary);
    const specTermSet = new Set([...specOf.values()].flatMap((m) => [...m.keys()]));
    expect(new Set(vocab.filter((t) => t.items.length).map((t) => t.term))).toEqual(specTermSet);
    for (const t of vocab.filter((_, i) => i % 7 === 0)) {
      expect(t.files, t.term).toEqual(code.filter((c) => c.terms.has(t.term)).map((c) => c.id).sort());
      expect(t.items, t.term).toEqual(elements.filter((e) => specOf.get(e.id)!.has(t.term)).map((e) => e.id).sort());
    }
    const codeOnly = vocab.filter((t) => !t.items.length);
    expect(codeOnly.length).toBeLessThanOrEqual(CODE_ONLY_LIMIT);
    if (codeOnly.length === CODE_ONLY_LIMIT) {
      const min = Math.min(...codeOnly.map((t) => t.files.length));
      const counts = new Map<string, number>();
      for (const c of code) for (const t of c.terms.keys()) if (!specTermSet.has(t)) counts.set(t, (counts.get(t) ?? 0) + 1);
      const excluded = [...counts].filter(([t]) => !codeOnly.some((x) => x.term === t)).map(([, n]) => n);
      expect(Math.max(0, ...excluded)).toBeLessThanOrEqual(min);
    }
    if (name === 'relego') expect(JSON.stringify(g.vocabulary).length).toBeLessThanOrEqual(1_000_000); // SC-002
  });
});
