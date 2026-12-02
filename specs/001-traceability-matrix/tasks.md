---
description: "Task list for 001 Traceability Matrix"
---

# Tasks: Traceability Matrix

**Input**: Design documents from `/specs/001-traceability-matrix/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/graph.schema.json

**Tests**: Required. The constitution (IV) mandates TDD everywhere: every test task precedes its implementation and must be seen failing first.

**Organization**: Tasks are grouped by user story. Commit messages start with the task id (`T014 [US1] …`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: The user story the task belongs to (US1–US4)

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
- [ ] T017 [P] [US1] Component tests for OpenRepo (URL validation, errors) and FeaturePicker in apps/web/src/lib/OpenRepo.test.ts and apps/web/src/lib/FeaturePicker.test.ts
- [ ] T018 [P] [US1] E2E: open a fixture by URL (page.route) and by folder, pick a feature, see counts and unparsed list, in apps/web/e2e/open-repo.spec.ts

### Implementation for User Story 1

- [X] T019 [US1] Implement feature discovery and the Repository Requirements check (R1–R5, FR-017) in packages/core/src/speckit/discover.ts and packages/core/src/speckit/requirements.ts
- [X] T020 [US1] Implement the spec parser in packages/core/src/speckit/spec-parser.ts
- [X] T021 [US1] Implement the tasks parser in packages/core/src/speckit/tasks-parser.ts
- [X] T022 [P] [US1] Implement GitHubSource in packages/core/src/sources/github.ts
- [X] T023 [P] [US1] Implement LocalSource in packages/core/src/sources/local.ts
- [ ] T024 [US1] Implement the analysis pipeline (source → nodes, features, unparsed) and public API in packages/core/src/analyze.ts and packages/core/src/index.ts
- [ ] T025 [US1] Implement OpenRepo, FeaturePicker, UnparsedList and the app state machine in apps/web/src/lib/OpenRepo.svelte, apps/web/src/lib/FeaturePicker.svelte, apps/web/src/lib/UnparsedList.svelte, apps/web/src/App.svelte

**Checkpoint**: US1 works on its own

---

## Phase 4: User Story 2 - See the specification × code matrix (Priority: P1)

**Goal**: Show stories and requirements × code files with explicit and inferred links, collapsible folders and a provenance filter.

**Independent Test**: paper-repo US1 row shows explicit links to the files its tasks name; product-api requirement rows show inferred links to the matching handlers and tests.

### Tests for User Story 2 ⚠️

- [ ] T026 [P] [US2] Test explicit links (implements, touches, path resolution) against inventories with 100% precision and recall in packages/core/test/links/explicit.test.ts
- [ ] T027 [P] [US2] Test term extraction (camel and snake case, singular, stopwords, synonyms, route terms) in packages/core/test/links/terms.test.ts
- [ ] T028 [P] [US2] Test inference (traces, refines, confidence, matched terms) and print the SC-003 precision/recall report against product-api tests/feature_traceability.md, in packages/core/test/links/infer.test.ts
- [ ] T029 [P] [US2] Test MatrixView (row order, groups, chain provenance = weakest link, folder aggregation, filter) in packages/core/test/view/matrix.test.ts
- [ ] T030 [P] [US2] Component test for Matrix and ProvenanceFilter in apps/web/src/lib/Matrix.test.ts
- [ ] T031 [P] [US2] E2E: matrix for each fixture, expand a folder, filter by provenance, in apps/web/e2e/matrix.spec.ts

### Implementation for User Story 2

- [ ] T032 [US2] Implement explicit links in packages/core/src/links/explicit.ts
- [ ] T033 [P] [US2] Implement term extraction in packages/core/src/links/terms.ts
- [ ] T034 [US2] Implement IDF inference and requirement → story assignment in packages/core/src/links/infer.ts
- [ ] T035 [US2] Implement MatrixView in packages/core/src/view/matrix.ts
- [ ] T036 [US2] Implement Matrix and ProvenanceFilter in apps/web/src/lib/Matrix.svelte and apps/web/src/lib/ProvenanceFilter.svelte

**Checkpoint**: US1 and US2 work

---

## Phase 5: User Story 3 - Inspect a link at its source (Priority: P2)

**Goal**: A detail panel shows row, column or cell sources at exact lines, with matched terms highlighted.

**Independent Test**: Selecting paper-repo US1 × storage.js shows task T018's line in tasks.md and opens storage.js.

### Tests for User Story 3 ⚠️

- [ ] T037 [P] [US3] Test evidence lookup (excerpts with lines, highlight ranges for matched terms) in packages/core/test/view/evidence.test.ts
- [ ] T038 [P] [US3] Component tests for DetailPanel and SourceView (line numbers, scroll target, highlights) in apps/web/src/lib/DetailPanel.test.ts
- [ ] T039 [P] [US3] E2E: select a cell and reach the code line in at most two selections, in apps/web/e2e/inspect.spec.ts

### Implementation for User Story 3

- [ ] T040 [US3] Implement evidence lookup in packages/core/src/view/evidence.ts
- [ ] T041 [US3] Implement DetailPanel and SourceView in apps/web/src/lib/DetailPanel.svelte and apps/web/src/lib/SourceView.svelte

**Checkpoint**: US1–US3 work

---

## Phase 6: User Story 4 - See the gaps (Priority: P2)

**Goal**: Summarize and mark unlinked requirements, unlinked files, missing files and missing artifacts.

**Independent Test**: paper-repo's gap summary lists its three performance-test files as unlinked.

### Tests for User Story 4 ⚠️

- [ ] T042 [P] [US4] Test gap detection against inventories in packages/core/test/gaps.test.ts
- [ ] T043 [P] [US4] Component test for GapSummary in apps/web/src/lib/GapSummary.test.ts
- [ ] T044 [P] [US4] E2E: gap summary and gap marks per fixture in apps/web/e2e/gaps.spec.ts

### Implementation for User Story 4

- [ ] T045 [US4] Implement gap detection in packages/core/src/gaps.ts
- [ ] T046 [US4] Implement GapSummary and gap marks in the matrix in apps/web/src/lib/GapSummary.svelte and apps/web/src/lib/Matrix.svelte

**Checkpoint**: All stories work

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T047 [P] Performance test: 1,000 synthetic files analyzed in ≤ 2 s, in packages/core/test/perf.test.ts
- [ ] T048 [P] Deploy to GitHub Pages in .github/workflows/pages.yml
- [ ] T049 Update the Spectra self-inventory to the final tasks in packages/core/test/expected/spectra.json
- [ ] T050 Run the quickstart.md validation, including the manual live check, and update README.md

---

## Dependencies & Execution Order

- **Setup** (T001–T005) → **Foundational** (T006–T012) → user stories.
- **US1** is the MVP and is required by the others: they reuse its parsers and pipeline.
- **US2** depends on US1. **US3** and **US4** depend on US2 (MatrixView) and are independent of each other.
- Within each story: tests first and failing → core → UI → the story's E2E passes.

## Implementation Strategy (short cycles)

Each cycle ends with green tests, a commit per task and a push:

1. **Cycle 1:** Setup + Foundational + US1 → demo: open a repo, see its features.
2. **Cycle 2:** US2 → demo: the matrix. Review the SC-003 numbers and adjust θ or the spec.
3. **Cycle 3:** US3 + US4 → demo: inspection and gaps.
4. **Cycle 4:** Polish, deploy, live check.

Feedback between cycles goes into the spec first (a Clarifications entry or new requirements), then into tasks.
