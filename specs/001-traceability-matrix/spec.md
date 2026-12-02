# Feature Specification: Traceability Matrix

**Feature Branch**: `001-traceability-matrix` (work happens on `main`; the name identifies the feature)

**Created**: 2026-12-02

**Status**: Draft

**Input**: User description: "As a developer using SDD, I open a Spec Kit repository, either a public GitHub URL or a local folder, with no installation or commands. I pick one of its features and see a matrix of specification × code files that shows which files realize each user story and requirement. Links come from what the artifacts state explicitly and from name matching, and each one shows where it comes from. Selecting a requirement, a file or a link opens the source at the exact line. The matrix makes the most common gap visible: requirements that nothing links to."

## Clarifications

### Session 2026-12-02

- Q: Target for inferred links (SC-003)? → A: At least 70% precision and 70% recall against `product-api/tests/feature_traceability.md`.
- Q: No threshold reaches 70%/70% (measured 0.63/0.67, research.md R4). What now? → A: Lower SC-003 to what is measured: 60% precision, 65% recall. Name matching is a first approximation; AI-inferred links come later.
- Q: Supported browsers? → A: Current Safari and Chrome (WebKit and Chromium).
- Q: Where does the app live? → A: GitHub Pages, served from the Spectra repository.
- Q: Tasks that name files but carry no story tag (Setup and Foundational phases)? → A: They show as a "Shared tasks" row group. Their files count as linked, not as gaps.
- Q: Which repository drives development? → A: `krusty93/relego` (MIT, 914 files, 12 features, C#/.NET + JS) is the main development fixture. Spectra must still work on any repository that meets the Repository Requirements below.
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
| **R5 (may)** | Source code in the same repository | No columns; only the spec is shown |

Spectra never requires a Spec Kit CLI version, agent folders or `.specify/`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open a repository and pick a feature (Priority: P1)

The developer opens Spectra in the browser, then either pastes the URL of a public GitHub repository or picks a folder on their machine. Spectra reads the repository and lists its Spec Kit features (`specs/NNN-*`). The developer picks one.

**Why this priority**: Nothing else works without loading a repository. On its own, it already tells the developer what Spectra understood of the specification.

**Independent Test**: Open each fixture by URL and by local folder, and check that the features listed, the per-feature counts (stories, requirements, success criteria, tasks) and the Repository Requirements status match the inventory.

**Acceptance Scenarios**:

1. **Given** the URL of a public GitHub repository that contains `specs/`, **When** the developer submits it, **Then** Spectra lists every feature with its title and element counts.
2. **Given** a local folder picked from the browser, **When** it finishes loading, **Then** the same list appears as for the same repository opened by URL.
3. **Given** a repository with several features, **When** the developer picks one, **Then** only that feature's specification is shown.
4. **Given** a feature without `tasks.md` (e.g. relego `001-sunny-sunday`), **When** it is selected, **Then** R4 is shown as not met and the feature still loads.
5. **Given** spec content Spectra cannot interpret, **When** the feature loads, **Then** that content appears in an "unparsed" list with its file and line.

---

### User Story 2 - See the specification × code matrix (Priority: P1)

For the selected feature, Spectra shows a matrix:

- **Rows** are the feature's user stories, each expandable into the requirements and success criteria assigned to it. Requirements not assigned to a story go under a separate group.
- **Columns** are the repository's code files, grouped by folder. Folders can be collapsed.
- **Cells** mark a link between the row and the file. The mark shows its provenance (explicit or inferred) and, if the link is inferred, its confidence.

**Why this priority**: This is the core value: seeing at a glance which code realizes which part of the specification.

**Independent Test**: For `paper-repo`, the US1 row shows explicit links to the files its tasks name (e.g. `backend/src/services/storage.js`). For `product-api`, rows show inferred links (e.g. the requirement on category creation → `internal/handlers/category_handler.go`).

**Acceptance Scenarios**:

1. **Given** a task tagged `[US1]` whose text names a file path, **When** the matrix is shown, **Then** the US1 row has an explicit link to that file.
2. **Given** a requirement whose text shares distinctive names with code (an endpoint path, an entity, an operation), **When** the matrix is shown, **Then** the requirement row has an inferred link to the matching files, with a confidence.
3. **Given** the matrix, **When** the developer collapses a folder, **Then** its column shows the combined links of the files inside it.
4. **Given** the matrix, **When** the developer filters by provenance, **Then** only links of that provenance are shown.

---

### User Story 3 - Inspect a link at its source (Priority: P2)

Selecting a row, a column or a cell opens a detail panel:

- **Row:** the requirement or story text, at its line in `spec.md`.
- **Column:** the file's content.
- **Cell:** the evidence for the link, meaning the spec excerpt and the code excerpt, each at the exact line. For inferred links it also shows the names that matched.

**Why this priority**: Links are only trustworthy if the developer can check why they exist.

**Independent Test**: Selecting the US1 × `storage.js` cell in `paper-repo` shows the line of task T018 in `tasks.md` and opens `storage.js`.

**Acceptance Scenarios**:

1. **Given** an explicit link, **When** the developer selects its cell, **Then** the panel shows the artifact line that states the link and the code file.
2. **Given** an inferred link, **When** the developer selects its cell, **Then** the panel shows the matched names highlighted in both the spec and the code.
3. **Given** a selected file, **When** the panel opens, **Then** the file's content is shown with line numbers, scrolled to the first relevant line.

---

### User Story 4 - See the gaps (Priority: P2)

Spectra summarizes, and highlights in the matrix:

- requirements with no link at all (the most common gap in Spec Kit);
- code files that no part of the specification links to;
- files named by tasks that do not exist in the repository.

**Why this priority**: The gaps are where a reviewer of AI-built code should look first.

**Independent Test**: In `paper-repo`, the gap summary lists the three performance-test files that no task names.

**Acceptance Scenarios**:

1. **Given** a requirement with no link, **When** the matrix is shown, **Then** its row is marked as a gap and counted in the summary.
2. **Given** a code file with no link, **When** the matrix is shown, **Then** its column is marked as a gap.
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

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Users MUST be able to open a public GitHub repository by URL, optionally pointing to a branch or commit.
- **FR-002**: Users MUST be able to open a repository from a local folder picked in the browser.
- **FR-003**: The system MUST work with no installation and no terminal commands. Opening the app in a browser is enough.
- **FR-004**: The system MUST NOT modify the opened repository.
- **FR-005**: The system MUST list the repository's Spec Kit features and let the user select one at a time.
- **FR-006**: The system MUST parse from each feature its user stories (with priority), acceptance scenarios, functional requirements, success criteria and tasks (with id, story tag, parallel mark, done state and named file paths).
- **FR-007**: The system MUST report spec content it cannot parse, with file and line.
- **FR-008**: The system MUST derive explicit story → file links from tasks that carry a story tag and name a file path.
- **FR-009**: The system MUST propose inferred requirement → file and story → file links by matching distinctive names between spec text and code: endpoint paths, entity names and operation names. Each link carries a confidence.
- **FR-010**: The system MUST assign each requirement to a user story when the spec text allows it. Otherwise the requirement goes under "unassigned".
- **FR-011**: Every link MUST carry provenance, evidence (file, line, excerpt) and, if inferred, its confidence and the names that matched.
- **FR-012**: The system MUST show the matrix described in User Story 2, with collapsible folders and a provenance filter.
- **FR-013**: The system MUST show a detail panel with the source of a row, a column or a cell at the exact line.
- **FR-014**: The system MUST summarize and highlight the gaps listed in User Story 4.
- **FR-015**: The system MUST exclude binary, generated, dependency and agent-tooling files from code columns.
- **FR-016**: The analysis MUST produce the traceability graph in the versioned schema (Constitution III), and the matrix MUST be rendered from that graph only.
- **FR-017**: The system MUST evaluate the Repository Requirements (R1–R5) for the opened repository and selected feature, and show which are met and which are not.

### Key Entities

- **Repository source**: where the files come from (GitHub URL with ref, or local folder) and the list of files read.
- **Feature**: a `specs/NNN-name/` folder with its artifacts.
- **Spec element**: user story, acceptance scenario, requirement, success criterion or task. Each has an id, text and source location.
- **Code file**: a path in the repository that counts as code, with its content.
- **Link**: from a spec element to a code file, with kind, provenance, evidence, confidence and matched names.
- **Gap**: an element or file without links, or a dangling file reference.
- **Traceability graph**: all of the above in the versioned schema.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Any fixture opens and shows its matrix in at most 10 seconds, whether loaded by URL or by local folder.
- **SC-002**: Explicit links match the hand-made inventory of each fixture with 100% precision and recall.
- **SC-003**: On `product-api`, inferred requirement → test-file links reach at least 60% precision and 65% recall against `tests/feature_traceability.md`.
- **SC-004**: From the matrix, the developer reaches the code line behind any link in at most two selections.
- **SC-005**: Every requirement with no link appears in the gap summary. No requirement is shown as linked without evidence.

## Assumptions

- Only Spec Kit's layout is supported in this feature (`specs/NNN-*/spec.md`, `tasks.md`). Plan, research, data model, contracts and checklists are read later.
- Constitution principles are not linked to code in this feature.
- Git history (commit → task links) is out of scope for this feature.
- AI-inferred links are out of scope here (a later feature). Inference here is deterministic name matching.
- Running or building the analyzed system is out of scope (a later feature).
- The app is served as static files. Local folders are read through the browser's folder picker. Which browsers are supported is decided in the plan.
