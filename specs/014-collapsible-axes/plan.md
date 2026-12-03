# Implementation Plan: Collapsible Specification and Task Axes

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-03

## Summary

This is presentation state, so it lives in the web app; the core and the graph do not change.

- **The dashboard** keeps two sets of open ids:
  - open features;
  - open story groups, keyed `<featureId>/<storyId|shared>`.

  It resets them when the feature filter changes: one feature open with its groups open, or everything closed.
- **`axes.ts`** (new, pure): `axisEdges(...)` builds the edges from what is open, and `revealSelection(...)` opens what a selection needs. Both are unit-tested.
- **`SpecPanel`** receives the open features as a prop and reports toggles, instead of keeping its own `closed` set.
- **`TaskStrip`** draws a collapsed feature as one row, and an open feature as group rows that open into tasks. Each row carries the `data-node-id` the edges use:
  - `tasks:<featureId>` for a collapsed feature;
  - `group:<featureId>/<storyId|shared>` for a group;
  - the task id for a task.

## Technical Context

TypeScript strict; Svelte 5; no new dependency; no schema change.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Provenance | Edges keep their classes; collapsed rows keep counts | ✅ |
| II. Read-only | Unchanged | ✅ |
| III. Model is the contract | No core change; presentation state only | ✅ |
| IV. Test-first | Unit tests for axes.ts, component tests, E2E with the edge count | ✅ |
| V. Fixture-grounded | SC-001 measured on relego | ✅ |
| VI. Tolerant parsing | Unchanged | ✅ |
| VII. Simplicity | No new column, no dependency | ✅ |

## Structure

```text
apps/web/src/lib/axes.ts (+ axes.test.ts)
apps/web/src/lib/SpecPanel.svelte (+ test)
apps/web/src/lib/TaskStrip.svelte (+ test)
apps/web/src/lib/Dashboard.svelte
apps/web/e2e/axes.spec.ts
```
