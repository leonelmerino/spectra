// JS/TS relative imports (research.md R11).
import type { TraceLink } from '../model/graph.ts';
import { dirOf, ImportLinks, normalizePath, type CodeText } from './shared.ts';

export const JS_FILE = /\.(?:[mc]?[jt]sx?|svelte|vue)$/;
const SPECIFIER = /(?:\bfrom|\bimport|\brequire\(|\bimport\()\s*['"](\.{1,2}\/[^'"]+)['"]/g;
const EXTENSIONS = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs', '.svelte', '.vue'];

export function jsImports(content: string): { specifier: string; line: number }[] {
  const out: { specifier: string; line: number }[] = [];
  content.split(/\r?\n/).forEach((text, i) => {
    for (const m of text.matchAll(SPECIFIER)) out.push({ specifier: m[1]!, line: i + 1 });
  });
  return out;
}

export function resolveJsImport(from: string, specifier: string, paths: ReadonlySet<string>): string | null {
  const base = normalizePath(`${dirOf(from)}/${specifier}`);
  const candidates = [base, ...EXTENSIONS.map((e) => base + e), ...EXTENSIONS.map((e) => `${base}/index${e}`)];
  const js = /^(.*)\.[mc]?js$/.exec(base);
  if (js) candidates.push(...['.ts', '.tsx', '.mts', '.cts'].map((e) => js[1] + e));
  return candidates.find((c) => paths.has(c)) ?? null;
}

export function jsDependencies(code: CodeText[], paths: ReadonlySet<string>): TraceLink[] {
  const links = new ImportLinks();
  for (const f of code) {
    if (!JS_FILE.test(f.path)) continue;
    const lines = f.content.split(/\r?\n/);
    for (const imp of jsImports(f.content)) {
      const to = resolveJsImport(f.path, imp.specifier, paths);
      if (to) links.add(f.path, to, imp.specifier, imp.line, lines[imp.line - 1]!);
    }
  }
  return links.links();
}
