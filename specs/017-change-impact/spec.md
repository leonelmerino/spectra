# Feature Specification: Changes and Their Impact, in Both Directions

**Feature Branch**: `017-change-impact` (work happens on `main`)

**Created**: 2026-12-03

**Status**: Complete (2026-12-03). Comparing 5db3543 with 2b68700 takes one request and attributes the backlog code to 016 (SC-002); 016's estimate against its real changes: precision 1.00, recall 0.62 (SC-003).

**Input**: User description: "In Spec-Driven Development, once a system is specified and built, how does one go back and maintain it? Maintenance may modify a specification, a plan or a task. How could we define an abstraction that encapsulates a maintenance, for bugs or new functionality, to see its impact on the system?" Then: "Yes, let's do that. Also: tools for maintaining code are mature, so one may change the generated code directly, for example to fix a bug. How could changes made to the code be reflected back in the specification? Perhaps the same model of change deltas could work, starting from changes in the code or other artifacts."

## Clarifications

### Session 2026-12-03

- Q: What is a change? → A: A delta on the specification with a reason and a lifecycle. In Spec Kit a later feature often changes an earlier one: in Spectra itself, 015 removed the feature list that 001 specified, and 016 widened 001's notion of a feature. But nothing in the files says so, and 001 still reads as before. A change is written as an **Amendments** section in the later feature's `spec.md`, one line per amended element:

  ```markdown
  ## Amendments

  - **MODIFIES 001/FR-005**: Features are chosen in the toolbar only; the list below the dashboard is gone.
  - **REMOVES 004/FR-003**: …
  - **WITHDRAWS 002**: …
  ```

  The feature's own stories and requirements are what it adds. A feature whose status is **Withdrawn** is a change too: its own withdrawal.
- Q: Why this form and not a `changes/` folder with deltas (as in OpenSpec)? → A: It needs nothing new from Spec Kit: a change is a feature, as it already is in practice, and the section only makes explicit which earlier elements it touches. A separate folder of deltas that are merged into a living specification is the cleaner model, but it changes how projects are written. Spectra reads what repositories do today and makes the delta visible.
- Q: What is the impact of a change? → A: Following Bohner and Arnold's change impact analysis:
  - the **starting set**: the elements the change amends, plus its own;
  - the **estimated set**: what the traceability graph reaches from them (tasks, code files, tests, files that depend on those files, and other spec elements that reach the same files and may regress);
  - the **actual set**: the code files that changed when the change was built.
  Every estimated item keeps the provenance and confidence of its weakest link, so a reviewer can tell certain impact from suspected impact.
