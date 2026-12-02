# Implementation Plan: Specification Vocabulary

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-02

## Summary

- **Core, `links/vocabulary.ts`:** `vocabularyOf(nodes, code)` reuses `specTerms` and `fileTerms` (and the element text name matching uses) to build `{ term, items, files }` for every spec term, plus the 300 widest code-only terms. `analyze` stores it in the graph as `vocabulary`. The contract moves to 2.1.0.
- **Core, `view/vocabulary.ts`:** `vocabularyView(index)` splits the terms into the three lists, counting only spec items of the filtered features. A term with no item in any feature is "only in code".
- **Web:** `VocabularyView` shows the three lists, a search field and a term panel. It lives in a new Vocabulary tab.

## Technical Context

TypeScript strict; Svelte 5; no new dependency. Graph contract 2.1.0 (additive: `vocabulary` is optional).

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Provenance | Terms are evidence words, not links; nothing is shown as a link | ✅ |
| II. Read-only | Unchanged | ✅ |
| III. Model is the contract | Vocabulary in the graph, MINOR version bump (additive), view in the core | ✅ |
| IV. Test-first | Core tests (SC-001 on every fixture, size), component test, E2E | ✅ |
| V. Fixture-grounded | SC-001 on every fixture | ✅ |
| VI. Tolerant parsing | Unchanged | ✅ |
| VII. Simplicity | Reuses the inference terms | ✅ |

## Data model

```
TraceGraph.vocabulary?: {
  files: string[]                                          // code file ids, stored once
  terms: { term: string; items: string[]; files: number[] }[]   // sorted by term; files are indexes into `files`
}

VocabularyView {
  specOnly: Term[]   // items > 0, files = 0;   by items desc, then term
  shared:   Term[]   // items > 0, files > 0;   by items desc, then files desc
  codeOnly: Term[]   // no item in any feature; by files desc
}
Term { term, display, items: string[], files: string[] }   // display: "POST /auth/login" for routes
```

## Storage note

The first layout repeated each file id in every term that uses it: 1.5 MB on relego, over SC-002. The file ids are now stored once and referenced by index (`packVocabulary` / `unpackVocabulary`).

## Structure

```text
packages/core/src/links/vocabulary.ts, packages/core/src/analyze.ts, packages/core/src/model/graph.ts
specs/001-traceability-matrix/contracts/graph.schema.json   # 2.1.0
packages/core/src/view/vocabulary.ts
packages/core/test/links/vocabulary.test.ts
apps/web/src/lib/VocabularyView.svelte (+ .test.ts)
apps/web/src/lib/Dashboard.svelte      # Vocabulary tab
apps/web/e2e/vocabulary.spec.ts
```

## Measurements (T009, 2026-12-02)

- **SC-001:** on every fixture, a term's items and files agree with the inference terms (core test, sampled every 7th term), every spec term is recorded, and the code-only cap keeps the widest terms.
- **SC-002:** relego's vocabulary is 270 KB serialized (1,695 terms), next to a 2.16 MB graph without it. The target is ≤ 1 MB.
- **SC-003:** the Vocabulary tab renders relego in 24 ms in Chromium. The target is ≤ 200 ms.
- **Finding:** in relego, "tui" is used by 41 items of feature 007 and by no code file.
