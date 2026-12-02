# Feature Specification: Traceability Dashboard

**Feature Branch**: `001-traceability-matrix` (work happens on `main`; the folder keeps its first name so existing task and commit references stay valid)

**Created**: 2026-12-02

**Status**: Complete (2026-12-02; revised the same day: the matrix becomes a secondary view of a coordinated dashboard)

**Input**: User description: "As a developer using SDD, I open a Spec Kit repository, either a public GitHub URL or a local folder, with no installation or commands. I pick one of its features and see a matrix of specification × code files that shows which files realize each user story and requirement. Links come from what the artifacts state explicitly and from name matching, and each one shows where it comes from. Selecting a requirement, a file or a link opens the source at the exact line. The matrix makes the most common gap visible: requirements that nothing links to."

**Revision input** (2026-12-02): "I like the dashboard you propose: coordinated views that give an overview of the specification. Include a graph of the system's files with their dependencies, with a meaningful layout by levels and interactive links, so I can navigate the treemap top-down and reach the details of the technical implementation."

## Clarifications

### Session 2026-12-02

- Q: Target for inferred links (SC-003)? → A: At least 70% precision and 70% recall against `product-api/tests/feature_traceability.md`.
- Q: No threshold reaches 70%/70% (measured 0.63/0.67, research.md R4). What now? → A: Lower SC-003 to what is measured: 60% precision, 65% recall. Name matching is a first approximation; AI-inferred links come later.
- Q: Supported browsers? → A: Current Safari and Chrome (WebKit and Chromium).
- Q: Where does the app live? → A: GitHub Pages, served from the Spectra repository.
- Q: Tasks that name files but carry no story tag (Setup and Foundational phases)? → A: They show as a "Shared tasks" row group. Their files count as linked, not as gaps.
- Q: Which repository drives development? → A: `krusty93/relego` (MIT, 914 files, 12 features, C#/.NET + JS) is the main development fixture. Spectra must still work on any repository that meets the Repository Requirements below.
- Q: Matrix or coordinated views as the main view? → A: Coordinated views (a dashboard). The matrix stays as a secondary analysis view (User Story 2, now P3). Story numbers are kept so existing tasks and commits still trace to them; new stories are US5 and US6.
- Q: What does a treemap rectangle's area represent? → A: Lines of code.
- Q: Default layout of the dependency graph? → A: By levels: what depends on others on top, foundations at the bottom.
- Q: One feature at a time or the whole repository? → A: The whole repository, with features as a filter (default: all features). This replaces "one feature at a time" from FR-005.
- Q: Treemap color with nothing selected? → A: Link state: explicit link, inferred link only, or no link (a gap).
- Q: How do the constitution and the features relate? → A: Each feature's `plan.md` has a *Constitution Check* table that states, principle by principle, whether the feature complies (PASS, PASS with note, DEFERRED, SIMPLIFIED, JUSTIFIED DEVIATION, FAIL). These rows are explicit feature → principle links. Rows are matched to the current constitution by principle name, not by numeral, because constitutions are amended: relego's older plans cite six principles ("II. CLI-First, No GUI", "VI. Simplicity") and its constitution now has five. Rows that match no current principle are stale references (User Story 7).
- Q: In what order should the dashboard show things? → A: In SDD order, left to right: constitution, specification, tasks, code. The code (treemap over the dependency graph) comes last. The detail panel spans the bottom.
- Q: Requirements are hidden behind story toggles. → A: With one feature filtered, its requirements are shown under their stories. With all features, each story shows an explicit "N requirements" control.
- Q: What does the bar under a story mean? → A: It was unclear. Each story and requirement now states "N files: E explicit, I inferred" in words, with a legend. The bar is kept as a visual cue: its length is files reached relative to the largest story in the feature, blue for explicit and orange for inferred.
- Q: Tasks are not visibly connected to user stories, and the task squares are unclear (one square per task, filled = done). → A: Tasks become readable rows grouped by feature and user story: a done mark, the id and the text. Tasks without a story tag go under "Shared". Edges in the style of parallel coordinates connect each story to its tasks, like principles to features (US7), so constitution, specification and tasks read as three linked axes.
- Q: What happens when a task is selected? → A: The code files it names light up in the treemap and the graph. A detail card opens right under the task: status, phase, story, and the files it names, each marked as present or missing.
- Q: Does zooming into a folder replace a selected story? → A: No. Found while building the dashboard: replacing it lost the story's highlights exactly when the developer navigates to find its files (US5, scenario 6).
- Q: Spec formats that deviate from the template (e.g. `(P1)` without `Priority:`, `FR-010 The API…` without bold, lowercase `when/then`)? → A: Accepted as equivalent. Content that matches no pattern is reported as unparsed (Constitution VI).

## Context from the fixtures

Measured on 2026-12-02 on the two fixture repositories:

- Spec Kit links tasks to user stories (`[US1]`) and sometimes to files (paths in the task text), but **never links functional requirements to tasks or code**. `paper-repo`: 0 of 17 FRs are mentioned by any task. `product-api`: 2 of 31.
- How often tasks name files varies widely. `paper-repo`: tasks name 15 of 18 code files. `product-api`: tasks name 2 of 45.

So with explicit links alone, almost every requirement looks unrealized. That is why this feature also proposes links by name matching.

## Repository Requirements

A repository can be analyzed when it follows Spec Kit's conventions. Spectra checks the levels below, from must to may, shows them in the app, and when a level is not met it says which one and what that means for the result.

| Level | Requirement | If missing |
|---|---|---|
| **R1 (must)** | One or more feature folders `specs/NNN-short-name/` (NNN = digits) | Nothing to analyze; Spectra explains the expected layout |
| **R2 (must)** | Each feature has `spec.md` with user stories as `### User Story N - Title (P1)` headings (any dash, `(Priority: P1)` or `(P1)`) | The feature is listed, with "no stories" |
| **R3 (should)** | Requirements as `FR-###` (bold or plain), success criteria as `SC-###`, scenarios as numbered Given/When/Then lines | Missing kinds are shown as zero; rows only show stories |
| **R4 (should)** | `tasks.md` with checkbox tasks `- [ ] T###` (optional letter suffix, e.g. `T002b`, `T102A`), story tags `[US1]` and file paths in the text | No explicit links; the matrix relies on inferred links |
| **R5 (may)** | Source code in the same repository | No treemap, graph or matrix columns; only the spec is shown |
| **R6 (may)** | A constitution at `.specify/memory/constitution.md` with principles as `### I. Name` headings, and a *Constitution Check* table in each feature's `plan.md` | No constitution axis, or no links from features to principles |

Spectra never requires a Spec Kit CLI version, agent folders or `.specify/`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open a repository and pick a feature (Priority: P1)

The developer opens Spectra in the browser, then either pastes the URL of a public GitHub repository or picks a folder on their machine. Spectra reads the repository and lists its Spec Kit features (`specs/NNN-*`). The developer picks one.

**Why this priority**: Nothing else works without loading a repository. On its own, it already tells the developer what Spectra understood of the specification.

**Independent Test**: Open each fixture by URL and by local folder, and check that the features listed, the per-feature counts (stories, requirements, success criteria, tasks) and the Repository Requirements status match the inventory.

**Acceptance Scenarios**:

1. **Given** the URL of a public GitHub repository that contains `specs/`, **When** the developer submits it, **Then** Spectra lists every feature with its title and element counts.
2. **Given** a local folder picked from the browser, **When** it finishes loading, **Then** the same list appears as for the same repository opened by URL.
3. **Given** a repository with several features, **When** the developer filters by one, **Then** the dashboard shows only that feature's specification and links. With no filter it shows all features.
4. **Given** a feature without `tasks.md` (e.g. relego `001-sunny-sunday`), **When** it is selected, **Then** R4 is shown as not met and the feature still loads.
5. **Given** spec content Spectra cannot interpret, **When** the feature loads, **Then** that content appears in an "unparsed" list with its file and line.

---

### User Story 5 - See the traceability dashboard (Priority: P1)

After loading, Spectra shows a dashboard of coordinated views over the whole repository (or the filtered feature). The views follow the SDD hierarchy from left to right: constitution (User Story 7), specification, tasks, code. The detail panel spans the bottom.

- **Specification panel**: a tree of features → user stories → requirements and success criteria. Each story and requirement states how many files it reaches, split into explicit and inferred, in words and as a bar (see Clarifications). With one feature filtered, requirements are shown under their stories; otherwise each story offers an "N requirements" control.
- **Code treemap**: the hierarchy of code folders and files. Area is lines of code. Color is link state: explicit link, inferred link only, or no link. The developer zooms into a folder and climbs back through a breadcrumb.
- **Task list**: the tasks as readable rows (done mark, id, text) grouped by feature and user story, with edges from each story to its tasks.
- **Detail panel**: what is selected, at its source (User Story 3).

Selecting something in one view highlights what is related in the others:
- **A story or requirement** highlights its files in the treemap and its tasks in the strip.
- **A file or folder** highlights the stories, requirements and tasks that reach it.
- **A task** highlights its story and the files it names.

**Why this priority**: It gives the overview a long textual specification lacks: where each part of the spec lives in the code and what is left uncovered, at a glance and for the whole repository.

**Independent Test**: Open relego. Select US1 of feature 004: the treemap highlights `src/Relego.Server/Data/SyncRepository.cs` and the other files its tasks name, and the strip highlights the US1 tasks. Select `SyncRepository.cs` in the treemap: the specification panel highlights 004/US1.

**Acceptance Scenarios**:

1. **Given** a loaded repository, **When** the dashboard opens, **Then** it shows all features in the specification panel and all code files in the treemap, sized by lines of code and colored by link state.
2. **Given** the dashboard, **When** the developer selects a story, **Then** the treemap highlights the files linked to it, the strip highlights its tasks, and everything else is dimmed.
3. **Given** the treemap, **When** the developer selects a folder, **Then** it zooms into that folder, a breadcrumb shows the path, and the specification panel highlights the elements linked to any file below it.
6. **Given** a selected story, requirement or task, **When** the developer zooms into a folder, **Then** the selection is kept, so its files stay highlighted while navigating. Only with no selection, or with a file or folder selected, does the folder become the selection.
4. **Given** a feature filter, **When** the developer picks a feature, **Then** all views restrict to that feature's specification and links.
5. **Given** the dashboard, **When** the developer filters by provenance, **Then** colors and highlights use only links of that provenance.
7. **Given** one feature filtered, **When** the dashboard shows it, **Then** each story lists its requirements and criteria without further clicks.
8. **Given** the task list, **When** the developer selects a task, **Then** the files it names are highlighted in the treemap and the graph, and a card under the task shows its status, phase, story and named files (present or missing).
9. **Given** the specification and the task list, **When** the dashboard is shown, **Then** an edge connects each user story to each of its tasks, and selecting either one highlights the edge.

---

### User Story 6 - Navigate the code's dependencies (Priority: P2)

Next to the treemap, a graph shows the dependencies between the code inside the treemap's current folder:
- **Nodes** are its subfolders and files.
- **Edges** are the import or usage dependencies among them. Dependencies to code outside the folder are aggregated into one node per outside folder.
- **Layout** is by levels: code that depends on others on top, the code it builds on below. Cycles are kept on one level and marked.

The graph and the treemap share the focus and the selection:
- Opening a folder node zooms both views into it.
- Selecting a node selects it everywhere.
- Hovering a node highlights its incoming and outgoing edges.

**Why this priority**: The specification says what the system does; the dependencies show how the generated code is built. Together they let the developer go top-down from a story to a folder to the files and the dependencies that implement it.

**Independent Test**: Open relego, zoom into `src/Relego.Server/`. The graph shows `Endpoints/` above `Data/` and `Models/`, with an edge from `Endpoints/` to `Data/`. Open `Endpoints/`: its files appear, with edges to the aggregated `Data/` node.

**Acceptance Scenarios**:

1. **Given** a JS/TS file with a relative import, a Go file importing a package of the same module, or a C# file that uses a type from a project namespace, **When** the repository loads, **Then** a dependency link exists from that file to the file(s) it uses, with the import or usage line as evidence.
2. **Given** a treemap focus, **When** the graph is shown, **Then** its nodes are the focus's children and outside folders, its edges are aggregated dependencies, and nodes are laid out by levels.
3. **Given** the graph, **When** the developer opens a folder node, **Then** treemap and graph both zoom into it.
4. **Given** the graph, **When** the developer hovers or selects a node, **Then** its edges and neighbors are highlighted, and a selection propagates to all views.
5. **Given** a language Spectra cannot read dependencies for, **When** the repository loads, **Then** the graph shows those files without edges and says why.

---

### User Story 7 - Relate the constitution to the features (Priority: P2)

A vertical axis left of the specification panel lists the constitution's principles. Edges in the style of parallel coordinates connect each principle to the features whose plan declares compliance with it:
- The edge style shows the declared status: pass, pass with a note, deferred or simplified, deviation or fail.
- A principle's weight (its mark's size) is how many features cite it.
- A feature's weight is how many principles it cites.

