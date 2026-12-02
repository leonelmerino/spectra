# Implementation Plan: Traceability Dashboard

**Branch**: `001-traceability-matrix` (on `main`) | **Date**: 2026-12-02 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-traceability-matrix/spec.md`

## Summary

A static web app, deployed to GitHub Pages, opens a Spec Kit repository from a public GitHub URL or a local folder. All analysis runs in the browser, in an isomorphic TypeScript core:

1. It reads the repository through a `RepoSource` (GitHub REST plus raw for URLs, `webkitdirectory` for folders).
2. It parses each feature's `spec.md` and `tasks.md` with a tolerant line-based parser.
3. It builds a versioned **TraceGraph**:
   - **Explicit links** come from tasks (`[USn]` tag, named paths).
   - **Inferred links** come from IDF-weighted name matching between spec text and code files.
   - **Gaps** are derived from the graph.
4. It derives the dashboard views from the graph: specification tree with coverage, code treemap (lines of code, link state), task strip, and a dependency graph laid out by levels. It also derives the matrix as a secondary view.
5. It extracts file → file dependencies for JS/TS, Go and C# (`imports`, derived).

The Svelte UI renders the coordinated views with a shared state (feature filter, provenance filter, focus folder, selection), plus a detail panel with sources at exact lines and a gap summary.

*Revised 2026-12-02 (Option B): coordinated dashboard as main view; matrix secondary; dependency graph added.*

## Technical Context

**Language/Version**: TypeScript 5.x (strict), ES2023 target; Node 26 for tooling and tests

**Primary Dependencies**: Runtime: Svelte 5 and `d3-hierarchy` (squarified treemap, R10). Dev: Vite, Vitest, @testing-library/svelte, jsdom, Playwright, Ajv

**Storage**: None. All state stays in memory; nothing is persisted in 001

**Testing**: Vitest for core unit and contract tests; Vitest + Testing Library for components; Playwright (Chromium and WebKit) end to end

**Target Platform**: Current desktop Safari and Chrome; static hosting on GitHub Pages

**Project Type**: Web app (static SPA) with a separate core library

**Performance Goals**: A 1,000-file repository opens and shows its matrix in ≤ 10 s (SC-001). Analysis alone, excluding network, takes ≤ 2 s for 1,000 files

**Constraints**: No backend and no installation. At most 2 GitHub API calls per repository opened. Spectra never writes to the analyzed repository

**Scale/Scope**: ≤ 1,000 files, tens of stories and requirements per feature, one dashboard with 5 coordinated panels, plus the matrix tab. The graph shows ≤ 60 nodes. Selection updates all views in ≤ 200 ms (SC-006)

## Constitution Check

*GATE: checked before research and again after design.*

| Principle | How this plan complies | Status |
|---|---|---|
| I. Provenance | Every `Link` has provenance and evidence. Inferred links require confidence and matched terms (schema-enforced). The UI uses distinct marks per provenance | ✅ |
| II. Read-only | Sources expose `list` and `read` only. The browser cannot write to a picked folder or a GitHub repository | ✅ |
| III. Model is the contract | `contracts/graph.schema.json` v1.0.0. The UI uses `MatrixView`, derived only from `TraceGraph`. The core has no DOM imports (lint rule plus a Node test run) | ✅ |
| IV. Test-first | `tasks.md` puts each story's tests before its implementation: unit and contract (core), component (web), and one Playwright E2E per story | ✅ |
| V. Fixture-grounded | Inventories for `paper-repo`, `product-api` and Spectra itself (R8). The feature closes only when all pass | ✅ |
| VI. Tolerant parsing | Line parser with variants (R3). Unrecognized lines become `unparsed`. Missing artifacts become gaps | ✅ |
| VII. Simplicity | Two runtime dependencies: Svelte, and `d3-hierarchy`, justified in R10. Layered graph layout written in the core (R12) instead of `elkjs` (>1 MB). No markdown library, no virtualization | ✅ |

Post-design re-check: no violations. Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/001-traceability-matrix/
├── spec.md
├── plan.md              # this file
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── graph.schema.json
└── tasks.md
```

### Source Code (repository root)

```text
package.json                 # npm workspaces
tsconfig.base.json
packages/core/
├── src/
│   ├── index.ts             # public API: openGraph(source), toMatrix(graph, featureId, opts)
│   ├── model/graph.ts       # TraceGraph types (mirror of the schema)
│   ├── sources/
│   │   ├── source.ts        # RepoSource, SourceError
│   │   ├── github.ts        # GitHubSource (injected fetch)
│   │   └── local.ts         # LocalSource (File[] from webkitdirectory)
│   ├── code/classify.ts     # which paths are code files
│   ├── speckit/
│   │   ├── constitution.ts  # principles (R14)
│   │   ├── constitution-check.ts # plan rows → complies links
│   │   ├── discover.ts      # features under specs/
│   │   ├── spec-parser.ts   # stories, scenarios, FR/NFR, SC, unparsed
│   │   └── tasks-parser.ts  # tasks, tags, paths
│   ├── links/
│   │   ├── explicit.ts      # implements, touches
│   │   ├── terms.ts         # tokenize, singularize, synonyms, routes
│   │   └── infer.ts         # IDF scoring: traces, refines
│   ├── deps/
│   │   ├── js.ts            # JS/TS imports (R11)
│   │   ├── go.ts            # Go package imports
│   │   ├── csharp.ts        # C# type usage
│   │   └── index.ts         # imports links for all languages
│   ├── gaps.ts
│   ├── analyze.ts           # pipeline: source → TraceGraph
│   └── view/
│       ├── matrix.ts        # TraceGraph → MatrixView (secondary)
│       ├── spec-tree.ts     # features → stories → requirements, coverage
│       ├── code-tree.ts     # folders/files, lines, link state
│       ├── tasks.ts         # task strip
│       ├── selection.ts     # related ids across views
│       ├── dependencies.ts  # dependency view + levels layout (R12)
│       ├── constitution.ts  # principle axis, weights, constitution gaps
│       └── evidence.ts      # selection → excerpts with lines and highlights
└── test/
    ├── helpers/fs-source.ts # Node-only source over fixtures/repos/*
    ├── helpers/fake-github.ts
    ├── expected/            # hand-written inventories (R8)
    └── **/*.test.ts
apps/web/
├── index.html
├── vite.config.ts           # base: /spectra/
├── src/
│   ├── main.ts
│   ├── App.svelte           # state machine from data-model.md
│   └── lib/
│       ├── OpenRepo.svelte
│       ├── FeaturePicker.svelte
│       ├── UnparsedList.svelte
│       ├── Dashboard.svelte  # shared state, layout, tabs (dashboard / matrix)
│       ├── ConstitutionAxis.svelte
│       ├── SpecPanel.svelte
│       ├── Treemap.svelte
│       ├── DependencyGraph.svelte
│       ├── TaskStrip.svelte
│       ├── Matrix.svelte
│       ├── ProvenanceFilter.svelte
│       ├── DetailPanel.svelte
│       ├── SourceView.svelte
│       └── GapSummary.svelte
├── e2e/                     # Playwright, one spec per user story
└── playwright.config.ts
.github/workflows/
├── ci.yml
└── pages.yml
```

**Structure Decision**: Two workspaces. `packages/core` is the isomorphic library that owns the model (Constitution III). `apps/web` is the only client in 001. Future clients (XR, IDE) consume `@spectra/core` or a serialized `TraceGraph`.
