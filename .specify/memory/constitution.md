<!--
Sync Impact Report
Version change: 1.0.0 → 1.1.0
Modified principles: I (inferred links come from heuristics; AI removed)
Added sections: none
Removed sections: none
Technical constraints: AI features removed; the whole analysis runs in the browser, which talks only to the repository host
Development workflow: unchanged
Templates requiring updates: none
Follow-up TODOs: none
-->

# Spectra Constitution

## Core Principles

### I. Every Link Declares Its Provenance
Every traceability link Spectra shows MUST carry its provenance: *explicit* (written in an artifact, e.g. `T018 [US1] … storage.js`), *derived* (computed from facts such as a commit that names a task and changes files) or *inferred* (proposed by a heuristic). Every link MUST carry evidence (file, line, excerpt). Inferred links MUST also carry a confidence and MUST NOT be displayed in a way that can be mistaken for explicit or derived links.

### II. Read-Only Analysis
Spectra MUST NOT write to, build artifacts into, or otherwise modify an analyzed repository. Any state Spectra creates (scans, accepted or rejected links, run results) lives in Spectra's own storage. Building or running an analyzed system happens in an isolated copy.

### III. The Model Is the Contract
The core produces a traceability graph in a versioned schema. Every interface (the web app and future XR or IDE clients) consumes only that schema. The core MUST NOT depend on any UI or DOM code, and it MUST run in a browser as well as in Node. Schema changes follow semantic versioning: removing or changing the meaning of a field is a MAJOR change.

### IV. Test-First (NON-NEGOTIABLE)
TDD applies everywhere, including the web app. Tests are written first and seen to fail, then implementation follows (red → green → refactor). Core behavior is tested against fixture repositories with hand-written expected answers. Web components have component tests, and every user story has at least one end-to-end browser test.

### V. Fixture-Grounded Completion
A feature is complete only when its acceptance scenarios pass against every registered fixture. Spectra's own repository is a required fixture, since Spectra is built with Spec Kit. Expected answers for fixtures are curated by hand and versioned alongside the tests.

### VI. Tolerant Parsing, Visible Gaps
Spectra follows Spec Kit file conventions but MUST NOT fail on deviations. Content it cannot interpret is reported as *unparsed*, with its location, and is never silently dropped. Missing artifacts are shown as gaps, not errors.

### VII. Simplicity
Prefer the smallest solution that satisfies the current spec (YAGNI). New runtime dependencies require a stated reason in the plan.

## Technical Constraints

- TypeScript in strict mode, as an npm workspaces monorepo: `packages/core` (isomorphic analysis and graph model) and `apps/web` (the app). Node 26 for tooling and tests.
- Self-contained: the user opens Spectra in a browser and picks a repository (public URL or local folder). Using Spectra requires no installation and no terminal commands.
- Spec artifacts are written in English. Spec Kit headings and identifiers (User Story, FR-###, SC-###, T###, Given/When/Then) are kept verbatim so Spectra can parse its own specs.
- The whole analysis runs in the browser, at runtime. Spectra sends no request to any service other than the repository host it reads from (GitHub for a public URL; none for a local folder), and it uses no AI service.
- Scale: repositories of up to 1,000 files. Opening one and showing its traceability takes at most 10 seconds on a typical laptop and connection.
- Public repository under the MIT license. It is a research prototype, not a product.

## Development Workflow

- Spec before code: a change in behavior starts as a change in `specs/`. Code without a corresponding spec and task is not committed.
- Each feature lives in `specs/NNN-short-name/` with spec, plan, tasks and supporting artifacts.
- Work is committed straight to `main`.
- Commit messages start with the task they realize, e.g. `T012 [US1] Parse user stories from spec.md`, so Spectra can derive commit → task links from its own history. Spec and housekeeping commits start with `spec:` or `chore:`.
- A task in `tasks.md` is checked only in the commit that completes it.

## Governance

This constitution supersedes other practices. Amendments are made by the project owner, recorded with a version bump (semantic versioning) and a Sync Impact Report at the top of this file, and propagated to dependent templates and open specs. Plans MUST include a Constitution Check against these principles.

**Version**: 1.1.0 | **Ratified**: 2026-12-02 | **Last Amended**: 2026-12-02
