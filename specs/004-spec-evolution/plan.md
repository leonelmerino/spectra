# Implementation Plan: Specification Evolution

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-02

## Summary

A core view function, `specEvolution(graph)`, walks the features in order. It uses the explicit `touches` links of each feature's tasks and the `missing-file` gaps. A file's introducing feature is the first one whose tasks name it; later features that name it modify it. The function returns per-feature counts and lists, plus arcs. A Svelte component draws an SVG timeline:
- bars above the axis (introduced) and below it (modified);
- a mark for absent paths;
- arcs above the timeline, whose width grows with the number of files.

Next to the timeline goes a list panel for the selected feature or arc. It lives in a fourth dashboard tab, and selections jump to the dashboard as in feature 003.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Provenance | Explicit links only, stated in the view | ✅ |
| II. Read-only | Reads the graph only | ✅ |
| III. Model is the contract | View function in the core; no schema change | ✅ |
| IV. Test-first | Core test against inventories, component test, E2E, before the code | ✅ |
| V. Fixture-grounded | SC-001 over every fixture | ✅ |
| VI. Tolerant parsing | Features without tasks stay with zero counts | ✅ |
| VII. Simplicity | SVG drawn by hand; no dependency | ✅ |

## Data model

```
SpecEvolution {
  features: {
    id, title,
    tasks: { done, total },
    introduced: { file, laterBy: string[] }[],    // file ids, in path order
    modified: { file, from: string }[],           // from = introducing feature
    absent: { path, taskId }[],                   // in task order
  }[]
  arcs: { from, to, files: string[] }[]           // from < to in feature order, sorted by from, then to
}
```

## Structure

```text
packages/core/src/view/evolution.ts (+ test/view/evolution.test.ts)
apps/web/src/lib/EvolutionView.svelte (+ .test.ts)
apps/web/src/lib/Dashboard.svelte   # fourth tab
apps/web/e2e/evolution.spec.ts
```
