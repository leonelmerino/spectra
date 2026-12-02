// File → file dependency links for all supported languages (FR-021).
import type { TraceLink } from '../model/graph.ts';
import { csharpDependencies } from './csharp.ts';
import { goDependencies } from './go.ts';
import { jsDependencies } from './js.ts';
import type { CodeText } from './shared.ts';

export type { CodeText } from './shared.ts';

/** `code` are the code files; `goMods` the go.mod files of the repository. */
export function dependencyLinks(code: CodeText[], goMods: CodeText[]): TraceLink[] {
  const paths = new Set(code.map((c) => c.path));
  return [...jsDependencies(code, paths), ...goDependencies(code, goMods), ...csharpDependencies(code)];
}
