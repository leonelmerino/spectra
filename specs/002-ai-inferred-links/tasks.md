---
description: "Task list for 002 AI-Inferred Links"
---

# Tasks: AI-Inferred Links

**Input**: Design documents from `/specs/002-ai-inferred-links/`

**Tests**: Required (Constitution IV). Tests run against recorded Claude responses: no key, no network.

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup

- [X] T001 Add the official Anthropic TypeScript SDK to the web app in apps/web/package.json
- [X] T002 [P] Contract test for graph schema 1.3.0 (method, rationale, discarded on links) in packages/core/test/contract/graph-schema.test.ts

---

## Phase 2: Foundational

- [X] T003 [P] Test name scores for any file (not only those above θ) in packages/core/test/links/infer.test.ts
- [X] T004 Export name scores per element and mark name links with method 'names' in packages/core/src/links/infer.ts
- [X] T005 [P] Test request hashing (stable, model-sensitive, content-sensitive) in packages/core/test/ai/hash.test.ts
- [X] T006 Implement request hashing with crypto.subtle in packages/core/src/ai/hash.ts

---

## Phase 3: User Story 1 - Run the AI analysis (Priority: P1) 🎯

**Independent Test**: With recorded responses, run on product-api feature 002: estimate shown first, progress advances, links appear.

### Tests for User Story 1 ⚠️

- [X] T007 [P] [US1] Test request building (story grouping, unassigned groups of 8, candidates from names and tasks, cap 24, line-numbered excerpts, short ids, name links to review) on product-api and relego in packages/core/test/ai/requests.test.ts
- [X] T008 [P] [US1] Test the prompt (schema, ids, nothing beyond candidates) and the cost estimate per model in packages/core/test/ai/prompt.test.ts
- [X] T009 [P] [US1] Test the SDK client wrapper (request parameters, refusal, truncation, auth, rate limit, network) with a stubbed SDK in apps/web/src/lib/ai/client.test.ts
- [X] T010 [P] [US1] Component test for AiPanel (key entry, remember, forget, model choice, estimate before run, progress, cancel, per-request errors) in apps/web/src/lib/ai/AiPanel.test.ts
- [X] T011 [P] [US1] E2E: run on product-api with api.anthropic.com intercepted by recorded responses in apps/web/e2e/ai-run.spec.ts

### Implementation for User Story 1

- [X] T012 [US1] Implement request building in packages/core/src/ai/requests.ts
- [X] T013 [US1] Implement the prompt and pricing in packages/core/src/ai/prompt.ts and packages/core/src/ai/pricing.ts
- [X] T014 [US1] Implement the SDK client wrapper in apps/web/src/lib/ai/client.ts
- [X] T015 [US1] Implement key storage and AiPanel, and add it to the dashboard, in apps/web/src/lib/ai/store.ts, apps/web/src/lib/ai/AiPanel.svelte and apps/web/src/lib/Dashboard.svelte

---

## Phase 4: User Story 2 - See and inspect AI links (Priority: P1)

**Independent Test**: With recorded responses, FR-010 of product-api shows its AI link to router.go with rationale and cited line; a discarded name link is listed as discarded.

### Tests for User Story 2 ⚠️

- [X] T016 [P] [US2] Test applying results (AI links, discarded name links, invalid ids, missing lines) in packages/core/test/ai/apply.test.ts
- [X] T017 [P] [US2] Test that views ignore discarded links and that the provenance filter splits names and AI in packages/core/test/view/ai-filter.test.ts
- [ ] T018 [P] [US2] Test SC-001 and SC-002 on the recorded product-api run in packages/core/test/ai/eval.test.ts (Cancelled: feature withdrawn)
- [X] T019 [P] [US2] Component tests for AI rationale and discarded links in the detail panel in apps/web/src/lib/DetailPanel.test.ts
- [X] T020 [P] [US2] E2E: inspect an AI link and a discarded link in apps/web/e2e/ai-inspect.spec.ts

### Implementation for User Story 2

- [X] T021 [US2] Implement applying results in packages/core/src/ai/apply.ts
- [X] T022 [US2] Skip discarded links and split the provenance filter by method in packages/core/src/view/trace-index.ts and apps/web/src/lib/ProvenanceFilter.svelte
- [X] T023 [US2] Show rationale and discarded links in packages/core/src/view/evidence.ts and apps/web/src/lib/DetailPanel.svelte
- [ ] T024 [US2] Record the product-api run with the owner's key (≈ US$1–2, needs the owner's approval) in scripts/eval-ai.ts and packages/core/test/expected/ai-product-api.json (Cancelled: feature withdrawn)

---

## Phase 5: User Story 3 - Keep results without paying twice (Priority: P2)

- [ ] T025 [P] [US3] Test result storage (hit by hash, miss on change, clear) in apps/web/src/lib/ai/store.test.ts (Cancelled: feature withdrawn)
- [ ] T026 [P] [US3] E2E: reload shows AI links with zero requests in apps/web/e2e/ai-cache.spec.ts (Cancelled: feature withdrawn)
- [ ] T027 [US3] Implement result storage and reuse in apps/web/src/lib/ai/store.ts and apps/web/src/lib/ai/AiPanel.svelte (Cancelled: feature withdrawn)

---

## Phase 6: Polish

- [ ] T028 [P] Calibrate the estimate constants on the recording (SC-002) in packages/core/src/ai/pricing.ts (Cancelled: feature withdrawn)
- [ ] T029 Update README.md and quickstart, deploy, and run a live check with the owner's key, timing one relego feature (SC-005) (owner's approval) (Cancelled: feature withdrawn)

---

## Phase 7: Withdrawal

**Purpose**: Remove the AI (Constitution 1.1.0). Name matching stays as the only inference.

- [X] T030 Contract test for graph schema 2.0.0 (no method, rationale or discarded on links) in packages/core/test/contract/graph-schema.test.ts, and the schema in packages/core/src/model/graph.ts
- [X] T031 Remove the AI panel, client, key storage, SDK and their tests from the web app in apps/web/src/lib/ai/, apps/web/src/lib/Dashboard.svelte, apps/web/package.json and apps/web/e2e/
- [X] T032 Remove request building, prompt, pricing, hashing and applying from the core in packages/core/src/ai/, packages/core/test/ai/ and packages/core/src/index.ts
- [X] T033 Restore the three-option provenance filter and the detail without AI in packages/core/src/view/trace-index.ts, packages/core/src/view/matrix.ts, packages/core/src/view/evidence.ts, apps/web/src/lib/ProvenanceFilter.svelte, apps/web/src/lib/summary.ts and apps/web/src/lib/DetailPanel.svelte
- [ ] T034 E2E: opening a repository sends requests to the repository host only in apps/web/e2e/no-external.spec.ts

---

## Implementation Strategy (short cycles)

1. **Cycle 1:** Setup + Foundational + US1 → demo: estimate and run with recorded responses.
2. **Cycle 2:** US2 + the recorded run (T024, with the owner's approval) → demo: AI links with explanations; SC-001 measured.
3. **Cycle 3:** US3 + polish → demo: reopen without paying; live run.
