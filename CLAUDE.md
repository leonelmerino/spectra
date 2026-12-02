# Spectra

Spectra is built with Spec-Driven Development, using Spec Kit's structure by hand (no CLI).

- Constitution: `.specify/memory/constitution.md`. It governs everything; read it first.
- Current feature: `specs/001-traceability-matrix/` (spec, plan, research, data-model, contracts, tasks).
- Templates: `.specify/templates/`.

## Rules for agents

- Do not change behavior without a spec and a task. Change the spec first.
- TDD: write the test, see it fail, then implement.
- Commits go straight to `main` and start with the task id: `T012 [US1] …`. Spec and housekeeping commits start with `spec:` or `chore:`. Check the task in `tasks.md` in the same commit.
- `packages/core` must not import DOM or Svelte code.
- Fixtures: `./fixtures/fetch.sh` (gitignored, pinned commits).

## Stack

TypeScript strict, npm workspaces (`packages/core`, `apps/web`), Svelte 5 + Vite, Vitest, Playwright (Chromium + WebKit), Node 26.
