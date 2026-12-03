# Feature Specification: Collapsible Specification and Task Axes

**Feature Branch**: `014-collapsible-axes` (work happens on `main`)

**Created**: 2026-12-03

**Status**: Complete (2026-12-03)

**Input**: User description: "The Specification and Tasks columns are very long and the edges overlap a lot. We could try collapsing nodes and/or adding columns so it scales better."

## Clarifications

### Session 2026-12-03

These decisions were taken by the assistant. They are recorded here for the owner to review.

- Q: Collapse, or add columns? → A: Collapse.
  - On relego with all features, the Specification column opens every story and the Tasks column lists all 479 tasks, one edge per story → task (315) plus 55 principle → feature edges.
  - Collapsing by feature leaves one edge per feature between the two columns.
  - A separate Features column would repeat the feature rows already at the head of both columns, and would not remove the story → task edges.
- Q: What collapses? → A: Two levels, shared by both columns:
  - **Feature.** A collapsed feature is one row in Specification (as today) and one row in Tasks with its counts ("29 tasks · 29 done"), joined by one edge.
  - **Story group in Tasks.** In an open feature, each story's tasks are one group row ("US1 · 6 tasks · 6 done"), joined to its story by one edge. An open group shows its tasks, each with its own edge, as today.
- Q: Defaults? →
  - **All features:** features collapsed.
  - **One feature filtered:** that feature open with its groups open, so a single feature looks as it does today.
- Q: What about a selection inside something collapsed? → It opens:
  - selecting a task opens its feature and its group;
  - selecting a story opens its feature and its group of tasks, so its tasks show;
  - selecting a requirement or criterion opens its feature. A collapsed row is highlighted when it holds something related to the selection.
- Q: Controls? → "Expand all" and "Collapse all" above the axes, and a caret on each feature and group row.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read the axes of a large repository (Priority: P1)

With all features shown, the developer sees one row per feature in Specification and in Tasks, with few edges between them, and opens only the features and stories they care about.

**Why this priority**: With many features, the axes become a wall of rows and crossing lines. The constitution → feature → story → task reading the dashboard was built for is lost.

**Independent Test**: In relego with all features:
- Specification and Tasks show 12 feature rows;
- the edges between them are at most 12 (one per feature with tasks), plus the principle edges;
- opening 004 shows its 5 stories and, in Tasks, its story groups with one edge per story;
- opening group US1 shows its 6 tasks.

**Acceptance Scenarios**:

1. **Given** all features, **When** the dashboard opens, **Then** each feature is collapsed in both columns, and each collapsed Tasks row says how many tasks it holds and how many are done.
2. **Given** a collapsed feature, **When** the developer opens it in either column, **Then** it opens in both: stories in Specification, story groups in Tasks.
3. **Given** a story group, **When** the developer opens it, **Then** its tasks appear with one edge each from the story.
4. **Given** "Expand all" or "Collapse all", **When** pressed, **Then** every feature and group opens or closes.
5. **Given** one feature filtered, **When** the dashboard opens, **Then** it shows that feature open with every group open.

---

### User Story 2 - Never lose the selection (Priority: P2)

Whatever the developer selects, in any view, is visible on the axes.

**Why this priority**: Other views (Progress, Verification, Impact) open items in the dashboard. A selection hidden in a collapsed row would look like nothing happened.

**Independent Test**: In relego with all features, open a task from the Progress tab. The dashboard opens its feature and its group, and shows the task selected with its card.

**Acceptance Scenarios**:

1. **Given** a selected task, **When** its feature or group is collapsed, **Then** both open.
2. **Given** a selected story, requirement or criterion, **When** its feature is collapsed, **Then** it opens, and a story's group of tasks opens too.
3. **Given** a selection, **When** collapsed rows hold related items, **Then** those rows are highlighted, and the others dimmed.

---

### Edge Cases

- **A feature without tasks:** its Tasks row says "no tasks" and has no edge.
- **Shared tasks** (no story) form a "Shared" group with no edge, as today.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Features MUST collapse and open together in the Specification and Tasks columns. A collapsed feature MUST be one row in each, the Tasks row with its task and done counts.
- **FR-002**: In an open feature, each story's tasks MUST be one collapsible group row with its counts, and its tasks MUST show when the group is open.
- **FR-003**: Edges MUST follow what is shown:
  - principle → feature;
  - feature → feature row in Tasks when collapsed;
  - story → group when the group is collapsed;
  - story → task when it is open.
- **FR-004**: With all features, features MUST start collapsed. With one feature filtered, it MUST start open with its groups open.
- **FR-005**: A selection inside a collapsed feature or group MUST open it; a selected story MUST also open its group of tasks. Collapsed rows holding related items MUST be highlighted.
- **FR-006**: "Expand all" and "Collapse all" MUST open or close every feature and group.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On relego with all features, the dashboard draws at most 12 edges between Specification and Tasks, against 315 before.
- **SC-002**: A task opened from another view is visible and selected on the axes, with no extra click.

## Amendments

What this feature changes in earlier specifications (feature 017).

- **MODIFIES 001/FR-027**: Requirements and tasks under a story are collapsed by default and open on demand.
- **MODIFIES 001/FR-028**: Task rows are grouped in collapsible feature and story groups that share their open state with the Specification axis.
