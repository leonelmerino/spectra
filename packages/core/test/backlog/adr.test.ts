import { describe, expect, it } from 'vitest';
import { adrLinks, isAdrPath, parseAdr } from '../../src/backlog/adr.ts';
import type { TraceNode } from '../../src/model/graph.ts';

const story = (featureId: string, itemId: string): TraceNode => ({ id: `${featureId}/${itemId}`, kind: 'story', featureId, label: itemId, attrs: { itemId } });

describe('isAdrPath', () => {
  it('accepts numbered files under a folder named adr, with or without .md', () => {
    expect(isAdrPath('docs/docs/adr/0014-hash-chained-event-store.md')).toBe(true);
    expect(isAdrPath('docs/docs/adr/0015-shift-boundery-decision')).toBe(true);
    expect(isAdrPath('docs/docs/adr/index.md')).toBe(false);
    expect(isAdrPath('docs/decisions/0001-x.md')).toBe(false);
  });
});

describe('parseAdr', () => {
  it('reads number, title, status and related items in both bold styles', () => {
    const a = parseAdr('docs/adr/0002-store.md', '# ADR 0002. Append-only event store.\n\n**Status:** Proposed\n\n**Related backlog items:** MET-B-020, MET-B-021\n')!;
    expect(a.node).toMatchObject({ id: 'adr:0002', kind: 'principle', label: 'ADR 0002. Append-only event store', loc: { path: 'docs/adr/0002-store.md', line: 1 } });
    expect(a.node.attrs).toMatchObject({ numeral: '0002', name: 'Append-only event store', status: 'Proposed' });
    expect(a.related).toEqual({ ids: ['MET-B-020', 'MET-B-021'], line: 5, excerpt: '**Related backlog items:** MET-B-020, MET-B-021' });
  });

  it('reads related items written on the lines after the field, up to a blank line', () => {
    const a = parseAdr('adr/0004-contract.md', '# ADR POSITIONING INTERFACE CONTRACT.\n\n**Status.** Accepted\n\n**Related backlog items.**  \nB-002\n\nBlocks: B-003\n')!;
    expect(a.node.label).toBe('ADR 0004. POSITIONING INTERFACE CONTRACT');
    expect(a.related).toEqual({ ids: ['B-002'], line: 5, excerpt: '**Related backlog items.** B-002' });
  });

  it('takes the number from the file name when the heading has none', () => {
    const a = parseAdr('adr/0007-database.md', '# PostgreSQL as database\n\n**Status.** Accepted by the team\n')!;
    expect(a.node.label).toBe('ADR 0007. PostgreSQL as database');
    expect(a.node.attrs.status).toBe('Accepted');
    expect(a.related).toBeNull();
  });
});

describe('adrLinks', () => {
  const stories = [story('001', 'MET-B-001'), story('001', 'MET-B-002'), story('008', 'MET-B-020')];
  const parse = (status: string, related: string) => parseAdr('adr/0001-x.md', `# ADR 0001. X\n\n**Status.** ${status}\n\n**Related backlog items.** ${related}\n`)!;

  it('relates an ADR once to each feature of its items, with the status mapped', () => {
    expect(adrLinks([parse('Accepted', 'MET-B-001, MET-B-002, MET-B-020')], stories)).toEqual([
      expect.objectContaining({ id: 'complies:feature:001->adr:0001', from: 'feature:001', to: 'adr:0001', status: 'pass', provenance: 'explicit', matched: ['MET-B-001', 'MET-B-002'] }),
      expect.objectContaining({ id: 'complies:feature:008->adr:0001', status: 'pass', matched: ['MET-B-020'], evidence: [{ path: 'adr/0001-x.md', line: 5, excerpt: '**Related backlog items.** MET-B-001, MET-B-002, MET-B-020' }] }),
    ]);
  });

  it('maps Proposed to deferred and Superseded to deviation, and matches short ids', () => {
    expect(adrLinks([parse('Proposed', 'B-020')], stories).map((l) => [l.from, l.status])).toEqual([['feature:008', 'deferred']]);
    expect(adrLinks([parse('Superseded by [0012](0012.md)', 'MET-B-001')], stories).map((l) => l.status)).toEqual(['deviation']);
  });

  it('gives no link when no item is known', () => {
    expect(adrLinks([parse('Accepted', 'MET-B-999')], stories)).toEqual([]);
  });
});
