import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { LocalSource } from '../../src/sources/local.ts';
import { fixtureRoot, fixtureSource } from '../helpers/fs-source.ts';

function picked(rootName: string, paths: string[], contentRoot?: string): File[] {
  return paths.map((p) => {
    const body = contentRoot ? readFileSync(join(contentRoot, p)) : 'x';
    const f = new File([body], p.split('/').at(-1)!);
    Object.defineProperty(f, 'webkitRelativePath', { value: `${rootName}/${p}` });
    return f;
  });
}

describe('LocalSource', () => {
  it('strips the picked folder name and drops dot-folders and node_modules', async () => {
    const src = new LocalSource(
      picked('relego', ['README.md', 'src/a.cs', '.git/HEAD', '.claude/x.md', 'web/node_modules/y/index.js']),
    );
    expect(src.kind).toBe('local');
    expect(src.label).toBe('relego');
    expect((await src.list()).map((f) => f.path)).toEqual(['README.md', 'src/a.cs']);
  });

  it('produces the same graph as the fixture on disk', async () => {
    const disk = fixtureSource('paper-repo');
    const paths = (await disk.list()).map((f) => f.path);
    const src = new LocalSource(picked('paper-repo', paths, fixtureRoot('paper-repo')));
    const g = await analyze(src);
    expect(g.nodes).toEqual((await analyze(disk)).nodes);
    expect(g.source).toMatchObject({ kind: 'local', label: 'paper-repo' });
  });

  it('exposes no way to write (FR-004)', () => {
    const src = new LocalSource([]);
    const methods = Object.getOwnPropertyNames(Object.getPrototypeOf(src)).filter((m) => m !== 'constructor');
    expect(methods.sort()).toEqual(['list', 'read']);
  });

  it('rejects reading a file that was not picked', async () => {
    await expect(new LocalSource([]).read('nope.txt')).rejects.toThrow();
  });
});
