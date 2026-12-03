import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { INTENT_REPO, MemSource } from '../helpers/mem-source.ts';

describe('intent in the graph (018 FR-001–FR-003)', () => {
  it('makes intent nodes with their step, date and text', async () => {
    const g = await analyze(new MemSource(INTENT_REPO));
    const intents = g.nodes.filter((n) => n.kind === 'intent');
    expect(intents.map((n) => [n.id, n.featureId, n.attrs.step, n.attrs.date ?? null])).toEqual([
      ['project/I1', undefined, 'constitution', '2026-12-01'],
      ['project/I2', undefined, 'constitution', null],
      ['001/I1', '001', 'specify', '2026-12-01'],
      ['001/I2', '001', 'clarify', '2026-12-01'],
      ['001/I3', '001', 'clarify', '2026-12-02'],
      ['001/I4', '001', 'review', '2026-12-02'],
      ['002/I0', '002', 'specify', null],
      ['002/Q1', '002', 'clarify', null],
    ]);
    expect(intents.find((n) => n.id === '001/I1')).toMatchObject({ label: '001/I1', text: 'Show the alpha total.', loc: { path: 'specs/001-base/intent.md', line: 5 } });
    expect(intents.find((n) => n.id === '002/I0')?.attrs.source).toBe('spec');
  });

  it('links each target with an explicit motivates link, to elements, features and principles', async () => {
    const g = await analyze(new MemSource(INTENT_REPO));
    const m = g.links.filter((l) => l.kind === 'motivates');
    expect(m.map((l) => [l.from, l.to, l.provenance])).toEqual([
      ['project/I1', 'principle:keep-totals-right', 'explicit'],
      ['001/I1', '001/US1', 'explicit'],
      ['001/I1', '001/FR-001', 'explicit'],
      ['001/I2', '001/FR-001', 'explicit'],
      ['001/I2', '001/FR-002', 'explicit'],
      ['001/I4', '001/FR-001', 'explicit'],
      ['001/I4', 'feature:002', 'explicit'],
    ]);
    expect(m[1]).toMatchObject({ id: 'motivates:001/I1->001/US1', evidence: [{ path: 'specs/001-base/intent.md', line: 5, excerpt: '- **I1** (2026-12-01): Show the alpha total. → US1, FR-001' }] });
  });

  it('reports unknown targets and repeated ids as lines not understood', async () => {
    const g = await analyze(new MemSource(INTENT_REPO));
    expect(g.unparsed).toContainEqual({ path: 'specs/001-base/intent.md', line: 10, text: '- **I3** (2026-12-02): Something else. → FR-404', reason: 'intent target 001/FR-404 is not in the specification' });
    expect(g.unparsed).toContainEqual(expect.objectContaining({ line: 11, reason: 'duplicate id I1' }));
  });

  it('ignores the Input line of a feature that has intent.md', async () => {
    const files = { ...INTENT_REPO, 'specs/001-base/spec.md': INTENT_REPO['specs/001-base/spec.md']!.replace('**Status**', '**Input**: User description: "alpha"\n\n**Status**') };
    const g = await analyze(new MemSource(files));
    expect(g.nodes.some((n) => n.id === '001/I0')).toBe(false);
  });
});

describe('intent Spec Kit records (018 SC-002)', () => {
  it('shows the Input line of every relego feature that has one', async () => {
    const { FsSource, FIXTURES } = await import('../helpers/fs-source.ts');
    const { join } = await import('node:path');
    const { readFileSync } = await import('node:fs');
    const g = await analyze(new FsSource(join(FIXTURES, 'relego')));
    const withInput = g.features.filter((f) => f.artifacts.spec && /^\*\*Input\*\*/m.test(readFileSync(join(FIXTURES, 'relego', f.artifacts.spec), 'utf8'))).map((f) => f.id);
    expect(withInput.length).toBeGreaterThan(5);
    expect(g.nodes.filter((n) => n.kind === 'intent' && n.id.endsWith('/I0')).map((n) => n.featureId)).toEqual(withInput);
  });
});
