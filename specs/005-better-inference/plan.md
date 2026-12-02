# Implementation Plan: Better Inferred Links Without AI

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-02

## Summary

All changes are in `packages/core/src/links/`:
- `terms.ts` learns HTTP calls with methods. Test names were measured and rejected (Calibration).
- `infer.ts` adds story context: a first pass assigns requirements to stories (the existing `refines` step, moved earlier), and a second pass scores each requirement with its story's terms added at weight β.

A benchmark helper computes both measures for the tests. The web app does not change; the evidence label comes from the core.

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

Measured on 2026-12-02 with the benchmarks of `packages/core/test/helpers/benchmark.ts`.

**Signals, one at a time** (benchmark A: precision / recall; B: paper-repo, relego):

| Signal | A | B paper-repo | B relego | Kept |
|---|---|---|---|---|
| Baseline (feature 001) | 0.63 / 0.67 | 0.86 / 0.40 | 0.50 / 0.19 | — |
| HTTP calls with methods (FR-003) | 0.62 / 0.72 | 0.86 / 0.40 | 0.50 / 0.19 | yes |
| Test names, weight 1 | 0.54 / 0.72 | 0.86 / 0.40 | 0.45 / 0.18 | no |
| Test names, weight 1.5 | 0.56 / 0.83 | 0.86 / 0.40 | 0.39 / 0.12 | no |
| Test names, weight 2 | 0.55 / 0.89 | 0.86 / 0.40 | 0.37 / 0.12 | no |
| Test names, weight 3 | 0.55 / 0.89 | 0.86 / 0.40 | 0.31 / 0.11 | no |
| HTTP + story context, β 0.5, θ 0.35, cut 0.7 | 0.61 / 0.78 | 0.86 / 0.40 | 0.50 / 0.19 | yes |

**Requirement thresholds** (grid: θ 0.25–0.5, relative cut 0.5–0.9, β 0–1; ranked by F1 on A).
- The best point is θ 0.3, relative cut 0.9, β 0.25: **0.67 / 0.78** (F1 0.72, baseline 0.65).
- No point exceeds 0.71 precision without dropping recall to 0.67.
- The remaining false positives are mostly a shared test helper (`test_server_test.go`) that calls the same routes, and requirements the truth file maps to no test.

**Story thresholds** (grid: θ 0.1–0.35, relative cut 0.2–0.7, up to 12/20/30 links).
- Lowering them trades precision for recall on both repositories. For example, θ 0.1 and cut 0.2 give paper-repo 0.45 / 0.87 and relego 0.10 / 0.68.
- No point meets SC-002, so the baseline (θ 0.35, cut 0.7) is kept.
- Letting a story also reach its requirements' files helps paper-repo (0.89 / 0.53 at θ 0.5) but not relego (0.50 / 0.19). It also changes what a story's chains mean, so it was not adopted.

**Why not cut 0.9.** Benchmark A counts only test files. A stricter cut "improves" it by dropping correct links to code that A cannot see: with 0.9, FR-010 loses `internal/server/router.go`, which scores 0.88 of its best file (the login test). That is the route registration the README shows. Cut 0.8 keeps it, and gives **0.64 / 0.78** on A.

**Chosen values.** Requirements and criteria: θ 0.3, cut 0.8, β 0.25. Stories: θ 0.35, cut 0.7 (unchanged). Test names: not used.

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
