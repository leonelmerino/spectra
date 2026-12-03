import { describe, expect, it } from 'vitest';
import { parseIntent, parseSpecIntent } from '../../src/speckit/intent.ts';
import { INTENT_REPO } from '../helpers/mem-source.ts';

describe('parseIntent (018 FR-001)', () => {
  const parsed = parseIntent('specs/001-base/intent.md', INTENT_REPO['specs/001-base/intent.md']!, '001');

  it('reads entries with their step, date, text and targets', () => {
    expect(parsed.entries.map(({ id, step, date, text, targets, loc }) => [id, step, date, text, targets, loc.line])).toEqual([
      ['001/I1', 'specify', '2026-12-01', 'Show the alpha total.', ['001/US1', '001/FR-001'], 5],
      ['001/I2', 'clarify', '2026-12-01', 'Keep beta records too.', ['001/FR-001', '001/FR-002'], 9],
      ['001/I3', 'clarify', '2026-12-02', 'Something else.', ['001/FR-404'], 10],
      ['001/I4', 'review', '2026-12-02', 'The total reads badly.', ['001/FR-001', '002'], 15],
    ]);
  });

  it('reports a repeated id', () => {
    expect(parsed.unparsed).toEqual([{ path: 'specs/001-base/intent.md', line: 11, text: '- **I1**: A repeated id.', reason: 'duplicate id I1' }]);
  });

  it('reads project intent, entries without date or targets, and principle numerals', () => {
    const p = parseIntent('.specify/memory/intent.md', INTENT_REPO['.specify/memory/intent.md']!, null);
    expect(p.entries.map(({ id, step, date, targets }) => [id, step, date, targets])).toEqual([
      ['project/I1', 'constitution', '2026-12-01', ['P-I']],
      ['project/I2', 'constitution', undefined, []],
    ]);
  });

  it('expands ranges with en dashes, two dots or hyphens, and keeps letter suffixes', () => {
    const p = parseIntent('i.md', '## Plan\n\n- **I1**: x → FR-003..FR-005, SC-001-SC-002, FR-005a, us2\n', '009');
    expect(p.entries[0]!.targets).toEqual(['009/FR-003', '009/FR-004', '009/FR-005', '009/SC-001', '009/SC-002', '009/FR-005A', '009/US2']);
  });
});

describe('parseSpecIntent (018 FR-003)', () => {
  it('reads the Input line and the clarification answers as intent without targets', () => {
    const p = parseSpecIntent('specs/002-change/spec.md', INTENT_REPO['specs/002-change/spec.md']!, '002');
    expect(p.map(({ id, step, text, targets, loc }) => [id, step, text, targets, loc.line])).toEqual([
      ['002/I0', 'specify', 'Show gamma, and stop storing beta.', [], 5],
      ['002/Q1', 'clarify', 'Keep old beta records? → No, drop them.', [], 11],
    ]);
  });

  it('reads "User request", and only the first Input line, skipping a template placeholder', () => {
    const p = parseSpecIntent('s.md', '**Input**: User description: "$ARGUMENTS"\n**Input**: User request: "Add Kobo."\n**Input**: User description: "Again"\n', '012');
    expect(p.map((e) => [e.id, e.text])).toEqual([['012/I0', 'Add Kobo.']]);
  });

  it('finds nothing in a spec without them', () => {
    expect(parseSpecIntent('s.md', '# Feature Specification: X\n', '001')).toEqual([]);
  });
});
