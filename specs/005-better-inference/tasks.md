---
description: "Task list for 005 Better Inferred Links Without AI"
---

# Tasks: Better Inferred Links Without AI

**Tests**: Required (Constitution IV), written first and seen failing.

## Phase 1: Setup

- [X] T001 [P] Benchmark helper and tests for benchmarks A and B (SC-001, SC-002) in packages/core/test/helpers/benchmark.ts and packages/core/test/links/benchmark.test.ts

## Phase 2: User Story 1 - More accurate requirement links (Priority: P1)

- [X] T002 [P] [US1] Test HTTP calls with methods as route terms in packages/core/test/links/terms.test.ts
- [X] T003 [P] [US1] Measure test-name words on both benchmarks (rejected: FR-004) in packages/core/test/links/benchmark.test.ts
- [X] T004 [P] [US1] Test story context (weight, marked terms, unassigned requirements) in packages/core/test/links/infer.test.ts
- [ ] T005 [US1] Implement HTTP calls with methods in packages/core/src/links/terms.ts
- [ ] T006 [US1] Record the rejected test-name signal in specs/005-better-inference/spec.md and specs/005-better-inference/plan.md
- [ ] T007 [US1] Implement story context in packages/core/src/links/infer.ts
- [ ] T008 [US1] Show terms shared with the story in the evidence label in packages/core/src/view/evidence.ts, tested in packages/core/test/view/evidence.test.ts

## Phase 3: User Story 2 - Stories reach their code (Priority: P2)

- [ ] T009 [US2] Calibrate β and the thresholds on both benchmarks and record them in specs/005-better-inference/plan.md and packages/core/src/links/infer.ts

## Phase 4: Polish

- [ ] T010 Update the inference numbers in README.md and specs/001-traceability-matrix/quickstart.md
