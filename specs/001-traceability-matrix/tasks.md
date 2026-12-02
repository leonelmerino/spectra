---
description: "Task list for 001 Traceability Matrix"
---

# Tasks: Traceability Dashboard

**Input**: Design documents from `/specs/001-traceability-matrix/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/graph.schema.json

**Tests**: Required. The constitution (IV) mandates TDD everywhere: every test task precedes its implementation and must be seen failing first.

**Organization**: Tasks are grouped by user story. Commit messages start with the task id (`T014 [US1] …`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: The user story the task belongs to (US1–US6)

> Revised 2026-12-02: T001–T036 are done. T037 onward replace the earlier pending tasks, following the dashboard revision of spec.md (US5, US6).

---

## Phase 1: Setup (Shared Infrastructure)

- [X] T001 Create npm workspaces root with scripts (test, e2e, dev, build, typecheck) in package.json and strict settings in tsconfig.base.json
- [X] T002 [P] Scaffold the core package with Vitest in packages/core/package.json, packages/core/tsconfig.json, packages/core/vitest.config.ts
- [X] T003 [P] Scaffold the web app (Vite + Svelte 5, base /spectra/, Vitest + Testing Library) in apps/web/package.json, apps/web/vite.config.ts, apps/web/index.html, apps/web/src/main.ts
- [X] T004 [P] Configure Playwright for Chromium and WebKit in apps/web/playwright.config.ts
- [X] T005 [P] Add CI (fetch fixtures, typecheck, unit, e2e) in .github/workflows/ci.yml

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T006 [P] Contract test: sample graphs validate against contracts/graph.schema.json, and invalid ones (inferred link without confidence) fail, in packages/core/test/contract/graph-schema.test.ts
- [X] T007 Define TraceGraph types mirroring the schema in packages/core/src/model/graph.ts
- [X] T008 [P] Define RepoSource and SourceError in packages/core/src/sources/source.ts, and a Node test source over fixtures/repos in packages/core/test/helpers/fs-source.ts
- [X] T009 [P] Write hand-made inventories (features, ids, task tags, paths, explicit links, gaps) in packages/core/test/expected/relego.json, packages/core/test/expected/paper-repo.json, packages/core/test/expected/product-api.json, packages/core/test/expected/spectra.json
- [X] T010 [P] Test code-file classification (extensions, dot-folders, node_modules, specs/, lockfiles, binaries) in packages/core/test/code/classify.test.ts
- [X] T011 Implement code-file classification in packages/core/src/code/classify.ts
- [X] T012 Guard against DOM imports in core: a test that runs the core entry in plain Node, in packages/core/test/contract/isomorphic.test.ts

**Checkpoint**: Foundation ready

---

## Phase 3: User Story 1 - Open a repository and pick a feature (Priority: P1) 🎯 MVP

**Goal**: Load a repository by URL or folder and list its features with element counts; report unparsed content.

**Independent Test**: Each fixture, opened by URL (intercepted) and by folder, lists the features and counts in its inventory.

### Tests for User Story 1 ⚠️ (write first, see them fail)

- [X] T013 [P] [US1] Test feature discovery and spec parsing (template and variant formats incl. em-dash titles and T002b ids, line numbers, unparsed, R1–R5 status) against inventories in packages/core/test/speckit/spec-parser.test.ts
- [X] T014 [P] [US1] Test task parsing (id, [P], [USn], done, paths including brace groups) in packages/core/test/speckit/tasks-parser.test.ts
- [X] T015 [P] [US1] Test GitHubSource with a fake fetch (ref → commit, tree, raw, not-found, private, rate-limited, too-large warning above 1,000 files) in packages/core/test/sources/github-source.test.ts and packages/core/test/helpers/fake-github.ts
- [X] T016 [P] [US1] Test LocalSource from a File list with webkitRelativePath (root prefix stripped, dot-folders dropped, too-large warning above 1,000 files, no write methods exposed per FR-004) in packages/core/test/sources/local-source.test.ts
- [X] T017 [P] [US1] Component tests for OpenRepo (URL validation, errors) and FeaturePicker in apps/web/src/lib/OpenRepo.test.ts and apps/web/src/lib/FeaturePicker.test.ts
- [X] T018 [P] [US1] E2E: open a fixture by URL (page.route) and by folder, pick a feature, see counts and unparsed list, in apps/web/e2e/open-repo.spec.ts

### Implementation for User Story 1

- [X] T019 [US1] Implement feature discovery and the Repository Requirements check (R1–R5, FR-017) in packages/core/src/speckit/discover.ts and packages/core/src/speckit/requirements.ts
- [X] T020 [US1] Implement the spec parser in packages/core/src/speckit/spec-parser.ts
- [X] T021 [US1] Implement the tasks parser in packages/core/src/speckit/tasks-parser.ts
- [X] T022 [P] [US1] Implement GitHubSource in packages/core/src/sources/github.ts
- [X] T023 [P] [US1] Implement LocalSource in packages/core/src/sources/local.ts
- [X] T024 [US1] Implement the analysis pipeline (source → nodes, features, unparsed) and public API in packages/core/src/analyze.ts and packages/core/src/index.ts
- [X] T025 [US1] Implement OpenRepo, FeaturePicker, UnparsedList and the app state machine in apps/web/src/lib/OpenRepo.svelte, apps/web/src/lib/FeaturePicker.svelte, apps/web/src/lib/UnparsedList.svelte, apps/web/src/App.svelte

**Checkpoint**: US1 works on its own

---

## Phase 4: User Story 2 - Analyze with the specification × code matrix (Priority: P3, built first; secondary view since the 2026-12-02 revision)

**Goal**: Show stories and requirements × code files with explicit and inferred links, collapsible folders and a provenance filter.

**Independent Test**: paper-repo US1 row shows explicit links to the files its tasks name; product-api requirement rows show inferred links to the matching handlers and tests.

### Tests for User Story 2 ⚠️

- [X] T026 [P] [US2] Test explicit links (implements, touches, path resolution) against inventories with 100% precision and recall in packages/core/test/links/explicit.test.ts
- [X] T027 [P] [US2] Test term extraction (camel and snake case, singular, stopwords, synonyms, route terms) in packages/core/test/links/terms.test.ts
- [X] T028 [P] [US2] Test inference (traces, refines, confidence, matched terms) and print the SC-003 precision/recall report against product-api tests/feature_traceability.md, in packages/core/test/links/infer.test.ts
- [X] T029 [P] [US2] Test MatrixView (row order, groups, chain provenance = weakest link, folder aggregation, filter) in packages/core/test/view/matrix.test.ts
- [X] T030 [P] [US2] Component test for Matrix and ProvenanceFilter in apps/web/src/lib/Matrix.test.ts
- [X] T031 [P] [US2] E2E: matrix for each fixture, expand a folder, filter by provenance, in apps/web/e2e/matrix.spec.ts

### Implementation for User Story 2

- [X] T032 [US2] Implement explicit links in packages/core/src/links/explicit.ts
- [X] T033 [P] [US2] Implement term extraction in packages/core/src/links/terms.ts
- [X] T034 [US2] Implement IDF inference and requirement → story assignment in packages/core/src/links/infer.ts
- [X] T035 [US2] Implement MatrixView in packages/core/src/view/matrix.ts
- [X] T036 [US2] Implement Matrix and ProvenanceFilter in apps/web/src/lib/Matrix.svelte and apps/web/src/lib/ProvenanceFilter.svelte

**Checkpoint**: US1 and US2 work

---

## Phase 5: User Story 5 - See the traceability dashboard (Priority: P1) 🎯

**Goal**: Coordinated specification panel, code treemap, task strip and detail placeholder over the whole repository, with feature and provenance filters and linked selection.

**Independent Test**: In relego, selecting 004/US1 highlights `src/Relego.Server/Data/SyncRepository.cs` in the treemap and the US1 tasks in the strip; selecting that file highlights 004/US1.

### Tests for User Story 5 ⚠️

- [X] T037 [P] [US5] Test lines of code per file and the code tree (folder sums, link state per feature and provenance filter) in packages/core/test/view/code-tree.test.ts
- [X] T038 [P] [US5] Test the spec tree with coverage by provenance and gap marks in packages/core/test/view/spec-tree.test.ts
- [X] T039 [P] [US5] Test the task strip and linked selection (story, requirement, file, folder, task) under filters in packages/core/test/view/selection.test.ts
- [X] T040 [P] [US5] Component tests for SpecPanel, Treemap and TaskStrip in apps/web/src/lib/SpecPanel.test.ts, apps/web/src/lib/Treemap.test.ts and apps/web/src/lib/TaskStrip.test.ts
- [X] T041 [P] [US5] E2E: relego dashboard, select a story then a file, zoom and breadcrumb, feature filter, matrix tab, in apps/web/e2e/dashboard.spec.ts

### Implementation for User Story 5

- [X] T042 [US5] Count lines of code per file in the pipeline in packages/core/src/analyze.ts
- [X] T043 [US5] Implement the code tree in packages/core/src/view/code-tree.ts
- [X] T044 [US5] Implement the spec tree in packages/core/src/view/spec-tree.ts
- [X] T045 [US5] Implement the task strip and linked selection in packages/core/src/view/tasks.ts and packages/core/src/view/selection.ts
- [X] T046 [US5] Implement SpecPanel, Treemap (d3-hierarchy squarify) and TaskStrip in apps/web/src/lib/SpecPanel.svelte, apps/web/src/lib/Treemap.svelte and apps/web/src/lib/TaskStrip.svelte
- [X] T047 [US5] Implement the dashboard layout and shared state, with the matrix as a secondary tab, in apps/web/src/lib/Dashboard.svelte and apps/web/src/App.svelte

**Checkpoint**: The dashboard replaces the matrix as the main view

---

## Phase 6: User Story 6 - Navigate the code's dependencies (Priority: P2)

**Goal**: File → file dependencies for JS/TS, Go and C#, and a levels-layout graph synced with the treemap focus and the selection.

**Independent Test**: In relego, focusing `src/Relego.Server/` shows `Endpoints/` above `Data/` and `Models/` with an edge `Endpoints/ → Data/`.

### Tests for User Story 6 ⚠️

- [X] T048 [P] [US6] Test JS/TS import extraction and resolution in packages/core/test/deps/js.test.ts
- [X] T049 [P] [US6] Test Go import extraction in packages/core/test/deps/go.test.ts
- [X] T050 [P] [US6] Test C# type-usage dependencies in packages/core/test/deps/csharp.test.ts
- [X] T051 [P] [US6] Write hand-made dependency inventories (paper-repo JS, product-api Go, 20 relego C# files) and test them against SC-007 in packages/core/test/expected/deps.json and packages/core/test/deps/inventory.test.ts
- [X] T052 [P] [US6] Test the dependency view (focus children, outside aggregation, cycles, levels, ordering, 60-node cap) in packages/core/test/view/dependencies.test.ts
- [X] T053 [P] [US6] Component test for DependencyGraph in apps/web/src/lib/DependencyGraph.test.ts
- [X] T054 [P] [US6] E2E: graph on relego, open folder nodes, hover and select, and reach a file at depth 6 in at most 4 interactions (SC-008), in apps/web/e2e/dependencies.spec.ts

### Implementation for User Story 6

- [X] T055 [P] [US6] Implement JS/TS dependencies in packages/core/src/deps/js.ts
- [X] T056 [P] [US6] Implement Go dependencies in packages/core/src/deps/go.ts
- [X] T057 [P] [US6] Implement C# dependencies in packages/core/src/deps/csharp.ts
- [X] T058 [US6] Add dependency links to the pipeline in packages/core/src/deps/index.ts and packages/core/src/analyze.ts
- [X] T059 [US6] Implement the dependency view and levels layout in packages/core/src/view/dependencies.ts
- [X] T060 [US6] Implement DependencyGraph and sync it with the dashboard in apps/web/src/lib/DependencyGraph.svelte and apps/web/src/lib/Dashboard.svelte

**Checkpoint**: Treemap and graph navigate the code top-down

---

## Phase 7: User Story 3 - Inspect at the source (Priority: P2)

**Goal**: The detail panel shows the selected element, task, file, link or dependency at its exact line, with matched names highlighted.

**Independent Test**: In paper-repo, with US1 selected, selecting `storage.js` shows task T018's line in tasks.md and opens storage.js.

### Tests for User Story 3 ⚠️

- [X] T061 [P] [US3] Test evidence lookup (elements, tasks, links, dependencies; lines and highlight ranges) in packages/core/test/view/evidence.test.ts
- [X] T062 [P] [US3] Component tests for DetailPanel and SourceView in apps/web/src/lib/DetailPanel.test.ts
- [X] T063 [P] [US3] E2E: reach the code line behind a link in at most two selections in apps/web/e2e/inspect.spec.ts

### Implementation for User Story 3

- [X] T064 [US3] Implement evidence lookup in packages/core/src/view/evidence.ts
- [X] T065 [US3] Implement DetailPanel and SourceView in apps/web/src/lib/DetailPanel.svelte and apps/web/src/lib/SourceView.svelte

---

## Phase 8: User Story 4 - See the gaps (Priority: P2)

**Goal**: Summarize and mark unlinked requirements, unlinked files, missing files and missing artifacts in the dashboard.

**Independent Test**: paper-repo's gap summary lists its three performance-test files as unlinked.

### Tests for User Story 4 ⚠️

- [X] T066 [P] [US4] Test gap detection against inventories in packages/core/test/gaps.test.ts
- [X] T067 [P] [US4] Component test for GapSummary in apps/web/src/lib/GapSummary.test.ts
- [X] T068 [P] [US4] E2E: gap summary and gap marks per fixture in apps/web/e2e/gaps.spec.ts

### Implementation for User Story 4

- [X] T069 [US4] Implement gap detection in packages/core/src/gaps.ts
- [X] T070 [US4] Implement GapSummary and gap marks in apps/web/src/lib/GapSummary.svelte and apps/web/src/lib/SpecPanel.svelte

**Checkpoint**: All stories work

---

## Phase 8b: User Story 5 revision - SDD hierarchy and readable coverage (Priority: P1)

**Goal**: Dashboard columns in SDD order (constitution, specification, tasks, code) with the detail at the bottom; requirements visible; coverage stated in words with a legend (Clarifications 2026-12-02).

- [X] T074 [P] [US5] E2E: the dashboard columns follow the SDD order and a filtered feature shows its requirements, in apps/web/e2e/hierarchy.spec.ts
- [X] T075 [P] [US5] Component tests for requirement visibility, coverage in words and the legend in apps/web/src/lib/SpecPanel.test.ts
- [X] T076 [US5] Reorder the dashboard into SDD columns with a vertical task list and the detail at the bottom in apps/web/src/lib/Dashboard.svelte and apps/web/src/lib/TaskStrip.svelte
- [X] T077 [US5] Show requirements under a filtered feature, explicit "N requirements" controls, coverage in words and a legend in apps/web/src/lib/SpecPanel.svelte

---

## Phase 10: User Story 7 - Relate the constitution to the features (Priority: P2)

**Goal**: A principle axis left of the specification panel, with parallel-coordinates edges to the features whose plans cite each principle, weights, status styles and constitution gaps.

**Independent Test**: In relego, "I. Client/Server Separation" connects to the features citing it; feature 004's "II. CLI-First, No GUI" is listed as stale.

### Tests for User Story 7 ⚠️

- [X] T078 [P] [US7] Test constitution parsing in packages/core/test/speckit/constitution.test.ts
- [X] T079 [P] [US7] Test Constitution Check parsing, name matching, statuses and stale rows in packages/core/test/speckit/constitution-check.test.ts
- [X] T080 [P] [US7] Write compliance inventories with an independent script and test them (SC-009, R6) in scripts/constitution_inventory.py, packages/core/test/expected/constitution.json and packages/core/test/speckit/constitution-inventory.test.ts
- [X] T081 [P] [US7] Test the constitution view and selection (weights, edges, gaps) in packages/core/test/view/constitution.test.ts
- [X] T082 [P] [US7] Component test for ConstitutionAxis in apps/web/src/lib/ConstitutionAxis.test.ts
- [X] T083 [P] [US7] E2E: relego constitution axis, principle selection and stale references in apps/web/e2e/constitution.spec.ts

### Implementation for User Story 7

- [X] T084 [US7] Implement constitution parsing and the R6 check in packages/core/src/speckit/constitution.ts and packages/core/src/speckit/requirements.ts
- [X] T085 [US7] Implement Constitution Check parsing and complies links in packages/core/src/speckit/constitution-check.ts and packages/core/src/analyze.ts
- [X] T086 [US7] Implement the constitution view and its selection in packages/core/src/view/constitution.ts and packages/core/src/view/selection.ts
- [ ] T087 [US7] Implement ConstitutionAxis with edges into the specification panel in apps/web/src/lib/ConstitutionAxis.svelte and apps/web/src/lib/Dashboard.svelte

### Task list revision (User Story 5, scenarios 8 and 9; built with User Story 7)

- [X] T088 [P] [US5] Test the task tree (feature → story → tasks, Shared group, missing paths) in packages/core/test/view/task-tree.test.ts
- [X] T089 [P] [US5] Component tests for readable task rows, the task card and story → task edges in apps/web/src/lib/TaskStrip.test.ts and apps/web/src/lib/Connectors.test.ts
- [X] T090 [P] [US5] E2E: select a task, see its card and its files highlighted, and the edge from its story, in apps/web/e2e/tasks.spec.ts
- [ ] T091 [US5] Implement the task tree in packages/core/src/view/tasks.ts
- [ ] T092 [US5] Implement readable task rows with the detail card in apps/web/src/lib/TaskStrip.svelte
- [ ] T093 [US5] Implement edges between axes (principles → features, stories → tasks) in apps/web/src/lib/Connectors.svelte and apps/web/src/lib/Dashboard.svelte

---

## Phase 9: Polish & Cross-Cutting Concerns

- [ ] T071 [P] Performance tests: 1,000 synthetic files analyzed in ≤ 2 s, and selection on relego in ≤ 200 ms, in packages/core/test/perf.test.ts
- [ ] T072 [P] Deploy to GitHub Pages in .github/workflows/pages.yml
- [ ] T073 Run the quickstart.md validation, including the manual live check, and update README.md

---

## Dependencies & Execution Order

- Setup (T001–T005) → Foundational (T006–T012) → US1 → US2 (done).
- **US5** depends on US1 and on US2's chains (MatrixView logic). **US6** depends on US5 (focus and selection). **US3** and **US4** depend on US5 and are independent of each other. The US5 revision (T074–T077) depends on US3 (detail panel). **US7** depends on the US5 revision (its axis sits left of the specification panel).
- Within each story: tests first and failing → core → UI → the story's E2E passes.

## Implementation Strategy (short cycles)

Each cycle ends with green tests, a commit per task and a push:

1. **Cycle 1 (done):** Setup + Foundational + US1.
2. **Cycle 2 (done):** US2, the matrix.
3. **Cycle 3:** US5 → demo: the dashboard with linked selection.
4. **Cycle 4:** US6 → demo: the dependency graph and top-down navigation.
5. **Cycle 5:** US3 + US4 + the US5 revision → demo: evidence at the line, gaps, SDD-ordered layout.
6. **Cycle 6:** US7 + the task list revision (T088–T093) → demo: constitution, specification and tasks as three linked axes.
7. **Cycle 7:** Polish, deploy, live check.

Feedback between cycles goes into the spec first (a Clarifications entry or new requirements), then into tasks.
