# Implementation Plan: Better Inferred Links Without AI

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-02

## Summary

All changes are in `packages/core/src/links/`:
- `terms.ts` learns HTTP calls with methods and test names.
- `infer.ts` adds story context: a first pass assigns requirements to stories (the existing `refines` step, moved earlier), and a second pass scores each requirement with its story's terms added at weight β.

A benchmark helper computes both measures for the tests. The web app changes only in the evidence label.

## Technical Context

TypeScript strict; no new dependency. The graph contract is unchanged: `matched` gains `story:`-prefixed terms. Scale: 1,000 files in ≤ 2 s (the existing performance test).

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Provenance | Inferred links keep confidence and evidence; story terms are marked | ✅ |
| II. Read-only | Unchanged | ✅ |
| III. Model is the contract | No schema change | ✅ |
| IV. Test-first | Each signal has unit tests; both benchmarks are tests | ✅ |
| V. Fixture-grounded | Benchmarks over product-api, paper-repo, relego; inventories unchanged | ✅ |
| VI. Tolerant parsing | Unknown test frameworks contribute nothing | ✅ |
| VII. Simplicity | Three signals, each kept only if it pays | ✅ |

## Decisions

- **Story context weight β.** The story's terms are added to the element's terms with weight β × their own weight, and never replace a term the element already has. β is chosen on the benchmarks.
- **Order of passes.** Assigning a requirement to a story (`refines`) uses only spec text, so it runs before `traces`.
- **Thresholds.** θ (minimum confidence) and the relative cut are recalibrated for requirements and for stories separately if the benchmarks show they need different values.

Calibration results are recorded below as they are measured.

## Calibration

(Filled in by T009.)

## Structure

```text
packages/core/src/links/terms.ts      # HTTP calls with methods, test names
packages/core/src/links/infer.ts      # story context, thresholds
packages/core/src/view/evidence.ts    # label for story terms
packages/core/test/links/terms.test.ts
packages/core/test/links/infer.test.ts
packages/core/test/links/benchmark.test.ts
packages/core/test/helpers/benchmark.ts
```
