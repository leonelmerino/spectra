import { describe, expect, it } from 'vitest';
import { applyAiResults } from '../../src/ai/apply.ts';
import type { AiRequest } from '../../src/ai/requests.ts';
import type { AiResult } from '../../src/ai/result.ts';
import { twoFeatures } from '../view/fixture-graph.ts';

const MODEL = 'claude-opus-5-5';

/** One request for 001/US1 with FR-001 and FR-002; candidates search.ts (F1, 100 lines) and add.ts (F2, 50 lines). */
function request(): AiRequest {
  return {
    featureId: '001', storyId: '001/US1', model: MODEL,
    elements: [
      { shortId: 'E1', nodeId: '001/US1', kind: 'story', label: 'US1', text: 'Search', loc: { path: 'specs/001-x/spec.md', line: 5 } },
      { shortId: 'E2', nodeId: '001/FR-001', kind: 'requirement', label: 'FR-001', text: 'FR-001 text', loc: { path: 'specs/001-x/spec.md', line: 20 } },
      { shortId: 'E3', nodeId: '001/FR-002', kind: 'requirement', label: 'FR-002', text: 'FR-002 text', loc: { path: 'specs/001-x/spec.md', line: 21 } },
    ],
    candidates: [
      { shortId: 'F1', path: 'src/api/search.ts', nameScore: 0.9, fromTasks: true, lines: 100, excerpt: [{ line: 12, text: 'export function search(q) {' }] },
      { shortId: 'F2', path: 'src/api/add.ts', nameScore: 0.5, fromTasks: false, lines: 50, excerpt: [{ line: 3, text: 'export function add(x) {' }] },
    ],
    nameLinks: [
      { element: 'E1', file: 'F2' },
      { element: 'E2', file: 'F1' },
      { element: 'E3', file: 'F2' },
    ],
    system: 's', user: 'u', hash: 'h1',
    estimate: { inputTokens: 1, outputTokens: 1, cost: 0 },
  };
}

const ok = (output: AiResult['output']): AiResult => ({ hash: 'h1', model: MODEL, status: 'ok', output, usage: { inputTokens: 1, outputTokens: 1 }, cost: 0 });

describe('applyAiResults', () => {
  it('adds AI links with rationale and evidence on both sides, and discards name links the AI did not confirm', () => {
    const g = twoFeatures();
    const { graph, stats } = applyAiResults(g, [request()], new Map([['h1', ok({
      links: [
        { element: 'E2', file: 'F1', confidence: 0.92, line: 12, reason: 'search() answers the query FR-001 describes.' },
        { element: 'E1', file: 'F1', confidence: 0.8, line: 12, reason: 'The story is the search endpoint.' },
      ],
      discarded: [{ element: 'E3', file: 'F2', reason: 'add() creates items; FR-002 is about listing.' }],
    })]]));

    const ai = graph.links.filter((l) => l.method === 'ai');
    expect(ai.map((l) => `${l.from}>${l.to}`).sort()).toEqual(['001/FR-001>file:src/api/search.ts', '001/US1>file:src/api/search.ts']);
    const fr1 = ai.find((l) => l.from === '001/FR-001')!;
    expect(fr1).toMatchObject({
      kind: 'traces', provenance: 'inferred', method: 'ai', confidence: 0.92,
      rationale: 'search() answers the query FR-001 describes.',
      evidence: [
        { path: 'specs/001-x/spec.md', line: 20, excerpt: 'FR-001 text' },
        { path: 'src/api/search.ts', line: 12, excerpt: 'export function search(q) {' },
      ],
    });

    const byPair = (from: string, to: string) => graph.links.find((l) => l.method !== 'ai' && l.kind === 'traces' && l.from === from && l.to === to)!;
    // Confirmed: kept, not discarded
    expect(byPair('001/FR-001', 'file:src/api/search.ts').discarded).toBeUndefined();
    // Discarded with Claude's reason
    expect(byPair('001/FR-002', 'file:src/api/add.ts').discarded).toEqual({ by: 'ai', reason: 'add() creates items; FR-002 is about listing.' });
    // Not confirmed and not listed: discarded with a default reason
    expect(byPair('001/US1', 'file:src/api/add.ts').discarded).toEqual({ by: 'ai', reason: 'Not confirmed by AI' });
    expect(stats).toEqual({ aiLinks: 2, discarded: 2, invalid: 0 });
    // The input graph is untouched
    expect(g.links.some((l) => l.method === 'ai' || l.discarded)).toBe(false);
  });

  it('ignores and counts links to unknown elements or files outside the candidates', () => {
    const { graph, stats } = applyAiResults(twoFeatures(), [request()], new Map([['h1', ok({
      links: [
        { element: 'E2', file: 'F9', confidence: 0.9, line: 1, reason: 'x' },
        { element: 'E7', file: 'F1', confidence: 0.9, line: 1, reason: 'x' },
        { element: 'E2', file: 'F1', confidence: 0.9, line: 12, reason: 'ok' },
      ],
      discarded: [],
    })]]));
    expect(graph.links.filter((l) => l.method === 'ai')).toHaveLength(1);
    expect(stats.invalid).toBe(2);
  });

  it('keeps a link whose cited line does not exist, at line 1, marked "line not found"', () => {
    const { graph } = applyAiResults(twoFeatures(), [request()], new Map([['h1', ok({
      links: [{ element: 'E3', file: 'F2', confidence: 0.7, line: 400, reason: 'add() is used to list.' }],
      discarded: [],
    })]]));
    const l = graph.links.find((x) => x.method === 'ai')!;
    expect(l.evidence[1]).toEqual({ path: 'src/api/add.ts', line: 1, excerpt: '' });
    expect(l.rationale).toBe('add() is used to list. (line not found)');
  });

  it('cites an existing line outside the excerpt with no text', () => {
    const { graph } = applyAiResults(twoFeatures(), [request()], new Map([['h1', ok({
      links: [{ element: 'E3', file: 'F2', confidence: 0.7, line: 30, reason: 'r' }],
      discarded: [],
    })]]));
    expect(graph.links.find((x) => x.method === 'ai')!.evidence[1]).toEqual({ path: 'src/api/add.ts', line: 30, excerpt: '' });
  });

  it('leaves the elements of failed or missing requests with their name links', () => {
    const failed: AiResult = { hash: 'h1', model: MODEL, status: 'truncated' };
    for (const results of [new Map([['h1', failed]]), new Map<string, AiResult>()]) {
      const { graph, stats } = applyAiResults(twoFeatures(), [request()], results);
      expect(graph.links.some((l) => l.method === 'ai' || l.discarded)).toBe(false);
      expect(stats).toEqual({ aiLinks: 0, discarded: 0, invalid: 0 });
    }
  });

  it('clamps confidence to [0, 1] and keeps one AI link per element and file', () => {
    const { graph } = applyAiResults(twoFeatures(), [request()], new Map([['h1', ok({
      links: [
        { element: 'E2', file: 'F1', confidence: 1.4, line: 12, reason: 'a' },
        { element: 'E2', file: 'F1', confidence: 0.3, line: 12, reason: 'b' },
      ],
      discarded: [],
    })]]));
    const ai = graph.links.filter((l) => l.method === 'ai');
    expect(ai).toHaveLength(1);
    expect(ai[0]!.confidence).toBe(1);
  });
});
