import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { normalizeStatus, parseConstitutionCheck } from '../../src/speckit/constitution-check.ts';
import { parseConstitution } from '../../src/speckit/constitution.ts';
import { fixtureSource } from '../helpers/fs-source.ts';

const principles = parseConstitution(
  '.specify/memory/constitution.md',
  [
    '## Core Principles',
    '### I. Client/Server Separation',
    '### II. Zero-Config Onboarding',
    '### III. Local Processing Only',
    '### IV. Tests Ship with the Code',
    '### V. Simplicity Over Premature Generalization',
  ].join('\n'),
).nodes;
const PLAN = 'specs/004-x/plan.md';

describe('parseConstitutionCheck', () => {
  const plan = [
    '# Plan',
    '## Constitution Check',
    '',
    '| Principle | Status | Notes |',
    '|-----------|--------|-------|',
    '| I. Client/Server Separation | **PASS** | server side |',
    '| II. CLI-First, No GUI | **PASS** | no GUI |',
    '| III. Zero-Config Onboarding | JUSTIFIED DEVIATION | needs a key |',
    '| V. Tests Ship with Code | PASS (with note) | |',
    '| VI. Simplicity / YAGNI | PASS | Dapper |',
    '| Tech: SQLite only | **PASS** | |',
    '',
    '| Another | table |',
  ].join('\n');

  it('links the feature to principles matched by name, with status and the row as evidence', () => {
    const r = parseConstitutionCheck(PLAN, plan, '004', principles)!;
    expect(r.links.map((l) => [l.from, l.to, l.status, l.evidence[0]!.line])).toEqual([
      ['feature:004', 'principle:client-server-separation', 'pass', 6],
      ['feature:004', 'principle:zero-config-onboarding', 'deviation', 8],
      ['feature:004', 'principle:tests-ship-with-the-code', 'pass-with-note', 9],
      ['feature:004', 'principle:simplicity-over-premature-generalization', 'pass', 10],
    ]);
    expect(r.links[0]).toMatchObject({ kind: 'complies', provenance: 'explicit', matched: ['I. Client/Server Separation'] });
  });

  it('separates stale principle references from other constraints', () => {
    const r = parseConstitutionCheck(PLAN, plan, '004', principles)!;
    expect(r.stale.map((s) => [s.text, s.loc.line])).toEqual([['II. CLI-First, No GUI', 7]]);
    expect(r.other).toEqual(['Tech: SQLite only']);
  });

  it('finds the status column by its header, wherever it is', () => {
    const spectra = ['## Constitution Check', '| Principle | How this plan complies | Status |', '|---|---|---|', '| I. Client/Server Separation | yes | ✅ |'].join('\n');
    expect(parseConstitutionCheck(PLAN, spectra, '004', principles)!.links[0]!.status).toBe('pass');
  });

  it('returns null when the plan has no Constitution Check', () => {
    expect(parseConstitutionCheck(PLAN, '# Plan\n\n## Summary\ntext', '004', principles)).toBeNull();
  });

  it.each([
    ['**PASS**', 'pass'],
    ['✅ PASS', 'pass'],
    ['PASS (with note)', 'pass-with-note'],
    ['⚠️ DEFERRED', 'deferred'],
    ['⚠️ SIMPLIFIED', 'simplified'],
    ['JUSTIFIED DEVIATION', 'deviation'],
    ['FAIL', 'fail'],
    ['n/a', 'other'],
  ])('status %s → %s', (cell, status) => {
    expect(normalizeStatus(cell)).toBe(status);
  });
});

describe('relego', () => {
  it('004 complies with Client/Server Separation and cites the removed "CLI-First" principle', async () => {
    const g = await analyze(fixtureSource('relego'));
    expect(g.links.some((l) => l.kind === 'complies' && l.from === 'feature:004' && l.to === 'principle:client-server-separation' && l.status === 'pass')).toBe(true);
    expect(g.gaps.some((x) => x.kind === 'stale-principle' && x.featureId === '004' && x.message.includes('CLI-First'))).toBe(true);
  });
});
