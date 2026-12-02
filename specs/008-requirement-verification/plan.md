# Implementation Plan: Requirement Verification

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-02

## Summary

The core gains two pieces:
- `isTestPath(path)` in `code/classify.ts`;
- `verificationView(index)` in `view/verification.ts`. It splits each item's chains into code and tests, assigns a state, groups the rows by story (as `toMatrix` does, through the trace index's `assignedTo`), counts the states, and lists the test files no chain of any feature reaches.

A Svelte component, `VerificationView`, draws the summary (a stacked bar whose segments are filter buttons), a table per feature, and the orphan list. It lives in a new Verification tab. Test chips open the source viewer, and ids open the dashboard with the item selected.

## Technical Context

TypeScript strict; Svelte 5; no new dependency; no schema change (test classification is computed, not stored).

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Provenance | Each test file shows the provenance of the chain that reaches it | ✅ |
| II. Read-only | Only reads the graph | ✅ |
| III. Model is the contract | Classification and view live in the core | ✅ |
| IV. Test-first | Core tests (classification on every fixture, view), component test, E2E | ✅ |
| V. Fixture-grounded | SC-001 over every fixture; SC-002 on product-api | ✅ |
| VI. Tolerant parsing | Unknown conventions are plain code | ✅ |
| VII. Simplicity | Path rules, no parsing of test code | ✅ |

## Data model

```
VerificationView {
  features: {
    id, title
    groups: { story: Row | null, items: Row[] }[]   // story groups in priority order, then unassigned (story null)
  }[]
  totals: { verified, codeOnly, testsOnly, none }   // requirements and criteria
  orphanTests: string[]                              // test file ids no chain of any feature reaches
  testFiles: number
}
Row { id, kind: 'story' | 'requirement' | 'criterion', label, text,
      state: 'verified' | 'code-only' | 'tests-only' | 'none',
      code: Reach[], tests: Reach[] }
Reach { file, provenance, confidence? }              // strongest chain per file
```

## Structure

```text
packages/core/src/code/classify.ts       # isTestPath
packages/core/src/view/verification.ts
packages/core/test/code/classify.test.ts
packages/core/test/view/verification.test.ts
apps/web/src/lib/VerificationView.svelte (+ .test.ts)
apps/web/src/lib/Dashboard.svelte        # Verification tab
apps/web/e2e/verification.spec.ts
```

## Measurements (T009, 2026-12-02)

- **SC-001:** test classification was reviewed by hand on every fixture: relego 134, paper-repo 3, product-api 13. Spectra is checked by path rules, because its count grows with each feature.
- **SC-002:** on product-api the view shows exactly the 22 requirement → test pairs of benchmark A.
- **SC-003:** relego, all features: the Verification tab renders in 40 ms (Chromium, from the click to the second frame). The target is ≤ 200 ms.
