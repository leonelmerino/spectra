import type { IssueData } from '../backlog/issues.ts';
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
  /** The repository's issues, for backlog projects (feature 016); only sources on a host with issues have it. */
  issues?(): Promise<IssueData>;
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

/** Files Spectra reads even though they live in a hidden folder. */
export const ALWAYS_READ = ['.specify/memory/constitution.md'];

/** Folders never read from any source: VCS data, dependencies and agent tooling (except ALWAYS_READ and the folders leading to it). */
export function isIgnoredPath(path: string): boolean {
  if (ALWAYS_READ.some((a) => a === path || a.startsWith(`${path}/`))) return false;
  return path.split('/').some((seg) => seg.startsWith('.') || seg === 'node_modules');
}
