# Spectra

Spectra is built with Spec-Driven Development, using Spec Kit's structure by hand (no CLI).

- Constitution: `.specify/memory/constitution.md`. It governs everything; read it first.
- Features: `specs/NNN-name/` (spec, plan, tasks, and research, data-model and contracts where needed). 001 defines the graph contract (`specs/001-traceability-matrix/contracts/graph.schema.json`, now 2.4.0) and the dashboard; 002 is withdrawn; 003–015 add views; 016 reads backlog projects (GitHub issues and ADRs); 017 adds changes (`## Amendments` sections) and their impact; 018 keeps the user's intent apart (`intent.md`); 019 (draft) shows changes across layers over time. The model is in `docs/CHANGE-MODEL.md`. The README lists them all.
- Templates: `.specify/templates/`.

## Rules for agents

- Record the user's instructions before generating from them: summarize each one, in English, in the feature's `intent.md` (or `.specify/memory/intent.md` for the project) under its step (Constitution, Specify, Clarify, Plan, Tasks, Implement, Review, Amend), as `- **I<n>** (date): text → elements it motivated`. Choices among the agent's proposals count; bare approvals do not.
- A feature that changes an earlier one declares it in its own `## Amendments` section (`- **MODIFIES 001/FR-005**: reason`; also REMOVES, WITHDRAWS).
- Do not change behavior without a spec and a task. Change the spec first.
- TDD: write the test, see it fail, then implement.
- Commits go straight to `main` and start with the task id: `T012 [US1] …`. Spec and housekeeping commits start with `spec:` or `chore:`. Check the task in `tasks.md` in the same commit.
- `packages/core` must not import DOM or Svelte code.
- Fixtures: `./fixtures/fetch.sh` (gitignored, pinned commits). The backlog fixture of 016 is synthetic and committed in `fixtures/backlog/`.

## Stack

TypeScript strict, npm workspaces (`packages/core`, `apps/web`), Svelte 5 + Vite, Vitest, Playwright (Chromium + WebKit), Node 26.
