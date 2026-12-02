# Implementation Plan: Feature Overlap

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-02

## Summary

A core view function, `featureOverlap(index)`, computes for every feature the set of code files its chains reach. Chains come from feature 001's trace index, so they follow the provenance filter but ignore the feature filter. From those sets it derives the pairwise shared files and the hotspots. A Svelte component draws the matrix as a heatmap made of DOM buttons (accessible and testable, like the matrix of 001), with a list of shared files and the hotspot list. It lives in a third dashboard tab. Selecting a file or a feature switches to the dashboard tab with that selection.

## Technical Context

TypeScript strict; Svelte 5; no new dependency. Scale: ≤ 20 features (relego has 12), ≤ 1,000 files.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Provenance | Counts follow the provenance filter; files open with their evidence | ✅ |
| II. Read-only | Only reads the graph | ✅ |
| III. Model is the contract | `featureOverlap` lives in the core; no schema change | ✅ |
| IV. Test-first | Core test against inventories, component test, E2E, all before the code | ✅ |
| V. Fixture-grounded | SC-001 over every fixture | ✅ |
| VI. Tolerant parsing | Features with no code stay as empty rows | ✅ |
| VII. Simplicity | No dependency; a DOM heatmap | ✅ |

## Data model

```
FeatureOverlap {
  features: { id, title, files: number }[]          // feature order
  cells: { a, b, shared: string[] /* file ids */ }[]  // a < b, shared non-empty
  hotspots: { file: string, features: string[] }[]   // ≥ 2 features, most first, then path
}
```

## Structure

```text
packages/core/src/view/overlap.ts
packages/core/test/view/overlap.test.ts
apps/web/src/lib/OverlapView.svelte (+ .test.ts)
apps/web/src/lib/Dashboard.svelte   # third tab
apps/web/e2e/overlap.spec.ts
```
