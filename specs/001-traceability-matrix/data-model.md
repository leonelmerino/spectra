# Data Model: Traceability Matrix

The core produces a **TraceGraph** (schema `contracts/graph.schema.json`, version 1.0.0). The web app derives a **MatrixView** from it and from nothing else (FR-016).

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
  schemaVersion: "1.0.0"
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
| `file` | `file:backend/src/services/storage.js` | `size, folder` |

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

- **Resolving a path named in a task (`touches`)**, in order:
  1. The path, minus a leading `./`, equals a repository file.
  2. The path is a folder (it ends with `/`, or files exist below it). It resolves, but produces no link: folders are not code files.
  3. Exactly one repository file ends with `/<path>`, e.g. `Program.cs` or `Relego.Server/Program.cs`. More than one match is *ambiguous*: no link, and it is not reported as missing.
  4. Otherwise the path is *missing* (a `missing-file` gap, US4).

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

## State transitions (app)

`idle → loading(source) → loaded(graph) → featureSelected(featureId) → inspecting(selection)`

The other transitions:
- Any loading failure goes to `error(SourceError)` and returns to `idle`.
- Selecting another feature recomputes the MatrixView. It does not reload the source.
