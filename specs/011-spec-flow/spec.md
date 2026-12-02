# Feature Specification: Specification Flow

**Feature Branch**: `011-spec-flow` (work happens on `main`)

**Created**: 2026-12-02

**Status**: Complete (2026-12-02)

**Input**: User description: option 1 of the proposed visualizations. "A flow from the constitution to features, stories, tasks and folders (Sankey). Clicking a band filters the other views. Where does the work guided by each principle or story end up in the code?"

## Clarifications

### Session 2026-12-02

These decisions were taken by the assistant while the owner was away. They are recorded here for the owner to review.

- Q: Which columns? → A: Four columns, from left to right:
  1. **Principles**;
  2. **Features**;
  3. **Story groups:** a story with the requirements and criteria assigned to it, plus one "Other items" group per feature for unassigned items and tasks without a story;
  4. **Code folders.**

  Tasks are not a column. relego has 479; they would make the flow unreadable. Their files reach the folders through their story.
- Q: What is a band's width? → A: A number of distinct code files:
  - **principle → feature:** the files the feature reaches;
  - **feature → group:** the files the group reaches;
  - **group → folder:** the group's files inside that folder.

  A node is as tall as its larger side.
- Q: Which folders? → A: The first segments of the path, at a depth the developer chooses (1, 2 or 3; the default is 2). Files at a shallower depth form their own folder.
- Q: Filters? → A: The flow follows the feature filter, the provenance filter and the minimum confidence.
- Q: What does a click do? → A: Clicking a node highlights every band that passes through it, upstream and downstream, and a side panel lists its flows. From there "Open in dashboard" filters the dashboard to the feature, selects the story, or zooms the treemap into the folder.
- Q: A dependency for the layout? → A: No. The layout is simple: columns, stacked nodes in order, bands as cubic curves. It is written in the component (Constitution VII).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See where the work of a principle or story lands (Priority: P1)

The developer opens Flow and sees, in one picture, how principles fan out into features, features into stories, and stories into code folders.

**Why this priority**: The other views show one thing at a time. The flow shows the shape of the whole repository from intent to code.

**Independent Test**: In paper-repo, with explicit links only, US1 *Search Papers* flows into `backend/src` and `frontend/src` with as many files as its tasks name in each.

**Acceptance Scenarios**:

1. **Given** a repository, **When** the developer opens Flow, **Then** four columns show principles, features, story groups and folders, connected by bands whose widths are file counts.
2. **Given** the folder depth, **When** the developer changes it, **Then** the folders regroup.
3. **Given** the filters, **When** they change, **Then** the flow follows.

---

### User Story 2 - Follow one node's flow and open it (Priority: P2)

The developer clicks a node and sees only what flows through it. Then they open it in the dashboard.

**Why this priority**: A full Sankey is dense. Following one node makes it readable.

**Independent Test**: In relego, click principle "I. Client/Server Separation". Its bands and everything downstream stay highlighted, and the rest fades. Click the folder `src/Relego.Server` and press "Open in dashboard": the treemap opens zoomed into it.

**Acceptance Scenarios**:

1. **Given** a node, **When** the developer clicks it, **Then** the bands through it, upstream and downstream, are highlighted, and a side panel lists its incoming and outgoing flows.
2. **Given** a selected node, **When** the developer presses "Open in dashboard", **Then** the dashboard opens filtered to the feature, with the story selected, or zoomed into the folder.

---

### Edge Cases

- **A repository without a constitution:** the principles column is empty, and the flow starts at features.
- **A feature that reaches no code:** it appears with no outgoing bands.
- **Many folders:** the developer lowers the depth.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The core MUST compute the flow's nodes (principles, features, story groups, folders at a given depth) and its links with file counts, as defined in Clarifications.
- **FR-002**: The flow MUST follow the feature filter, the provenance filter and the minimum confidence.
- **FR-003**: A Flow tab MUST draw the flow as a Sankey diagram, with a folder depth control (1, 2, 3).
- **FR-004**: Clicking a node MUST highlight its upstream and downstream bands and list its flows. "Open in dashboard" MUST filter to a feature, select a story or principle, or zoom into a folder.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On every fixture, with explicit links only, each story's flows into folders match the hand-written inventory: the files its tasks name, counted per folder.
- **SC-002**: The flow of relego (all features, depth 2) renders in at most 200 ms.
