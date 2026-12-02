# Implementation Plan: File Impact

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-02

## Summary

A core view function, `fileImpact(index, fileId)`, works from an index over every feature, like Overlap. It collects the chains that reach the file, the tasks that name it, their features and principles, the edges between them, and the imports in both directions, with a reverse breadth-first count of transitive dependents.

A Svelte component, `ImpactView`, lays the result out as HTML columns. It reuses `Connectors` (from the dashboard) to draw the edges between elements tagged with `data-node-id`. It lives in a new Impact tab with a file search field, and the dashboard's Selection panel gets a "Show impact" button.

## Technical Context

TypeScript strict; Svelte 5; no new dependency; no schema change.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Provenance | Items and edges carry the provenance of their chain; edges are styled by it | ✅ |
| II. Read-only | Only reads the graph | ✅ |
| III. Model is the contract | `fileImpact` lives in the core | ✅ |
| IV. Test-first | Core tests (synthetic and every fixture), component test, E2E | ✅ |
| V. Fixture-grounded | SC-001 over every file of every fixture | ✅ |
| VI. Tolerant parsing | Files without spec links still show their imports | ✅ |
| VII. Simplicity | Reuses Connectors; columns in HTML | ✅ |

## Data model

```
FileImpact {
  file: { id, path, test: boolean }
  principles: { id, label }[]
  features:   { id, title }[]
  items:  { id, kind, label, text, featureId, provenance, confidence? }[]   // strongest chain per item
  tasks:  { id, label, text, featureId, done }[]                           // tasks that name the file
  edges:  { from, to, kind: 'complies' | 'contains' | 'implements' | 'reaches', cls }[]
  uses:   string[]      // file ids it imports
  usedBy: string[]      // file ids that import it
  dependents: number    // files that reach it through imports, transitively
}
```

Edges:
- `complies`: principle → feature, with `cls` set to the declared status;
- `contains`: feature → item, or feature → task when the task has no story among the items;
- `implements`: story → task;
- `reaches`: item → file for inferred links, and task → file, with `cls` set to the provenance.

## Structure

```text
packages/core/src/view/impact.ts
packages/core/test/view/impact.test.ts
apps/web/src/lib/ImpactView.svelte (+ .test.ts)
apps/web/src/lib/Dashboard.svelte      # Impact tab, "Show impact"
apps/web/e2e/impact.spec.ts
```

## Layout note

The first layout put *Uses* and *Used by* in two columns, and the used-by edges crossed the uses column. They now share one column, *Used by* on top and *Uses* below. Empty columns (no principles, no tasks) are hidden.

## Measurements (T007, 2026-12-02)

- **SC-001:** on every file of every fixture, with explicit links only, the features of the impact match Overlap (core test).
- **SC-002:** "Show impact" in the Selection panel opens the tab on the selected file (E2E).
- **SC-003:** relego's `src/Relego.Cli/Program.cs` (68 nodes) renders in 16 ms in Chromium. The target is ≤ 200 ms.
