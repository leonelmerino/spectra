import { issuePath, issueText, itemsNeedingSubIssues, type Issue, type IssueData } from '../backlog/issues.ts';
import { isIgnoredPath, SourceError, type CodeChanges, type FileEntry, type RepoSource } from './source.ts';

export interface GitHubRef {
  owner: string;
  repo: string;
  ref: string | null;
}

/** Parses `https://github.com/owner/repo[.git][/tree|commit/<ref>]` (scheme optional). */
export function parseGitHubUrl(input: string): GitHubRef {
  const invalid = () => new SourceError('invalid-url', `Not a GitHub repository URL: "${input}"`);
  const s = input.trim();
  if (!s) throw invalid();
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    throw invalid();
  }
  if (!/^(www\.)?github\.com$/i.test(url.hostname)) throw invalid();
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length < 2) throw invalid();
  const owner = parts[0]!;
  const repo = parts[1]!.replace(/\.git$/, '');
  const ref = (parts[2] === 'tree' || parts[2] === 'commit') && parts.length > 3 ? parts.slice(3).join('/') : null;
  return { owner, repo, ref };
}

const API = 'https://api.github.com';
const RAW = 'https://raw.githubusercontent.com';
/** At most 10 pages of 100 issues and 20 sub-issue requests (feature 016, FR-008). */
export const MAX_ISSUE_PAGES = 10;
export const MAX_SUB_ISSUE_CALLS = 20;
const ISSUE_FILE = /^issues\/(\d+)\.md$/;
const encodePath = (p: string) => p.split('/').map(encodeURIComponent).join('/');

/** Public GitHub repository read through the REST API (2 calls) and raw.githubusercontent.com (research.md R1). */
export class GitHubSource implements RepoSource {
  readonly kind = 'github' as const;
  readonly label: string;
  readonly commit: string;
  readonly #owner: string;
  readonly #repo: string;
  readonly #fetch: typeof fetch;
  #files: Promise<FileEntry[]> | null = null;
  #issues: Promise<IssueData> | null = null;

  private constructor(owner: string, repo: string, label: string, commit: string, fetchImpl: typeof fetch) {
    this.#owner = owner;
    this.#repo = repo;
    this.label = label;
    this.commit = commit;
    this.#fetch = fetchImpl;
  }

