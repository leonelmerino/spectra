# Feature Specification: Confidence Explorer

**Feature Branch**: `010-confidence-explorer` (work happens on `main`)

**Created**: 2026-12-02

**Status**: Complete (2026-12-02)

**Input**: User description: option 4 of the proposed visualizations. "A histogram of the confidence of inferred links, with a threshold slider that recomputes live. How much can I trust the orange links? What do I gain or lose with a stricter threshold?"

## Clarifications

### Session 2026-12-02

These decisions were taken by the assistant while the owner was away. They are recorded here for the owner to review.

- Q: Can the threshold go below today's θ? → A: No. The graph only stores inferred links at or above θ (0.30 for requirements and criteria, 0.35 for stories; feature 005). Recomputing below θ would mean re-reading every file. The explorer raises the bar from θ up to 1. That answers the question that matters: what is lost by demanding more.
- Q: Does the threshold only show, or does it apply? → A: It applies. A minimum confidence becomes part of the view filter, like provenance: every view (dashboard, matrix, scorecards, verification, impact, overlap) ignores inferred links below it. The toolbar shows "Inferred ≥ 0.50" while it is raised, with a reset.
- Q: What does the explorer show? → A:
  - a histogram of the inferred links of the filtered features in bins of 0.05, split into kept and dropped at the threshold;
  - the counts of links kept and dropped;
  - the stories, requirements and criteria that would lose all their code;
  - the code files that no specification would reach any more.

  Each of these is a list the developer can click.
- Q: Where? → A: In a new **Confidence** tab. It follows the feature filter.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See how confident the inferred links are (Priority: P1)

The developer opens Confidence and sees how the inferred links are distributed by confidence, and how many there are.

**Why this priority**: Inferred links are a guess. Their distribution says how much of the traceability rests on weak guesses.

**Independent Test**: In product-api, the histogram counts every inferred link of the filtered features. The counts in its bins add up to that total.

**Acceptance Scenarios**:

1. **Given** a repository, **When** the developer opens Confidence, **Then** a histogram shows the inferred links in bins of 0.05 from θ to 1, with the total.
2. **Given** the feature filter, **When** a feature is chosen, **Then** only its links count.

---

### User Story 2 - Try a stricter threshold, and apply it everywhere (Priority: P1)

The developer moves the threshold and sees, live, which links drop, which spec items lose all their code and which files nobody reaches any more. The threshold applies to every view.

**Why this priority**: A stricter threshold is a tradeoff. It removes noise, but it also opens gaps.

**Independent Test**: In relego, raise the threshold to 0.6:
- the dropped count grows;
- requirements that lose all their code are listed;
- the toolbar shows "Inferred ≥ 0.60";
- in the dashboard, Gaps lists more requirements with no code.

Reset returns everything to how it was.

**Acceptance Scenarios**:

1. **Given** the threshold, **When** the developer moves it, **Then** the kept and dropped counts, the bins, and the two lists update.
2. **Given** a raised threshold, **When** the developer opens any other view, **Then** inferred links below it are ignored there too.
3. **Given** a raised threshold, **When** the developer presses Reset, **Then** the threshold returns to θ.
4. **Given** an item in the lists, **When** the developer clicks it, **Then** the dashboard opens with it selected.

---

### Edge Cases

- **No inferred links** (all turned off, or a repository with no names in common): the explorer says so, and the threshold is disabled.
- **Links exactly at the threshold** are kept.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The view filter MUST accept a minimum confidence for inferred links. The trace index and the matrix MUST ignore inferred links below it.
- **FR-002**: The core MUST compute, for a threshold:
  - the histogram of the inferred links of the filtered features, in bins of 0.05, with kept and dropped counts;
  - the spec items that have code at θ but none at the threshold;
  - the code files reached at θ but not at the threshold.
- **FR-003**: A Confidence tab MUST show the histogram, a threshold control from θ to 1 in steps of 0.05, the counts and both lists.
- **FR-004**: The threshold MUST apply to every view. The toolbar MUST show it while it is above θ, with a reset.
- **FR-005**: Items in the lists MUST open selected in the dashboard.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On every fixture, the bins add up to the number of inferred traces links of the filtered features, and kept plus dropped equals that number at every threshold.
- **SC-002**: The items listed as losing all their code at a threshold are exactly the requirements that Gaps adds when that threshold is applied.
- **SC-003**: Moving the threshold updates the tab in at most 100 ms on relego.
