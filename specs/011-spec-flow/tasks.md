---
description: "Task list for 011 Specification Flow"
---

# Tasks: Specification Flow

**Tests**: Required (Constitution IV), written first and seen failing.

- [X] T001 [P] [US1] Test the flow (columns, groups, folder depth, values, filters) and SC-001 on every fixture in packages/core/test/view/flow.test.ts
- [X] T002 [P] [US2] Component test for FlowView (columns, bands, depth, node selection and highlight, side panel, open) in apps/web/src/lib/FlowView.test.ts
- [ ] T003 [P] [US2] E2E: relego principle highlight, folder opens in the dashboard in apps/web/e2e/flow.spec.ts
- [X] T004 [US1] Implement the flow in packages/core/src/view/flow.ts
- [ ] T005 [US1] Implement FlowView with its Sankey layout in apps/web/src/lib/FlowView.svelte
- [ ] T006 [US2] Add the Flow tab and its navigation in apps/web/src/lib/Dashboard.svelte
- [ ] T007 Measure SC-002 and document the Flow tab in README.md
