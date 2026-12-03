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

## Measurements

On Spectra's own repository (SC-001, SC-003): 58 intent entries for the project and features 001–018, 126 motivates links, and no intent line not understood. Elements (stories, requirements, criteria) motivated by intent, per feature:

| Feature | From intent | Feature | From intent |
|---|---|---|---|
| 001 | 30 / 44 (68%) | 010 | 2 / 10 (20%) |
| 002 | 7 / 22 (32%) | 011 | 2 / 8 (25%) |
| 003 | 4 / 10 (40%) | 012 | 2 / 10 (20%) |
| 004 | 5 / 10 (50%) | 013 | 2 / 8 (25%) |
| 005 | 5 / 11 (45%) | 014 | 5 / 10 (50%) |
| 006 | 5 / 12 (42%) | 015 | 6 / 8 (75%) |
| 007 | 4 / 12 (33%) | 016 | 6 / 17 (35%) |
| 008 | 2 / 13 (15%) | 017 | 11 / 17 (65%) |
| 009 | 2 / 9 (22%) | 018 | 8 / 12 (67%) |

In all, 108 of 243 (44%). The share is highest where the user reviewed what was built (001, 015) or posed the problem (017, 018), and lowest where the user picked a feature from a list of the agent's proposals (008–013).

On relego (SC-002): the 11 features with an Input line show it as intent. Two details came up: Spec Kit also writes `User request:`, and relego 004 repeats its Input line with the template's `$ARGUMENTS` further down; only the first real line is read.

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
