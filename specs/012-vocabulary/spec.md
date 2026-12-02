# Feature Specification: Specification Vocabulary

**Feature Branch**: `012-vocabulary` (work happens on `main`)

**Created**: 2026-12-02

**Status**: Complete (2026-12-02)

**Input**: User description: option 6 of the proposed visualizations. "Vocabulary spec ↔ code: domain terms that appear only in the spec, only in the code, or in both. Which concepts were specified and never appear in the code, and the other way around?"

## Clarifications

### Session 2026-12-02

These decisions were taken by the assistant while the owner was away. They are recorded here for the owner to review.

- Q: What is a term? → A: The same terms name matching uses (feature 001, R4):
  - normalized words (singular, synonyms merged, stopwords out);
  - HTTP routes (`POST /auth/login`).

  Spec terms come from stories, requirements and criteria; code terms from each code file's path and content.
- Q: Where do code terms come from, if the graph does not keep file contents? → A: The analysis already reads every code file to infer links. It now also records, for each term, the spec items and the code files that use it. The graph contract gains an optional `vocabulary` field: version **2.1.0**, an additive change. To keep the graph small, it records:
  - every term that appears in the specification;
  - the 300 most widespread terms that appear only in code.
- Q: How is it shown? → A: In a new **Vocabulary** tab with three lists side by side:
  - **only in the specification:** specified concepts the code never names. These are possible gaps;
  - **in both**, by how many spec items use them;
  - **only in code:** what the code names and the specification never does. These are possible unspecified behavior, or just implementation words.

  Each term shows its counts. Clicking a term lists its spec items and files: items open in the dashboard, files in the source viewer. A search field filters the three lists.
- Q: Filters? → A: The feature filter applies to the spec side. A term is "only in code" when no spec item of any feature uses it.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Compare the language of the spec and the code (Priority: P1)

The developer opens Vocabulary and sees which concepts the specification names that the code never does, which the code names that the specification never does, and which they share.

**Why this priority**: Names are the cheapest signal of alignment. A specified concept with no trace in the code is a likely gap; a widespread code concept with no mention in the spec is likely unspecified behavior.

**Independent Test**: In product-api, routes such as `POST /auth/login` appear in both. Every term listed as only in the specification is absent from every code file's terms.

**Acceptance Scenarios**:

1. **Given** a repository, **When** the developer opens Vocabulary, **Then** three lists show the terms only in the specification, in both, and only in code, with counts of spec items and files.
2. **Given** the feature filter, **When** a feature is chosen, **Then** the spec side counts only its items.
3. **Given** the search field, **When** the developer types, **Then** the three lists keep only matching terms.

---

### User Story 2 - Drill into a term (Priority: P2)

The developer clicks a term and sees where it is used: the spec items that name it and the files that contain it.

**Why this priority**: A term is a lead. Reading where it appears confirms or dismisses it.

**Independent Test**: In product-api, click `POST /auth/login`. FR-010 is listed with `internal/server/router.go` and the login test. FR-010 opens in the dashboard, and the router opens in the source viewer.

**Acceptance Scenarios**:

1. **Given** a term, **When** the developer clicks it, **Then** a panel lists its spec items and files.
2. **Given** that panel, **When** the developer clicks an item or a file, **Then** the item opens in the dashboard or the file in the source viewer.

---

### Edge Cases

- **A repository without code:** every spec term is "only in the specification".
- **Generic programming words** (for example `error`, `value`) will show up in "only in code". The list is ordered by spread, so domain words compete with them. This is noted in the tab.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The analysis MUST record the vocabulary:
  - every spec term, with the spec items and code files that use it;
  - the 300 code-only terms present in the most files, with their files.

  The graph contract MUST move to 2.1.0 with an optional `vocabulary` field.
- **FR-002**: Terms MUST be the same as name matching's (words and routes), so the vocabulary and the inferred links agree.
- **FR-003**: A Vocabulary tab MUST show the three lists with counts, a search field, and a term panel with items and files.
- **FR-004**: The spec side MUST follow the feature filter.
- **FR-005**: Items MUST open in the dashboard, and files in the source viewer.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On every fixture, a term's files are exactly the code files whose terms contain it, and its spec items exactly the items whose terms contain it.
- **SC-002**: The vocabulary adds at most 1 MB to relego's graph when serialized.
- **SC-003**: The tab renders relego in at most 200 ms.
