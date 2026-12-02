# Spectra

Spectra shows how a [Spec Kit](https://github.com/github/spec-kit) specification connects to the code an AI agent built from it. You open a repository, and it draws the constitution, the specification, the tasks and the code as linked views, so you can see what is implemented, what only appears to be, and what nobody specified.

**Use it:** https://leonelmerino.github.io/spectra/. Paste a public GitHub URL or choose a local folder. Nothing is installed, and the analysis runs in your browser.

## What you see

- **Constitution, specification and tasks as three linked axes.** Principles connect to the features whose plans cite them, styled by the status each plan declares. Stories connect to their tasks.
- **Code treemap.** Area is lines of code. Color shows whether a file is reached by an explicit link (written in a task), only by an inferred one (matching names), or by nothing.
- **Dependency graph.** Shows the folder you are in, laid out by levels: what uses others on top, foundations below. Reads JS/TS, Go and C#.
- **Evidence.** Every link shows why it exists, at the exact line of the spec, task or code.
- **Gaps:**
  - requirements with no code;
  - code no specification reaches;
  - files tasks name that do not exist;
  - principles no feature cites;
  - stale references to amended principles.
- **Matrix.** A secondary tab that crosses specification × code.

Selecting anything highlights what is related in every view.

## Repository requirements

| Level | Needs | Without it |
|---|---|---|
| R1 must | `specs/NNN-name/` feature folders | nothing to analyze |
| R2 must | `spec.md` with `### User Story N - Title (P1)` | feature listed with no stories |
| R3 should | `FR-###`, `SC-###`, Given/When/Then scenarios | fewer rows |
| R4 should | `tasks.md` with `- [ ] T### [US1] … path/to/file` | only inferred links |
| R5 may | source code in the repository | specification only |
| R6 may | `.specify/memory/constitution.md` and a Constitution Check in each `plan.md` | no constitution axis |

## How it is built

Spectra is built with Spec-Driven Development, following Spec Kit's templates by hand:

- [Constitution](.specify/memory/constitution.md)
- [Feature 001: specification](specs/001-traceability-matrix/spec.md), [plan](specs/001-traceability-matrix/plan.md), [research](specs/001-traceability-matrix/research.md), [data model](specs/001-traceability-matrix/data-model.md), [graph contract](specs/001-traceability-matrix/contracts/graph.schema.json), [tasks](specs/001-traceability-matrix/tasks.md)

Every commit starts with the task it realizes (`T042 [US5] …`), so Spectra can trace its own history. Spectra's own repository is one of its test fixtures.

## Develop

```bash
npm install
./fixtures/fetch.sh   # example repositories at pinned commits
npm test              # core and component tests
npm run e2e           # Playwright, Chromium and WebKit
npm run dev -w @spectra/web
```

The workspace has two packages:
- `packages/core`: the isomorphic analysis that produces the versioned traceability graph.
- `apps/web`: the Svelte app.

## License

MIT
