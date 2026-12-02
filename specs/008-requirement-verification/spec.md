# Feature Specification: Requirement Verification

**Feature Branch**: `008-requirement-verification` (work happens on `main`)

**Created**: 2026-12-02

**Status**: Complete (2026-12-02)

**Input**: User description: option 3 of the proposed visualizations. "Requirements × tests: which requirements have a test that verifies them, as opposed to only having code. What is implemented but not verified?"

## Clarifications

### Session 2026-12-02

These decisions were taken by the assistant while the owner was away. They are recorded here for the owner to review.

- Q: How does Spectra know a file is a test? → A: By the conventions of the languages in the fixtures, from the path alone:
  - **folders:** `test/`, `tests/`, `__tests__/` and `e2e/`, and projects named `*.Tests` or `*.Test` (C#, as in relego's `Relego.Tests/`);
  - **file names:** `*_test.go`, `*.test.*`, `*.spec.*`, `test_*.py`, `*_test.py`, `test-*` and `test_*`, and `*Test` or `*Tests` in Java, Kotlin and C#.

  Spec Kit's `specs/` folder is never tests.
- Q: When is a requirement "verified"? → A: When at least one chain reaches a test file, with the provenances the filter shows. Each spec item gets one of four states:
  - **verified:** code and tests;
  - **code only:** implemented, not verified;
  - **tests only:** verified, but no other code reached;
  - **nothing.**
- Q: Which spec items? → A: Requirements and success criteria, grouped under their story as in the matrix, plus the story itself, which reaches tests through its tasks. Totals count requirements and criteria.
- Q: Where? → A: In a new **Verification** tab. It follows both filters (feature and provenance), like the dashboard, because the list is long.
- Q: What else? → A: The tests no specification reaches, as a list: they verify something nobody specified.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See what is implemented but not verified (Priority: P1)

The developer opens Verification and sees each requirement and criterion with its state, the code it reaches and the tests that verify it. A summary bar says how many are verified, code only, tests only, and with nothing.

**Why this priority**: "Has code" is not "works". Requirements with code and no test are where defects hide.

**Independent Test**: In product-api, feature 002:
- FR-010 is verified, with `tests/integration/auth_integration_test.go` among its tests;
- FR-020 is code only (logging, no test);
- the summary counts add up to the feature's 20 requirements.

**Acceptance Scenarios**:

1. **Given** a feature, **When** the developer opens Verification, **Then** each story, requirement and criterion shows its state, how many code files it reaches, and its test files with their provenance.
2. **Given** the summary, **When** the developer presses a state, **Then** the list shows only the items in that state. Pressing it again shows all.
3. **Given** the provenance filter, **When** Inferred is off, **Then** states follow only explicit links.

---

### User Story 2 - Read the tests and the orphans (Priority: P2)

From a row, the developer opens a test in the source viewer, or jumps to the requirement in the dashboard. They also see the tests no specification reaches.

**Why this priority**: The state raises the question, and reading the test answers it.

**Independent Test**: In product-api, open `auth_integration_test.go` from FR-010's row in the viewer. Click FR-010 to see it selected in the dashboard. The orphan list shows tests no requirement reaches.

**Acceptance Scenarios**:

1. **Given** a test file in a row, **When** the developer clicks it, **Then** the source viewer opens it.
2. **Given** a spec item, **When** the developer clicks its id, **Then** the dashboard opens with that item selected.
3. **Given** the repository's tests, **When** some are reached by no chain, **Then** they are listed as tests no specification reaches, each with a view button.

---

### Edge Cases

- **A repository with no tests:** the tab says so. Every item with code is "code only".
- **A test helper** (for example `test_server_test.go`) counts as a test, since conventions cannot tell helpers from tests. Its evidence shows what matched.
- **Fixtures under a tests folder** (relego's `tests/fixtures/*.html`) count as tests, by the same rule.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The core MUST classify code files as tests by path, with the conventions in Clarifications.
- **FR-002**: For each story, requirement and criterion of the filtered features, the system MUST compute:
  - the code files and the test files its chains reach, with provenance and confidence;
  - its state: verified, code only, tests only or nothing.
- **FR-003**: The Verification tab MUST show a summary of states for requirements and criteria, a list grouped by story, and the tests no specification reaches.
- **FR-004**: States MUST work as filters on the list.
- **FR-005**: A test file MUST open in the source viewer, and a spec item MUST open selected in the dashboard.
- **FR-006**: The view MUST follow the feature and provenance filters, and MUST be computed by the core (Constitution III).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On every fixture, test classification matches a hand-reviewed list of test files.
- **SC-002**: On product-api, the requirement → test pairs the view shows are exactly feature 005's benchmark A predictions (0.64 precision, 0.78 recall against `tests/feature_traceability.md`).
- **SC-003**: The tab renders relego with all features in at most 200 ms.
