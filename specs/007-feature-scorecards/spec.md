# Feature Specification: Feature Scorecards

**Feature Branch**: `007-feature-scorecards` (work happens on `main`)

**Created**: 2026-12-02

**Status**: Complete (2026-12-02)

**Input**: User description: option 2 of the proposed visualizations. "Scorecards per feature (small multiples): R1–R6 compliance, % of requirements with code, % of explicit links, absent files, stale principles. Which feature is healthiest and which needs attention?"

## Clarifications

### Session 2026-12-02

These decisions were taken by the assistant while the owner was away. They are recorded here for the owner to review.

- Q: Where do the scorecards live? → A: In a new **Scorecards** tab, next to Dashboard. Each card is one feature.
- Q: What does a card show? → A: Three bars and a row of issues, all on the same scale in every card, so cards compare at a glance:
  - **requirements with code**, split by the strongest provenance that reaches code (explicit, inferred, none);
  - **stories with code**;
  - **tasks done**;
  - **links**: the share of the files the feature reaches that are reached explicitly;
  - **checks**: R2, R3, R4 and whether the plan has a Constitution Check;
  - **issues**: absent paths, stale principle references, lines not understood, missing artifacts.
- Q: Which provenances count? → A: The provenance filter applies, as in Overlap. The feature filter does not: the tab always shows every feature.
- Q: How do cards order? → A: Three orders:
  - **build order**, the default;
  - **least covered first**, by the share of requirements with code;
  - **most issues first**, by the number of issues plus unmet checks.
- Q: What does clicking do? → A: Clicking a card filters the dashboard to that feature and shows it. Clicking an issue does the same, so the gaps panel lists those issues.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Compare the health of every feature at a glance (Priority: P1)

The developer opens the Scorecards tab and sees one card per feature with the same metrics on the same scale. They can tell which features are well traced and which need attention.

**Why this priority**: The other views go deep into one thing. This is the one view that compares every feature side by side.

**Independent Test**: In relego, open Scorecards:
- 12 cards appear in build order;
- 004 shows 22 requirements, 5 stories, 39 of 39 tasks done and 1 absent path;
- 007 shows 29 absent paths;
- 001 shows no Constitution Check.

Sorting by most issues puts 007 first.

**Acceptance Scenarios**:

1. **Given** a repository, **When** the developer opens Scorecards, **Then** each feature has a card with its counts, its three bars, its link share, its checks and its issues.
2. **Given** the provenance filter, **When** the developer turns Inferred off, **Then** the coverage bars show only what explicit links reach.
3. **Given** the order menu, **When** the developer picks "least covered first" or "most issues first", **Then** the cards reorder accordingly. Ties keep build order.

---

### User Story 2 - Go from a card to the details (Priority: P2)

From a card, the developer jumps to the dashboard filtered to that feature, to see the stories, code and gaps behind the numbers.

**Why this priority**: A scorecard raises the question. The dashboard answers it.

**Independent Test**: Click relego's 007 card. The dashboard shows with the feature filter on 007, and Gaps lists its absent paths.

**Acceptance Scenarios**:

1. **Given** a card, **When** the developer clicks it or one of its issues, **Then** the Dashboard tab opens with the feature filter set to that feature.

---

### Edge Cases

- **A feature with no requirements** (product-api 001, or relego 001): the requirement bar reads "no requirements" rather than 0%.
- **A feature with no tasks**: the tasks bar reads "no tasks", and the missing artifact appears as an issue.
- **A repository without a constitution:** the Constitution Check item is left out of every card.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST show one card per feature in a Scorecards tab. The feature filter does not apply.
- **FR-002**: Each card MUST show:
  - the feature's id and title;
  - its counts of stories, requirements, criteria and tasks;
  - requirements with code by strongest provenance;
  - stories with code;
  - tasks done;
  - the share of reached files that are reached explicitly;
  - checks R2–R4 and the Constitution Check;
  - the issues: absent paths, stale principle references, lines not understood and missing artifacts.
- **FR-003**: Bars MUST use the same scale (0–100%) in every card, and MUST say "none" when the denominator is zero.
- **FR-004**: Coverage MUST follow the provenance filter.
- **FR-005**: Cards MUST order by build order, by least covered first, or by most issues first.
- **FR-006**: Clicking a card or one of its issues MUST open the dashboard filtered to that feature.
- **FR-007**: The scorecards MUST be computed by the core from the graph (Constitution III).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On every fixture, each card's counts, absent paths and stories with explicit code match the hand-written inventory.
- **SC-002**: Finding the feature with the most issues in relego takes one action: picking the order.
- **SC-003**: The tab renders 12 features (relego) in at most 100 ms after it opens.
