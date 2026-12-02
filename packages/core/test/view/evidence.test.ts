import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { detailFor, highlightRanges } from '../../src/view/evidence.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { fixtureSource } from '../helpers/fs-source.ts';
import { ALL, twoFeatures } from './fixture-graph.ts';

const ix = indexTrace(twoFeatures(), { feature: null, provenance: ALL });

describe('detailFor', () => {
  it('shows a story at its source line, with every link to code, explicit first', () => {
    const d = detailFor(ix, { kind: 'element', id: '001/US1' });
    expect(d.title).toBe('001/US1 Search');
    expect(d.source).toMatchObject({ path: 'specs/001-x/spec.md', line: 1 });
    expect(d.items.map((i) => [i.file, i.provenance])).toEqual([
      ['file:src/api/search.ts', 'explicit'],
      ['file:src/api/add.ts', 'inferred'],
    ]);
    expect(d.items[0]!.spec).toMatchObject({ path: 'specs/001-x/tasks.md', line: 1 });
    expect(d.items[1]).toMatchObject({ confidence: 0.4 });
  });

  it('narrows to one link when a file is selected with a spec element as context', () => {
    const d = detailFor(ix, { kind: 'file', id: 'file:src/api/search.ts' }, { kind: 'element', id: '001/FR-001' });
    expect(d.title).toBe('src/api/search.ts');
    expect(d.items.map((i) => [i.from, i.provenance])).toEqual([['001/FR-001', 'inferred']]);
  });

  it('without context, a file lists everything that reaches it', () => {
    const d = detailFor(ix, { kind: 'file', id: 'file:src/api/search.ts' });
    expect(d.items.map((i) => i.from).sort()).toEqual(['001/FR-001', '001/T001', '001/US1']);
  });

  it('shows a task at its line with the files it names', () => {
    const d = detailFor(ix, { kind: 'task', id: '001/T001' });
    expect(d.source).toMatchObject({ path: 'specs/001-x/spec.md', line: 1 });
    expect(d.items.map((i) => i.file)).toEqual(['file:src/api/search.ts']);
  });
});

describe('terms shared with the story (005 FR-002)', () => {
  it('labels them apart and highlights them only in the code', () => {
    const g = twoFeatures();
    const l = g.links.find((x) => x.from === '001/FR-002' && x.kind === 'traces')!;
    l.matched = ['paper', 'story:search'];
    l.evidence = [{ path: 'specs/001-x/spec.md', line: 9, excerpt: 'Users add papers' }, { path: 'src/api/add.ts', line: 2, excerpt: 'export function addPaper() { search() }' }];
    const d = detailFor(indexTrace(g, { feature: '001', provenance: ALL }), { kind: 'element', id: '001/FR-002' });
    const item = d.items.find((i) => i.file === 'file:src/api/add.ts')!;
    expect(item.label).toBe('Names in common: paper · with its story: search');
    expect(item.spec!.highlights).toEqual([[10, 16]]);
    expect(item.code!.excerpt.slice(...item.code!.highlights[1]!)).toBe('search');
  });
});

describe('highlightRanges', () => {
  it('finds matched words (any inflection) and routes in a text', () => {
    const text = 'System MUST create Categories with POST /categories/{id}';
    const ranges = highlightRanges(text, ['category', 'route:post:/categories/*']);
    const pieces = ranges.map(([a, b]) => text.slice(a, b));
    expect(pieces).toEqual(['Categories', '/categories/{id}']);
  });

  it('splits camelCase identifiers in code', () => {
    const text = 'func CreateCategory(w http.ResponseWriter)';
    expect(highlightRanges(text, ['category']).map(([a, b]) => text.slice(a, b))).toEqual(['Category']);
  });
});

describe('paper-repo', () => {
  it('US1 × storage.js shows task T018 in tasks.md', async () => {
    const g = await analyze(fixtureSource('paper-repo'));
    const d = detailFor(indexTrace(g, { feature: null, provenance: ALL }), { kind: 'file', id: 'file:backend/src/services/storage.js' }, { kind: 'element', id: '001/US1' });
    const explicit = d.items.filter((i) => i.provenance === 'explicit');
    expect(explicit.some((i) => i.label.startsWith('T018 ') && i.spec?.path === 'specs/001-paper-repository/tasks.md')).toBe(true);
  });
});