Spectra marks:
- principles that no feature cites;
- features without a Constitution Check;
- stale references, meaning rows that cite a principle the constitution no longer has.

Selecting a principle highlights its features (and, through them, their stories, tasks and code). Selecting a feature highlights its principles.

**Why this priority**: The constitution is the top of the SDD hierarchy. Seeing which principles actually reach the features, and which features carry more of the constitution, shows whether the governing rules are applied or only written.

**Independent Test**: Open relego. Principle "I. Client/Server Separation" connects to the 11 features whose plans cite it with PASS. Feature 011 shows pass-with-note edges to II, III and V (its deviation is on a technology constraint, which is not a principle and stays off the axis). Feature 004's row "II. CLI-First, No GUI" appears as a stale reference, as in 9 of the 12 features: the constitution dropped that principle after they were planned.

**Acceptance Scenarios**:

1. **Given** a constitution with principles and plans with Constitution Check tables, **When** the repository loads, **Then** the axis lists the principles in order and draws one edge per (feature, principle) row, styled by status.
2. **Given** a row that names a principle by a different numeral but the same name, **When** it is matched, **Then** it links to the principle with that name.
3. **Given** a row that names no current principle, **When** it is matched, **Then** it is listed as a stale reference with its plan line.
4. **Given** the axis, **When** the developer selects a principle, **Then** its features are highlighted in the specification panel and everything else is dimmed.
5. **Given** a principle no feature cites, or a feature with no Constitution Check, **When** the dashboard is shown, **Then** both are marked as gaps.

