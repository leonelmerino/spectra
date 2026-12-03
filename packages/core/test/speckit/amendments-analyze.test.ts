import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { CHANGE_REPO, MemSource } from '../helpers/mem-source.ts';

describe('amendments in the graph (017 FR-001–FR-003)', () => {
  it('makes amendments explicit amends links with their operation and reason', async () => {
    const g = await analyze(new MemSource(CHANGE_REPO));
    expect(g.links.filter((l) => l.kind === 'amends')).toEqual([
      {
        id: 'amends:feature:002->001/FR-001', kind: 'amends', from: 'feature:002', to: '001/FR-001', provenance: 'explicit',
        change: 'modifies', reason: 'The alpha total excludes cancelled items.',
        evidence: [{ path: 'specs/002-change/spec.md', line: 15, excerpt: '- **MODIFIES 001/FR-001**: The alpha total excludes cancelled items.' }],
      },
      expect.objectContaining({ id: 'amends:feature:002->001/FR-002', to: '001/FR-002', change: 'removes' }),
    ]);
  });

  it('reports unknown targets as lines not understood', async () => {
    const g = await analyze(new MemSource(CHANGE_REPO));
    expect(g.unparsed).toContainEqual({ path: 'specs/002-change/spec.md', line: 17, text: '- **MODIFIES 001/FR-999**: No such requirement.', reason: 'amendment target 001/FR-999 is not in the specification' });
  });

  it('keeps each feature\'s declared status', async () => {
    const g = await analyze(new MemSource(CHANGE_REPO));
    expect(g.features.map((f) => [f.id, f.status])).toEqual([
      ['001', 'Complete (2026-12-01)'],
      ['002', 'Complete (2026-12-02)'],
      ['003', 'Withdrawn (2026-12-02)'],
    ]);
  });
});
