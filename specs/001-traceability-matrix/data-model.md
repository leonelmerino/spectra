# Data Model: Traceability Matrix

> **Current version: 2.1.0.** This document describes 1.2.0. Later changes: 1.3.0 added AI fields on links (feature 002); 2.0.0 removed them when 002 was withdrawn; 2.1.0 added the optional `vocabulary` (feature 012, see its plan). The contract file is authoritative.

The core produces a **TraceGraph** (schema `contracts/graph.schema.json`, version 1.2.0). The web app derives every view (dashboard and matrix) from it and from nothing else (FR-016, FR-023).

## RepoSource (runtime, not serialized)

| Field | Type | Notes |
|---|---|---|
| `kind` | `github` \| `local` \| `fs` | `fs` is Node-only and used in tests |
| `label` | string | `owner/repo@ref` or folder name |
| `commit` | string? | Resolved SHA for GitHub |
| `list()` | `FileEntry[]` | `{path, size}`, POSIX paths relative to the root |
| `read(path)` | `Promise<string>` | UTF-8 text |

Errors are `SourceError` values with a `reason`: `not-found`, `private-or-missing`, `rate-limited` (with a reset time), `network`, `too-large` (a warning only).

## TraceGraph

```
TraceGraph {
  schemaVersion: "1.2.0"
  source: { kind, label, commit?, fileCount? }
  features: Feature[]
  checks: Check[]       // Repository Requirements R1–R5 (FR-017)
  warnings: Warning[]   // e.g. too-large (> 1,000 files)
  nodes: Node[]
  links: Link[]
  gaps: Gap[]
  unparsed: Unparsed[]
}
```

### Feature
`{ id: "001", dir: "specs/001-paper-repository", title, artifacts: { spec: path|null, tasks: path|null } }`

### Node

`{ id, kind, featureId?, label, text?, loc?: {path, line}, attrs }`

