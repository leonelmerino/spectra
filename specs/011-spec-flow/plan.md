# Implementation Plan: Specification Flow

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-02

## Summary

The core gains `specFlow(index, depth)`. It returns:
- **nodes**, in four columns: principles (cited by the filtered features), features, story groups, folders;
- **links**, each with a value in distinct files.

A Svelte component, `FlowView`, lays the nodes out:
- columns at fixed x positions;
- nodes stacked in order, with heights proportional to max(in, out) and a small gap between them;
- links as cubic bands, sorted at each node so they do not cross inside it.

Clicking a node computes the set of links reachable upstream and downstream through it, and fades the others. A side panel lists the node's flows and offers "Open in dashboard". The view lives in a new Flow tab.

## Technical Context

TypeScript strict; Svelte 5; no new dependency; no schema change.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Provenance | Follows the provenance filter and minimum confidence | ✅ |
| II. Read-only | Only reads the graph | ✅ |
| III. Model is the contract | `specFlow` lives in the core; layout is presentation | ✅ |
| IV. Test-first | Core tests (synthetic, SC-001 on every fixture), component test, E2E | ✅ |
| V. Fixture-grounded | SC-001 on every fixture | ✅ |
| VI. Tolerant parsing | No constitution → no principle column | ✅ |
| VII. Simplicity | Own Sankey layout, no dependency | ✅ |

## Data model

```
SpecFlow {
  nodes: { id, column: 0 | 1 | 2 | 3, label, title, kind: 'principle' | 'feature' | 'group' | 'folder', ref }[]
         // ref: principle id, feature id, story id (or null for "Other items"), folder path
  links: { source, target, value }[]          // value: distinct files
}
Group ids: `group:<storyId>` or `group:<featureId>/other`; folder ids: `folder:<path>`; feature ids: `feature:<id>`.
```

## Structure

```text
packages/core/src/view/flow.ts
packages/core/test/view/flow.test.ts
apps/web/src/lib/FlowView.svelte (+ .test.ts)
apps/web/src/lib/Dashboard.svelte      # Flow tab
apps/web/e2e/flow.spec.ts
```

## Measurements (T007, 2026-12-02)

- **SC-001:** on every fixture, with explicit links only, each story's flows into folders match the inventory (core test).
- **SC-002:** relego with explicit links, depth 2: the Flow tab renders in 29 ms in Chromium. The target is ≤ 200 ms.
