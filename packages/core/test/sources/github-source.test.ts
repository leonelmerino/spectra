import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { GitHubSource, parseGitHubUrl } from '../../src/sources/github.ts';
import { SourceError } from '../../src/sources/source.ts';
import { fakeGitHubFetch } from '../helpers/fake-github.ts';
import { fixtureRoot, fixtureSource } from '../helpers/fs-source.ts';

const relego = { owner: 'krusty93', repo: 'relego', root: fixtureRoot('relego'), refs: ['main', 'v1'] };

describe('parseGitHubUrl', () => {
  it.each([
    ['https://github.com/krusty93/relego', { owner: 'krusty93', repo: 'relego', ref: null }],
    ['https://github.com/krusty93/relego/', { owner: 'krusty93', repo: 'relego', ref: null }],
    ['github.com/krusty93/relego.git', { owner: 'krusty93', repo: 'relego', ref: null }],
    ['https://github.com/krusty93/relego/tree/feature/x', { owner: 'krusty93', repo: 'relego', ref: 'feature/x' }],
    ['https://github.com/krusty93/relego/commit/6adcca1', { owner: 'krusty93', repo: 'relego', ref: '6adcca1' }],
  ])('parses %s', (url, expected) => {
    expect(parseGitHubUrl(url)).toEqual(expected);
  });

  it.each(['', 'https://gitlab.com/a/b', 'https://github.com/only-owner', 'not a url'])('rejects %j', (url) => {
    expect(() => parseGitHubUrl(url)).toThrowError(expect.objectContaining({ reason: 'invalid-url' }));
  });
});

describe('GitHubSource', () => {
  it('resolves the ref to a commit and lists and reads files with two API calls', async () => {
    const calls: string[] = [];
    const src = await GitHubSource.open('https://github.com/krusty93/relego', fakeGitHubFetch([relego], { calls }));
    expect(src.kind).toBe('github');
    expect(src.label).toBe('krusty93/relego@HEAD');
    expect(src.commit).toBe('a'.repeat(40));
    const files = await src.list();
    expect(files).toEqual(await fixtureSource('relego').list());
    expect(await src.read('specs/004-rest-api-storage/spec.md')).toContain('REST API');
    expect(calls.filter((c) => c.startsWith('https://api.github.com/'))).toHaveLength(2);
  });

  it('produces the same graph as reading the folder from disk', async () => {
    const src = await GitHubSource.open('https://github.com/krusty93/relego/tree/v1', fakeGitHubFetch([relego]));
    const fromGitHub = await analyze(src);
    const fromDisk = await analyze(fixtureSource('relego'));
    expect(fromGitHub.nodes).toEqual(fromDisk.nodes);
    expect(fromGitHub.source).toMatchObject({ kind: 'github', label: 'krusty93/relego@v1', commit: 'a'.repeat(40) });
  });

  it('distinguishes a missing ref from a missing or private repository', async () => {
    const f = fakeGitHubFetch([relego]);
    await expect(GitHubSource.open('https://github.com/krusty93/relego/tree/nope', f)).rejects.toMatchObject({
      reason: 'not-found',
    });
    await expect(GitHubSource.open('https://github.com/someone/private-repo', f)).rejects.toMatchObject({
      reason: 'private-or-missing',
    });
  });

  it('reports the rate limit with its reset time', async () => {
    const err = await GitHubSource.open('https://github.com/krusty93/relego', fakeGitHubFetch([relego], { rateLimited: true })).catch((e) => e);
    expect(err).toBeInstanceOf(SourceError);
    expect(err.reason).toBe('rate-limited');
    expect(err.resetAt).toEqual(new Date(1800000000 * 1000));
  });

  it('reports network failures', async () => {
    const failing = (async () => {
      throw new TypeError('Failed to fetch');
    }) as typeof fetch;
    await expect(GitHubSource.open('https://github.com/krusty93/relego', failing)).rejects.toMatchObject({ reason: 'network' });
  });

  it('warns when the repository has more than 1,000 files', async () => {
    const big = {
      kind: 'fs' as const,
      label: 'big',
      list: async () => Array.from({ length: 1001 }, (_, i) => ({ path: `src/f${i}.ts`, size: 1 })),
      read: async () => '',
    };
    const g = await analyze(big);
    expect(g.warnings).toEqual([{ code: 'too-large', message: expect.stringContaining('1001') }]);
    expect(g.source.fileCount).toBe(1001);
  });
});