---

### User Story 2 - Analyze with the specification × code matrix (Priority: P3)

As a secondary analysis view, Spectra shows a matrix for the filtered feature:

- **Rows** are the feature's user stories, each expandable into the requirements and success criteria assigned to it. Requirements not assigned to a story go under a separate group.
- **Columns** are the repository's code files, grouped by folder. Folders can be collapsed.
- **Cells** mark a link between the row and the file. The mark shows its provenance (explicit or inferred) and, if the link is inferred, its confidence.

**Why this priority**: Useful for a systematic cross-check of every row against every column. The dashboard (US5) is the main view.

**Independent Test**: For `paper-repo`, the US1 row shows explicit links to the files its tasks name (e.g. `backend/src/services/storage.js`). For `product-api`, rows show inferred links (e.g. the requirement on category creation → `internal/handlers/category_handler.go`).

**Acceptance Scenarios**:

1. **Given** a task tagged `[US1]` whose text names a file path, **When** the matrix is shown, **Then** the US1 row has an explicit link to that file.
2. **Given** a requirement whose text shares distinctive names with code (an endpoint path, an entity, an operation), **When** the matrix is shown, **Then** the requirement row has an inferred link to the matching files, with a confidence.
3. **Given** the matrix, **When** the developer collapses a folder, **Then** its column shows the combined links of the files inside it.
4. **Given** the matrix, **When** the developer filters by provenance, **Then** only links of that provenance are shown.

