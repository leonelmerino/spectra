# Implementation Plan: Confidence Explorer

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-02

## Summary

- **`ViewFilter` gains `minConfidence`.** `indexTrace` skips inferred `traces` links below it, and so does `toMatrix` (through its options). Every view that builds on the index follows without changes.
- **A core function, `confidenceView(graph, filter, threshold)`,** builds the histogram from the inferred traces links of the filtered features. It compares two indexes, at θ (no minimum) and at the threshold, to list the spec items that lose all their code and the files no longer reached.
- **The web app** keeps the threshold in the dashboard's state, passes it in every view filter, shows a toolbar indicator with a reset, and draws the explorer in a new Confidence tab.

## Technical Context

TypeScript strict; Svelte 5; no new dependency. The graph contract does not change: the filter is a view concern.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Provenance | Only inferred links are affected; the indicator says a threshold is on | ✅ |
| II. Read-only | Unchanged | ✅ |
| III. Model is the contract | Filter and view in the core; no schema change | ✅ |
| IV. Test-first | Core tests (filter, view, SC-001, SC-002), component test, E2E | ✅ |
| V. Fixture-grounded | SC-001 on every fixture | ✅ |
| VI. Tolerant parsing | Unchanged | ✅ |
| VII. Simplicity | No recomputation of inference; a filter on stored links | ✅ |

## Data model

```
ViewFilter { feature, provenance, minConfidence?: number }

ConfidenceView {
  total: number                                   // inferred traces links of the filtered features
  bins: { from, to, kept, dropped }[]             // 20 bins of 0.05 over [0, 1]; a link counts in the bin of floor(c / 0.05)
  threshold: number
  kept: number; dropped: number
  losing: { id, kind, label, text }[]             // items with code at θ, none at the threshold
  unreached: string[]                             // file ids reached at θ, not at the threshold (any feature)
}
```

## Structure

```text
packages/core/src/view/trace-index.ts   # minConfidence
packages/core/src/view/matrix.ts        # minConfidence
packages/core/src/view/confidence.ts
packages/core/test/view/confidence.test.ts
apps/web/src/lib/ConfidenceView.svelte (+ .test.ts)
apps/web/src/lib/Dashboard.svelte       # threshold state, indicator, tab
apps/web/e2e/confidence.spec.ts
```

## Measurements (T009, 2026-12-02)

- **SC-001:** the bins add up, and kept plus dropped equals the total, at five thresholds on every fixture (core test).
- **SC-002:** at five thresholds on every fixture, the requirements listed as losing all their code are exactly those Gaps adds (core test).
- **SC-003:** on relego (1,026 inferred links), moving the minimum to 0.60 updates the tab in 27 ms in Chromium. The target is ≤ 100 ms.
- **Finding:** in relego, 865 of the 1,026 inferred links (84%) score below 0.50.
