# Data Model: AI-Inferred Links

Builds on feature 001's TraceGraph. The graph contract (`specs/001-traceability-matrix/contracts/graph.schema.json`) moves to **1.3.0**: links gain three optional fields.

| Field | Type | Meaning |
|---|---|---|
| `method` | `'names' \| 'ai'` | How an inferred link was inferred (absent on explicit and derived links; name-matching links carry `'names'`) |
| `rationale` | string | For AI links: Claude's one-sentence explanation |
| `discarded` | `{ by: 'ai', reason: string }` | A name-matching link the AI did not confirm; views ignore it, the detail panel lists it |

## AiRequest (core, `ai/requests.ts`)

```
AiRequest {
  featureId
  storyId | null                 // null for a group of unassigned elements
  elements: { shortId: "E1", nodeId, kind, text, loc }[]
  candidates: { shortId: "F1", path, nameScore, fromTasks: boolean, excerpt: { line, text }[] }[]
  nameLinks: { element: shortId, file: shortId }[]   // name-matching links to review
  prompt: { system, user }       // rendered text, exactly what is sent
  hash                           // SHA-256 of model + system + user
  estimate: { inputTokens, outputTokens, cost }
}
```

## AiResult

```
AiResult {
  hash, model
  status: 'ok' | 'refused' | 'truncated' | 'error'
  error?: { kind: 'auth' | 'rate-limit' | 'network' | 'api' | 'invalid-output', message }
  output?: { links: [...], discarded: [...] }   // contracts/ai-output.schema.json, short ids
  usage?: { inputTokens, outputTokens }
  cost?: number
}
```

## AiRun (web, in memory)

`{ requests: AiRequest[], results: Map<hash, AiResult>, state: 'idle' | 'estimating' | 'running' | 'done' | 'cancelled', spent: { inputTokens, outputTokens, cost } }`

## Applying (`ai/apply.ts`)

`applyAiResults(graph, requests, results) → { graph, stats: { aiLinks, discarded, invalid } }`, following research.md R7. The views receive the applied graph. `indexTrace` skips links with `discarded`. The provenance filter splits `inferred` into names and AI by `method`.

## Storage (browser)

| Key | Value | When |
|---|---|---|
| `spectra.ai.key` | API key | only with "remember" checked |
| `spectra.ai.model` | model id | last chosen model |
| `spectra.ai.v1.<hash>` | AiResult JSON | after each completed request |
