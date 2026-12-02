// C# dependencies by usage of namespace-level types (research.md R11).
import type { TraceLink } from '../model/graph.ts';
import { ImportLinks, type CodeText } from './shared.ts';

const USING = /^\s*(?:global\s+)?using\s+(?:static\s+)?([\w.]+)\s*;/;
const TYPE_DECL = /\b(?:class|record|interface|enum|struct)\s+([A-Z]\w*)/g;

/** Removes comments and string literals, so braces and names inside them do not count. */
export function stripCSharp(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, ' ')
    .replace(/@?\$?"(?:[^"\\\n]|\\.)*"/g, '""');
}

/** Types declared at namespace level: depth 0 with a file-scoped namespace, 1 with a block namespace. */
export function topLevelTypes(text: string): Set<string> {
  const body = stripCSharp(text);
  const fileScoped = /^\s*namespace\s+[\w.]+\s*;/m.test(body);
  const blockNs = !fileScoped && /^\s*namespace\s+[\w.]+/m.test(body);
  const level = blockNs ? 1 : 0;
  const out = new Set<string>();
  let depth = 0;
  for (const m of body.matchAll(/[{}]|\b(?:class|record|interface|enum|struct)\s+([A-Z]\w*)/g)) {
    if (m[0] === '{') depth += 1;
    else if (m[0] === '}') depth -= 1;
    else if (depth === level) out.add(m[1]!);
  }
  return out;
}

interface CsFile {
  path: string;
  lines: string[];
  ns: string;
  usings: string[];
  own: Set<string>;
}

export function csharpDependencies(code: CodeText[]): TraceLink[] {
  const files: CsFile[] = [];
  const declaredBy = new Map<string, { ns: string; path: string }[]>();
  const globalUsings = new Set<string>();

  for (const f of code) {
    if (!f.path.endsWith('.cs')) continue;
    const text = f.content.replace(/^﻿/, '');
    const ns = /^\s*namespace\s+([\w.]+)/m.exec(text)?.[1] ?? '';
    const lines = text.split(/\r?\n/);
    const usings: string[] = [];
    for (const l of lines) {
      const m = USING.exec(l);
      if (!m) continue;
      usings.push(m[1]!);
      if (/^\s*global\s+using/.test(l)) globalUsings.add(m[1]!);
    }
    files.push({ path: f.path, lines, ns, usings, own: new Set([...stripCSharp(text).matchAll(TYPE_DECL)].map((m) => m[1]!)) });
    for (const t of topLevelTypes(text)) declaredBy.set(t, [...(declaredBy.get(t) ?? []), { ns, path: f.path }]);
  }

  const links = new ImportLinks();
  for (const f of files) {
    const parts = f.ns.split('.');
    const candidates = new Set([...f.usings, ...globalUsings, ...parts.map((_, i) => parts.slice(0, i + 1).join('.'))]);
    f.lines.forEach((text, i) => {
      if (USING.test(text)) return;
      for (const m of text.matchAll(/\b[A-Z]\w*\b/g)) {
        const t = m[0];
        if (f.own.has(t)) continue;
        for (const d of declaredBy.get(t) ?? []) {
          if (d.path !== f.path && candidates.has(d.ns)) links.add(f.path, d.path, t, i + 1, text);
        }
      }
    });
  }
  return links.links();
}
