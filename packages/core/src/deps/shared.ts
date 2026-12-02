import type { TraceLink } from '../model/graph.ts';

export interface CodeText {
  path: string;
  content: string;
}

export const dirOf = (p: string) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '');

export function normalizePath(p: string): string {
  const out: string[] = [];
  for (const seg of p.split('/')) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') out.pop();
    else out.push(seg);
  }
  return out.join('/');
}

/** Collects file → file `imports` links, one per pair: matched terms are merged, the first evidence line is kept. */
export class ImportLinks {
  readonly #byPair = new Map<string, TraceLink>();

  add(from: string, to: string, matched: string, line: number, excerpt: string) {
    if (from === to) return;
    const id = `imports:file:${from}->file:${to}`;
    const existing = this.#byPair.get(id);
    if (existing) {
      if (!existing.matched!.includes(matched)) existing.matched!.push(matched);
      return;
    }
    this.#byPair.set(id, {
      id, kind: 'imports', from: `file:${from}`, to: `file:${to}`, provenance: 'derived', matched: [matched],
      evidence: [{ path: from, line, excerpt: excerpt.trim() }],
    });
  }

  links(): TraceLink[] {
    return [...this.#byPair.values()];
  }
}
