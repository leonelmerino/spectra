# Feature Specification: User Intent as Its Own Layer

**Feature Branch**: `018-user-intent` (work happens on `main`)

**Created**: 2026-12-03

**Status**: Complete (2026-12-03). Spectra's intent: 58 entries, all targets resolved (SC-001); relego's 11 Input lines read (SC-002); 44% of Spectra's elements come from intent (SC-003).

**Input**: User description: "We are not using Spec Kit itself: the Markdown files are generated from my prompts in Spec Kit's format, so the instructions I gave are not kept apart from the specification generated from them. Spec Kit separates very explicitly what the user defines (the input to each step: constitution, specify, clarify, plan, tasks), the specification the workflow generates, and the generated code. Spectra should make that explicit: keep the user's contributions, summarized to their essentials, apart from the generated constitution, specification, plan and tasks and from the generated code, and relate the three, so that changes and their deltas can be followed in both directions."

## Clarifications

### Session 2026-12-03

- Q: What is user intent? → A: What the user contributed at each step of the SDD workflow, as opposed to what the agent generated from it. In Spec Kit it is the argument of each command (`/speckit.constitution`, `/speckit.specify`, `/speckit.plan`, …) and the answers to `/speckit.clarify`. In a conversation with an agent it is the user's prompts: requests, answers to the agent's questions, choices among its proposals, feedback on what was built, and later changes. Approvals with no content ("yes, go on") are not intent.
- Q: Where is it written? → A: In an `intent.md` next to each feature's `spec.md`, and in `.specify/memory/intent.md` for the project (vision and constitution). Entries are grouped under the step they belong to and summarize the user's words; they do not copy the conversation.

  ```markdown
  ## Specify

  - **I1** (2026-12-02): Visualize how a written specification connects to the generated code and the system: traceability. → US1, US2

  ## Clarify

  - **I2** (2026-12-02): Open a repository by URL or by choosing a local folder, with nothing to install. → FR-001, FR-002
  ```

  Steps: Constitution, Specify, Clarify, Plan, Tasks, Implement, Review (feedback on what was built) and Amend (a later change of mind). `→` lists the elements the entry motivated: local ids (`US1`, `FR-003`, `SC-002`, `T005`), ranges (`FR-018–FR-023`), qualified ids (`001/FR-005`), feature numbers, and principles by numeral (`P-II`).
- Q: And elements no entry motivates? → A: They were elaborated by the agent. That is not an error: most requirements and all tasks are elaborations. Spectra shows the share of each feature that comes from the user and the share the agent added, which is what a reviewer needs to know to judge the specification.
- Q: Repositories without intent.md? → A: Spec Kit already records part of it: the `**Input**: User description: "…"` line of each spec.md (the argument of `/speckit.specify`) and the answers under `## Clarifications`. Spectra reads those as intent of the Specify and Clarify steps, without element links.
- Q: How does intent take part in changes (017)? → A: As the third layer of the delta. A change's starting set includes the intent behind the amended elements; code changes traced back to elements also name the intent behind them, so the draft amendment asks whether the user's intent still holds; and an `intent.md` changed in a compare range says that the user's intent moved.
- Q: Spectra's own intent? → A: Written once from the conversation that built Spectra (2026-12-02 and 03), summarized and in English like every artifact, for the project and features 001–018. From now on the agent records the user's instructions in intent.md before generating from them (CLAUDE.md).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See what the user asked for, apart from what was generated (Priority: P1)

A developer opens the Intent tab and sees, per feature and step, what the user asked for, what each entry motivated in the specification, and what the agent added on its own.

**Why this priority**: Reviewing a generated specification starts from what was asked. Without the source, every requirement looks equally intended.

**Independent Test**: Open Spectra's own repository. The Intent tab lists 001's entries by step; selecting the entry about opening a repository by URL or folder shows the requirements it motivated; 001 shows how many of its stories, requirements and criteria come from intent and how many the agent elaborated.

**Acceptance Scenarios**:

