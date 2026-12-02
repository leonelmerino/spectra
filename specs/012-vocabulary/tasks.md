---
description: "Task list for 012 Specification Vocabulary"
---

# Tasks: Specification Vocabulary

**Tests**: Required (Constitution IV), written first and seen failing.

- [X] T001 [P] [US1] Test the vocabulary (spec terms, code-only cap, agreement with the inference terms on every fixture, size on relego) and the view (lists, feature filter, display of routes) in packages/core/test/links/vocabulary.test.ts
- [X] T002 [P] Contract test for graph schema 2.1.0 (optional vocabulary) in packages/core/test/contract/graph-schema.test.ts
- [X] T003 [P] [US2] Component test for VocabularyView (three lists, counts, search, term panel, clicks) in apps/web/src/lib/VocabularyView.test.ts
- [ ] T004 [P] [US2] E2E: product-api POST /auth/login, FR-010 and router.go in apps/web/e2e/vocabulary.spec.ts
- [X] T005 [US1] Record the vocabulary in the analysis and the schema in packages/core/src/links/vocabulary.ts, packages/core/src/analyze.ts, packages/core/src/model/graph.ts and specs/001-traceability-matrix/contracts/graph.schema.json
- [X] T006 [US1] Implement the vocabulary view in packages/core/src/view/vocabulary.ts
- [ ] T007 [US1] Implement VocabularyView in apps/web/src/lib/VocabularyView.svelte
- [ ] T008 [US2] Add the Vocabulary tab and its navigation in apps/web/src/lib/Dashboard.svelte
- [ ] T009 Measure SC-002 and SC-003 and document the Vocabulary tab in README.md
