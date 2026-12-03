---
description: "Task list for 017 Changes and Their Impact, in Both Directions"
---

# Tasks: Changes and Their Impact, in Both Directions

**Tests**: Required (Constitution IV), written first and seen failing.

## Phase 1: Declared changes and estimated impact (US1, US3)

- [X] T001 [P] [US1] Test the amendments parser and the status line in packages/core/test/speckit/amendments.test.ts
- [X] T002 [P] [US1] Test amends links, feature status and unknown targets in packages/core/test/speckit/amendments-analyze.test.ts
- [X] T003 [P] [US1] Test declaredChanges and changeImpact in packages/core/test/view/changes.test.ts
- [X] T004 [US1] Amendments parser in packages/core/src/speckit/amendments.ts and the status line in packages/core/src/speckit/spec-parser.ts
- [X] T005 [US1] amends links in packages/core/src/analyze.ts and packages/core/src/model/graph.ts, schema 2.3.0
- [X] T006 [US1] declaredChanges and changeImpact in packages/core/src/view/changes.ts
- [X] T007 [US1] Declare the amendments of 005, 006, 014, 015, 016 and 017 in their spec.md

## Phase 2: Code changes back to the specification (US2)

- [X] T008 [P] [US2] Test compare() of the GitHub source in packages/core/test/sources/github-compare.test.ts, served by packages/core/test/helpers/fake-github.ts
- [X] T009 [P] [US2] Test codeChangeDelta, draftAmendments and compareEstimate in packages/core/test/view/code-changes.test.ts
- [X] T010 [US2] compare() in packages/core/src/sources/source.ts and packages/core/src/sources/github.ts
- [X] T011 [US2] codeChangeDelta, draftAmendments and compareEstimate in packages/core/src/view/changes.ts

## Phase 3: Web

- [X] T012 [P] [US1] Component test in apps/web/src/lib/ChangesView.test.ts
- [X] T013 [P] E2E: declared changes, impact, selection, code changes and draft on Spectra in apps/web/e2e/changes.spec.ts
- [X] T014 [US1] Changes tab in apps/web/src/lib/ChangesView.svelte and apps/web/src/lib/Dashboard.svelte, compare passed from apps/web/src/App.svelte
- [X] T015 [US1] Amended elements marked in apps/web/src/lib/SpecPanel.svelte
- [X] T016 Measure SC-002 and SC-003 and document in README.md, docs/PLAN.md, docs/METAMODEL.md and CLAUDE.md

## Fixes

- [X] T017 Fix: the declared-change buttons in apps/web/src/lib/ChangesView.svelte drew white text on a white background (an undefined color variable); E2E checks the color in apps/web/e2e/changes.spec.ts
