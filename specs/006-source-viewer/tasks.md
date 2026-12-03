---
description: "Task list for 006 Source Viewer With Syntax Highlighting"
---

# Tasks: Source Viewer With Syntax Highlighting

**Tests**: Required (Constitution IV), written first and seen failing.

## Phase 1: Setup

- [X] T001 Add highlight.js to the web app in apps/web/package.json

## Phase 2: User Story 2 - Colored code (Priority: P1)

- [X] T002 [P] [US2] Test the language choice, the size limit and the line splitter in apps/web/src/lib/source/highlight.test.ts
- [X] T003 [US2] Implement highlighting in apps/web/src/lib/source/highlight.ts and token colors in apps/web/src/app.css

## Phase 3: User Story 1 - Read a file from any view (Priority: P1)

- [X] T004 [P] [US1] Component test for SourceDrawer (path, line numbers, target line, colors, plain text, read error, Close and Escape) in apps/web/src/lib/SourceDrawer.test.ts
- [X] T005 [P] [US1] E2E: open files from the treemap, the dependency graph, evidence, Gaps, Overlap and Evolution in apps/web/e2e/source-viewer.spec.ts
- [X] T006 [US1] Implement SourceDrawer in apps/web/src/lib/SourceDrawer.svelte, replacing apps/web/src/lib/SourceView.svelte
- [X] T007 [US1] Open the drawer from every view in apps/web/src/lib/Dashboard.svelte, apps/web/src/lib/DetailPanel.svelte, apps/web/src/lib/Treemap.svelte, apps/web/src/lib/DependencyGraph.svelte, apps/web/src/lib/GapSummary.svelte, apps/web/src/lib/OverlapView.svelte and apps/web/src/lib/EvolutionView.svelte, with the shared view button in apps/web/src/lib/ViewButton.svelte

## Phase 4: Polish

- [X] T008 Measure SC-002 and SC-003 and document the viewer in README.md
- [X] T009 Fix: the viewer read and colored its file again and again (its effect depended on the state it set); read once, in apps/web/src/lib/SourceDrawer.svelte, with a regression test in apps/web/src/lib/SourceDrawer.test.ts
