# Tasks: Specification Evolution

**Tests**: Required (Constitution IV), written first and seen failing.

- [X] T001 [P] [US1] Test the evolution view on a synthetic graph and against every fixture's inventory (SC-001) in packages/core/test/view/evolution.test.ts
- [X] T002 [P] [US1] Component test for EvolutionView (bars, arcs, absent marks, selection lists, navigation) in apps/web/src/lib/EvolutionView.test.ts
- [X] T003 [P] [US2] E2E: relego evolution, arc 004 → 005, absent path of 002 to its task, in apps/web/e2e/evolution.spec.ts
- [X] T004 [US1] Implement the evolution view in packages/core/src/view/evolution.ts
- [X] T005 [US1] Implement EvolutionView in apps/web/src/lib/EvolutionView.svelte
- [ ] T006 [US2] Add the Evolution tab and its navigation in apps/web/src/lib/Dashboard.svelte
