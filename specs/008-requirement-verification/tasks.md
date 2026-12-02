---
description: "Task list for 008 Requirement Verification"
---

# Tasks: Requirement Verification

**Tests**: Required (Constitution IV), written first and seen failing.

- [X] T001 [P] [US1] Test test-file classification on synthetic paths and every fixture (SC-001) in packages/core/test/code/classify.test.ts
- [ ] T002 [P] [US1] Test the verification view (states, groups, totals, orphans, filters) and SC-002 on product-api in packages/core/test/view/verification.test.ts
- [ ] T003 [P] [US1] Component test for VerificationView (summary, state filters, rows, test chips, orphans, clicks) in apps/web/src/lib/VerificationView.test.ts
- [ ] T004 [P] [US2] E2E: product-api feature 002, FR-010 verified, open its test, code-only filter, open FR-010 in the dashboard in apps/web/e2e/verification.spec.ts
- [X] T005 [US1] Implement isTestPath in packages/core/src/code/classify.ts
- [ ] T006 [US1] Implement the verification view in packages/core/src/view/verification.ts
- [ ] T007 [US1] Implement VerificationView in apps/web/src/lib/VerificationView.svelte
- [ ] T008 [US2] Add the Verification tab and its navigation in apps/web/src/lib/Dashboard.svelte
- [ ] T009 Measure SC-003 and document the Verification tab in README.md