---

### User Story 3 - Inspect a link at its source (Priority: P2)

Selecting something in any view opens it in the detail panel:

- **A spec element** (story, requirement, criterion): its text at its line in `spec.md`, with its links.
- **A task**: its line in `tasks.md`, with its story and named files.
- **A file**: its content, with line numbers.
- **A link** (a matrix cell, or a file while a spec element is selected): the evidence, meaning the spec excerpt and the code excerpt, each at the exact line. For inferred links it also shows the names that matched.
- **A dependency edge**: the import or usage line.

**Why this priority**: Links are only trustworthy if the developer can check why they exist.

**Independent Test**: In `paper-repo`, with US1 selected, selecting `storage.js` shows the line of task T018 in `tasks.md` and opens `storage.js`.

**Acceptance Scenarios**:

1. **Given** an explicit link, **When** the developer selects it, **Then** the panel shows the artifact line that states the link and the code file.
2. **Given** an inferred link, **When** the developer selects it, **Then** the panel shows the matched names highlighted in both the spec and the code.
3. **Given** a selected file, **When** the panel opens, **Then** the file's content is shown with line numbers, scrolled to the first relevant line.

---

### User Story 4 - See the gaps (Priority: P2)

Spectra summarizes, and highlights in the dashboard (and in the matrix):

