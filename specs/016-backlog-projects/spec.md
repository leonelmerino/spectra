# Feature Specification: Backlog Projects from GitHub Issues

**Feature Branch**: `016-backlog-projects` (work happens on `main`)

**Created**: 2026-12-03

**Status**: Complete, phase 1 (2026-12-03). Checked on case-b-manning-patrol: 29 items, 10 epics, 15 ADRs, 126 acceptance criteria and 72 work issues in 8 API requests (SC-002).

**Input**: User description: "Review this other repository. I want us to support projects that use this other format. Use this example: https://github.com/aau-cph-sw5/case-b-manning-patrol". Then: "For Spectra, yes, from issues."

## Clarifications

### Session 2026-12-03

- Q: What is the format? → A: The example repository has no `specs/` folder. Its specification lives in three places:
  - **GitHub issues as a backlog.** Each backlog item is an issue titled with an id (`MET-B-027  Control-room at-risk notification`). Its body has a `## User story` section ("As a …, I want …, so that …") and a `## Acceptance criteria` checklist. Labels give the epic (`epic:B-EP6`), priority (`prio:must`) and readiness (`status:ready`); the body names the epic ("Epic B-EP6: Coverage analytics and forecasting").
  - **Work on an item** is a separate issue, either a GitHub sub-issue of the item or an issue whose title starts with the item's id (`MET-B-013-task-001 …`, `MET-B-021 AC1: …`, `met-b-019-task-006 …`). Closed means done.
  - **Architecture decision records** in `docs/**/adr/NNNN-name.md`, with `**Status.**` (Proposed, Accepted, Superseded) and `**Related backlog items.** MET-B-021, MET-B-022`.
