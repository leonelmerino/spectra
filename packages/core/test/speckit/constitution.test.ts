import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { parseConstitution } from '../../src/speckit/constitution.ts';
import { fixtureSource } from '../helpers/fs-source.ts';

const PATH = '.specify/memory/constitution.md';

describe('parseConstitution', () => {
  it('reads the principles under the principles section, with numeral, name, text and line', () => {
    const text = [
      '# Relego Constitution',
      '',
      '## Core Principles',
      '',
      '### I. Client/Server Separation',
      'The server owns the data.',
      'The CLI only calls it.',
      '',
      '### II. Zero-Config Onboarding',
      'No setup.',
      '',
      '## Technology Constraints',
      '### Not a principle',
    ].join('\n');
    const { nodes } = parseConstitution(PATH, text);
    expect(nodes.map((n) => [n.id, n.kind, n.label, n.attrs.numeral, n.attrs.name, n.loc!.line])).toEqual([
      ['principle:client-server-separation', 'principle', 'I. Client/Server Separation', 'I', 'Client/Server Separation', 5],
      ['principle:zero-config-onboarding', 'principle', 'II. Zero-Config Onboarding', 'II', 'Zero-Config Onboarding', 9],
    ]);
    expect(nodes[0]!.text).toBe('The server owns the data. The CLI only calls it.');
    expect(nodes[0]!.featureId).toBeUndefined();
  });

  it('accepts a (NON-NEGOTIABLE) suffix and reports headings it cannot read', () => {
    const text = ['## Core Principles', '### IV. Test-First (NON-NEGOTIABLE)', 'x', '### Untitled rule', 'y'].join('\n');
    const { nodes, unparsed } = parseConstitution(PATH, text);
    expect(nodes.map((n) => n.attrs.name)).toEqual(['Test-First']);
    expect(unparsed.map((u) => [u.line, u.reason])).toEqual([[4, 'principle heading without a roman numeral']]);
  });

  it.each([
    ['relego', 5],
    ['paper-repo', 5],
    ['spectra', 7],
    ['product-api', 0],
  ] as const)('%s has %i principles in its graph', async (name, count) => {
    const g = await analyze(fixtureSource(name));
    expect(g.nodes.filter((n) => n.kind === 'principle')).toHaveLength(count);
  });
});
