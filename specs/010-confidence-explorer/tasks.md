---
description: "Task list for 010 Confidence Explorer"
---

# Tasks: Confidence Explorer

**Tests**: Required (Constitution IV), written first and seen failing.

- [X] T001 [P] [US2] Test the minimum confidence in the trace index and the matrix in packages/core/test/view/confidence.test.ts
- [X] T002 [P] [US1] Test the confidence view (bins, kept and dropped, losing items, unreached files) and SC-001, SC-002 on the fixtures in packages/core/test/view/confidence.test.ts
- [ ] T003 [P] [US2] Component test for ConfidenceView (histogram, threshold, counts, lists, empty state) in apps/web/src/lib/ConfidenceView.test.ts
- [ ] T004 [P] [US2] E2E: relego threshold 0.6, indicator, gaps grow, reset in apps/web/e2e/confidence.spec.ts
- [ ] T005 [US2] Implement the minimum confidence in packages/core/src/view/trace-index.ts and packages/core/src/view/matrix.ts
- [ ] T006 [US1] Implement the confidence view in packages/core/src/view/confidence.ts
- [ ] T007 [US1] Implement ConfidenceView in apps/web/src/lib/ConfidenceView.svelte
- [ ] T008 [US2] Add the threshold state, the toolbar indicator and the Confidence tab in apps/web/src/lib/Dashboard.svelte
- [ ] T009 Measure SC-003 and document the Confidence tab in README.md
