# Implementation Plan: Feature Scorecards

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-02

## Summary

A core view function, `featureScorecards(index)`, computes one scorecard per feature. It works from an index over every feature (like `featureOverlap`), so it follows the provenance filter and ignores the feature filter. A Svelte component, `ScorecardsView`, draws the cards as a responsive grid, with an order menu. It lives in a new Scorecards tab. A click calls back to the dashboard, which sets the feature filter and switches to the Dashboard tab.

## Technical Context

TypeScript strict; Svelte 5; no new dependency; no schema change. Scale: ≤ 20 features.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Provenance | Requirement coverage is split by provenance; the link share is explicit vs the rest | ✅ |
| II. Read-only | Only reads the graph | ✅ |
| III. Model is the contract | `featureScorecards` lives in the core | ✅ |
| IV. Test-first | Core test against every fixture's inventory, component test, E2E | ✅ |
| V. Fixture-grounded | SC-001 over every fixture | ✅ |
| VI. Tolerant parsing | Lines not understood are an issue on the card | ✅ |
| VII. Simplicity | No dependency; DOM cards and CSS bars | ✅ |

## Data model

```
FeatureScorecard {
  id, title
  counts: { stories, requirements, criteria, tasks }
  requirements: { explicit, derived, inferred, none }   // by strongest provenance reaching code
  stories:  { total, withCode }
  tasks:    { total, done }
  files:    { explicit, derived, inferred }             // distinct files the feature reaches, by strongest provenance
  checks:   { id: 'R2' | 'R3' | 'R4', met, detail }[]
  constitutionCheck: boolean | null                     // null when the repository has no constitution
  issues:   { absentPaths, stalePrinciples, unparsed, missingArtifacts }
  coverage: number | null                               // requirements with code / requirements
  issueCount: number                                    // issues + unmet checks + missing Constitution Check
}
```

Orders:
- **least covered first:** by `coverage` ascending. Features with no requirements go last.
- **most issues first:** by `issueCount` descending.

Ties keep build order.

## Structure

```text
packages/core/src/view/scorecards.ts
packages/core/test/view/scorecards.test.ts
apps/web/src/lib/ScorecardsView.svelte (+ .test.ts)
apps/web/src/lib/Dashboard.svelte      # Scorecards tab
apps/web/e2e/scorecards.spec.ts
```
