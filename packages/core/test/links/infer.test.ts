import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { inferLinks, THETA } from '../../src/links/infer.ts';
import type { TraceNode } from '../../src/model/graph.ts';
import { fixtureRoot, fixtureSource } from '../helpers/fs-source.ts';

const spec = 'specs/001-x/spec.md';
const node = (id: string, kind: TraceNode['kind'], text: string, line = 1): TraceNode => ({
  id: `001/${id}`, kind, featureId: '001', label: id, text, loc: { path: spec, line }, attrs: {},
});

const code = [
  { path: 'internal/handlers/category_handler.go', content: 'package handlers\n\nfunc CreateCategory(w, r) {}\n\nr.Post("/categories", CreateCategory)\n' },
  { path: 'internal/handlers/product_handler.go', content: 'package handlers\n\nfunc CreateProduct(w, r) {}\n\nr.Post("/products", CreateProduct)\n' },
  { path: 'internal/http/response.go', content: 'package http\n\nfunc Envelope() {}\n' },
];

describe('inferLinks', () => {
  it('traces a requirement to the files that share its distinctive names, with confidence, matched terms and evidence', () => {
    const req = node('FR-001', 'requirement', 'System MUST create categories with POST /categories', 12);
    const { links } = inferLinks([req], code);
    const traces = links.filter((l) => l.kind === 'traces');
    expect(traces.map((l) => l.to)).toEqual(['file:internal/handlers/category_handler.go']);
    const l = traces[0]!;
    expect(l.provenance).toBe('inferred');
    expect(l.confidence).toBeGreaterThanOrEqual(THETA);
    expect(l.matched).toEqual(expect.arrayContaining(['route:post:/categories', 'category']));
    expect(l.evidence[0]).toEqual({ path: spec, line: 12, excerpt: 'System MUST create categories with POST /categories' });
    expect(l.evidence[1]).toMatchObject({ path: 'internal/handlers/category_handler.go', line: 5 });
  });

  it('assigns a requirement to the clearly best story, and leaves ties unassigned', () => {
    const stories = [
      node('US1', 'story', 'Create Product Category. Given no categories exist, when POST /categories, then 201.'),
      node('US2', 'story', 'Create Product. Given a category exists, when POST /products, then 201.'),
    ];
    const clear = node('FR-001', 'requirement', 'The API MUST create categories via POST /categories');
    const vague = node('FR-002', 'requirement', 'The API MUST return 201');
    const { links } = inferLinks([...stories, clear, vague], code);
    const refines = links.filter((l) => l.kind === 'refines');
    expect(refines.map((l) => [l.from, l.to])).toEqual([['001/FR-001', '001/US1']]);
    expect(refines[0]!.provenance).toBe('inferred');
  });
});

/** SC-003: requirement → test-file links on product-api, against tests/feature_traceability.md. */
async function measureSc003() {
  const g = await analyze(fixtureSource('product-api'));
    const reqIds = new Set(g.nodes.filter((n) => n.kind === 'requirement').map((n) => n.id.split('/')[1]!));
    const isTest = (p: string) => p.startsWith('tests/') || p.endsWith('_test.go');

    const truth = new Set<string>();
    const doc = readFileSync(join(fixtureRoot('product-api'), 'tests/feature_traceability.md'), 'utf8');
    for (const line of doc.split('\n')) {
      const m = /^- (FR-\d+)\b.*?covered by (.*)$/.exec(line);
      if (!m || !reqIds.has(m[1]!)) continue;
      for (const p of m[2]!.match(/[\w./-]+\/[\w.-]+\.\w+/g) ?? []) if (isTest(p)) truth.add(`${m[1]} ${p}`);
    }

    const predicted = new Set(
      g.links
        .filter((l) => l.kind === 'traces' && l.from.includes('/FR-') && isTest(l.to.slice(5)))
        .map((l) => `${l.from.split('/')[1]} ${l.to.slice(5)}`),
    );
    const hits = [...predicted].filter((p) => truth.has(p)).length;
    const precision = predicted.size ? hits / predicted.size : 0;
    const recall = truth.size ? hits / truth.size : 0;
    console.info(`SC-003 product-api: ${truth.size} true pairs over ${reqIds.size} requirements; predicted ${predicted.size}; hits ${hits}; precision ${precision.toFixed(2)}; recall ${recall.toFixed(2)}`);
    return { truth: truth.size, precision, recall };
}

describe('SC-003 on product-api', () => {
  it('reports precision and recall on test files', async () => {
    const m = await measureSc003();
    expect(m.truth).toBeGreaterThanOrEqual(15);
  });

  it('reaches at least 60% precision and 65% recall on test files', async () => {
    const m = await measureSc003();
    expect(m.precision).toBeGreaterThanOrEqual(0.6);
    expect(m.recall).toBeGreaterThanOrEqual(0.65);
  });
});

describe('nameScores (feature 002, candidates for the AI)', () => {
  it('scores every file sharing names with an element, best first, including those below θ', async () => {
    const { nameScores } = await import('../../src/links/infer.ts');
    const { isCodeFile } = await import('../../src/code/classify.ts');
    const src = fixtureSource('product-api');
    const g = await analyze(src);
    const files = (await src.list()).filter((f) => isCodeFile(f.path, f.size));
    const code = await Promise.all(files.map(async (f) => ({ path: f.path, content: await src.read(f.path) })));
    const scores = nameScores(g.nodes, code).get('002/FR-010')!;
    expect(scores[0]!.path).toBe('internal/server/router.go');
    expect(scores.every((s, i) => i === 0 || s.score <= scores[i - 1]!.score)).toBe(true);
    const linked = g.links.filter((l) => l.kind === 'traces' && l.from === '002/FR-010').length;
    expect(scores.length).toBeGreaterThan(linked);
    expect(scores.some((s) => s.confidence < THETA)).toBe(true);
    expect(scores[0]!.matched).toContain('route:post:/auth/login');
  });

  it('marks name-matching links with method "names"', async () => {
    const g = await analyze(fixtureSource('product-api'));
    const traces = g.links.filter((l) => l.kind === 'traces');
    expect(traces.length).toBeGreaterThan(0);
    expect(traces.every((l) => l.method === 'names')).toBe(true);
  });
});
