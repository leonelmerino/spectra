# Research: AI-Inferred Links

## R1. Calling Claude from the browser

**Decision**: Use the official TypeScript SDK (`@anthropic-ai/sdk`) in `apps/web`, constructed with the developer's key and `dangerouslyAllowBrowser: true`.

**Rationale**:
- Spectra has no backend (Constitution: self-contained, static).
- The SDK's browser option exists (checked in `client.d.ts` of 1.16.0). By default it refuses to run in a browser, because a key embedded in a public page would leak. Here the key is the developer's own, typed into their own browser, and never part of the published site, so the risk the flag guards against does not apply.
- The core stays SDK-free and pure: it builds the requests and applies the results (Constitution III).

**Alternatives considered**:
- A proxy server: breaks "no backend".
- Raw `fetch`: the project is TypeScript, and the SDK is the supported path.

## R2. Request shape

**Decision**:
- **Call:** `client.beta.messages.parse` with:
  - `model` (default `claude-opus-5-5`);
  - `max_tokens: 16000` (non-streaming);
  - `output_config: { effort: 'medium', format: jsonSchemaOutputFormat(AI_OUTPUT_SCHEMA) }`;
  - `betas: ['server-side-fallback-2026-07-01']` and `fallbacks: 'default'`.

  Thinking is left to the model's adaptive default.
- **Checks before reading `parsed_output`:** `stop_reason` (`refusal`, `max_tokens`).
- **Errors:** mapped with the SDK's typed classes (authentication, rate limit, other status errors, connection).

**Rationale**:
- Structured outputs guarantee parseable verdicts, and `jsonSchemaOutputFormat` needs no Zod dependency (Constitution VII).
- Opus 5.5 defaults to effort `medium`; it is set explicitly so a change in defaults does not silently change cost.
- Server-side fallbacks keep a request from simply stopping if a safety classifier declines it.

## R3. Request granularity and candidates

**Decision**:
- **One request per story**, covering the story, its assigned requirements and its criteria.
- **Unassigned requirements and criteria** go in groups of at most 8 per request.
- **Candidate files per request:** the union over its elements of:
  - the 8 files with the highest name-matching score (any score > 0, even below θ);
  - the files its story's tasks name.

  Capped at 24 files, keeping the highest scores.
- **Excerpts.** Each candidate travels as an excerpt with its original line numbers:
  - a file of up to 120 lines goes whole;
  - otherwise its first 15 lines, plus ±3 lines around every line that contains a matched name, up to 80 lines.
- **Ids in the prompt.** Elements and files get short ids (`E1`, `F3`), so the output is small and cannot name anything outside the request.

**Rationale**: It is bounded and predictable, so the estimate is reliable. The story groups the requirements that share code, so their candidates overlap and are sent once. Name scores below θ still carry signal, and Claude decides.

**Alternatives considered**:
- One request per requirement: about 3× more input, because candidates repeat.
- The whole repository: much more cost, and it was not chosen in Clarifications.

## R4. Output schema (contracts/ai-output.schema.json)

**Decision**: `{ links: [{ element, file, confidence, line, reason }], discarded: [{ element, file, reason }] }`.
- `links` lists every element → file link Claude confirms or adds.
- `discarded` lists the name-matching links (marked in the prompt) that Claude rejects.
- A name link that appears in neither list counts as not confirmed, and is treated as discarded with the reason "not confirmed by AI".

**Rationale**: Returning only links, not one verdict per pair, keeps the output small: elements × 24 pairs would be several thousand tokens. Marking the name links in the prompt lets Claude explicitly say why it rejects them.

## R5. Cost estimate

**Decision**:
- **Input tokens:** the rendered prompt's characters / 3.5.
- **Output tokens:** 600 + 220 per element, which covers verdicts plus adaptive thinking.
- **Price:** taken from a per-model table in the core:

| Model | Input US$/MTok | Output US$/MTok |
|---|---|---|
| Claude Opus 5.5 | 4 | 20 |
| Claude Sonnet 5.5 | 2 | 10 |
| Claude Haiku 5.5 | 0.10 | 0.50 |

- **Calibration:** the constants are calibrated on the recorded product-api run (SC-002: within 30%).
- **Actual cost:** after each response, it comes from `usage`.

**Rationale**: `count_tokens` would cost one more call per request, plus rate-limit budget. A character ratio, checked against a real run, is enough for a decision estimate.

## R6. Storage

**Decision**:
- **Results.** Each request's input (the rendered prompt and the model) is hashed with SHA-256 (`crypto.subtle`, which exists in browsers and in Node). Each result is stored in `localStorage` under `spectra.ai.v1.<hash>`.
- **Key.** It is stored as `spectra.ai.key` only if "remember" is checked. "Forget" removes it.
- **Clearing.** "Clear AI results" removes every `spectra.ai.v1.*` entry.

**Rationale**: Content hashing makes the cache correct for GitHub and for local folders alike, and invalidates exactly the requests whose input changed (US3). Results are small (a few KB per request).

## R7. Applying results

**Decision**: `applyAiResults(graph, results)` returns a new graph. For each element a successful request analyzed:
- **Confirmed or added links** become `traces` links with `provenance: 'inferred'`, `method: 'ai'`, the confidence, the `rationale`, and evidence for the spec line and the cited code line. A line outside the file falls back to line 1, and the rationale gets "(line not found)".
- **The element's name-matching `traces` links** get `discarded: { by: 'ai', reason }` unless Claude confirmed the same file.
- **Links to files outside the candidates** are dropped and counted as invalid.

Views (`indexTrace`) ignore discarded links. The detail panel lists them.

## R8. Measuring SC-001 and SC-002

**Decision**:
- **Recording.** `scripts/eval-ai.ts` runs in Node with the project owner's credentials. It builds product-api's requests with the core, sends them, and records each response (verdicts, usage, stop reason) in `packages/core/test/expected/ai-product-api.json`.
- **Tests.** They replay the recording through `applyAiResults` and compute SC-001 with the same truth and scope as feature 001's SC-003, plus SC-002 against the recorded usage.
- **Cost.** Recording costs an estimated US$1–2 and needs the owner's approval before it runs.

**Rationale**: Deterministic tests with no key or network (Constitution IV and V), measured on real model output.
