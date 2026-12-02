import type { SourceKind } from '../model/graph.ts';

export interface FileEntry {
  /** POSIX path relative to the repository root */
  path: string;
  size: number;
}

/** Read-only access to a repository (Constitution II): there are no write methods. */
export interface RepoSource {
  readonly kind: SourceKind;
  readonly label: string;
  readonly commit?: string;
  list(): Promise<FileEntry[]>;
  read(path: string): Promise<string>;
}

export type SourceErrorReason =
  | 'invalid-url'
  | 'not-found'
  | 'private-or-missing'
  | 'rate-limited'
  | 'network';

export class SourceError extends Error {
  readonly reason: SourceErrorReason;
  readonly resetAt?: Date;

  constructor(reason: SourceErrorReason, message: string, resetAt?: Date) {
    super(message);
    this.name = 'SourceError';
    this.reason = reason;
    if (resetAt) this.resetAt = resetAt;
  }
}

/** Folders never read from any source: VCS data, dependencies and agent tooling. */
export function isIgnoredPath(path: string): boolean {
  return path.split('/').some((seg) => seg.startsWith('.') || seg === 'node_modules');
}
