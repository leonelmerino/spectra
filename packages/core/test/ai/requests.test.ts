import { describe, expect, it } from 'vitest';
import { hashInput } from '../../src/ai/hash.ts';
import { buildAiRequests, type AiRequest } from '../../src/ai/requests.ts';
import { analyze } from '../../src/analyze.ts';
import type { TraceGraph } from '../../src/model/graph.ts';
import { fixtureSource, type FixtureName } from '../helpers/fs-source.ts';

const MODEL = 'claude-opus-5-5';

async function build(name: FixtureName, featureIds: string[]): Promise<{ g: TraceGraph; reqs: AiRequest[]; read: (p: string) => Promise<string> }> {
  const src = fixtureSource(name);
  const g = await analyze(src);
  const read = (p: string) => src.read(p);
  return { g, reqs: await buildAiRequests(g, read, { model: MODEL, featureIds }), read };
}

describe('buildAiRequests on product-api feature 002', () => {
  it('sends one request per story with its assigned elements, and groups the unassigned in eights', async () => {
    const { g, reqs } = await build('product-api', ['002']);
    const stories = g.nodes.filter((n) => n.kind === 'story' && n.featureId === '002').map((n) => n.id);
    expect(reqs.filter((r) => r.storyId).map((r) => r.storyId).sort()).toEqual(stories.sort());
    for (const r of reqs) {
      expect(r.featureId).toBe('002');
      expect(r.elements.map((e) => e.shortId)).toEqual(r.elements.map((_, i) => `E${i + 1}`));
      if (r.storyId) expect(r.elements[0]!.nodeId).toBe(r.storyId);
      else expect(r.elements.length).toBeLessThanOrEqual(8);
    }
    const covered = reqs.flatMap((r) => r.elements.map((e) => e.nodeId)).sort();
    const all = g.nodes.filter((n) => n.featureId === '002' && ['story', 'requirement', 'criterion'].includes(n.kind)).map((n) => n.id).sort();
    expect(covered).toEqual(all);
  });

  it('gives each request at most 24 candidate code files, with line-numbered excerpts', async () => {
    const { g, reqs, read } = await build('product-api', ['002']);
    const code = new Set(g.nodes.filter((n) => n.kind === 'file').map((n) => n.id.slice(5)));
    for (const r of reqs) {
      expect(r.candidates.length).toBeGreaterThan(0);
      expect(r.candidates.length).toBeLessThanOrEqual(24);
      expect(r.candidates.map((c) => c.shortId)).toEqual(r.candidates.map((_, i) => `F${i + 1}`));
      for (const c of r.candidates) {
        expect(code.has(c.path)).toBe(true);
        const lines = (await read(c.path)).split(/\r?\n/);
        expect(c.excerpt.every((x, i) => i === 0 || x.line > c.excerpt[i - 1]!.line)).toBe(true);
        for (const x of c.excerpt) expect(x.text).toBe(lines[x.line - 1]);
        if (c.lines <= 120) expect(c.excerpt).toHaveLength(c.lines);
        else expect(c.excerpt.length).toBeLessThanOrEqual(80);
      }
    }
  });

  it('includes the obvious candidate and the name links to review, by short id', async () => {
    const { g, reqs } = await build('product-api', ['002']);
    const r = reqs.find((x) => x.elements.some((e) => e.nodeId === '002/FR-010'))!;
    const e = r.elements.find((x) => x.nodeId === '002/FR-010')!;
    const router = r.candidates.find((c) => c.path === 'internal/server/router.go')!;
    expect(router).toBeDefined();
    expect(r.nameLinks).toContainEqual({ element: e.shortId, file: router.shortId });
    const ids = new Set([...r.elements.map((x) => x.shortId), ...r.candidates.map((x) => x.shortId)]);
    for (const l of r.nameLinks) expect(ids.has(l.element) && ids.has(l.file)).toBe(true);
    const nameLinks = g.links.filter((l) => l.kind === 'traces' && l.from === '002/FR-010' && r.candidates.some((c) => `file:${c.path}` === l.to));
    expect(r.nameLinks.filter((l) => l.element === e.shortId)).toHaveLength(nameLinks.length);
  });

  it('sends nothing but candidates and spec text (FR-014), and hashes exactly what it sends', async () => {
    const { g, reqs } = await build('product-api', ['002']);
    const allPaths = g.nodes.filter((n) => n.kind === 'file').map((n) => n.id.slice(5));
    for (const r of reqs) {
      const allowed = new Set(r.candidates.map((c) => c.path));
      for (const p of allPaths) if (!allowed.has(p)) expect(r.user.includes(p), `${p} leaked`).toBe(false);
      expect(r.hash).toBe(await hashInput(MODEL, r.system, r.user));
      expect(r.model).toBe(MODEL);
    }
  });
});

describe('buildAiRequests on relego feature 004', () => {
  it("adds the files named by the story's tasks as candidates", async () => {
    const { reqs } = await build('relego', ['004']);
    const us1 = reqs.find((r) => r.storyId === '004/US1')!;
    expect(us1.candidates.find((c) => c.path === 'src/Relego.Server/Data/SyncRepository.cs')).toMatchObject({ fromTasks: true });
  });

  it('skips nothing silently: every element of the feature is in exactly one request', async () => {
    const { g, reqs } = await build('relego', ['004']);
    const ids = reqs.flatMap((r) => r.elements.map((e) => e.nodeId));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(g.nodes.filter((n) => n.featureId === '004' && ['story', 'requirement', 'criterion'].includes(n.kind)).length);
  });
});
