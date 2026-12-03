# Implementation Plan: Changes and Their Impact, in Both Directions

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-03

## Summary

- **Declared changes.** `speckit/amendments.ts` parses the `## Amendments` section of each spec.md; `parseSpec` also reads the `**Status**:` line. `analyze` resolves targets against the graph's nodes and features: each becomes an explicit `amends` link (`feature:015` → `001/FR-005`) with `change: modifies | removes | withdraws`; unknown targets go to the lines not understood. Schema 2.2.0 → 2.3.0: link kind `amends`, optional `change` on links, optional `status` on features.
- **Estimated impact.** `view/changes.ts`:
  - `declaredChanges(ix)`: features with amendments and withdrawn features, with their targets;
  - `changeImpact(ix, startIds)`: from stories, requirements, criteria, tasks or features, the tasks, code files (strongest chain), dependents through imports (breadth-first, with depth), tests (`isTestPath`) and other elements whose chains reach the same files. It follows the view filter's provenance and minimum confidence.
- **Code changes.** `GitHubSource.compare(base)` calls `GET /repos/{o}/{r}/compare/{base}...{commit}` once and returns the changed files (status, previous name), the commit count and whether GitHub cut the list at 300. `RepoSource.compare` is optional; other sources lack it.
- **Reverse delta.** `codeChangeDelta(ix, changes)`: changed code files → elements and tasks reaching them (by feature, strongest provenance); unspecified changed code files; removed or renamed-from files matched against `missing-file` gaps and task paths; features whose `specs/NNN-*/` files changed. `draftAmendments(delta, range)` writes the Markdown. `compareEstimate(impact, changes)` gives the three lists and precision and recall.
- **Web.** A Changes tab (`ChangesView.svelte`): the list of declared changes and "Impact of the selection" on the left; the impact on the right, in columns starting set → tasks → code → dependents, with tests marked and "may regress" elements below; a form for the base ref, the reverse delta and the draft with a Copy button. `SpecPanel` marks amended elements. `App` passes `source.compare` to the dashboard.
- **Dogfooding.** Spectra's own specs 014, 015 and 016 declare what they amend in 001.

## Technical Context

TypeScript strict; no new dependency. One GitHub request per comparison. Tests: the fake GitHub answers `compare` from the real git history of the `spectra` fixture (`git diff --name-status -M base..HEAD`) and from a `.compare.json` in the backlog fixture.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Provenance | Amendments are explicit; every impact item keeps its weakest link's provenance and confidence | ✅ |
| II. Read-only | Compare is a GET; the draft is shown to copy, never written | ✅ |
| III. Model is the contract | `amends` and `status` enter the graph (2.3.0); impact and deltas are core views | ✅ |
| IV. Test-first | Parser, views, source and E2E tests first | ✅ |
| V. Fixture-grounded | Spectra's own history and amendments; SC-002 and SC-003 measured on it | ✅ |
| VI. Tolerant parsing | Unknown targets are reported, not dropped | ✅ |
| VII. Simplicity | Changes are features with a section, not a new folder structure; history is one request between two refs | ✅ |

## Structure

```text
packages/core/src/speckit/amendments.ts, spec-parser.ts, analyze.ts, model/graph.ts (+ tests)
packages/core/src/view/changes.ts (+ test)
packages/core/src/sources/source.ts, github.ts (+ test); test/helpers/fake-github.ts
specs/001-traceability-matrix/contracts/graph.schema.json
apps/web/src/lib/ChangesView.svelte (+ test), SpecPanel.svelte, Dashboard.svelte, App.svelte
apps/web/e2e/changes.spec.ts
specs/014-…/spec.md, specs/015-…/spec.md, specs/016-…/spec.md (Amendments sections)
```
