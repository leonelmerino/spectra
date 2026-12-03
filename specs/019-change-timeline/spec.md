# Feature Specification: Changes Across Layers Over Time

**Feature Branch**: `019-change-timeline` (work happens on `main`)

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "Maintenance is the frequent case: changes applied at several levels of the system's representations over time. How could the visualizations support each phase of the whole process?" Then, on the agent's proposal of a timeline of changes by layer: "Yes, specify it."

## Clarifications

### Session 2026-12-03

- Q: What does the view show? → A: The history of a specified system as **lanes by layer**, one row per layer, from the user's words down to the tests:

  | Lane | Layer | Read from |
  |---|---|---|
  | I | User intent | `intent.md` entries (018) |
  | K | Constitution | principles named by intent or amendments |
  | S | Specification | stories, requirements, criteria; `## Amendments` (017) |
  | P | Plan | `plan.md` |
  | T | Tasks | `tasks.md` |
  | C | Code | files named by tasks |
  | R | Tests | test files named by tasks (as in 008) |

  The horizontal axis is time. Each change leaves a mark in every lane it touched; the marks of one change are joined by a vertical line, so a change that went from intent to tests reads as a full column, and one that stopped halfway reads as a broken one.
- Q: What is a step in time? → A: A feature, in order, as in 004: in Spec Kit a feature is the unit of change (017), and its intent entries give it a date. Reading every commit is not an option without a token: GitHub allows 60 requests an hour, and Spectra's own history has over 300 commits, each needing its own request to list its files. One optional column at the end comes from 017's compare (one request): the changes made between a base commit and the opened one, which no feature declares yet.
- Q: What are the gaps the view is for? → A: Places where a change did not propagate:
  - **amendment not reaching code**: a feature amends an earlier element, but none of its tasks names a file that element reaches;
  - **change without tests**: a feature's tasks change code but name no test file;
  - **intent not written down**: a Review or Amend intent entry that motivated nothing;
  - **drift** (compare column only): changed code reached by spec elements that did not change in the range, or reached by none.
- Q: How does it support learning? → A: Each change is classified as in the change model (`docs/CHANGE-MODEL.md`):
  - **conservative**: code changes with no change to the specification (only the compare column can show these);
  - **elaborative**: the feature adds elements and amends nothing;
  - **intentional**: the feature amends earlier elements, withdraws a feature, or has Amend intent entries.

  Intentional changes are double-loop learning: the earlier definition was wrong, not only its implementation. The view counts them per earlier feature, so the definitions that had to be revised most stand out.
- Q: Why not more lanes or a per-element view? → A: Kept for later. One row per layer is enough to see propagation; selecting a mark lists the elements and files behind it.

Decided by the assistant; open to revision: the lane order (intent on top, tests at the bottom), the feature-order axis with an optional compare column, and the "Timeline" tab name.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See how changes propagated across layers (Priority: P1)

A developer maintaining a specified system opens the Timeline tab and sees, feature after feature, which layers each change touched and where a change stopped before reaching code or tests.

**Why this priority**: Maintenance changes several representations of the system at once. Seeing propagation as columns, and gaps as broken columns, turns "did this change go all the way down?" into a glance.

**Independent Test**: Open Spectra's own repository.
- The Timeline tab shows 001–019 as columns and the lanes I, K, S, P, T, C, R.
- 015's column has a mark in S with an arc back to 001's column (it amends 001/FR-005), and marks in T, C and R.
- 002 is shown as withdrawn.

**Acceptance Scenarios**:

1. **Given** a repository, **When** the Timeline tab opens, **Then** features are columns in order, dated by their earliest intent entry when they have one, and each lane shows a mark sized by the number of elements or files the feature adds or changes in that layer.
2. **Given** a feature with Amendments, **When** shown, **Then** an arc joins its S mark to the column of each amended feature, labeled with the operation.
3. **Given** a feature, **When** one of the gaps (amendment not reaching code, change without tests, intent not written down) applies, **Then** the column shows it in the lane where propagation stopped, with the reason.
4. **Given** a mark, **When** selected, **Then** the elements or files behind it are listed, and they can be opened in the dashboard highlighted, or in the Changes tab for a change.

