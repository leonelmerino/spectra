# Feature Specification: Task Progress

**Feature Branch**: `013-task-progress` (work happens on `main`)

**Created**: 2026-12-02

**Status**: Complete (2026-12-02)

**Input**: User description: option 7 of the proposed visualizations. "Task progress by phase: Setup, Foundational, US1…, with done tasks and parallel tasks [P]. In which phase did each feature stop? What is missing?"

## Clarifications

### Session 2026-12-02

These decisions were taken by the assistant while the owner was away. They are recorded here for the owner to review.

- Q: What is a phase? → A: The `## Phase …` heading a task sits under in `tasks.md`, as the parser already records it. Phases keep the order of the file. Headings with no tasks are left out.
- Q: How is it shown? → A: In a new **Progress** tab. Each feature is a row:
  - a strip of phases, each as wide as its number of tasks and filled as far as its tasks are done;
  - the phase where the feature stopped, the first with an unchecked task, marked "stopped here";
  - its counts of done tasks and `[P]` tasks.

  Clicking a phase lists its tasks (done or not, `[P]`, story, text), and a task opens selected in the dashboard. A summary on top counts the features that are done, in progress, not started, and without tasks.
- Q: Filters? → A: The feature filter applies.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See where each feature stopped (Priority: P1)

The developer opens Progress and sees, for every feature, how far its tasks got, phase by phase.

**Why this priority**: Checked boxes in `tasks.md` are the plan's own record of progress. Reading them across features by hand is slow.

**Independent Test**: In relego:
- 004 is done (39 of 39);
- 005 stopped in a phase with unchecked tasks, marked "stopped here";
- 012 is not started (0 of 69).

The summary counts match.

**Acceptance Scenarios**:

1. **Given** a repository, **When** the developer opens Progress, **Then** each feature shows its phases in file order, as wide as their tasks, filled by done tasks, with its done and `[P]` counts.
2. **Given** a feature with unchecked tasks, **When** it is shown, **Then** the first phase with an unchecked task is marked "stopped here".
3. **Given** the summary, **When** the tab opens, **Then** it counts the features that are done, in progress, not started, and without tasks.

---

### User Story 2 - See what is missing in a phase (Priority: P2)

The developer clicks a phase and sees its tasks, done or not, and opens a task in the dashboard.

**Why this priority**: "Stopped here" raises the question of what is left. The task list answers it.

**Independent Test**: In relego, click 005's "stopped here" phase. Its unchecked tasks are listed first. One opens selected in the dashboard.

**Acceptance Scenarios**:

1. **Given** a phase, **When** the developer clicks it, **Then** its tasks are listed with their state, `[P]`, story and text, unchecked first.
2. **Given** a task, **When** the developer clicks it, **Then** the dashboard opens with it selected.

---

### Edge Cases

- **A feature without tasks.md** shows "no tasks".
- **Tasks before any phase heading** form a phase named "(no phase)".

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The core MUST compute, for each filtered feature:
  - its phases in file order, each with its tasks, total, done and `[P]` counts;
  - the first phase with an unchecked task;
  - its state: done, in progress, not started, or no tasks.
- **FR-002**: A Progress tab MUST show a summary of states and one row per feature with its phase strip, its "stopped here" mark and its counts.
- **FR-003**: Clicking a phase MUST list its tasks, unchecked first. Clicking a task MUST open it selected in the dashboard.
- **FR-004**: The view MUST follow the feature filter.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On every fixture, each phase's total and done counts equal the checkboxes under that heading in `tasks.md`, counted independently.
- **SC-002**: The tab renders relego in at most 100 ms.
