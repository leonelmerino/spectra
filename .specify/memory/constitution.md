<!-- DRAFT — not ratified. Open questions are marked [NEEDS CLARIFICATION]. -->

# Spectra Constitution

## Core Principles

### I. Every Link Declares Its Provenance
Every traceability link Spectra shows MUST carry its provenance: *explicit* (written in an artifact, e.g. `T018 [US1] … storage.js`), *derived* (computed from facts such as a commit that names a task and changes files) or *inferred* (proposed by a heuristic or AI). Every link MUST carry evidence (file, line, excerpt). Inferred links MUST also carry a confidence and MUST NOT be displayed in a way that can be mistaken for explicit or derived links.

### II. Read-Only Analysis
Spectra MUST NOT write to, build artifacts into, or otherwise modify an analyzed repository. Any state Spectra creates (scans, accepted or rejected links, run results) lives in Spectra's own workspace. Building or running an analyzed system happens in an isolated copy.

### III. The Model Is the Contract
The core produces a traceability graph in a versioned schema. Every interface (CLI, web viewer, future XR or IDE clients) consumes only that schema or an API that serves it. The core MUST NOT depend on any UI or DOM code. Schema changes follow semantic versioning: removing or changing the meaning of a field is a MAJOR change.

### IV. Test-First (NON-NEGOTIABLE)
TDD applies everywhere, including the web viewer. Tests are written first and seen to fail, then implementation follows (red → green → refactor). Core and CLI behavior is tested against fixture repositories with hand-written expected answers. Web components have component tests, and every user story has at least one end-to-end browser test.

### V. Fixture-Grounded Completion
A feature is complete only when its acceptance scenarios pass against every registered fixture, with Spectra's own repository among them, since Spectra is built with Spec Kit. Expected answers for fixtures are curated by hand and versioned alongside the tests. [NEEDS CLARIFICATION: confirm dogfooding Spectra on itself as a required fixture]

### VI. Tolerant Parsing, Visible Gaps
Spectra follows Spec Kit file conventions but MUST NOT fail on deviations. Content it cannot interpret is reported as *unparsed*, with its location, and is never silently dropped. Missing artifacts are shown as gaps, not errors.

### VII. Simplicity
Prefer the smallest solution that satisfies the current spec (YAGNI). New runtime dependencies require a stated reason in the plan. Spectra runs locally and needs no network access, except for optional, opt-in AI features.

## Technical Constraints

- TypeScript in strict mode on Node 26, as an npm workspaces monorepo (`packages/core`, `packages/cli`, `apps/web`).
- Spec artifacts are written in English. Spec Kit headings and identifiers (User Story, FR-###, SC-###, T###, Given/When/Then) are kept verbatim so Spectra can parse its own specs.
- Code or specs from an analyzed repository are sent to an AI service only after explicit opt-in for that repository. [NEEDS CLARIFICATION: opt-in granularity and which provider/models]
- Performance target: [NEEDS CLARIFICATION: largest repository size Spectra must handle and acceptable scan time]

## Development Workflow

- Spec before code: a change in behavior starts as a change in `specs/`. Code changes without a corresponding spec or task are not merged.
- Each feature lives in `specs/NNN-short-name/` with spec, plan, tasks and supporting artifacts.
- Commit messages reference the task they realize, e.g. `T012 [US1] Parse user stories from spec.md`, so Spectra can derive commit → task links on its own history. [NEEDS CLARIFICATION: branch per feature with PRs, or straight to main]
- Checked tasks in `tasks.md` must correspond to commits that realize them.

## Governance

This constitution supersedes other practices. Amendments are made by the project owner, recorded with a version bump (semantic versioning) and a Sync Impact Report at the top of this file, and propagated to dependent templates and open specs. Plans MUST include a Constitution Check against these principles.

**Version**: 0.1.0 (draft) | **Ratified**: TODO | **Last Amended**: 2026-12-02
