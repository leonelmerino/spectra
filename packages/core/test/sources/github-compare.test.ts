import { describe, expect, it } from 'vitest';
import { GitHubSource } from '../../src/sources/github.ts';
import { fakeGitHubFetch } from '../helpers/fake-github.ts';
import { fixtureRoot } from '../helpers/fs-source.ts';

const spectra = { owner: 'leonelmerino', repo: 'spectra', root: fixtureRoot('spectra') };

describe('GitHubSource.compare (017 FR-007)', () => {
  it('reads the files changed since a base with one request', async () => {
    const calls: string[] = [];
    const src = await GitHubSource.open('https://github.com/leonelmerino/spectra', fakeGitHubFetch([spectra], { calls }));
    const before = calls.length;
    const c = await src.compare('5db3543');
    expect(calls.slice(before)).toEqual([`https://api.github.com/repos/leonelmerino/spectra/compare/5db3543...${src.commit}`]);
    expect(c.base).toBe('5db3543');
    expect(c.head).toBe(src.commit);
    expect(c.commits).toBeGreaterThan(10);
    expect(c.truncated).toBe(false);
    expect(c.files).toContainEqual({ path: 'packages/core/src/backlog/issues.ts', status: 'added' });
    expect(c.files).toContainEqual({ path: 'packages/core/src/analyze.ts', status: 'modified' });
  });

  it('says when the base does not exist', async () => {
    const src = await GitHubSource.open('https://github.com/leonelmerino/spectra', fakeGitHubFetch([spectra]));
    await expect(src.compare('no-such-ref')).rejects.toMatchObject({ reason: 'not-found', message: 'No branch, tag or commit "no-such-ref" in leonelmerino/spectra' });
  });
});
