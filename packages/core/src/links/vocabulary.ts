// Vocabulary of the specification and the code (feature 012), from the same terms name matching uses.
import type { TraceNode, Vocabulary, VocabularyTerm } from '../model/graph.ts';
import { elementText, type CodeText } from './infer.ts';
import { fileTerms, specTerms } from './terms.ts';

/** How many code-only terms are kept, the most widespread first (012 FR-001) */
export const CODE_ONLY_LIMIT = 300;

export function vocabularyOf(nodes: TraceNode[], code: CodeText[], limit = CODE_ONLY_LIMIT): VocabularyTerm[] {
  const items = new Map<string, string[]>();
  const files = new Map<string, string[]>();
  const elements = nodes.filter((n) => (n.kind === 'requirement' || n.kind === 'criterion' || n.kind === 'story') && n.loc);
  for (const e of elements) for (const t of specTerms(elementText(e, nodes)).keys()) items.set(t, [...(items.get(t) ?? []), e.id]);
  for (const f of code) for (const t of fileTerms(f.path, f.content).keys()) files.set(t, [...(files.get(t) ?? []), `file:${f.path}`]);

  const byTerm = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  const codeOnly = [...files.keys()]
    .filter((t) => !items.has(t))
    .sort((a, b) => files.get(b)!.length - files.get(a)!.length || byTerm(a, b))
    .slice(0, limit);
  return [...items.keys(), ...codeOnly]
    .sort(byTerm)
    .map((term) => ({ term, items: [...(items.get(term) ?? [])].sort(), files: [...(files.get(term) ?? [])].sort() }));
}

/** Stores file ids once and references them by index (graph contract 2.1.0). */
export function packVocabulary(terms: VocabularyTerm[]): Vocabulary {
  const files = [...new Set(terms.flatMap((t) => t.files))].sort();
  const index = new Map(files.map((f, i) => [f, i]));
  return { files, terms: terms.map((t) => ({ term: t.term, items: t.items, files: t.files.map((f) => index.get(f)!) })) };
}

export function unpackVocabulary(v: Vocabulary | undefined): VocabularyTerm[] {
  if (!v) return [];
  return v.terms.map((t) => ({ term: t.term, items: t.items, files: t.files.map((i) => v.files[i]!) }));
}
