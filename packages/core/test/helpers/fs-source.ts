import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isIgnoredPath, type FileEntry, type RepoSource } from '../../src/sources/source.ts';

export const REPO_ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
export const FIXTURES = join(REPO_ROOT, 'fixtures', 'repos');
/** Spec Kit fixtures, each with an inventory in test/expected/ */
export const FIXTURE_NAMES = ['relego', 'paper-repo', 'product-api', 'spectra'] as const;
/** Spec Kit fixtures and the backlog fixture of feature 016 */
export type FixtureName = (typeof FIXTURE_NAMES)[number] | 'patrol-backlog';

export function fixtureRoot(name: FixtureName): string {
  if (name === 'spectra') return REPO_ROOT;
  // Committed synthetic fixtures (feature 016) live apart from the fetched ones.
  if (name === 'patrol-backlog') return join(REPO_ROOT, 'fixtures', 'backlog', name);
  return join(FIXTURES, name);
}

/** Node-only source over a directory on disk, used by tests. */
export class FsSource implements RepoSource {
  readonly kind = 'fs' as const;
  readonly label: string;
  private readonly root: string;

  constructor(root: string, label = root) {
    this.root = root;
    this.label = label;
  }

  async list(): Promise<FileEntry[]> {
    const out: FileEntry[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const abs = join(dir, name);
        const rel = relative(this.root, abs).split(sep).join('/');
        if (isIgnoredPath(rel)) continue;
        const st = statSync(abs);
        if (st.isDirectory()) walk(abs);
        else if (st.isFile()) out.push({ path: rel, size: st.size });
      }
    };
    walk(this.root);
    return out.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  }

  async read(path: string): Promise<string> {
    return readFileSync(join(this.root, path), 'utf8');
  }
}

export function fixtureSource(name: FixtureName): FsSource {
  return new FsSource(fixtureRoot(name), name);
}
