import { isIgnoredPath, SourceError, type FileEntry, type RepoSource } from './source.ts';

/** What `<input webkitdirectory>` yields for each picked file. */
export interface PickedFile {
  readonly webkitRelativePath: string;
  readonly size: number;
  text(): Promise<string>;
}

/** A folder picked in the browser (research.md R2). Read-only by construction. */
export class LocalSource implements RepoSource {
  readonly kind = 'local' as const;
  readonly label: string;
  readonly #files = new Map<string, PickedFile>();

  constructor(files: Iterable<PickedFile>) {
    let root: string | null = null;
    for (const f of files) {
      const rel = f.webkitRelativePath;
      const slash = rel.indexOf('/');
      root ??= slash > 0 ? rel.slice(0, slash) : null;
      const path = slash > 0 ? rel.slice(slash + 1) : rel;
      if (path && !isIgnoredPath(path)) this.#files.set(path, f);
    }
    this.label = root ?? 'local folder';
  }

  async list(): Promise<FileEntry[]> {
    return [...this.#files]
      .map(([path, f]) => ({ path, size: f.size }))
      .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  }

  async read(path: string): Promise<string> {
    const f = this.#files.get(path);
    if (!f) throw new SourceError('not-found', `${path} was not in the picked folder`);
    return f.text();
  }
}
