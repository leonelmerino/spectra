import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FsSource } from './fs-source.ts';

export interface FakeRepo {
  owner: string;
  repo: string;
  root: string;
  sha?: string;
  refs?: string[];
}

export interface FakeOptions {
  rateLimited?: boolean;
  calls?: string[];
}

interface IssuesFile {
  issues: { number: number }[];
  subIssues: Record<string, number[]>;
}

/** Issues of a fixture repository, from its `.issues.json` (feature 016); none when it has no such file. */
function issuesOf(root: string): IssuesFile {
  try {
    return JSON.parse(readFileSync(join(root, '.issues.json'), 'utf8')) as IssuesFile;
  } catch {
    return { issues: [], subIssues: {} };
  }
}

const STATUS: Record<string, string> = { A: 'added', M: 'modified', D: 'removed', R: 'renamed', C: 'copied', T: 'changed' };

/**
 * GitHub's compare of `base` with the fixture's head (feature 017): from `.compare.json` (keyed by base) when the
 * fixture has one, else from the fixture's own git history (the `spectra` fixture). Null when the base is unknown.
 */
function compareOf(root: string, base: string): unknown {
  const file = join(root, '.compare.json');
  if (existsSync(file)) return (JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>)[base] ?? null;
  try {
    const run = (...args: string[]) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' });
    run('cat-file', '-e', `${base}^{commit}`);
    const files = run('diff', '--name-status', '-M', base, 'HEAD')
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const [code, a, b] = line.split('\t');
        const status = STATUS[code![0]!] ?? 'modified';
        return status === 'renamed' ? { filename: b, previous_filename: a, status } : { filename: a, status };
      });
    return { status: 'ahead', total_commits: Number(run('rev-list', '--count', `${base}..HEAD`).trim()), files };
  } catch {
    return null;
  }
}

const DEFAULT_SHA = 'a'.repeat(40);

/** A fetch that answers like api.github.com and raw.githubusercontent.com, from directories on disk. */
export function fakeGitHubFetch(repos: FakeRepo[], opts: FakeOptions = {}): typeof fetch {
  return async (input: Parameters<typeof fetch>[0]): Promise<Response> => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    opts.calls?.push(url.href);
    const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
      new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

    if (url.host === 'api.github.com') {
      if (opts.rateLimited) {
        return json({ message: 'API rate limit exceeded' }, 403, {
          'x-ratelimit-remaining': '0',
          'x-ratelimit-reset': '1800000000',
        });
      }
      const cm = url.pathname.match(/^\/repos\/([^/]+)\/([^/]+)\/compare\/(.+)\.\.\.(.+)$/);
      const cr = cm && repos.find((x) => x.owner === cm[1] && x.repo === cm[2]);
      if (cm) {
        if (!cr) return json({ message: 'Not Found' }, 404);
        const answer = compareOf(cr.root, decodeURIComponent(cm[3]!));
        return answer ? json(answer) : json({ message: 'Not Found' }, 404);
      }
      const im = url.pathname.match(/^\/repos\/([^/]+)\/([^/]+)\/issues(?:\/(\d+)\/sub_issues)?$/);
      const ir = im && repos.find((x) => x.owner === im[1] && x.repo === im[2]);
      if (im) {
        if (!ir) return json({ message: 'Not Found' }, 404);
        const data = issuesOf(ir.root);
        if (im[3]) return json((data.subIssues[im[3]] ?? []).map((n) => data.issues.find((i) => i.number === n)).filter(Boolean));
        const perPage = Number(url.searchParams.get('per_page') ?? 30);
        const page = Number(url.searchParams.get('page') ?? 1);
        return json(data.issues.slice((page - 1) * perPage, page * perPage));
      }
      const m = url.pathname.match(/^\/repos\/([^/]+)\/([^/]+)(?:\/(commits|git\/trees)\/(.+))?$/);
      const r = m && repos.find((x) => x.owner === m[1] && x.repo === m[2]);
      if (!m || !r) return json({ message: 'Not Found' }, 404);
      const sha = r.sha ?? DEFAULT_SHA;
      if (!m[3]) return json({ full_name: `${r.owner}/${r.repo}`, default_branch: 'main' });
      if (m[3] === 'commits') {
        const ref = decodeURIComponent(m[4]!);
        if (ref === 'HEAD' || ref === sha || (r.refs ?? ['main']).includes(ref)) return json({ sha });
        return json({ message: `No commit found for SHA: ${ref}` }, 422);
      }
      if (m[4] !== sha) return json({ message: 'Not Found' }, 404);
      const files = await new FsSource(r.root).list();
      return json({
        sha,
        truncated: false,
        tree: files.map((f) => ({ path: f.path, type: 'blob', size: f.size })),
      });
    }

    if (url.host === 'raw.githubusercontent.com') {
      const [, owner, repo, sha, ...rest] = url.pathname.split('/');
      const r = repos.find((x) => x.owner === owner && x.repo === repo);
      if (!r || sha !== (r.sha ?? DEFAULT_SHA)) return new Response('404: Not Found', { status: 404 });
      try {
        return new Response(readFileSync(join(r.root, decodeURIComponent(rest.join('/'))), 'utf8'));
      } catch {
        return new Response('404: Not Found', { status: 404 });
      }
    }

    return new Response('unexpected host', { status: 500 });
  };
}
