# Implementation Plan: Task Progress

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-02

## Summary

A core view function, `taskProgress(index)`, groups each filtered feature's tasks by their `phase` attribute, in file order. It counts total, done and `[P]` tasks, finds the first phase with an unchecked task, and gives each feature a state. A Svelte component, `ProgressView`, draws the summary and one row per feature: a strip of phase segments (width = tasks, fill = done), a "stopped here" mark, and a task list for the phase that is clicked. It lives in a new Progress tab.

## Technical Context

TypeScript strict; Svelte 5; no new dependency; no schema change.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Provenance | Task states come from the checkboxes in tasks.md; each task opens at its line | ✅ |
| II. Read-only | Only reads the graph | ✅ |
| III. Model is the contract | `taskProgress` lives in the core | ✅ |
| IV. Test-first | Core test against an independent count of tasks.md on every fixture, component test, E2E | ✅ |
| V. Fixture-grounded | SC-001 on every fixture | ✅ |
| VI. Tolerant parsing | Tasks before any phase form "(no phase)" | ✅ |
| VII. Simplicity | DOM strips, no dependency | ✅ |

## Data model

```
TaskProgress {
  features: {
    id, title, total, done, parallel
    state: 'done' | 'in-progress' | 'not-started' | 'no-tasks'
    stoppedAt: string | null                    // name of the first phase with an unchecked task
    phases: { name, total, done, parallel, tasks: { id, label, text, done, parallel, storyRef }[] }[]
  }[]
  totals: { done, inProgress, notStarted, noTasks }   // features
}
```

## Structure

```text
packages/core/src/view/progress.ts
packages/core/test/view/progress.test.ts
apps/web/src/lib/ProgressView.svelte (+ .test.ts)
apps/web/src/lib/Dashboard.svelte      # Progress tab
apps/web/e2e/progress.spec.ts
```

## Measurements (T007, 2026-12-02)

- **SC-001:** on every fixture, each phase's total and done counts equal an independent count of the checkboxes under its heading (core test).
- **SC-002:** the Progress tab renders relego in 15 ms in Chromium. The target is ≤ 100 ms.
- **Finding:** in relego, 005, 006 and 009 stopped in their last phase (*Polish*); 012 has none of its 69 tasks checked.
