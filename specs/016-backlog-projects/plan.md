# Implementation Plan: Backlog Projects from GitHub Issues

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-03

## Summary

- **Issues from the source.** `RepoSource` gains an optional `issues()` method. `GitHubSource` implements it with `GET /repos/{o}/{r}/issues?state=all&per_page=100` (at most 10 pages, pull requests skipped) and, for items whose `sub_issues_summary.total` exceeds the work issues found by title, `GET …/issues/{n}/sub_issues` (at most 20). Other sources have no `issues()`.
- **Backlog parser.** A new `packages/core/src/backlog/` module, apart from `speckit/`:
  - `issues.ts`: item ids, epics, user stories, acceptance criteria and work issues, from plain issue objects. It returns features, nodes and the text of each virtual file `issues/<n>.md`, so that locations point at real lines.
  - `adr.ts`: ADR files under any folder named `adr`, with number, title, status and related item ids; and the `complies` links from each ADR to the features of its items, with Accepted → pass, Proposed → deferred, Superseded → deviation.
- **Analyze.** When `discoverFeatures` finds no feature, `analyze` reads the ADRs and, if the source has `issues()`, the backlog. Explicit links, inference, dependencies, gaps and vocabulary run unchanged on the resulting nodes. `evaluateChecks` takes a `mode` to word R1–R6 for backlogs.
- **Virtual files.** `GitHubSource.read('issues/<n>.md')` returns the synthesized issue text when the repository has no such file, so the source viewer reads issues like any file.
- **Web.** Wording only: when the graph's `source.format` is `backlog`, the constitution axis is titled "Decisions (ADRs)" and features read as epics. The graph gains an optional `source.format` (`speckit` | `backlog`), schema 2.2.0.

## Technical Context

TypeScript strict; no new dependency. Schema 2.1.0 → 2.2.0 (optional `source.format`, warning `issues-truncated`). Feature ids stay digits: the epic's number, or 0.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Provenance | Sub-issues, titles and checkboxes are explicit; code links keep their provenance | ✅ |
| II. Read-only | Issues are read with GET only; only the repository host is contacted | ✅ |
| III. Model is the contract | Backlogs map onto the same graph; the schema change is optional and minor | ✅ |
| IV. Test-first | Parser, source, analyze and E2E tests first | ✅ |
| V. Fixture-grounded | A committed synthetic fixture in the example's format; SC-002 checked by hand on the real repository | ✅ |
| VI. Tolerant parsing | Mixed-case ids, varying separators; issues not understood are reported | ✅ |
| VII. Simplicity | One adapter module; views unchanged except wording; pull requests left for later | ✅ |

## Structure

```text
fixtures/backlog/patrol-backlog/   committed: src/, tests/, docs/docs/adr/, .issues.json (issues and sub-issues)
packages/core/src/backlog/issues.ts, adr.ts (+ tests)
packages/core/src/sources/source.ts, github.ts (+ test); test/helpers/fake-github.ts, fs-source.ts
packages/core/src/analyze.ts, speckit/requirements.ts, model/graph.ts, contracts/graph.schema.json
apps/web/src/App.svelte, lib/ConstitutionAxis.svelte, lib/summary.ts
apps/web/e2e/backlog.spec.ts
```