---

### User Story 2 - See what kind of change each one was (Priority: P2)

The developer sees each change classified as conservative, elaborative or intentional, and which earlier features were amended most.

**Why this priority**: It shows where the first definition was weak, which is what the user and the agent can learn from.

**Independent Test**: On Spectra, 015, 016, 017 and 018 are intentional (they amend 001 or 017); 001 is elaborative; 001 is the most amended feature.

**Acceptance Scenarios**:

1. **Given** a feature, **When** shown, **Then** its column is labeled elaborative or intentional, with the rule that applied.
2. **Given** the timeline, **When** shown, **Then** a summary lists the features amended by later ones, most amended first.

---

### User Story 3 - Undeclared changes at the end of the timeline (Priority: P3)

For a repository opened from GitHub, the developer enters a base commit and the timeline gains a last column with the changes made since, classified and with their drift.

**Why this priority**: Direct code fixes are the maintenance the specification does not see. Placing them after the declared changes shows how far the system moved past its specification.

**Independent Test**: On Spectra at 2b68700 compared with 5db3543, the last column has marks in S, T, C and R (016's work), and code reached by spec elements that did not change is listed as drift.

**Acceptance Scenarios**:

1. **Given** a compare range (017), **When** read, **Then** the changed files are placed in their lanes by path (intent.md, constitution, spec, plan, tasks, test, code).
2. **Given** that column, **When** it changes code but no specification file, **Then** it is classified conservative.
3. **Given** a local folder, **When** shown, **Then** the compare column is not offered, and the view says why.

### Edge Cases

- A feature with no tasks, plan or intent shows empty lanes, not gaps: missing artifacts are 001's gaps, not propagation gaps.
- A REMOVES or WITHDRAWS amendment whose target reaches no code is not a gap.
- Backlog projects (016): issues are the columns, in the order of their numbers; lanes with no source stay empty.
- Over 40 features: columns narrow, and the axis can be scrolled.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A Timeline tab MUST show lanes I, K, S, P, T, C, R and one column per feature in order, with a mark per lane sized by the number of elements or files the feature adds or changes there, and the feature's date when its intent has one.
- **FR-002**: The marks of one feature MUST be joined vertically, and its amendments MUST be drawn as arcs to the amended features' columns, labeled with the operation.
- **FR-003**: The view MUST detect and show, in the lane where propagation stopped: amendments not reaching code, changes without tests, and Review or Amend intent entries with no targets.
- **FR-004**: Selecting a mark MUST list the elements or files behind it and allow opening them in the dashboard or the Changes tab.
- **FR-005**: For a repository opened from GitHub, a compare range MUST add a last column with the changed files placed in lanes by path, and list drift: changed code reached by unchanged spec elements, or by none.
- **FR-006**: Each column MUST be classified conservative, elaborative or intentional, with the rule that applied.
- **FR-007**: The view MUST list the features amended by later ones, most amended first, with the amending features.
- **FR-008**: The view MUST be computed from the graph (and the compare result) in the core, with no requests beyond 017's compare.

### Key Entities

- **Change column**: one feature (or the compare range), its marks per lane, its arcs, gaps and class.
- **Propagation gap**: a lane where a change stopped, with its reason.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On Spectra, every amendment of 015–018 appears as an arc, and every propagation gap listed can be confirmed by reading the feature's tasks.
- **SC-002**: On every fixture, the view opens with no request beyond those that read the repository.
- **SC-003**: The plan reports, for Spectra and relego, the number of columns of each class and of each gap.

## Assumptions

- The feature order is the order of change, as in 004; a feature's tasks name the files it changed.
- Gaps are hints for a reviewer: a change may legitimately not touch code or tests.

## Amendments

What this feature changes in earlier specifications (feature 019).

None: the view reads what 004, 008, 017 and 018 already produce.
