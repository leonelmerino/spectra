// Vocabulary view (feature 012): terms only in the specification, in both, and only in code.
import { unpackVocabulary } from '../links/vocabulary.ts';
import type { VocabularyTerm } from '../model/graph.ts';
import type { TraceIndex } from './trace-index.ts';

export interface VocabularyEntry extends VocabularyTerm {
  /** "POST /auth/login" for routes, the word otherwise */
  display: string;
}

export interface VocabularyView {
  specOnly: VocabularyEntry[];
  shared: VocabularyEntry[];
  codeOnly: VocabularyEntry[];
}

export const displayTerm = (term: string): string => {
  const m = /^route:(?:([a-z]+):)?(.*)$/.exec(term);
  if (!m) return term;
  return m[1] ? `${m[1].toUpperCase()} ${m[2]}` : m[2]!;
};

/** The spec side follows the feature filter; a term no spec item of any feature uses is "only in code" (012 FR-004). */
export function vocabularyView(ix: TraceIndex): VocabularyView {
  const mine = new Set(ix.elements.map((e) => e.id));
  const out: VocabularyView = { specOnly: [], shared: [], codeOnly: [] };
  for (const t of unpackVocabulary(ix.graph.vocabulary)) {
    const entry = { ...t, items: t.items.filter((id) => mine.has(id)), display: displayTerm(t.term) };
    if (t.items.length === 0) out.codeOnly.push(entry);
    else if (!entry.items.length) continue;
    else if (entry.files.length) out.shared.push(entry);
    else out.specOnly.push(entry);
  }
  const byTerm = (a: VocabularyEntry, b: VocabularyEntry) => (a.term < b.term ? -1 : a.term > b.term ? 1 : 0);
  out.specOnly.sort((a, b) => b.items.length - a.items.length || byTerm(a, b));
  out.shared.sort((a, b) => b.items.length - a.items.length || b.files.length - a.files.length || byTerm(a, b));
  out.codeOnly.sort((a, b) => b.files.length - a.files.length || byTerm(a, b));
  return out;
}
