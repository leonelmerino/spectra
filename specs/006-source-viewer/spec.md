# Feature Specification: Source Viewer With Syntax Highlighting

**Feature Branch**: `006-source-viewer` (work happens on `main`)

**Created**: 2026-12-02

**Status**: Complete (2026-12-02)

**Input**: User description: "The visualizations that show repository artifacts, such as code, should include a viewer that shows the content. If it is code, with color coding to make it easier to read."

## Clarifications

### Session 2026-12-02

These decisions were taken by the assistant while the owner was away. They are recorded here for the owner to review.

- Q: Where does the viewer live? → A: In one panel for the whole app, docked on the right over the views, so that any view can open a file without leaving it. It replaces the source box inside the Selection panel. Closing it returns to the view as it was.
- Q: How is a file opened from each view? → A:
  - **Evidence lines** in the Selection panel: click, as today.
  - **Treemap and dependency graph:** double-click a file. A single click keeps selecting.
  - **File lists in Gaps, Overlap and Evolution:** a small "view" button next to each existing file. Clicking the name keeps its current behavior.
- Q: How is the code colored? → A: With [highlight.js](https://highlightjs.org/) (MIT), chosen by file extension, with token colors that follow the app's light and dark themes. Spec Kit artifacts (`.md`) are colored as Markdown. It is a new runtime dependency (Constitution VII): coloring dozens of languages correctly is not a small problem to solve by hand. It is loaded only when the viewer first opens, so opening a repository does not pay for it. It runs in the browser, with no request to any other host (Constitution 1.1.0).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read a file from any view (Priority: P1)

While exploring, the developer opens any file they see in a view and reads it, without losing their place in that view.

**Why this priority**: Every view points at files. Reading them is the next step in every question Spectra answers.

**Independent Test**: In relego, double-click a file in the treemap. The viewer shows it with line numbers. Close it, and the treemap is as it was. Repeat from the dependency graph, from a Gaps list, from Overlap's shared files and from Evolution's lists.

**Acceptance Scenarios**:

1. **Given** the dashboard, **When** the developer double-clicks a file in the treemap or the dependency graph, **Then** the viewer opens with that file at line 1, and the file is selected as with a single click.
2. **Given** an evidence line in the Selection panel, **When** the developer clicks it, **Then** the viewer opens the file at that line, highlighted and scrolled into view.
3. **Given** a file listed in Gaps, Overlap or Evolution, **When** the developer presses its "view" button, **Then** the viewer opens it, and the current tab stays.
4. **Given** the viewer is open, **When** the developer presses Escape or Close, **Then** it closes, and focus returns to where it was.

---

### User Story 2 - Colored code (Priority: P1)

Code is colored by language, so its structure (keywords, strings, comments, names) reads at a glance.

**Why this priority**: The owner asked for it explicitly. Plain monospace text is slow to read.

**Independent Test**: Open `internal/server/router.go` in product-api. Keywords, strings and comments have distinct colors, in light and in dark mode. Line 36 is highlighted.

**Acceptance Scenarios**:

1. **Given** a file with a known extension, **When** it opens, **Then** its tokens are colored for that language.
2. **Given** a Spec Kit artifact (`spec.md`, `tasks.md`), **When** it opens, **Then** it is colored as Markdown.
3. **Given** an unknown extension, or a file over the size limit, **When** it opens, **Then** it is shown as plain text, with line numbers.

---

### Edge Cases

- **A comment or string that spans several lines** keeps its color on every line, and line numbers stay aligned.
- **A file that cannot be read** (network, rate limit): the viewer says why, with the path.
- **A path that tasks name but does not exist** has no "view" button.
- **Very large files** (over 2,000 lines or 200 KB) are shown plain, so the viewer stays fast.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The app MUST have one source viewer, docked on the right, that any view can open with a path and a line.
- **FR-002**: The viewer MUST show the path, line numbers, and the target line highlighted and scrolled into view. It MUST close with a button and with Escape.
- **FR-003**: Files MUST open from evidence lines in the Selection panel, by double-click in the treemap and in the dependency graph, and from a "view" button beside existing files in Gaps, Overlap and Evolution.
- **FR-004**: Code MUST be colored by language, chosen by extension, with colors that follow the light and dark themes. Markdown artifacts MUST be colored as Markdown.
- **FR-005**: Unknown extensions and files over 2,000 lines or 200 KB MUST be shown as plain text.
- **FR-006**: Tokens that span lines MUST keep their color on each line, without breaking the line structure.
- **FR-007**: The highlighter MUST be loaded only when the viewer first opens, and MUST make no network request beyond loading the app's own code.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From each of the five entry points (Selection, treemap, dependency graph, Gaps, Overlap/Evolution lists), a file opens in one action.
- **SC-002**: A 2,000-line file opens and is colored in at most 300 ms on a typical laptop.
- **SC-003**: The initial bundle grows by less than 5 KB (gzip). The highlighter is a separate chunk.

## Amendments

What this feature changes in earlier specifications (feature 017).

- **MODIFIES 001/FR-013**: The source opens in a docked viewer with syntax colors, from every view, instead of the detail panel.
