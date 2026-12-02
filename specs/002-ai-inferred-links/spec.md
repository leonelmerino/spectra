# Feature Specification: AI-Inferred Links

**Feature Branch**: `002-ai-inferred-links` (work happens on `main`)

**Created**: 2026-12-02

**Status**: Withdrawn (2026-12-02)

> **Withdrawn.** The project owner decided that Spectra does not need AI at runtime: the whole analysis runs in the browser, with no external service other than the repository host (Constitution 1.1.0). Cycles 1 and 2 were built and then removed (tasks T030–T034). The spec stays as a record of the decision. Better inference without AI can be specified as its own feature.

**Input**: User description: "Use Claude to infer the links between the specification and the code. Name matching (feature 001) reaches 63% precision and 67% recall on product-api. Claude should review the candidate links, propose the ones names miss, and explain each one, so the traceability is more accurate and easier to trust."

## Clarifications

### Session 2026-12-02

- Q: Spectra runs only in the browser. How is the Anthropic API key handled? → A: The developer pastes it in the app. A checkbox lets them remember it in this browser's local storage. It can be forgotten at any time. The key is only ever sent to Anthropic's API.
- Q: What does the AI do? → A: Review and propose. For each story, requirement and success criterion, Claude receives its text and a bounded set of candidate files:
  - the files that name matching ranks highest;
  - the files its story's tasks name.

  Claude confirms or discards each candidate link, can add links among the candidates, and explains each link in one sentence that cites a code line. It does not explore the whole repository.
- Q: Do AI links need the developer's review? → A: No. They are shown directly, marked as inferred by AI with their confidence and explanation. Running the analysis is the explicit step: the developer sees the estimated cost and starts it.
- Q: Quality target? → A: At least 80% precision and 80% recall on product-api, measured as in feature 001's SC-003 (requirement → test file, against `tests/feature_traceability.md`).
- Q: Which model? → A: Claude Opus 5.5 by default, configurable (Constitution, Technical Constraints).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Run the AI analysis (Priority: P1)

The developer opens the AI panel and pastes an API key, optionally remembering it. They choose the scope: the filtered feature or all features. Spectra shows how many requests it will send and an estimate of their tokens and cost. The developer starts the run and sees progress: elements analyzed, tokens and cost so far. They can cancel. When a request finishes, its links appear in every view.

**Why this priority**: Without running the analysis there are no AI links. Showing the cost first keeps the developer in control of the money spent.

**Independent Test**: With a recorded set of Claude responses (no network), open product-api, run the analysis on feature 002, and check that the estimate is shown before the run, that progress advances, and that the resulting links appear in the treemap and the evidence panel.

**Acceptance Scenarios**:

1. **Given** no API key, **When** the developer opens the AI panel, **Then** Spectra asks for one, explains it is sent only to Anthropic, and offers to remember it in this browser.
2. **Given** a key and a scope, **When** the panel is shown, **Then** it states the number of requests, the estimated input and output tokens, and the estimated cost, before anything is sent.
3. **Given** a running analysis, **When** requests complete, **Then** progress, tokens and cost update, and the developer can cancel the remaining requests.
4. **Given** an invalid key, a rate limit, a refusal or a network error, **When** a request fails, **Then** that request is reported with the reason, and the other results are kept.

---

### User Story 2 - See and inspect AI links (Priority: P1)

AI links behave like the other links in every view: matrix, treemap, specification coverage, related highlights and gaps. They are marked as *inferred by AI*, with a confidence. In the detail panel each one shows Claude's one-sentence explanation, the spec line, and the code line it cites. Name-matching links that Claude discarded no longer count as links; the detail panel still shows them as "discarded by AI", with the reason. The provenance filter separates inferred-by-names from inferred-by-AI.

**Why this priority**: The value of the AI is better links that the developer can check. Explanations at the exact line make each link verifiable.

**Independent Test**: With recorded responses for product-api, select FR-010 and check that its AI link to `internal/server/router.go` shows the explanation and the cited line. Check that a discarded name link appears as discarded.

**Acceptance Scenarios**:

1. **Given** AI results, **When** the developer selects an element, **Then** each AI link shows its confidence, its explanation and the cited code line, which opens at that line.
2. **Given** a name link that Claude discarded, **When** the element is selected, **Then** the link is listed as discarded by AI with the reason, and the treemap and gaps no longer count it.
3. **Given** the provenance filter, **When** the developer turns off AI links, **Then** the views show the name-matching links as before the run.

---

### User Story 3 - Keep results without paying twice (Priority: P2)

