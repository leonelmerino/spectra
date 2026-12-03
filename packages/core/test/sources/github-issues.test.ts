import { describe, expect, it } from 'vitest';
import { GitHubSource } from '../../src/sources/github.ts';
import { fakeGitHubFetch } from '../helpers/fake-github.ts';
import { fixtureRoot } from '../helpers/fs-source.ts';

const repo = { owner: 'aau', repo: 'patrol', root: fixtureRoot('patrol-backlog') };

describe('GitHubSource.issues', () => {
  it('reads all issues and the sub-issues of items not covered by titles, with GET only', async () => {
    const calls: string[] = [];
    const src = await GitHubSource.open('https://github.com/aau/patrol', fakeGitHubFetch([repo], { calls }));
    const data = await src.issues();
    expect(data.issues.map((i) => i.number)).toContain(42);
    expect(data.subIssues).toEqual({ 20: [42] });
    expect(data.truncated).toBe(false);
    const issueCalls = calls.filter((c) => c.includes('/issues'));
    expect(issueCalls).toEqual([
      'https://api.github.com/repos/aau/patrol/issues?state=all&per_page=100&page=1',
      'https://api.github.com/repos/aau/patrol/issues/20/sub_issues?per_page=100',
    ]);
    // Read twice, fetched once
    await src.issues();
    expect(calls.filter((c) => c.includes('/issues'))).toHaveLength(2);
  });

  it('serves each issue as a virtual Markdown file', async () => {
    const src = await GitHubSource.open('https://github.com/aau/patrol', fakeGitHubFetch([repo]));
    expect(await src.read('issues/14.md')).toMatch(/^# MET-B-014 {2}Coverage gap detection during the shift\n\n/);
    expect(await src.read('src/monitoring/gaps.py')).toMatch(/detect_coverage_gaps/);
  });
});
