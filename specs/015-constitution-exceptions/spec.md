# Feature Specification: Constitution Exceptions and One Place per Fact

**Feature Branch**: `015-constitution-exceptions` (work happens on `main`)

**Created**: 2026-12-03

**Status**: Complete (2026-12-03)

**Input**: User description: "Is it normal that every principle is linked to every specification?" Then: "Yes, make the pass edges faint and highlight only the exceptions. Also, is the list of features at the bottom something left over that we should remove?"

## Clarifications

### Session 2026-12-03

- Q: Why does every principle connect to every feature? → A: Spec Kit's plan template has a Constitution Check gate that lists every principle, nearly always marked PASS. The data:
  - **relego:** 51 pass and 4 pass-with-note, out of 55;
  - **Spectra:** 98 out of 98 pass.

  A pass edge says "checked, not violated", so the information is in the exceptions:
  - pass with note;
  - deferred or simplified;
  - deviation;
  - stale references to principles that no longer exist.
- Q: How are pass edges shown? → A: Faint, and emphasized again when they connect what is selected. Every other status is drawn strong.
- Q: Is the feature list at the bottom of the page a leftover? → A: Yes. It is feature 001's first screen, from before the dashboard. Everything in it is now somewhere else:
  - choosing a feature → the toolbar's Feature filter;
  - counts and checks R2–R4 per feature → Scorecards.

  The one exception is the list of lines Spectra did not understand. It moves to the dashboard's Gaps panel, where each line opens in the source viewer.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See the constitution's exceptions (Priority: P1)

On the constitution axis, the developer sees at once which features deviate from, defer or qualify a principle, instead of a dense bundle of pass edges.

**Why this priority**: The checks that are not plain passes are what a reviewer must read. Today they are lost in the bundle.

**Independent Test**: In paper-repo, the deferred and the simplified edges are drawn strong and the three pass edges faint. In relego, the 4 pass-with-note edges stand out from the 51 pass edges.

**Acceptance Scenarios**:

1. **Given** the constitution axis, **When** it is drawn, **Then** pass edges are faint and every other status is strong.
2. **Given** a selection, **When** a pass edge connects related items, **Then** it is emphasized like any related edge.
3. **Given** the legend, **When** it is read, **Then** it says that pass edges are faint and exceptions stand out.

---

### User Story 2 - One place per fact (Priority: P2)

The page has no second feature list. Choosing a feature happens in the toolbar, per-feature counts and checks are in Scorecards, and the lines Spectra did not understand are in the Gaps panel.

**Why this priority**: Two places for the same facts make the page longer and invite the question of which one to trust.

**Independent Test**: Open relego.
- The page has no "Features" section below the dashboard.
- Filtering by 004 lists, in Gaps, the lines of 004 that were not understood, with `spec.md:188 duplicate id US1`.
- Clicking one opens `spec.md` at line 188.

**Acceptance Scenarios**:

1. **Given** an open repository, **When** the page is shown, **Then** there is no feature list below the dashboard.
2. **Given** the Gaps panel, **When** lines were not understood in the filtered features (or anywhere, with all features), **Then** they are listed with file, line and reason, and each opens in the source viewer at that line.

---

### Edge Cases

- **A repository without a constitution:** no edges, as today.
- **Lines not understood outside any feature** (for example in the constitution) show with all features.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Principle → feature edges with status pass MUST be drawn faint; every other status MUST be drawn strong. Edges that connect related items MUST be emphasized whatever their status.
- **FR-002**: The constitution axis legend MUST explain the faint pass edges.
- **FR-003**: The page MUST NOT show the feature list and feature detail below the dashboard.
- **FR-004**: The Gaps panel MUST list the lines not understood in the filtered features (all of them, with all features), with file, line and reason, each opening in the source viewer at its line.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On relego, the 4 non-pass edges are drawn strong and the 51 pass edges faint. On paper-repo, the 2 non-pass edges are strong.
- **SC-002**: Every line not understood is reachable from the Gaps panel, and none from anywhere else.

## Amendments

What this feature changes in earlier specifications (feature 017).

- **MODIFIES 001/FR-005**: Features are chosen in the toolbar's filter only; the feature list below the dashboard is removed.
- **MODIFIES 001/FR-007**: Lines not understood are listed in the Gaps panel, each opening in the source viewer.
- **MODIFIES 001/FR-026**: Pass edges are faint; every other status stands out.
