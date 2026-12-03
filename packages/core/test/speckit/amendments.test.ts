import { describe, expect, it } from 'vitest';
import { parseAmendments } from '../../src/speckit/amendments.ts';
import { parseSpec } from '../../src/speckit/spec-parser.ts';
import { CHANGE_REPO } from '../helpers/mem-source.ts';

const SPEC = CHANGE_REPO['specs/002-change/spec.md']!;

describe('parseAmendments', () => {
  it('reads MODIFIES, REMOVES and WITHDRAWS lines in any case, bold or not, with their reason', () => {
    const { amendments } = parseAmendments('specs/002-change/spec.md', SPEC);
    expect(amendments.map(({ op, target, reason, loc }) => [op, target, reason, loc.line])).toEqual([
      ['modifies', '001/FR-001', 'The alpha total excludes cancelled items.', 15],
      ['removes', '001/FR-002', 'Beta records are no longer stored.', 16],
      ['modifies', '001/FR-999', 'No such requirement.', 17],
    ]);
  });

  it('reports other list items of the section as not understood', () => {
    expect(parseAmendments('s.md', SPEC).unparsed).toEqual([
      { path: 's.md', line: 18, text: '- Not an amendment line', reason: 'amendment without MODIFIES, REMOVES or WITHDRAWS and a target' },
    ]);
  });

  it('reads a feature target and ignores text outside the section', () => {
    const { amendments } = parseAmendments('s.md', '## Amendments\n\n- **WITHDRAWS 002**: AI is not needed.\n\n## Next\n\n- MODIFIES 001/FR-001\n');
    expect(amendments).toEqual([{ op: 'withdraws', target: '002', reason: 'AI is not needed.', loc: { path: 's.md', line: 3 }, text: '- **WITHDRAWS 002**: AI is not needed.' }]);
  });
});

describe('parseSpec status', () => {
  it('reads the Status line', () => {
    expect(parseSpec('a.md', CHANGE_REPO['specs/003-gone/spec.md']!, '003').status).toBe('Withdrawn (2026-12-02)');
    expect(parseSpec('a.md', '# Feature Specification: X\n', '001').status).toBeNull();
  });
});
