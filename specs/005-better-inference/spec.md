# Feature Specification: Better Inferred Links Without AI

**Feature Branch**: `005-better-inference` (work happens on `main`)

**Created**: 2026-12-02

**Status**: Complete (2026-12-02)

**Input**: User description: "Improve inference without AI (feature 002 was withdrawn). Everything runs in the browser. Use what the repository already tells us: the story a requirement belongs to, the HTTP calls in tests, the names of tests."

## Clarifications

### Session 2026-12-02

These decisions were taken by the assistant while the owner was away. They are recorded here for the owner to review.

- Q: Which signals, given that everything runs in the browser with no AI? → A: Three, all read from the repository:
  - the terms of the story a requirement refines (story context);
  - the HTTP method of route calls in code and tests;
  - the names of test functions (withdrawn after measurement, FR-004).

  Each signal is kept only if it improves the measures below. Import propagation was considered and left out: in product-api the shared test server imports the router, so it would link every requirement to it.
- Q: How is the improvement measured without tuning to a single repository? → A: Two benchmarks:
  - **A.** Feature 001's SC-003: requirement → test file on product-api, against `tests/feature_traceability.md`.
  - **B.** Story → code on repositories whose tasks name their files (paper-repo, relego). The files a story's tasks name are the expected answer, and inference never reads tasks, so it cannot copy them.
- Q: Does the graph contract change? → A: No. Story-context terms go in the existing `matched` list with a `story:` prefix, so the evidence can say "shared with its story".

## Context

Name matching (feature 001) links a requirement to a file when both use the same distinctive names. On product-api it reaches 0.63 precision and 0.67 recall. Stories in relego recover only 19% of the files their tasks name. Three causes are visible in the data:
- **Short requirements say too little.** For example, FR-013 is "The API MUST return a signed JWT on successful login". Their story ("Login With Username and Password") says the rest.
- **Tests call routes without registering them.** `requestJSON(t, http.MethodPost, server.URL+"/auth/login", …)` yields `/auth/login` but not `POST /auth/login`.
- **Test names describe behavior.** For example, `TestLoginInvalidCredentials`. Today their words weigh the same as any word in the body.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - More accurate requirement links (Priority: P1)

The developer selects a requirement and sees the code and tests that really relate to it, including those its own text is too short to name.

**Why this priority**: Requirements are where gaps and coverage are read. Wrong or missing links there mislead the most.

**Independent Test**: Benchmark A reaches its target. Selecting product-api FR-013 shows `tests/integration/auth_integration_test.go`, and its evidence names the terms shared with story US1.

**Acceptance Scenarios**:

1. **Given** a requirement that refines a story, **When** Spectra infers its links, **Then** the story's terms count with a lower weight than the requirement's own, and the evidence lists which terms came from the story.
2. **Given** a test that calls `POST /auth/login` through an HTTP helper, **When** a requirement names `POST /auth/login`, **Then** the method-qualified route matches.

---

### User Story 2 - Stories reach their code without file paths in tasks (Priority: P2)

In repositories whose tasks name no files, a story still reaches most of the code built for it, by inference.

**Why this priority**: Many Spec Kit repositories (product-api, for example) never write paths in tasks.

**Independent Test**: Benchmark B on paper-repo and relego reaches its target.

**Acceptance Scenarios**:

1. **Given** a story whose tasks name files, **When** inference runs, **Then** it recovers more of those files than before without reading the tasks, and with similar precision.

---

### Edge Cases

- **A requirement with no story** (unassigned): no story context, and it scores as today.
- **A story whose terms are generic** (for example "Manage data"): rare-term weighting already keeps generic words from dominating. Story context is capped below the requirement's own terms.
- **Test frameworks Spectra does not know:** no test-name terms, and the rest works as today.
- **Generated or very large files** keep today's exclusions.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: When a requirement or success criterion refines a story, inference MUST add the story's terms to the requirement's, with a weight below the requirement's own terms.
- **FR-002**: Evidence of an inferred link MUST list the shared terms. Terms that came from the story MUST be distinguishable, and the detail panel MUST show them as shared with the story.
- **FR-003**: Route terms in code MUST include the HTTP method when a call names the method and the path together. This covers Go `http.MethodPost`, `"POST"` arguments, `.post("/x")` clients and `fetch("/x", { method: "POST" })`.
- **FR-004**: ~~Words from test names MUST weigh like path words.~~ *Withdrawn after measurement (plan, Calibration): at every weight tried (1, 1.5, 2, 3) it raised recall on benchmark A but lowered its precision, and it lowered both measures on relego.*
- **FR-005**: Explicit and derived links MUST NOT change. Inference MUST keep running in the browser with no new runtime dependency (Constitution 1.1.0, VII).
- **FR-006**: The thresholds MUST be recalibrated on both benchmarks, and the chosen values recorded in the plan.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Benchmark A reaches at least 0.64 precision and 0.78 recall. The baseline is 0.63 and 0.67. *Lowered to the measured values by the owner's decision on 2026-12-02; the first target was 0.75 / 0.75.*
- **SC-002**: On benchmark B, precision and recall do not fall below the baselines: 0.86 / 0.40 on paper-repo and 0.50 / 0.19 on relego. *Lowered by the owner's decision on 2026-12-02; the first target was +10 points of recall. No signal or threshold tried improved both repositories (plan, Calibration).*
- **SC-003**: Every fixture's explicit inventory still matches exactly, and analysis of 1,000 files still takes at most 2 seconds.

## Assumptions

- One repository with a hand-written truth (product-api) is thin evidence. Benchmark B guards against tuning to it.
- The targets come from the error analysis of 2026-12-02. If a signal does not deliver them, the measured values are reported and the target is revisited with the owner, as with feature 001's SC-003.

## Amendments

What this feature changes in earlier specifications (feature 017).

- **MODIFIES 001/FR-009**: Inference also matches HTTP methods in calls and weighs the story's context; the cut for requirements is 0.8 of the best match.
