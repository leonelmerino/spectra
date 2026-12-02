# Feature Specification: File Impact

**Feature Branch**: `009-file-impact` (work happens on `main`)

**Created**: 2026-12-02

**Status**: Complete (2026-12-02)

**Input**: User description: option 5 of the proposed visualizations. "A view centered on one file: everything that points to it (tasks, stories, requirements, principles) and its imports. If I change this file, which part of the specification do I touch?"

## Clarifications

### Session 2026-12-02

These decisions were taken by the assistant while the owner was away. They are recorded here for the owner to review.

- Q: What does the view show? → A: One file in the middle, with columns on both sides:
  - **left, the specification it serves, layer by layer:** principles, features, stories / requirements / criteria, tasks;
  - **right, the code around it:** the files it uses and the files that use it, plus how many files depend on it transitively.

  Edges connect each layer, as on the dashboard's axes: principle → feature (by the status the plan declares), feature → item, story → task, task → file, and item → file when the link is inferred.
- Q: Which links count? → A: The provenance filter applies to the spec side. Imports are always shown: they are code structure, not traceability. The feature filter does not apply, because a file's impact crosses features.
- Q: How is a file chosen? → A: In a new **Impact** tab, with a searchable file field. The dashboard's Selection panel gets a "Show impact" button when a file is selected. Inside the view, clicking a file that it uses or that uses it recenters the view on that file.
- Q: What do clicks do? → A:
  - **A spec item or task:** opens the dashboard with it selected.
  - **The central file:** opens it in the source viewer.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See what a change to a file touches (Priority: P1)

The developer picks a file and sees, in one picture, every requirement, story, task, feature and principle that reaches it, and the files that depend on it.

**Why this priority**: Before changing a file, the developer needs to know which promises of the specification rest on it.

**Independent Test**: In relego, pick `src/Relego.Cli/Program.cs` with explicit links only. The view lists the 6 features whose tasks name it, their principles, the stories and tasks involved, and the files around it.

**Acceptance Scenarios**:

1. **Given** a file, **When** the developer opens its impact, **Then** the view shows the principles, features, spec items and tasks that reach it, connected by edges, and the files it uses and that use it.
2. **Given** the provenance filter, **When** Inferred is off, **Then** only items reached through explicit chains remain.
3. **Given** a file nobody specified, **When** its impact opens, **Then** the spec side says so, and the code side still shows its imports.

---

### User Story 2 - Move around from the impact view (Priority: P2)

From the impact view, the developer opens items in the dashboard, reads the file, or walks the dependency chain file by file.

**Why this priority**: Impact analysis is a walk: from one file to the files that depend on it.

**Independent Test**: In product-api, open the impact of `internal/server/router.go` from the dashboard's Selection panel. Click a file that uses it, and the view recenters. Click FR-010, and the dashboard opens with it selected.

**Acceptance Scenarios**:

1. **Given** a file selected in the dashboard, **When** the developer presses "Show impact", **Then** the Impact tab opens on that file.
2. **Given** a file in the uses or used-by column, **When** the developer clicks it, **Then** the view recenters on it.
3. **Given** a spec item or task, **When** the developer clicks it, **Then** the dashboard opens with it selected. The central file opens in the source viewer.

---

### Edge Cases

- **A file reached by dozens of items** (a `Program.cs`): columns scroll, and edges follow.
- **Import cycles:** a file can be both used and using. It appears in both columns.
- **A test file** is marked as a test (feature 008).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: For a file, the core MUST compute:
  - the spec items (stories, requirements, criteria) and tasks whose chains reach it, with provenance;
  - their features, and the principles those features cite, with the declared status;
  - the edges between those layers;
  - the files it imports, the files that import it, and the number of files that depend on it transitively.
- **FR-002**: The spec side MUST follow the provenance filter and ignore the feature filter. Imports MUST always show.
- **FR-003**: An Impact tab MUST let the developer search for a file. The Selection panel MUST offer "Show impact" for a selected file.
- **FR-004**: Clicking a used or using file MUST recenter the view; clicking a spec item or task MUST select it in the dashboard; clicking the central file MUST open the source viewer.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On every fixture, for every code file, the features of its impact with explicit links only are exactly the features that the Overlap view (feature 003) assigns to it.
- **SC-002**: From a file selected in the dashboard, its impact opens in one action.
- **SC-003**: The impact of relego's most connected file renders in at most 200 ms.
