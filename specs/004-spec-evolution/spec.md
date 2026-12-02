# Feature Specification: Specification Evolution

**Feature Branch**: `004-spec-evolution` (work happens on `main`)

**Created**: 2026-12-02

**Status**: Complete (2026-12-02)

**Input**: User description: "Show how the specification and the code grew feature after feature, so that out-of-date specification becomes visible (like the models feature 004 moved). Option A: from the specification alone, without git."

## Clarifications

### Session 2026-12-02

- Q: Source of the history? → A: The specification alone (option A). Spec Kit numbers features in the order they were built, and each feature's tasks name the files it creates or changes. Git history (a GitHub token, or a local `.git`) may come later.
- Q: Which links count? → A: Explicit links only (tasks that name files). Inferred links say nothing about when a file was written. The view therefore ignores the provenance filter, and says so.
- Q: What is "absent now"? → A: A path a feature's tasks name that is not in the repository today: the `missing-file` gaps of feature 001. Without git, Spectra cannot tell moved, deleted or never-created apart, so it says "absent now" and nothing more.

Decided by the assistant while the owner was away from the computer; open to revision:
- The view is an arc diagram over a timeline, in a fourth tab "Evolution".
- A feature *introduces* a file when it is the first feature, in order, whose tasks name it. A later feature that names it *modifies* it, and an arc goes from the introducing feature to the later one.

## Context

Measured on relego, from its tasks (2026-12-02):
- 004 introduces 29 files; 14 of them are changed by later features.
- The strongest arc is 004 → 005 (10 files).
- 007 (CLI → TUI) names 29 paths that are absent now, and 012 names 25.
- 009 modifies 15 files of earlier features and introduces 6.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See how the system grew (Priority: P1)

The Evolution tab shows the features left to right, in order. Each feature has:
- above the axis, a bar of the files it introduces;
- below the axis, a bar of the earlier features' files it modifies;
- a mark of the paths its tasks name that are absent now.

Arcs above the timeline go from the feature that introduced files to each later feature that modified them; an arc's width is the number of files.

**Why this priority**: It shows the order in which an AI-built system was laid down, and where later features reached back into earlier code. Absent paths flag specification that no longer matches the code.

**Independent Test**: Open relego: 004 shows 29 introduced files; the arc 004 → 005 carries 10 files; 007 shows 29 absent paths.

**Acceptance Scenarios**:

1. **Given** a loaded repository, **When** the Evolution tab opens, **Then** it shows every feature in order, each with its introduced, modified and absent counts.
2. **Given** files introduced by one feature and named by a later one, **When** the timeline is drawn, **Then** an arc connects them with a width proportional to the number of files.
3. **Given** the provenance filter, **When** it changes, **Then** the Evolution tab does not change, and it says that it uses explicit links only.

---

### User Story 2 - Inspect a feature or an arc (Priority: P1)

Selecting a feature lists:
- the files it introduced, each with the later features that modified it;
- the files it modified, each with the feature that introduced it;
- the paths absent now, each with the task that names it.

Selecting an arc lists the files it carries. Selecting a file opens the dashboard with it selected. Selecting an absent path opens the dashboard with its task selected.

**Why this priority**: Counts point to where to look; the lists say what changed and where to read it.

**Independent Test**: On relego, select 002: its absent paths include `src/Relego.Core/Models/Highlight.cs` (task T011). Select it: the dashboard opens with task 002/T011 selected.

**Acceptance Scenarios**:

1. **Given** a feature, **When** it is selected, **Then** its introduced, modified and absent lists appear, with the related features and tasks.
2. **Given** an arc, **When** it is selected, **Then** the files it carries are listed.
3. **Given** a file or an absent path, **When** it is selected, **Then** the dashboard opens with that file, or with the task naming the path, selected.

---

### Edge Cases

- **A feature without tasks** (relego 001): it is drawn with zero counts, and the reason is shown on hover.
- **A file named twice within one feature**: counted once.
- **One feature only**: no arcs, and a note explains why.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST order features by number and compute, for each one, the files it introduces, the files of earlier features it modifies (with their origin), and the paths absent now that its tasks name.
- **FR-002**: The system MUST compute arcs from each introducing feature to each later feature that modifies its files, with the files.
- **FR-003**: The view MUST use explicit links only, and say so.
- **FR-004**: The system MUST show the timeline of User Story 1 and the lists of User Story 2.
- **FR-005**: Selecting a file, or an absent path, MUST open the dashboard with that file, or with the task naming the path, selected.
- **FR-006**: The evolution MUST be derived from the traceability graph by a view function in the core (Constitution III).

## Success Criteria *(mandatory)*

- **SC-001**: For every fixture, the introduced, modified and absent counts and the arcs match an independent computation from the hand-reviewed inventories (100%).
- **SC-002**: From the Evolution tab, the task behind an absent path is reached in at most two selections.
