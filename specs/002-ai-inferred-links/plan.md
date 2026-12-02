# Implementation Plan: AI-Inferred Links

**Branch**: `002-ai-inferred-links` (on `main`) | **Date**: 2026-12-02 | **Spec**: [spec.md](spec.md)

## Summary

The core turns the graph into bounded AI requests, one per story plus groups of unassigned elements. Each request holds the elements, their candidate files with line-numbered excerpts, and the name links to review. The core also renders the prompt and estimates its cost. The web app sends each request with the official TypeScript SDK, with the developer's key directly from the browser and structured outputs. It stores each result by input hash. The core applies the results to the graph: AI links with a rationale and a cited line; name links the AI did not confirm are marked discarded. Every view then works on the applied graph.

A recorded product-api run makes SC-001 and SC-002 testable without a key.

## Technical Context

**Language/Version**: TypeScript strict, Node 26 (tooling), current Safari and Chrome

**Primary Dependencies**: `@anthropic-ai/sdk` (new, `apps/web` only, research.md R1). Core stays dependency-free.

**Storage**: Browser `localStorage` for the key (opt-in) and the results (research.md R6)

**Testing**: Vitest, with requests and application tested against recorded responses. Playwright intercepts `api.anthropic.com` with recorded responses.

**Performance Goals**: One relego feature (≈30 elements) analyzed in ≤ 2 min (SC-005); requests run with a concurrency of 4

**Constraints**: No backend. Only candidates and spec text are sent (FR-014). Nothing is sent before the developer starts a run (FR-003).

## Constitution Check

| Principle | How this plan complies | Status |
|---|---|---|
| I. Provenance | AI links are `inferred` with `method: 'ai'`, confidence, rationale and evidence on both sides. Discarded name links stay visible in the detail panel | ✅ |
| II. Read-only | Only reads; results live in browser storage | ✅ |
| III. Model is the contract | Graph schema 1.3.0 is additive. The core builds requests and applies results with no SDK, and the web app only transports them | ✅ |
| IV. Test-first | Tests first for requests, application, panel and E2E, against recorded responses | ✅ |
| V. Fixture-grounded | SC-001 is measured on product-api, and requests are built for all fixtures | ✅ |
| VI. Tolerant parsing | Invalid ids, missing lines, refusals and truncation are reported, not fatal | ✅ |
| VII. Simplicity | One new runtime dependency, the official SDK. No Zod (`jsonSchemaOutputFormat`) | ✅ |

## Project Structure

```text
specs/002-ai-inferred-links/
├── spec.md, plan.md, research.md, data-model.md, tasks.md
└── contracts/ai-output.schema.json
packages/core/src/ai/
├── requests.ts     # graph → AiRequest[] (grouping, candidates, excerpts, prompt, estimate)
├── prompt.ts       # system prompt, user message, output schema
├── pricing.ts      # per-model prices, estimate
├── hash.ts         # SHA-256 of a request's input (crypto.subtle)
└── apply.ts        # results → graph (AI links, discarded name links)
packages/core/src/links/infer.ts   # exports name scores for candidates
apps/web/src/lib/ai/
├── client.ts       # one request through @anthropic-ai/sdk, error mapping
├── store.ts        # key and result storage
└── AiPanel.svelte  # key, scope, estimate, run, progress, cancel, clear
scripts/eval-ai.ts  # records the product-api run (owner's key)
packages/core/test/expected/ai-product-api.json  # the recording
```