- Q: How do changes made directly to the code come back to the specification? → A: The same model, in the other direction. Spectra reads the code changes between two commits (GitHub's compare, one request) and walks the traceability graph backwards:
  - changed files that spec elements reach → those elements may need a **MODIFIES**;
  - changed files that nothing in the specification reaches → code that needs a specification (**ADDS**);
  - removed files still named by tasks → tasks or elements that may need a **REMOVES**;
  - spec files changed in the same range → the specification moved with the code (or not).

  Spectra writes this as a **draft Amendments section** the developer can copy into a new feature. Spectra stays read-only (Constitution II): it proposes, the developer writes.
- Q: Can the estimate be checked? → A: Yes. With a declared change selected, comparing its estimated set with the files that actually changed gives three lists (anticipated and changed, anticipated but unchanged, changed but not anticipated) and their precision and recall. The last list is where an agent, or a person, touched code outside what the specification said.
- Q: What about files that many features reach, like the dashboard every view adds a tab to? → A: A change to such a hub file would put a MODIFIES line for every feature that reaches it (12 in Spectra's own history). The draft lists elements reached only through files that 4 or more features reach in one note instead, naming the files and how many features share them. The delta itself keeps them, marked as shared.
- Q: Undeclared changes ("what if I changed this requirement")? → A: The current selection on the dashboard can be taken as the starting set of a change that is not written yet.
- Q: Backlog projects (016)? → A: Their code changes work the same way. Declared changes there (maintenance issues, superseding ADRs) are left for later.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See a declared change and its estimated impact (Priority: P1)

A developer maintaining a specified system opens the Changes tab, picks a change, and sees what it amends and what that reaches: tasks, code, tests, dependent files, and other features that share that code.

**Why this priority**: It turns "which earlier decisions did this feature change?" from a reading exercise into a list, and gives the impact before anyone touches the code.

**Independent Test**: Open Spectra's own repository.
- The Changes tab lists 015, which MODIFIES 001/FR-005, and 002 as withdrawn.
- Selecting 015 lists 001/FR-005 in its starting set, the files that reach it, and other elements that reach the same files.
- On the Specification axis, 001/FR-005 is marked as amended by 015.

**Acceptance Scenarios**:

1. **Given** a spec.md with an Amendments section, **When** the repository is read, **Then** each line becomes an explicit `amends` link from the feature to the target, with the operation (modifies, removes, withdraws) and the line as evidence.
2. **Given** an amendment whose target does not exist, **When** read, **Then** it is listed among the lines not understood.
3. **Given** a change, **When** selected, **Then** its starting set (amended and own elements), tasks, code files, tests, dependent files and other elements reaching the same files are shown, each with its strongest provenance.
4. **Given** an element amended by a later feature, **When** shown on the Specification axis, **Then** it says which feature amends it and how.
5. **Given** a feature with status Withdrawn, **When** the Changes tab is shown, **Then** it appears as a withdrawal of its own elements.

---

### User Story 2 - Code changes back to the specification (Priority: P1)

A developer who fixed something directly in the code enters the commit the work started from. Spectra lists which spec elements the changed code belongs to, which changed code no specification covers and which tasks name removed files, and writes a draft Amendments section to copy.

**Why this priority**: Code is maintained with code tools. Without a way back, every direct fix widens the distance between the specification and the system, which is the drift SDD is meant to avoid.

**Independent Test**: Open Spectra's own repository at 2b68700 and compare with 5db3543 (the work of feature 016).
- The candidates include 016's stories.
- New files such as `packages/core/src/backlog/issues.ts` are reached by 016's tasks, not listed as unspecified.
- Spec files of 016 changed in the same range.

**Acceptance Scenarios**:

1. **Given** a repository opened from GitHub, **When** a base commit, branch or tag is entered, **Then** Spectra reads the files changed between it and the opened commit with one request.
2. **Given** changed code files, **When** compared, **Then** Spectra lists, per feature, the spec elements and tasks that reach them, with provenance, and the changed code files nothing reaches.
3. **Given** removed files, **When** tasks still name them, **Then** those tasks are listed as candidates for removal.
4. **Given** the comparison, **When** the draft is shown, **Then** it is an Amendments section with MODIFIES lines for reached elements (strongest first), and notes for unspecified and removed code, ready to copy.
5. **Given** a declared change selected, **When** compared with code changes, **Then** Spectra shows anticipated-and-changed, anticipated-but-unchanged and changed-but-not-anticipated files, with precision and recall.
6. **Given** a local folder, **When** the Changes tab is shown, **Then** it says that code changes need a repository opened from GitHub.

---

### User Story 3 - What if I changed this? (Priority: P3)

The developer selects an element on the dashboard and sees its estimated impact in the Changes tab, before writing any amendment.

**Why this priority**: Useful for planning, but the selection already highlights related items; this adds dependents, tests and regressions.

**Independent Test**: Select 001/FR-005 in Spectra, open Changes: "Impact of the selection" shows the same estimate as a change that amends it.

**Acceptance Scenarios**:

1. **Given** a selected story, requirement, criterion, task or feature, **When** the Changes tab is opened, **Then** "Impact of the selection" is offered and shows the estimated set for it.

---

### Edge Cases

- **Amendments to elements of the same feature** are allowed and shown like any other.
- **An element amended by several features** lists all of them.
- **A compare range with more than 300 files**: GitHub returns the first 300; Spectra says so.
- **A base that does not exist** shows GitHub's answer as an error, without leaving the tab.
- **Renamed files** count as changed under their new name; the old name is matched against tasks like a removed file.
- **Files outside the analysis** (specs, docs, assets) are counted, not traced; spec files say which features' specifications changed.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Spectra MUST parse an `## Amendments` section in each spec.md, with lines `MODIFIES <target>`, `REMOVES <target>` or `WITHDRAWS <feature>` (bold optional, any case), where a target is a node id (`001/FR-005`) or a feature number, followed by an optional reason.
- **FR-002**: Each amendment MUST become an explicit `amends` link from the feature to the target, with its operation, reason and line as evidence; unknown targets MUST be reported as lines not understood.
- **FR-003**: Each feature MUST carry its declared status (the `**Status**:` line), and a status starting with "Withdrawn" MUST make the feature a withdrawal change.
- **FR-004**: The estimated impact of a set of elements MUST include their tasks, the code files their chains reach (strongest provenance and confidence each), the files that import those files transitively (with depth), which of all these are tests, and the other stories, requirements and criteria that reach the same code files.
- **FR-005**: The Changes tab MUST list the declared changes (features with amendments, and withdrawn features) and show the estimated impact of the selected one; it MUST offer the dashboard's selection as an undeclared change.
- **FR-006**: The Specification axis MUST mark elements amended by a later feature, naming the feature and the operation.
- **FR-007**: For a repository opened from GitHub, Spectra MUST read the code changes between an entered base and the opened commit with GitHub's compare (one request), and report when the list was cut at 300 files.
- **FR-008**: From code changes, Spectra MUST list per feature the elements and tasks reaching changed code files (strongest provenance), the changed code files nothing reaches, the removed or renamed files that tasks still name, and the features whose spec files changed.
- **FR-009**: Spectra MUST produce a draft Amendments section from code changes and offer to copy it; it MUST NOT write to the repository. Elements reached only through shared files (reached by 4 or more features) MUST be summarized in one note rather than one line each.
- **FR-010**: With a declared change selected, Spectra MUST compare its estimated code files with the changed code files: anticipated and changed, anticipated but unchanged, changed but not anticipated, precision and recall.
- **FR-011**: The provenance and confidence filters MUST apply to estimated and reverse impact as they do to every view.

### Key Entities

- **Change**: a feature with amendments, or a withdrawn feature; has a status, amended targets and its own elements.
- **Amendment**: an operation (modifies, removes, withdraws) on a target, with a reason.
- **Impact set**: starting, estimated and actual sets of elements, tasks and files.
- **Code change**: the files changed between two commits, with status and previous name.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On Spectra's own repository, after its specs declare their amendments, the Changes tab lists every declared change and the withdrawal of 002.
- **SC-002**: Comparing 5db3543 with 2b68700 (feature 016) takes one request, and every changed code file under `packages/core/src/backlog/` is attributed to feature 016.
- **SC-003**: For 016 as a declared change, the estimate is compared with the actual changed files, and precision and recall are reported in the plan.

## Assumptions

- Amendment lines name targets by the ids Spectra shows (`NNN/FR-###`, `NNN/US#`, `NNN/SC-###`, `NNN/T###`, or `NNN`).
- Base refs are entered by hand; Spectra does not browse history.

## Amendments

What this feature changes in earlier specifications (feature 017).

- **MODIFIES 001/FR-006**: Each spec.md is also parsed for its Status line and its Amendments section.