- Q: Read the issues or only files? → A: The issues ("from issues"). They are where the backlog lives; files alone give only the ADRs.
- Q: How does this map onto Spectra's model? → A:
  - epic → feature (id: the epic's number; items without an epic go to feature 0, "No epic");
  - backlog item → user story;
  - acceptance criterion → requirement, done when its box is checked;
  - work issue → task of its item, done when closed;
  - ADR → principle; an ADR relates to the features of the items it names.
- Q: How are ADR edges classified? → A: Like constitution checks (feature 015): Accepted is drawn as a pass, Proposed as deferred (not yet ratified) and Superseded as a deviation. So unratified and replaced decisions stand out.
- Q: How do items reach code? → A: As in Spec Kit projects: paths named in work issues are explicit links, and shared names are inferred links. Issues do not name files often, so most links are inferred.
- Q: What about pull requests that close an item? → A: Phase 2, not in this feature. Reading the files of each pull request costs one API call per pull request, more than anonymous access allows.
- Q: And the API contracts in `contracts/api/vN/`? → A: Also later. Their endpoints already reach the code through route terms when an item names them.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open a backlog project (Priority: P1)

A developer opens a GitHub repository whose specification is a backlog of issues and sees its epics, items, acceptance criteria and work issues in every view, linked to the code.

**Why this priority**: Without it Spectra reports "No feature folders found" for such repositories.

**Independent Test**: Open the `patrol-backlog` fixture through the fake GitHub.
- The features are its epics, the stories its backlog items and the requirements their acceptance criteria.
- Work issues are tasks, done when closed.
- A work issue that names `src/monitoring/gaps.py` links to that file.

**Acceptance Scenarios**:

1. **Given** a GitHub repository with no Spec Kit features and with backlog issues, **When** it is opened, **Then** Spectra reads its issues and builds the graph from them.
2. **Given** a backlog item, **When** it is read, **Then** it becomes a story of its epic's feature, labeled with its id, with its priority, and its acceptance criteria become requirements.
3. **Given** a work issue, **When** it is a sub-issue of an item or its title starts with the item's id, **Then** it becomes a task implementing that item, done when closed.
4. **Given** a repository with Spec Kit features, **When** it is opened, **Then** its issues are not read.

---

### User Story 2 - Decisions as an axis (Priority: P2)

The developer sees which ADRs govern which epics and which of them are not ratified or have been superseded.

**Why this priority**: In this format, ADRs play the constitution's role. Seeing an unratified decision under a finished epic is the kind of exception feature 015 makes visible.

**Independent Test**: In the fixture:
- The ADR axis lists its three ADRs.
- The Proposed ADR's edges are drawn strong, the Accepted one's faint.

**Acceptance Scenarios**:

1. **Given** ADR files, **When** the repository is read, **Then** each becomes a principle labeled with its number and title, with its status.
2. **Given** an ADR naming backlog items, **When** linked, **Then** it relates to the features of those items, with the status Accepted → pass, Proposed → deferred, Superseded → deviation.
3. **Given** an ADR naming no known item, **When** linked, **Then** it appears as a decision cited by no feature.

---

### User Story 3 - Read the issue (Priority: P3)

The developer opens a story, requirement or task in the source viewer and reads the issue it comes from, at the right line.

**Why this priority**: Evidence is how Spectra earns trust; issues must be as readable as spec files.

**Independent Test**: Open item MET-B-002 in the fixture; the viewer shows the issue as Markdown with the acceptance criterion highlighted.

**Acceptance Scenarios**:

1. **Given** a node from an issue, **When** its evidence is opened, **Then** the viewer shows the issue's title and body, at the node's line.

---

### Edge Cases

- **Ids in mixed case** (`met-b-019-task-001`) and with different separators match the same item.
- **Two issues with the same item id:** the one with a user story section is the item; without one, the oldest. The others are work issues.
- **Issues with no id** (`Enforce HTTPS for all traffic`) count only as sub-issues of an item; otherwise they are ignored.
- **Issues with an id that is no item's** (`MET-B-DEV-011 Full stewards mock`) are development work outside the backlog: they become tasks of feature 0, "No epic", with no story. On case-b-manning-patrol there are 22.
- **Items with no acceptance criteria** are stories without requirements, and the R3 check says so.
- **Pull requests** in the issues list are skipped.
- **More than 1000 issues:** Spectra reads the first 1000 and warns.
- **Rate limit:** reading issues costs one call per 100 issues and one per item whose sub-issues are not all found by title, at most 20. A rate-limited issues request shows the same message as today.
- **Local folders** have no issues: only the ADRs are read, and Spectra says the backlog lives in GitHub issues.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Spectra MUST read a repository's GitHub issues only when it is opened from GitHub and has no Spec Kit feature folders.
- **FR-002**: An issue whose title starts with an item id (letters and dashes ending in three digits, any case) and whose body has a user story section MUST become a story with that id as label, its user story as text and its `prio:` label as priority.
- **FR-003**: Each checkbox under an item's acceptance criteria section MUST become a requirement of that item's feature, labeled `<item id> AC<n>`, done when checked.
- **FR-004**: An item's epic MUST come from its `epic:` label (or the "Epic X: Title" line of its body); epics MUST become features numbered by the epic's number and titled from the body. Items without an epic MUST go to feature 0, "No epic".
- **FR-005**: A sub-issue of an item, or an issue whose title starts with an item's id followed by more text, MUST become a task of that item, labeled `#<number>`, done when closed, with `implements` to the item and explicit links to the code paths it names.
- **FR-005a**: An issue whose title starts with an id that is no item's, and that is no sub-issue, MUST become a task of feature 0 with no story, done when closed.
- **FR-006**: ADR files under a folder named `adr` MUST become principles with their number, title and status. They MUST relate to the features of the items they name, with Accepted → pass, Proposed → deferred, Superseded → deviation, and with the ADR's line as evidence.
- **FR-007**: Evidence of a node from an issue MUST point to a virtual file `issues/<number>.md` holding the issue's title and body, readable in the source viewer.
- **FR-008**: Spectra MUST make at most 10 requests for issue pages and at most 20 for sub-issues, and MUST warn when issues were left unread.
- **FR-009**: The repository checks MUST describe backlog projects: R1 counts epics, R2 items, R3 acceptance criteria and R4 work issues; R6 counts ADRs.
- **FR-010**: Pull requests MUST NOT be read in this feature.

### Key Entities

- **Backlog item**: an issue with an item id and a user story; becomes a story.
- **Work issue**: an issue that does part of an item; becomes a task.
- **ADR**: a Markdown file with a number, title, status and related items; becomes a principle.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On the `patrol-backlog` fixture, every item, acceptance criterion, work issue and ADR is in the graph, with no Spec Kit check reporting "no feature folders".
- **SC-002**: On case-b-manning-patrol, the 29 backlog items, 10 epics and 15 ADRs are read with at most 20 API requests in all.
- **SC-003**: Every view of the dashboard opens on a backlog project without errors.

## Assumptions

- Backlog item ids look like `MET-B-027`: a prefix of letters and dashes and three digits.
- The epic label looks like `epic:<prefix>EP<n>`.
- Anonymous GitHub access allows 60 requests per hour, so reading issues must stay within a few tens of calls.

## Amendments

What this feature changes in earlier specifications (feature 017).

- **MODIFIES 001/FR-005**: A feature can also be an epic of a backlog in GitHub issues.
- **MODIFIES 001/FR-017**: The Repository Requirements are worded for backlogs when the project is one.
- **MODIFIES 001/FR-026**: In backlog projects the constitution axis shows the ADRs as decisions.
