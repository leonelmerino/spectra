---
description: "Task list for 018 User Intent as Its Own Layer"
---

# Tasks: User Intent as Its Own Layer

**Tests**: Required (Constitution IV), written first and seen failing.

## Phase 1: Intent in the graph (US1)

- [X] T001 [P] [US1] Test parseIntent and parseSpecIntent in packages/core/test/speckit/intent.test.ts
- [X] T002 [P] [US1] Test intent nodes, motivates links, principles and unknown targets in packages/core/test/speckit/intent-analyze.test.ts
- [X] T003 [US1] Intent parser in packages/core/src/speckit/intent.ts
- [ ] T004 [US1] Intent nodes and motivates links in packages/core/src/analyze.ts and packages/core/src/model/graph.ts, schema 2.4.0
- [ ] T005 [US1] Write Spectra's intent in .specify/memory/intent.md and specs/NNN-*/intent.md for 001–018

## Phase 2: Views (US1, US2)

- [ ] T006 [P] [US1] Test intentView, intentBehind and the intent selection in packages/core/test/view/intent.test.ts
- [ ] T007 [P] [US2] Test intent in changeImpact, codeChangeDelta and draftAmendments in packages/core/test/view/changes.test.ts and packages/core/test/view/code-changes.test.ts
- [ ] T008 [US1] intentView, intentBehind in packages/core/src/view/intent.ts and the intent selection in packages/core/src/view/selection.ts
- [ ] T009 [US2] Intent in packages/core/src/view/changes.ts

## Phase 3: Web

- [ ] T010 [P] [US1] Component test in apps/web/src/lib/IntentView.test.ts
- [ ] T011 [P] E2E: intent of 001, selection in the dashboard, intent in code changes in apps/web/e2e/intent.spec.ts
- [ ] T012 [US1] Intent tab in apps/web/src/lib/IntentView.svelte and apps/web/src/lib/Dashboard.svelte
- [ ] T013 [US2] Intent in apps/web/src/lib/ChangesView.svelte
- [ ] T014 Measure SC-001–SC-003; rule for agents in CLAUDE.md; document in README.md, docs/PLAN.md and docs/METAMODEL.md
