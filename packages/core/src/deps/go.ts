// Go imports of packages in the same module (research.md R11).
import type { TraceLink } from '../model/graph.ts';
import { dirOf, ImportLinks, normalizePath, type CodeText } from './shared.ts';

interface GoImport {
  alias: string | null;
  path: string;
  line: number;
}

export function goImports(content: string): GoImport[] {
  const out: GoImport[] = [];
  const lines = content.split(/\r?\n/);
  let inBlock = false;
  lines.forEach((text, i) => {
    if (inBlock) {
      if (/^\s*\)/.test(text)) inBlock = false;
      else {
        const m = /^\s*(?:([\w.]+)\s+)?"([^"]+)"/.exec(text);
        if (m) out.push({ alias: m[1] ?? null, path: m[2]!, line: i + 1 });
      }
      return;
    }
    if (/^import\s*\(/.test(text)) {
      inBlock = true;
      return;
    }
    const single = /^import\s+(?:([\w.]+)\s+)?"([^"]+)"/.exec(text);
    if (single) out.push({ alias: single[1] ?? null, path: single[2]!, line: i + 1 });
  });
  return out;
}

/** Exported identifiers declared at package level. */
export function goDeclared(content: string): Set<string> {
  const names = new Set<string>();
  for (const m of content.matchAll(/^func\s+(?:\([^)]*\)\s*)?([A-Z]\w*)/gm)) names.add(m[1]!);
  for (const m of content.matchAll(/^(?:type|var|const)\s+([A-Z]\w*)/gm)) names.add(m[1]!);
  for (const block of content.matchAll(/^(?:var|const|type)\s*\(([\s\S]*?)^\)/gm)) {
    for (const m of block[1]!.matchAll(/^\s+([A-Z]\w*)/gm)) names.add(m[1]!);
  }
  return names;
}

export function goDependencies(code: CodeText[], goMods: CodeText[]): TraceLink[] {
  const modules = goMods
    .map((m) => ({ dir: dirOf(m.path), name: /^module\s+(\S+)/m.exec(m.content)?.[1] }))
    .filter((m): m is { dir: string; name: string } => Boolean(m.name))
    .sort((a, b) => b.dir.length - a.dir.length);
  const goFiles = code.filter((f) => f.path.endsWith('.go'));
  const declared = new Map(goFiles.map((f) => [f.path, goDeclared(f.content)]));
  const links = new ImportLinks();

  for (const f of goFiles) {
    const mod = modules.find((m) => m.dir === '' || f.path.startsWith(`${m.dir}/`));
    if (!mod) continue;
    const lines = f.content.split(/\r?\n/);
    for (const imp of goImports(f.content)) {
      if (!imp.path.startsWith(`${mod.name}/`)) continue;
      const pkgDir = normalizePath(`${mod.dir}/${imp.path.slice(mod.name.length + 1)}`);
      const members = goFiles.filter((g) => dirOf(g.path) === pkgDir && !g.path.endsWith('_test.go'));
      const name = imp.alias && /^\w+$/.test(imp.alias) ? imp.alias : imp.path.slice(imp.path.lastIndexOf('/') + 1);
      const used = new Set([...f.content.matchAll(new RegExp(`\\b${name}\\.([A-Z]\\w*)`, 'g'))].map((m) => m[1]!));
      const hits = members
        .map((g) => ({ g, names: [...declared.get(g.path)!].filter((n) => used.has(n)).sort() }))
        .filter((h) => h.names.length);
      if (hits.length) {
        for (const h of hits) for (const n of h.names) links.add(f.path, h.g.path, n, imp.line, lines[imp.line - 1]!);
      } else {
        for (const g of members) links.add(f.path, g.path, imp.path, imp.line, lines[imp.line - 1]!);
      }
    }
  }
  return links.links();
}