- requirements with no link at all (the most common gap in Spec Kit);
- code files that no part of the specification links to;
- files named by tasks that do not exist in the repository.

**Why this priority**: The gaps are where a reviewer of AI-built code should look first.

**Independent Test**: In `paper-repo`, the gap summary lists the three performance-test files that no task names.

**Acceptance Scenarios**:

1. **Given** a requirement with no link, **When** the dashboard is shown, **Then** it is marked as a gap in the specification panel and counted in the summary.
2. **Given** a code file with no link, **When** the dashboard is shown, **Then** it is shown in the gap color in the treemap.
3. **Given** a task that names a missing file, **When** the feature loads, **Then** the summary lists that task and path.

---

### Edge Cases

- The URL is not a GitHub repository, the repository is private, or it does not exist: Spectra explains which and loads nothing.
- GitHub limits anonymous requests: Spectra says so and suggests the local folder instead.
- The repository has no `specs/` folder, or a feature lacks `tasks.md`: it is shown with the missing artifacts marked as gaps.
- The repository has more than 1,000 files: Spectra still loads it but warns that it is outside the supported scale.
- Binary and generated files (images, lock files, build output, `node_modules`) are not code columns.
- The same file is named by tasks of several stories: it links to each of them.
- Spec Kit agent folders (`.claude/`, `.specify/`, `.github/`) are excluded from code columns.
- Dependency cycles (A uses B, B uses A): both stay on the same level and the edge is marked as part of a cycle.
- A folder with hundreds of files: the treemap shows them all, small; the graph shows at most 60 nodes and groups the rest by subfolder.
- A C# `using` of a namespace from outside the repository (e.g. `System.Linq`) produces no link.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Users MUST be able to open a public GitHub repository by URL, optionally pointing to a branch or commit.
- **FR-002**: Users MUST be able to open a repository from a local folder picked in the browser.
- **FR-003**: The system MUST work with no installation and no terminal commands. Opening the app in a browser is enough.
- **FR-004**: The system MUST NOT modify the opened repository.
- **FR-005**: The system MUST list the repository's Spec Kit features and let the user filter the dashboard by one (default: all features).
- **FR-006**: The system MUST parse from each feature its user stories (with priority), acceptance scenarios, functional requirements, success criteria and tasks (with id, story tag, parallel mark, done state and named file paths).
- **FR-007**: The system MUST report spec content it cannot parse, with file and line.
- **FR-008**: The system MUST derive explicit story → file links from tasks that carry a story tag and name a file path.
- **FR-009**: The system MUST propose inferred requirement → file and story → file links by matching distinctive names between spec text and code: endpoint paths, entity names and operation names. Each link carries a confidence.
- **FR-010**: The system MUST assign each requirement to a user story when the spec text allows it. Otherwise the requirement goes under "unassigned".
- **FR-011**: Every link MUST carry provenance, evidence (file, line, excerpt) and, if inferred, its confidence and the names that matched.
- **FR-012**: The system MUST offer the matrix described in User Story 2 as a secondary view, with collapsible folders and a provenance filter.
- **FR-013**: The system MUST show a detail panel with the source of the selected element, file, link or dependency at the exact line (User Story 3).
- **FR-014**: The system MUST summarize and highlight the gaps listed in User Story 4 in the dashboard.
- **FR-015**: The system MUST exclude binary, generated, dependency and agent-tooling files from code columns.
- **FR-016**: The analysis MUST produce the traceability graph in the versioned schema (Constitution III), and the matrix MUST be rendered from that graph only.
- **FR-017**: The system MUST evaluate the Repository Requirements (R1–R5) for the opened repository and selected feature, and show which are met and which are not.
- **FR-018**: The system MUST show the dashboard of User Story 5: specification panel, code treemap, task strip and detail panel, with selection linked across all of them.
- **FR-019**: The treemap MUST size files by lines of code, color them by link state (explicit, inferred only, none), and let the user zoom into folders and back through a breadcrumb.
- **FR-020**: The specification panel MUST show, for each story and requirement, its coverage by provenance.
- **FR-021**: The system MUST derive file → file dependency links (provenance *derived*, evidence = the import or usage line) for JS/TS relative imports, Go imports of packages in the same module, and C# usage of types declared in the repository.
- **FR-022**: The system MUST show the dependency graph of User Story 6 for the treemap's current folder, laid out by levels, with dependencies to outside folders aggregated, and kept in sync with the treemap's focus and the selection.
- **FR-023**: Views MUST be derived from the traceability graph only (FR-016), so other clients (e.g. XR) can build the same views.
- **FR-024**: The system MUST parse the constitution's principles (numeral, name, text, line).
- **FR-025**: The system MUST parse each plan's Constitution Check table into explicit feature → principle links that carry the declared status and the row as evidence, matching principles by name.
- **FR-026**: The system MUST show the constitution axis of User Story 7, with weights, status-styled edges, linked selection and constitution gaps (unused principles, features without a check, stale references).
- **FR-027**: The dashboard MUST order its views by the SDD hierarchy (constitution, specification, tasks, code), show requirements under stories as described in User Story 5, and state coverage in words with a legend.
- **FR-028**: The task list MUST show tasks as readable rows grouped by feature and story, connect stories to their tasks with edges, and open a detail card for the selected task (User Story 5, scenarios 8 and 9).