  static async open(url: string, fetchImpl: typeof fetch = globalThis.fetch.bind(globalThis)): Promise<GitHubSource> {
    const { owner, repo, ref } = parseGitHubUrl(url);
    const base = `${API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
    const res = await request(fetchImpl, `${base}/commits/${encodePath(ref ?? 'HEAD')}`);
    if (res.status === 404 || res.status === 422) {
      const repoRes = await request(fetchImpl, base);
      throw repoRes.ok
        ? new SourceError('not-found', `No branch, tag or commit "${ref}" in ${owner}/${repo}`)
        : new SourceError('private-or-missing', `${owner}/${repo} does not exist or is private`);
    }
    if (!res.ok) throw new SourceError('network', `GitHub answered ${res.status}`);
    const { sha } = (await res.json()) as { sha: string };
    return new GitHubSource(owner, repo, `${owner}/${repo}@${ref ?? 'HEAD'}`, sha, fetchImpl);
  }

  list(): Promise<FileEntry[]> {
    this.#files ??= (async () => {
      const url = `${API}/repos/${encodeURIComponent(this.#owner)}/${encodeURIComponent(this.#repo)}/git/trees/${this.commit}?recursive=1`;
      const res = await request(this.#fetch, url);
      if (!res.ok) throw new SourceError('network', `GitHub answered ${res.status} listing files`);
      const body = (await res.json()) as { tree: { path: string; type: string; size?: number }[] };
      return body.tree
        .filter((e) => e.type === 'blob' && !isIgnoredPath(e.path))
        .map((e) => ({ path: e.path, size: e.size ?? 0 }))
        .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
    })();
    return this.#files;
  }

  /** Issues read with GET only; pull requests stay in the list and are skipped by the parser. */
  issues(): Promise<IssueData> {
    this.#issues ??= (async () => {
      const base = `${API}/repos/${encodeURIComponent(this.#owner)}/${encodeURIComponent(this.#repo)}/issues`;
      const issues: Issue[] = [];
      let truncated = false;
      for (let page = 1; ; page += 1) {
        if (page > MAX_ISSUE_PAGES) {
          truncated = true;
          break;
        }
        const res = await request(this.#fetch, `${base}?state=all&per_page=100&page=${page}`);
        if (!res.ok) throw new SourceError('network', `GitHub answered ${res.status} listing issues`);
        const batch = (await res.json()) as Issue[];
        issues.push(...batch);
        if (batch.length < 100) break;
      }
      const subIssues: Record<string, number[]> = {};
      const parents = itemsNeedingSubIssues(issues);
      if (parents.length > MAX_SUB_ISSUE_CALLS) truncated = true;
      for (const n of parents.slice(0, MAX_SUB_ISSUE_CALLS)) {
        const res = await request(this.#fetch, `${base}/${n}/sub_issues?per_page=100`);
        if (!res.ok) continue;
        const subs = (await res.json()) as Issue[];
        subIssues[String(n)] = subs.map((x) => x.number);
        for (const x of subs) if (!issues.some((i) => i.number === x.number)) issues.push(x);
      }
      return { issues, subIssues, truncated };
    })();
    return this.#issues;
  }

  /** One request to GitHub's compare (017 FR-007). GitHub lists at most 300 files. */
  async compare(base: string): Promise<CodeChanges> {
    const url = `${API}/repos/${encodeURIComponent(this.#owner)}/${encodeURIComponent(this.#repo)}/compare/${encodePath(base)}...${this.commit}`;
    const res = await request(this.#fetch, url);
    if (res.status === 404) throw new SourceError('not-found', `No branch, tag or commit "${base}" in ${this.#owner}/${this.#repo}`);
    if (!res.ok) throw new SourceError('network', `GitHub answered ${res.status} comparing ${base}`);
    const body = (await res.json()) as { total_commits?: number; files?: { filename: string; status: string; previous_filename?: string }[] };
    const files = (body.files ?? []).map((f) => ({ path: f.filename, status: f.status, ...(f.previous_filename ? { previous: f.previous_filename } : {}) }));
    return { base, head: this.commit, commits: body.total_commits ?? 0, files, truncated: files.length >= 300 };
  }

  async read(path: string): Promise<string> {
    const issue = ISSUE_FILE.exec(path);
    if (issue && !(await this.list()).some((f) => f.path === path)) {
      const found = (await this.issues()).issues.find((i) => i.number === Number(issue[1]));
      if (found && issuePath(found.number) === path) return issueText(found);
    }
    const url = `${RAW}/${encodeURIComponent(this.#owner)}/${encodeURIComponent(this.#repo)}/${this.commit}/${encodePath(path)}`;
    let res: Response;
    try {
      res = await this.#fetch(url);
    } catch {
      throw new SourceError('network', `Could not read ${path}`);
    }
    if (!res.ok) throw new SourceError('not-found', `Could not read ${path} (${res.status})`);
    return res.text();
  }
}

async function request(fetchImpl: typeof fetch, url: string): Promise<Response> {
  let res: Response;
  try {
    res = await fetchImpl(url, { headers: { Accept: 'application/vnd.github+json' } });
  } catch {
    throw new SourceError('network', 'Could not reach GitHub. Check the connection.');
  }
  if ((res.status === 403 || res.status === 429) && res.headers.get('x-ratelimit-remaining') === '0') {
    const reset = Number(res.headers.get('x-ratelimit-reset'));
    throw new SourceError(
      'rate-limited',
      'GitHub limits anonymous requests to 60 per hour. Try again later or choose a local folder.',
      Number.isFinite(reset) && reset > 0 ? new Date(reset * 1000) : undefined,
    );
  }
  return res;
}
