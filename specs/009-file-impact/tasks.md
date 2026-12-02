---
description: "Task list for 009 File Impact"
---

# Tasks: File Impact

**Tests**: Required (Constitution IV), written first and seen failing.

- [X] T001 [P] [US1] Test the impact view on a synthetic graph (layers, edges, imports, transitive dependents, filters) and against Overlap on every fixture (SC-001) in packages/core/test/view/impact.test.ts
- [X] T002 [P] [US1] Component test for ImpactView (columns, empty spec side, clicks, recentering) in apps/web/src/lib/ImpactView.test.ts
- [X] T003 [P] [US2] E2E: product-api router.go from the Selection panel, recenter, open FR-010 in the dashboard; relego Program.cs with explicit links in apps/web/e2e/impact.spec.ts
- [X] T004 [US1] Implement the impact view in packages/core/src/view/impact.ts
- [ ] T005 [US1] Implement ImpactView in apps/web/src/lib/ImpactView.svelte
- [ ] T006 [US2] Add the Impact tab, the file search and "Show impact" in apps/web/src/lib/Dashboard.svelte
- [ ] T007 Measure SC-003 and document the Impact tab in README.md
