import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { codeTree, findCodeNode, type CodeNode } from '../../src/view/code-tree.ts';
import { indexTrace } from '../../src/view/trace-index.ts';
import { fixtureRoot, fixtureSource } from '../helpers/fs-source.ts';
import { ALL, twoFeatures } from './fixture-graph.ts';

const flat = (n: CodeNode): [string, number, string][] => [[n.id, n.lines, n.state], ...n.children.flatMap(flat)];

describe('codeTree', () => {
  it('nests folders and files, sums lines and takes the strongest link state', () => {
    const root = codeTree(indexTrace(twoFeatures(), { feature: null, provenance: ALL }));
    expect(flat(root)).toEqual([
      ['dir:', 165, 'explicit'],
      ['dir:src', 160, 'explicit'],
      ['dir:src/api', 150, 'explicit'],
      ['file:src/api/add.ts', 50, 'inferred'],
      ['file:src/api/search.ts', 100, 'explicit'],
      ['file:src/main.ts', 10, 'explicit'],
      ['file:README.sh', 5, 'explicit'],
    ]);
    expect(root.name).toBe('');
    expect(findCodeNode(root, 'src/api')?.name).toBe('api');
  });

  it('follows the provenance filter', () => {
    const root = codeTree(indexTrace(twoFeatures(), { feature: null, provenance: new Set(['inferred']) }));
    expect(findCodeNode(root, 'src/api/search.ts')!.state).toBe('inferred');
    expect(findCodeNode(root, 'src/main.ts')!.state).toBe('none');
    expect(findCodeNode(root, 'README.sh')!.state).toBe('none');
  });

  it('follows the feature filter', () => {
    const root = codeTree(indexTrace(twoFeatures(), { feature: '002', provenance: ALL }));
    expect(findCodeNode(root, 'README.sh')!.state).toBe('explicit');
    expect(findCodeNode(root, 'src')!.state).toBe('none');
  });
});

describe('lines of code', () => {
  it('counts the lines of every code file', async () => {
    const g = await analyze(fixtureSource('relego'));
    const path = 'src/Relego.Server/Program.cs';
    const text = readFileSync(join(fixtureRoot('relego'), path), 'utf8');
    const expected = text.split(/\r?\n/).length - (text.endsWith('\n') ? 1 : 0);
    expect(g.nodes.find((n) => n.id === `file:${path}`)!.attrs.lines).toBe(expected);
    expect(g.nodes.filter((n) => n.kind === 'file').every((n) => typeof n.attrs.lines === 'number')).toBe(true);
  });
});