### Key Entities

- **Repository source**: where the files come from (GitHub URL with ref, or local folder) and the list of files read.
- **Feature**: a `specs/NNN-name/` folder with its artifacts.
- **Spec element**: user story, acceptance scenario, requirement, success criterion or task. Each has an id, text and source location.
- **Code file**: a path in the repository that counts as code, with its content.
- **Link**: from a spec element to a code file, with kind, provenance, evidence, confidence and matched names.
- **Gap**: an element or file without links, or a dangling file reference.
- **Dependency**: a link from a code file to a code file it imports or uses, with the line as evidence.
- **Principle**: a numbered principle of the constitution, with name, text and location.
- **Compliance link**: from a feature to a principle, stated in the feature's plan, with a status and the table row as evidence.
- **Focus and selection**: the treemap's current folder, and the element, file, task, link or dependency selected; shared by all views.
- **Traceability graph**: all of the above in the versioned schema.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Any fixture opens and shows its dashboard in at most 10 seconds, whether loaded by URL or by local folder.
- **SC-002**: Explicit links match the hand-made inventory of each fixture with 100% precision and recall.
- **SC-003**: On `product-api`, inferred requirement → test-file links reach at least 60% precision and 65% recall against `tests/feature_traceability.md`.
- **SC-004**: From the dashboard, the developer reaches the code line behind any link in at most two selections.
- **SC-005**: Every requirement with no link appears in the gap summary. No requirement is shown as linked without evidence.
- **SC-006**: On relego, selecting any element or file updates the highlights in all views within 200 ms.
- **SC-007**: Dependency links match a hand-made inventory: 100% precision and recall for JS/TS and Go imports in the fixtures, and at least 90% precision on a sample of 20 relego C# files.
- **SC-008**: From the repository overview, the developer reaches any single file through treemap and graph in at most 4 interactions, for relego (depth up to 6).
- **SC-009**: Compliance links match a hand-reviewed inventory with 100% precision and recall on relego, paper-repo and Spectra itself, including relego's stale references.

## Assumptions

- Only Spec Kit's layout is supported in this feature (`specs/NNN-*/spec.md`, `tasks.md`). Plan, research, data model, contracts and checklists are read later. Comparing the plan's folder structure with the real one, and data-model entities with classes, are candidates for a later feature.
- Dependencies are read for JS/TS, Go and C# only. Other languages show files without edges.
- The force-directed layout is out of scope; the levels layout is the only one in this feature.
- Constitution principles are not linked to code in this feature.
- Git history (commit → task links) is out of scope for this feature.
- AI-inferred links are out of scope here (a later feature). Inference here is deterministic name matching.
- Running or building the analyzed system is out of scope (a later feature).
- The app is served as static files. Local folders are read through the browser's folder picker. Which browsers are supported is decided in the plan.
