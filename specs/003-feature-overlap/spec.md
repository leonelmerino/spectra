# Feature Specification: Feature Overlap

**Feature Branch**: `003-feature-overlap` (work happens on `main`)

**Created**: 2026-12-02

**Status**: Complete (2026-12-02)

**Input**: User description: "Show which features share code: a matrix or chord of the features that touch the same files. In relego, `Program.cs` is touched by several features. It shows coupling, and where a new feature can break an earlier one."

## Clarifications

### Session 2026-12-02

Decided by the assistant while the owner was away from the computer; open to revision.

- Q: Matrix or chord diagram? → A: A matrix (heatmap). Features are ordered by number, which is the order they were built, so the cells show later features changing the code of earlier ones. Counts stay readable at 12 or more features, where chords tangle.
- Q: What counts as "a feature touches a file"? → A: Any chain from the feature's stories, requirements, criteria or tasks to the file (feature 001), with the dashboard's provenance filter. With explicit links only, it is exactly what the tasks say.
- Q: Where does it live? → A: A third tab, "Overlap", next to Dashboard and Matrix. It always spans every feature; the feature filter does not apply.
- Q: What is a hotspot? → A: A code file reached by two or more features, ranked by how many.

## Context

Measured on relego with explicit links only (2026-12-02):
- 31 pairs of features share code files.
- 004 (REST API) and 005 (Scheduler) share 11.
- `src/Relego.Cli/Program.cs` is touched by 6 features, `SchemaBootstrap.cs` by 5.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See which features share code (Priority: P1)

The Overlap tab shows a features × features matrix:
- **A cell** shows how many code files both features reach, colored by that count.
- **The diagonal** shows how many files each feature reaches.

Next to the matrix, a hotspot list ranks the files that the most features reach, each with the ids of those features.

**Why this priority**: It makes coupling between features visible at once. That coupling is the risk a new feature brings to earlier ones, and no other view shows it.

**Independent Test**: Open relego, set the filter to explicit links only: cell 004 × 005 shows 11, and the first hotspot is `src/Relego.Cli/Program.cs` with 6 features.

**Acceptance Scenarios**:

1. **Given** a loaded repository, **When** the Overlap tab opens, **Then** it shows one row and one column per feature, in feature order, with shared counts off the diagonal and each feature's own count on it.
2. **Given** the provenance filter, **When** inferred links are turned off, **Then** the counts and hotspots use explicit links only.
3. **Given** the hotspot list, **When** it is shown, **Then** it lists files reached by at least two features, most features first, each with its features.

---

### User Story 2 - Inspect an overlap (Priority: P1)

Selecting a cell lists the shared files of that pair. Selecting a file (from the cell list or the hotspots) opens it in the dashboard, already selected, so its features, tasks and evidence light up. Selecting a feature's header opens the dashboard with that feature selected.

**Why this priority**: A count is only useful if the developer can see which files and why.

**Independent Test**: On relego, select cell 004 × 005, then `SettingsEndpoints.cs` in its list: the dashboard opens with the file selected, and the detail panel shows the links from both features.

**Acceptance Scenarios**:

1. **Given** a non-empty cell, **When** the developer selects it, **Then** the shared files of that pair are listed.
2. **Given** a file in the list or the hotspots, **When** the developer selects it, **Then** the dashboard tab opens with that file selected.

---

### Edge Cases

- **A feature that reaches no code** (relego 001): its row and column are all zeros, and it stays in place.
- **A repository with one feature**: only the diagonal is shown, with a note that there is nothing to compare.
- **No file reached by two features**: the hotspot list says so.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST show a features × features matrix of shared code files, symmetric, with each feature's own file count on the diagonal, in feature order.
- **FR-002**: Counts MUST follow the dashboard's provenance filter.
- **FR-003**: The system MUST list the shared files of a selected cell.
- **FR-004**: The system MUST list hotspots: files reached by two or more features, ranked by the number of features, with those features.
- **FR-005**: Selecting a file or a feature MUST open the dashboard with it selected.
- **FR-006**: The overlap MUST be derived from the traceability graph only, by a view function in the core (Constitution III).

## Success Criteria *(mandatory)*

- **SC-001**: With explicit links only, the overlap counts and hotspots match, for every fixture, an independent computation from the hand-reviewed inventories (100%).
- **SC-002**: From the Overlap tab, the evidence behind a shared file is reached in at most two selections.
