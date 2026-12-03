# Implementation Plan: Constitution Exceptions and One Place per Fact

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-03

## Summary

- **Exceptions.** `axisEdges` (feature 014) adds the class `exception` to principle → feature edges whose status is not `pass`. `Connectors` draws `.edge.pass` faint and `.edge.exception` strong; a related edge keeps `hl`, which wins.
- **Lines not understood.** The core's `gapSummary` gains `unparsed`: the lines not understood inside the filtered features' folders, plus those outside any feature when all features are shown. `GapSummary` lists them, and each opens in the source viewer at its line.
- **Feature list.** `App.svelte` drops the feature list and feature detail. `FeaturePicker.svelte` and `UnparsedList.svelte` are deleted with their tests, along with the `summary.ts` helpers only they used.

## Technical Context

TypeScript strict; Svelte 5; no new dependency; no schema change. `GapSummary` (a core view type) gains a field.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Provenance | Statuses keep their styles; only emphasis changes | ✅ |
| II. Read-only | Unchanged | ✅ |
| III. Model is the contract | `gapSummary` stays in the core | ✅ |
| IV. Test-first | Unit, core, component and E2E tests | ✅ |
| V. Fixture-grounded | SC-001 on relego and paper-repo | ✅ |
| VI. Tolerant parsing | Lines not understood stay visible, in Gaps | ✅ |
| VII. Simplicity | Removes a duplicate screen and two components | ✅ |

## Structure

```text
apps/web/src/lib/axes.ts (+ test), apps/web/src/lib/Connectors.svelte, apps/web/src/lib/ConstitutionAxis.svelte
packages/core/src/gaps.ts (+ test)
apps/web/src/lib/GapSummary.svelte (+ test)
apps/web/src/App.svelte; remove FeaturePicker.svelte, UnparsedList.svelte
apps/web/e2e/open-repo.spec.ts, apps/web/e2e/matrix.spec.ts, apps/web/e2e/exceptions.spec.ts
```
