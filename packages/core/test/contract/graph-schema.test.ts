import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { SCHEMA_VERSION, type TraceGraph } from '../../src/model/graph.ts';

const schemaPath = fileURLToPath(
  new URL('../../../../specs/001-traceability-matrix/contracts/graph.schema.json', import.meta.url),
);
const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));
const validate = new Ajv2020({ allErrors: true, strict: false }).compile(schema);

export function sampleGraph(): TraceGraph {
  return {
    schemaVersion: SCHEMA_VERSION,
    source: { kind: 'fs', label: 'sample', fileCount: 2 },
    features: [
      { id: '001', dir: 'specs/001-x', title: 'X', artifacts: { spec: 'specs/001-x/spec.md', tasks: null } },
    ],
    nodes: [
      { id: '001/US1', kind: 'story', featureId: '001', label: 'Search', loc: { path: 'specs/001-x/spec.md', line: 3 }, attrs: { priority: 'P1', number: 1 } },
      { id: 'file:src/a.ts', kind: 'file', label: 'src/a.ts', attrs: { size: 10, folder: 'src' } },
    ],
    links: [
      {
        id: 'L1', kind: 'traces', from: '001/US1', to: 'file:src/a.ts', provenance: 'inferred',
        confidence: 0.8, matched: ['search'],
        evidence: [{ path: 'specs/001-x/spec.md', line: 3, excerpt: 'Search' }],
      },
    ],
    gaps: [{ kind: 'missing-artifact', featureId: '001', message: 'No tasks.md' }],
    unparsed: [],
    checks: [{ id: 'R1', met: true, detail: '1 feature' }, { id: 'R4', featureId: '001', met: false, detail: 'No tasks.md' }],
    warnings: [],
  };
}

describe('graph contract', () => {
  it('accepts a well-formed graph', () => {
    const ok = validate(sampleGraph());
    expect(validate.errors ?? []).toEqual([]);
    expect(ok).toBe(true);
  });

  it('rejects an inferred link without confidence or matched terms', () => {
    const g = sampleGraph();
    const link = g.links[0]!;
    delete link.confidence;
    link.matched = [];
    expect(validate(g)).toBe(false);
  });

  it('rejects a link without evidence', () => {
    const g = sampleGraph();
    g.links[0]!.evidence = [];
    expect(validate(g)).toBe(false);
  });

  it('rejects a spec node without location', () => {
    const g = sampleGraph();
    delete g.nodes[0]!.loc;
    expect(validate(g)).toBe(false);
  });

  it('accepts AI links with method and rationale, and name links discarded by AI (1.3.0)', () => {
    const g = sampleGraph();
    g.links[0]!.method = 'ai';
    g.links[0]!.rationale = 'search.ts implements the search endpoint.';
    g.links.push({ ...g.links[0]!, id: 'L2', method: 'names', discarded: { by: 'ai', reason: 'Not confirmed by AI' } });
    expect(validate(g), JSON.stringify(validate.errors)).toBe(true);
  });

  it('rejects an unknown inference method or discard origin', () => {
    const g = sampleGraph();
    (g.links[0] as unknown as Record<string, unknown>).method = 'magic';
    expect(validate(g)).toBe(false);
    const h = sampleGraph();
    (h.links[0] as unknown as Record<string, unknown>).discarded = { by: 'human', reason: 'x' };
    expect(validate(h)).toBe(false);
  });
});
