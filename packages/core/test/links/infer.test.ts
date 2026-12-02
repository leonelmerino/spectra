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

describe('story context (005 FR-001, FR-002)', () => {
  const files = [
    { path: 'internal/handlers/auth_handler.go', content: 'package handlers\n\nfunc Login(w, r) { issueToken(username, password) }\n' },
    { path: 'internal/handlers/product_handler.go', content: 'package handlers\n\nfunc CreateProduct(w, r) { sign(product) }\n' },
  ];
  const story = node('US1', 'story', 'Login With Username and Password. Given valid username and password, when login, then a token.');
  const req = node('FR-013', 'requirement', 'The API MUST return a signed token on success.', 30);

  it("lets a requirement reach code through its story's terms, marked story:", () => {
    const { links } = inferLinks([story, req], files);
    expect(links.find((l) => l.kind === 'refines' && l.from === '001/FR-013')?.to).toBe('001/US1');
    const t = links.find((l) => l.kind === 'traces' && l.from === '001/FR-013' && l.to === 'file:internal/handlers/auth_handler.go');
    expect(t).toBeDefined();
    expect(t!.matched).toEqual(expect.arrayContaining(['story:login']));
    expect(t!.matched!.filter((m) => !m.startsWith('story:'))).toEqual(expect.arrayContaining(['token']));
  });

  it('leaves an unassigned requirement as before', () => {
    const lone = node('FR-099', 'requirement', 'Products MUST be signed before they are created.', 31);
    const all = inferLinks([story, lone], files).links;
    expect(all.some((l) => l.kind === 'refines' && l.from === '001/FR-099')).toBe(false);
    const withStory = all.filter((l) => l.from === '001/FR-099' && l.kind === 'traces');
    const without = inferLinks([lone], files).links.filter((l) => l.from === '001/FR-099');
    expect(withStory.every((l) => !(l.matched ?? []).some((m) => m.startsWith('story:')))).toBe(true);
    expect(withStory.map((l) => l.to)).toEqual(without.map((l) => l.to));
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

describe('nameScores (scores below θ, for future heuristics)', () => {
  it('scores every file sharing names with an element, best first, including those below θ', async () => {
    const { nameScores } = await import('../../src/links/infer.ts');
    const { isCodeFile } = await import('../../src/code/classify.ts');
    const src = fixtureSource('product-api');
    const g = await analyze(src);
    const files = (await src.list()).filter((f) => isCodeFile(f.path, f.size));
    const code = await Promise.all(files.map(async (f) => ({ path: f.path, content: await src.read(f.path) })));
    const scores = nameScores(g.nodes, code).get('002/FR-010')!;
    // The route is registered in router.go and called with its method in the login test (005 FR-003).
    expect(scores.slice(0, 3).map((s) => s.path)).toEqual(expect.arrayContaining(['internal/server/router.go', 'tests/integration/auth_integration_test.go']));
    expect(scores.every((s, i) => i === 0 || s.score <= scores[i - 1]!.score)).toBe(true);
    const linked = g.links.filter((l) => l.kind === 'traces' && l.from === '002/FR-010').length;
    expect(scores.length).toBeGreaterThan(linked);
    expect(scores.some((s) => s.confidence < THETA)).toBe(true);
    expect(scores[0]!.matched).toContain('route:post:/auth/login');
  });
});