1. **Given** an intent.md, **When** the repository is read, **Then** each entry becomes an intent node with its step and date, and each `→` target an explicit `motivates` link to the element; unknown targets are lines not understood.
2. **Given** `.specify/memory/intent.md`, **When** read, **Then** its entries are project intent, and principles they name are linked.
3. **Given** a feature without intent.md, **When** its spec.md has an Input line or clarification answers, **Then** they are shown as its intent, without element links.
4. **Given** the Intent tab, **When** an entry is selected, **Then** the elements it motivated are listed with the code they reach, and it can be opened in the dashboard with them highlighted.
5. **Given** a feature, **When** shown, **Then** it says how many of its elements are motivated by intent and lists those elaborated by the agent.

---

### User Story 2 - Intent in changes, in both directions (Priority: P2)

When a change is selected or code changes are compared (017), the developer sees the user intent behind the affected elements.

**Why this priority**: A code fix that touches an element motivated by the user's words is a question for the user, not only for the specification.

**Independent Test**: Comparing a range on Spectra lists, for reached elements, the intent entries behind them; the draft amendment names them.

**Acceptance Scenarios**:

1. **Given** a declared change, **When** selected, **Then** its impact lists the intent behind its starting set.
2. **Given** code changes, **When** compared, **Then** each reached element shows the intent behind it, and the draft lists that intent to check.
3. **Given** an intent.md changed in the range, **When** compared, **Then** the feature is listed as one whose intent moved.

### Edge Cases

- An entry with no `→` is shown as intent that motivated nothing written (it may be a preference about the work, such as "short agile cycles").
- An element motivated by several entries lists all of them.
- Duplicate entry ids in a file: the first wins, the repeat is a line not understood.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Spectra MUST parse `intent.md` in each feature folder and `.specify/memory/intent.md`: entries `- **I<n>** (date): text → targets` under step headings (Constitution, Specify, Clarify, Plan, Tasks, Implement, Review, Amend).
- **FR-002**: Each entry MUST become an `intent` node with its step, date and text, and each target an explicit `motivates` link with the line as evidence; targets MUST accept local and qualified ids, ranges, feature numbers and principle numerals; unknown targets MUST be lines not understood.
- **FR-003**: Without intent.md, the spec.md Input line and the answers under Clarifications MUST be read as intent of the Specify and Clarify steps.
- **FR-004**: An Intent tab MUST show, per feature and step, the entries, the elements each motivated, and the share of stories, requirements and criteria motivated by intent versus elaborated by the agent.
- **FR-005**: Selecting an intent entry MUST highlight, in the dashboard, the elements it motivated and what they reach.
- **FR-006**: The impact of a change and the reverse delta from code (017) MUST list the intent behind the elements involved, the draft MUST name it, and an intent.md changed in a range MUST be reported.
- **FR-007**: Spectra's own repository MUST carry its intent for the project and features 001–018, and its rules for agents MUST require recording the user's instructions before generating from them.

### Key Entities

- **Intent entry**: what the user contributed at one step, with date, text and the elements it motivated.
- **Motivation**: an explicit link from an intent entry to a specification element, principle or feature.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every feature of Spectra (001–018) and the project have intent, and every target in them resolves (no intent line not understood).
- **SC-002**: On relego, every feature with an Input line shows it as intent.
- **SC-003**: For Spectra, the share of elements motivated by intent is reported per feature in the plan.

## Assumptions

- Intent is summarized by whoever records it; Spectra does not judge the summary's fidelity.
- Retroactive intent maps entries to the elements that plainly come from them; the rest counts as elaborated.

## Amendments

What this feature changes in earlier specifications (feature 018).

- **MODIFIES 001/FR-006**: Each feature folder is also read for intent.md, and spec.md for its Input line and clarification answers.
- **MODIFIES 017/FR-004**: The estimated impact also lists the intent behind its starting set.
- **MODIFIES 017/FR-008**: The reverse delta also lists the intent behind reached elements and the features whose intent changed.
