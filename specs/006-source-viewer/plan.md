# Implementation Plan: Source Viewer With Syntax Highlighting

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-02

## Summary

The `SourceView` box inside the Selection panel becomes `SourceDrawer`, a panel docked on the right that the dashboard owns. Every view gets an `onview(path, line)` callback.

Coloring lives in `apps/web/src/lib/source/highlight.ts`:
- It picks a highlight.js language by extension.
- It colors the whole file, so multi-line tokens are right.
- It splits the HTML into lines, closing and reopening the open `<span>`s at each newline.
- It is imported dynamically, so it builds as its own chunk.

The token colors are CSS variables in `app.css`, with a dark-mode set.

## Technical Context

TypeScript strict; Svelte 5. New dependency: `highlight.js` 11 (MIT), core plus about 20 registered languages (see Decisions). It is web only; the core does not change. The graph contract is unchanged.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Provenance | Unchanged; evidence lines open the viewer at their line | ✅ |
| II. Read-only | Only reads files | ✅ |
| III. Model is the contract | The core does not change | ✅ |
| IV. Test-first | Unit tests for the splitter and the language choice, a component test, an E2E | ✅ |
| V. Fixture-grounded | The E2E runs on relego and product-api | ✅ |
| VI. Tolerant parsing | Unknown languages are shown plain | ✅ |
| VII. Simplicity | One dependency, with its reason stated in the spec's Clarifications; loaded on demand | ✅ |
| Constraint: in the browser only | highlight.js is bundled; no request to another host (the no-external E2E still guards it) | ✅ |

## Decisions

- **Languages.**
  - Code: JavaScript, TypeScript, HTML/XML (also Svelte, Vue and Razor), CSS, SCSS, Less, Go, C#, Python, Java, Kotlin, Swift, Ruby, Rust, PHP, C, C++, SQL, Bash, PowerShell.
  - Data and documents: JSON, YAML, Markdown, INI/TOML.
- **Splitting.** highlight.js escapes the text, and its HTML holds only `<span class="hljs-…">` tags. The splitter keeps a stack of open tags: at each newline it closes them and reopens them on the next line. It is a pure function, unit-tested.
- **Limits.** Over 2,000 lines or 200 KB, the viewer shows plain text.
- **Focus.** Opening moves focus to the viewer's Close button. Closing returns it to the element that opened it.

## Structure

```text
apps/web/src/lib/source/highlight.ts (+ .test.ts)
apps/web/src/lib/SourceDrawer.svelte (+ .test.ts)    # replaces SourceView.svelte
apps/web/src/lib/Dashboard.svelte                    # owns the drawer
apps/web/src/lib/DetailPanel.svelte, Treemap.svelte, DependencyGraph.svelte,
  GapSummary.svelte, OverlapView.svelte, EvolutionView.svelte   # onview
apps/web/src/lib/ViewButton.svelte                   # the "view" button beside a file
apps/web/src/app.css                                 # token colors, light and dark
apps/web/e2e/source-viewer.spec.ts
```

## Measurements (T008, 2026-12-02)

- **SC-002:** a 1,999-line TypeScript file is colored in 31 ms, and `Dashboard.svelte` (≈ 260 lines) in 21 ms, in Node on the development laptop. The target is ≤ 300 ms.
- **SC-003:** the initial bundle grows from 57.5 to 60.1 KB gzip. That includes feature 005's core changes, so the viewer's own share is less than 2.6 KB; the target is < 5 KB. highlight.js and its languages build as a separate chunk (`hljs-*.js`, 43.8 KB gzip), loaded when the viewer first opens.