| kind | id example | attrs |
|---|---|---|
| `story` | `001/US1` | `priority: "P1"`, `number: 1` |
| `scenario` | `001/US1/AS2` | `given?, when?, then?` |
| `requirement` | `001/FR-003` | `nonFunctional: boolean` (NFR-###) |
| `criterion` | `001/SC-001` | |
| `task` | `001/T018` | `done, parallel, storyRef: "US1"\|null, paths: string[], phase` |
| `file` | `file:backend/src/services/storage.js` | `size, folder, lines` (lines of code, since 1.1.0) |
| `principle` | `principle:client-server-separation` | `numeral, name` (since 1.2.0). The id is a slug of the name, because numerals change when the constitution is amended. It has no `featureId` |

Rules:
- Node ids are unique within a graph. `featureId` is set for every non-file node.
- `loc.line` is 1-based and points to the line where the element starts.

### Link

`{ id, kind, from, to, provenance, confidence?, matched?, evidence: Evidence[] }`

| kind | from → to | provenance in 001 |
|---|---|---|
| `implements` | task → story | explicit (`[US1]`) |
| `touches` | task → file | explicit (path in the task text) |
| `refines` | requirement → story | inferred (R4.7) |
| `traces` | requirement → file, story → file | inferred (R4) |
| `complies` | `feature:<id>` → principle | explicit (R14): from a plan's Constitution Check row; `status` is one of pass, pass-with-note, deferred, simplified, deviation, fail, other; evidence is the row |
| `imports` | file → file | derived (R11): evidence is the import or usage line; `matched` holds the imported specifier or used type names |

- **Resolving a path named in a task (`touches`)**, in order:
  1. The path, minus a leading `./`, equals a repository file.
  2. The path is a folder (it ends with `/`, or files exist below it). It resolves, but produces no link: folders are not code files.
  3. Exactly one repository file ends with `/<path>`, e.g. `Program.cs` or `Relego.Server/Program.cs`. More than one match is *ambiguous*: no link, and it is not reported as missing.
  4. Otherwise the path is *missing* (a `missing-file` gap, US4), but only if it looks like a repository path: it has a file extension or starts with a top-level folder of the repository, and it has no hidden segment (`.env`, `.github/`), which Spectra never reads. Phrases like `arXiv/DBLP/manual` or `p50/p95/p99` are not paths.

  Only files that are code files (FR-015) get a `touches` link. A task naming `README.md` resolves, but links to nothing.
- `provenance` is one of `explicit`, `derived`, `inferred`. `inferred` requires `confidence` in [0, 1] and a non-empty `matched` (Constitution I).
- `Evidence` is `{ path, line, excerpt }`. Every link has at least one; inferred links have one on each side (spec and code).

### Gap

`{ kind, featureId, nodeId?, path?, loc?, message }`

| kind | Meaning |
|---|---|
| `unlinked-requirement` | A requirement with no `traces` link to any file (being assigned to a story does not count) |
| `unlinked-file` | A code file no node of the selected feature links to, directly or through a task |
| `missing-file` | A task names a path that is not in the repository |
| `missing-artifact` | The feature has no `spec.md` or `tasks.md` |
| `unused-principle` | A principle no feature's Constitution Check cites (no `featureId`) |
| `feature-without-check` | A feature whose `plan.md` has no Constitution Check table |
| `stale-principle` | A Constitution Check row that names a principle the constitution no longer has; `loc` is the row |

### Check
`{ id: "R1".."R5", featureId?, met, detail }`. R1 and R5 apply to the repository (no `featureId`). R2–R4 apply to each feature.

### Warning
`{ code: "too-large", message }`

### Unparsed
`{ path, line, text, reason }`. The reason is, for example, "line in Requirements section matches no requirement pattern".

## MatrixView (derived, in `packages/core/src/view/matrix.ts`)

```
MatrixView {
  rows: Row[]      // ordered
  columns: Column[]
  cells: Cell[]    // only non-empty cells
}
Row    { id, nodeId|null, kind: story|requirement|criterion|group, label, depth, parentId?, gap }
Column { id, path, kind: folder|file, depth, collapsed, gap, childCount }
Cell   { rowId, columnId, provenance, confidence?, linkIds[] }
```

Row order: stories by priority then number, each followed by its assigned requirements and criteria. Then the "Unassigned requirements" group, then the "Shared tasks" group (tasks without a story tag).

A cell joins a row and a file through *chains* of links:
- **Story × file:** `implements⁻¹ ∘ touches` (task chain) or a direct `traces`.
- **Requirement × file:** a direct `traces`.
- **Shared tasks × file:** `touches` from untagged tasks.

**Chain provenance is the weakest link** (explicit > derived > inferred). When several chains reach the same cell, the cell shows the strongest. Confidence is the maximum among inferred chains.

A **collapsed folder** column aggregates the cells of every file below it, with the same rules.

A **provenance filter** removes chains whose provenance is not selected, before aggregation.

## Dashboard views (derived, in `packages/core/src/view/`)

Dashboard state: `{ feature: string | null, provenance: Set<Provenance>, focus: folder path, selection: Selection | null }`, where `Selection = { kind: 'element' | 'task' | 'file' | 'folder' | 'principle' | 'feature', id }`. `Related` also carries `principles` (US7).

- **SpecTree** (`spec-tree.ts`): features → stories → requirements and criteria, ordered as in the matrix. Each item has a `coverage`: the count of files reached by its links (explicit, inferred) and whether it is a gap.
- **CodeTree** (`code-tree.ts`): folders and files. Each node has `lines` (a folder sums its files) and `state`: `explicit` if any kept explicit chain reaches it, `inferred` if only inferred chains do, `none` otherwise. A folder's state is the strongest among its files. Chains are the ones of MatrixView, for the filtered features and provenances.
- **TaskStrip** (`tasks.ts`): the tasks of the filtered features in file order, grouped by feature and phase, with done state and story.
- **TaskTree** (`tasks.ts`): the same tasks grouped by feature, then by story (in order of first appearance), with tasks without a story under "Shared". Each task carries its phase, story, named files and the named paths that are missing.
- **Related** (`selection.ts`): for a selection, the ids to highlight:
  - a story or requirement → its files (by chains) and its tasks;
  - a file or folder → the elements whose chains reach it, and the tasks that touch it;
  - a task → its story and its files;
  - a link → both ends.
- **ConstitutionView** (`constitution.ts`): `{ principles: { id, label, weight, gap }, features: { id, weight, hasCheck }, edges: { principle, feature, status, linkId }, stale: { featureId, text, loc } }`. A principle's weight is how many features cite it, and a feature's weight is how many principles it cites. `related` also covers `{ kind: 'principle' }` (its features) and features (their principles).
- **DependencyView** (`dependencies.ts`): `{ nodes: { id, kind: file | folder | outside, path, level, order, lines, cycle }, edges: { from, to, count, cycle, linkIds } }` for the focus (R12).

## State transitions (app)

`idle → loading(source) → loaded(graph)`. In `loaded`, the dashboard state changes by filter, focus and selection. The matrix tab uses the feature filter (the first feature if none is set).

The other transitions:
- Any loading failure goes to `error(SourceError)` and returns to `idle`.
- Changing the filter, focus or selection recomputes the views. It does not reload the source.