AI results are kept in this browser, keyed by the exact input of each request: element text, candidates and their content, and model. Reopening the same repository at the same commit shows them with no new requests. Changing the spec or the code re-runs only the requests whose input changed. The developer can clear the stored results.

**Why this priority**: Each run costs money. A developer who reopens a repository should not pay again for the same answers.

**Independent Test**: Run on product-api with recorded responses, reload the page, open it again, and check that the AI links are back and that no request was sent.

**Acceptance Scenarios**:

1. **Given** results stored for a repository, **When** it is opened again unchanged, **Then** the AI links appear with zero requests and zero cost.
2. **Given** one changed requirement, **When** the analysis runs again, **Then** only the requests whose input changed are sent, and the estimate counts only those.
3. **Given** stored results, **When** the developer clears them, **Then** the views return to name-matching links.

---

### Edge Cases

- **A local folder has no commit.** Request inputs are hashed from their content, so caching works the same way.
- **A feature with no code, or an element with no candidates.** No request is sent; the panel says why.
- **Claude returns a link to a file that was not among the candidates.** It is ignored and counted as invalid.
- **Claude cites a line that does not exist.** The link is kept, cited at line 1, and marked with "line not found".
- **The response is truncated (`max_tokens`) or refused.** The request is reported as failed, and its elements keep their name links.
- **Very large scope** (all features of relego). The estimate is shown, and the run proceeds only on the developer's confirmation.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Developers MUST be able to enter an Anthropic API key, keep it only for the session, or remember it in this browser's local storage, and forget it at any time.
- **FR-002**: The API key and analyzed content MUST be sent only to Anthropic's API, and only when the developer starts a run.
- **FR-003**: Before a run, the system MUST show the number of requests and the estimated input tokens, output tokens and cost, and send nothing until the developer starts it.
- **FR-004**: For each story, requirement and success criterion in scope, the system MUST build a request with its text, its story's context, and a bounded set of candidate files: the files name matching ranks highest and the files its story's tasks name, with excerpts.
- **FR-005**: The system MUST ask Claude, for each candidate, to confirm or discard the link. Claude may add links among the candidates. Each link carries a confidence from 0 to 1 and a one-sentence explanation that cites a code line.
- **FR-006**: AI links MUST be inferred links marked with method "AI". Each carries its confidence, its explanation, and evidence on both sides: the spec line and the cited code line.
- **FR-007**: Name-matching links that Claude discards MUST stop counting as links in the views and gaps, and MUST remain visible in the detail panel as discarded, with the reason.
- **FR-008**: The provenance filter MUST distinguish links inferred by names from links inferred by AI.
- **FR-009**: The system MUST show progress (requests, tokens, cost) during a run and let the developer cancel it.
- **FR-010**: Failed requests (authentication, rate limit, refusal, truncation, network) MUST be reported with their reason without discarding the results of other requests.
- **FR-011**: AI results MUST be stored in this browser, keyed by a hash of each request's input and the model, and reused without new requests. The developer MUST be able to clear them.
- **FR-012**: The model MUST be configurable, with Claude Opus 5.5 as the default.
- **FR-013**: Links that point to files outside a request's candidates MUST be ignored and counted as invalid.
- **FR-014**: The AI step MUST NOT modify the analyzed repository (Constitution II) and MUST NOT send files other than the candidates and the spec artifacts.

### Key Entities

- **AI request**: one story with its requirements and criteria, or a group of unassigned elements, plus the candidate files with excerpts. Identified by a hash of its input and the model.
- **Verdict**: from Claude, for one element and one candidate file: link or no link, confidence, explanation, cited line.
- **AI result**: the verdicts of one request, with token usage, cost and any error.
- **AI link**: an inferred link with method "AI", built from a verdict.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On product-api, AI links from requirements to test files reach at least 80% precision and 80% recall against `tests/feature_traceability.md`, measured on a recorded run.
- **SC-002**: The pre-run estimate is within 30% of the actual cost of the recorded product-api run.
- **SC-003**: Every AI link has an explanation and a code-line citation; no AI link is shown without them.
- **SC-004**: Reopening an unchanged repository with stored results shows the AI links with zero requests.
- **SC-005**: One relego feature (about 30 elements) is analyzed in at most 2 minutes.

## Assumptions

- The developer pays for the requests with their own key. The browser calls Anthropic's API directly; the key stays on the developer's machine.
- SC-001 and SC-002 are measured on a run recorded once by the project owner with their key (an estimated cost of about US$1–2 for product-api). Tests replay the recording, so they need no key and no network.
- Constitution principles and dependency links are out of scope for the AI in this feature.
- The developer cannot accept or reject individual AI links in this feature (Clarifications).
