# Implementation Plan: User Intent as Its Own Layer

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-03

## Summary

- **Parsing.** `speckit/intent.ts`:
  - `parseIntent(path, text, featureId | null)` reads entries under step headings, with date, text and targets. Targets expand ranges (`FR-018–FR-023`) and qualify local ids with the feature.
  - `parseSpecIntent(path, text, featureId)` is the fallback: the Input line (`NNN/I0`) and each clarification answer (`NNN/Q1`, …).
- **Graph.** Node kind `intent`, link kind `motivates` (explicit), schema 2.3.0 → 2.4.0. `analyze` reads `intent.md` next to each spec.md and `.specify/memory/intent.md`, and resolves targets against nodes, features (`feature:NNN`) and principles (`P-II` → the principle whose label starts with "II."). Node ids: `NNN/I1` for features, `project/I1` for the project.
- **Views.** `view/intent.ts`:
  - `intentView(ix)`: per feature (and the project), entries by step with their targets, and the stories, requirements and criteria motivated or elaborated;
  - `intentBehind(ix, ids)`: the entries motivating any of the ids.

  `related()` takes a new selection kind, `intent`: its targets, their tasks and code. `changeImpact` and `codeChangeDelta` (017) add `intents`; `draftAmendments` lists them to check; the delta reports features whose `intent.md` changed.
- **Web.** An Intent tab (`IntentView.svelte`) in three columns, *User intent → Specification → Code*: entries by step on the left; the selected entry's elements, with the files they reach; per feature, the share from intent and the elaborated list. "View in dashboard" selects the entry there. ChangesView shows intent in the impact and in the code changes.
- **Dogfooding.** `intent.md` for the project and 001–018, written from the conversation that built Spectra; CLAUDE.md requires recording intent before generating.

## Technical Context

TypeScript strict; no new dependency. Spectra's own inventory (`expected/spectra.json`) gains intent counts.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Provenance | Motivations are explicit, with the entry line as evidence; the fallback adds no element links it cannot prove | ✅ |
| II. Read-only | Nothing is written to the repository | ✅ |
| III. Model is the contract | `intent` and `motivates` enter the graph (2.4.0); the views are pure core functions | ✅ |
| IV. Test-first | Parser, analyze, views, component and E2E tests first | ✅ |
| V. Fixture-grounded | Spectra's own intent; relego's Input lines | ✅ |
| VI. Tolerant parsing | Unknown targets and duplicate ids are reported, not dropped | ✅ |
| VII. Simplicity | One Markdown file per feature, in Spec Kit's style; no new folder structure | ✅ |

## Structure

```text
packages/core/src/speckit/intent.ts (+ test)
packages/core/src/analyze.ts, model/graph.ts (+ test), contracts/graph.schema.json
packages/core/src/view/intent.ts, selection.ts, changes.ts (+ tests)
apps/web/src/lib/IntentView.svelte (+ test), ChangesView.svelte, Dashboard.svelte
apps/web/e2e/intent.spec.ts
.specify/memory/intent.md, specs/NNN-*/intent.md
```
