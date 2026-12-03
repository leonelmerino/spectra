# Spectra

**Spectra shows how a specification connects to the code that was built from it.**

In Spec-Driven Development (SDD), with [GitHub Spec Kit](https://github.com/github/spec-kit) for example, an AI agent builds a system from Markdown documents:
- a constitution of principles;
- one folder per feature, with user stories, requirements, success criteria, a plan and a task list.

Once the code exists, the thread from each requirement to the lines that implement it is implicit. Recovering it means reading many documents and files by hand. Spectra recovers it for you. Open a repository, and Spectra draws the constitution, the specification, the tasks and the code as linked views. You can see:
- what is implemented;
- what only appears to be implemented;
- what nobody specified.

**Use it now:** https://leonelmerino.github.io/spectra/. Nothing to install, no account needed.

![The dashboard on relego, with story 004/US1 selected](docs/screenshots/dashboard-relego.png)

*The dashboard on [krusty93/relego](https://github.com/krusty93/relego), filtered to feature 004 with story US1 selected. The views show:*
- *the principles the feature's plan cites;*
- *the story's requirements;*
- *its tasks;*
- *the files those tasks create, in the treemap;*
- *the gaps of the feature.*

---

## Contents

- [Purpose](#purpose)
- [Quick start](#quick-start)
- [A tour of the views](#a-tour-of-the-views)
- [Questions Spectra answers](#questions-spectra-answers)
- [Use cases](#use-cases)
- [How links are found](#how-links-are-found)
- [What your repository needs](#what-your-repository-needs)
- [User intent](#user-intent)
- [Changes and their impact](#changes-and-their-impact)
- [Backlog projects](#backlog-projects)
- [Privacy and limits](#privacy-and-limits)
- [Install and develop](#install-and-develop)
- [How Spectra is built](#how-spectra-is-built)

---

## Purpose

Spectra is a research prototype for **traceability in Spec-Driven Development**. It is meant for the developer who wrote a specification, let an agent build from it, and now has to answer questions like these:
- Did the agent build what I asked for?
- Where is it?
- What did it build that I never asked for?

It works from what the repository already says. It reads the Spec Kit artifacts (or, for [backlog projects](#backlog-projects), the GitHub issues and the architecture decision records) and the code, builds a **traceability graph**, and shows that graph as coordinated views. Every link in the graph says where it came from: written in a task, computed from the code, or guessed from matching names. Every link also carries its evidence, down to the line.

Spectra only reads. It never changes the repository it analyzes.

## Quick start

1. Open **https://leonelmerino.github.io/spectra/** in Chrome, Edge, Firefox or Safari.
2. Choose a repository:
   - Paste the URL of a public GitHub repository and press **Open**. Try `https://github.com/krusty93/relego`.
   - Or press **Choose folder…** and pick a local clone. The files are read in the browser and never uploaded.
3. Read the checks at the top. They say which [repository requirements](#what-your-repository-needs) are met and what Spectra could not understand.
4. Pick a feature in the **Feature** filter, or leave **All features**.
5. Click anything (a principle, a story, a requirement, a task, a file or a folder). The related items light up in every view, and the **Selection** panel explains each link.
6. Read any file in the **source viewer**: double-click it in the treemap or the dependency graph, press **view** beside it in a list, or click an evidence line.

Example repositories to try:

| Repository | What it shows |
|---|---|
| [krusty93/relego](https://github.com/krusty93/relego) | 12 features, 479 tasks, 338 code files, a constitution that was amended along the way. Shows feature overlap, evolution and stale principle references. |
| [emi-dm/SpecKit-Example](https://github.com/emi-dm/SpecKit-Example) | One feature with every Spec Kit artifact. Its tasks name their files, so most links are explicit. |
| [mfsimonbrz/spec-kit-example](https://github.com/mfsimonbrz/spec-kit-example) | Three features whose tasks name no files. Every link is inferred from names. Shows what Spectra can do with less structure. |
| [leonelmerino/spectra](https://github.com/leonelmerino/spectra) | Spectra itself, built with Spec Kit. |

## A tour of the views

The toolbar has the **Feature** filter, the **Show links** filter (explicit, derived, inferred) and eleven tabs: **Dashboard**, **Scorecards**, **Verification**, **Impact**, **Confidence**, **Flow**, **Vocabulary**, **Progress**, **Matrix**, **Overlap** and **Evolution**.

### Dashboard

The main tab shows coordinated views. A selection in one updates all of them.

- **Constitution axis.**
  - Each principle in the constitution is a box. Lines go from each principle to each feature whose `plan.md` cites it in its *Constitution Check*.
  - Line styles follow the status the plan declares: pass, pass with a note, deferred or simplified, or deviation. Spec Kit's Constitution Check lists every principle, nearly always as *pass*, so pass lines are faint and the exceptions stand out.
  - The bar under a principle is how many features cite it.
  - Below the axis, Spectra lists features with no Constitution Check and **stale references**: plans that cite a principle the constitution no longer has.
- **Specification.**
  - Features, their user stories, and the requirements and success criteria of each story, in priority order.
  - The bar under each item is how many code files it reaches. The text says how many of those links are explicit and how many are inferred.
  - "no code" marks a requirement with no link at all.
- **Tasks.**
  - The task list of each feature, grouped by story. Lines connect each story to its tasks. Done tasks are checked.
  - Tasks without a story tag (setup, foundation, polish) are grouped as *shared*.
- **Collapsible axes.** With all features shown, each feature is one row in Specification and in Tasks, joined by one edge, so large repositories stay readable. Open a feature to see its stories and, in Tasks, one group per story; open a group to see its tasks. Selecting anything opens what holds it. *Expand all* and *Collapse all* sit above the Tasks column. With one feature filtered, it opens complete.

  ![The axes of relego: features collapsed, 004 open with its US1 tasks](docs/screenshots/axes-relego.png)
- **Code treemap.**
  - Every code file, nested by folder. Area is lines of code.
  - Color is the strongest link that reaches the file: **explicit** (blue), **inferred only** (orange) or **no link** (gray).
  - Click a folder to zoom in. The breadcrumb takes you back up. Double-click a file to read it.
- **Dependencies.**
  - The files and folders inside the current treemap folder, laid out by levels: what uses others on top, foundations at the bottom.
  - Reads imports of JavaScript/TypeScript, Go and C#. Double-click a folder to open it, or a file to read it.
- **Selection.**
  - Explains every link of the selected item: what it is, why Spectra believes it, and where.
  - Each evidence line opens the spec, task or code file at that exact line, in the source viewer.
- **Gaps.**
  - Requirements with no code.
  - Code no specification reaches.
  - Files that tasks name but that do not exist.
  - Lines Spectra did not understand, each opening at its line in the source viewer.
  - Missing artifacts.

![Evidence for FR-010 of product-api, opened at the code line](docs/screenshots/evidence-product-api.png)

*Requirement FR-010 of feature 002 in product-api names `POST /auth/login`. Spectra links it to the login test, which calls that route, and to `internal/server/router.go`, which registers it. The Selection panel highlights the matching words and opens the router at line 36.*

### Scorecards

One card per feature, side by side, with the same metrics on the same 0–100% scale. Each card shows:
- **counts:** stories, requirements, criteria and tasks;
- **bars:** requirements with code (by provenance), stories with code, tasks done, and the share of files reached explicitly;
- **checks:** R2–R4 and whether the plan has a Constitution Check;
- **issues:** absent paths, stale principle references, lines not understood and missing artifacts.

Order the cards by build order, least covered first, or most issues first. Clicking a card or an issue opens the dashboard filtered to that feature.

![Scorecards of relego, most issues first](docs/screenshots/scorecards-relego.png)

### Verification

Which requirements are verified by a test, and which only have code. Each story, requirement and success criterion gets a state:
- **verified:** it reaches code and a test file;
- **code only:** implemented, not verified;
- **tests only:** a test, but no other code;
- **nothing.**

Tests are recognized by path: `tests/`, `__tests__/`, `e2e/`, C# `*.Tests` projects, `*_test.go`, `*.test.ts`, `*.spec.ts`, `test_*.py`, `*Test.java`. The summary bar counts the states, and each state is a filter. A test opens in the source viewer, and a spec item opens selected in the dashboard. The tab also lists the tests no specification reaches. It follows the Feature and Show links filters.

![Verification of product-api's feature 002](docs/screenshots/verification-product-api.png)

### Impact

One file in the middle, and everything around it:
- **on the left, the specification it serves, layer by layer:** principles, features, stories / requirements / criteria, and tasks, connected by edges;
- **on the right, the code around it:** the files that use it, the files it uses, and how many files depend on it transitively.

Pick a file in the search field, or press **Show impact** on a file selected in the dashboard. Click a file around it to recenter, a spec item or task to open it in the dashboard, or the file itself to read it. The specification side follows the Show links filter; imports always show.

![Impact of relego's SchemaBootstrap.cs, explicit links only](docs/screenshots/impact-relego.png)

### Confidence

How confident the inferred links are, and what a stricter bar costs. A histogram shows the inferred links of the filtered features by confidence, in steps of 0.05. Raise the **minimum confidence** to see, live:
- how many links are kept and dropped;
- which stories, requirements and criteria would lose all their code;
- which files no specification would reach any more.

The minimum applies to every view (the toolbar shows "Inferred ≥ 0.50" with a reset) until you reset it. Links are stored from θ = 0.30 up, so the minimum can only go up from there.

![Confidence of relego's inferred links, minimum 0.50](docs/screenshots/confidence-relego.png)

### Flow

From intent to code, as a Sankey diagram in four columns:
1. **Principles**, flowing into the features whose plans cite them.
2. **Features**, flowing into their stories.
3. **Stories**, each with the requirements and criteria under it, plus an "Other items" group per feature.
4. **Code folders**, at a depth you choose (1–3).

Band width is the number of distinct files. Click a node to light up everything that flows through it, upstream and downstream; the side panel lists its flows and opens it in the dashboard (a feature filters it, a story is selected, a folder zooms the treemap). The flow follows the Feature and Show links filters.

![Flow of relego with explicit links, feature 004 selected](docs/screenshots/flow-relego.png)

### Vocabulary

The language of the specification next to the language of the code, using the same terms name matching uses (words and HTTP routes). Three lists:
- **Only in the specification:** concepts the code never names. These are possible gaps.
- **In both:** the shared language, by how many spec items use each term.
- **Only in code:** names the specification never uses. These are unspecified behavior, or just implementation words.

Click a term to see its spec items (they open in the dashboard) and its files (they open in the source viewer). A search field filters the lists. The specification side follows the Feature filter.

![Vocabulary of relego, the term "tui" selected](docs/screenshots/vocabulary-relego.png)

### Progress

The checkboxes of each feature's `tasks.md`, phase by phase (Setup, Foundational, US1…, Polish). Each feature is a strip of phases: a segment is as wide as its tasks and filled as far as they are done. The first phase with an unchecked task is marked *stopped here*. Click a phase to list its tasks, unchecked first; a task opens in the dashboard. A summary counts the features that are done, in progress, not started and without tasks.

![Task progress of relego, feature 005's last phase open](docs/screenshots/progress-relego.png)

### Source viewer

Every view that shows files can open them in one viewer, docked on the right, without leaving the view:
- double-click a file in the treemap or the dependency graph;
- press **view** beside a file in Gaps, Overlap or Evolution;
- click an evidence line in the Selection panel.

The viewer shows line numbers, brings the cited line into view and highlights it. Code is colored by language, chosen by extension: about 25 languages, including JavaScript/TypeScript, Go, C#, Python, Java, HTML, CSS, SQL and shell. Spec Kit artifacts are colored as Markdown. The colors follow the light and dark themes. Escape closes the viewer.

![The source viewer on product-api's router, at line 36](docs/screenshots/viewer-product-api.png)

### Matrix

The classic traceability matrix: specification rows × code columns, for one feature.
- **Rows:** stories, with their requirements and criteria nested under them.
- **Columns:** folders. Click a folder header to expand it into its subfolders and files.
- **Cells:** a filled square is an explicit link; a circle is an inferred link, and its opacity is the confidence.

![The matrix of paper-repo](docs/screenshots/matrix-paper-repo.png)

### Overlap

How much code features share, from the files their tasks name.
- **Matrix:** a feature × feature matrix of shared files.
- **Hotspots:** the files the most features touch.

Click a cell to list the shared files.

![Feature overlap in relego](docs/screenshots/overlap-relego.png)

### Evolution

How the features, in the order they were built, laid down and reworked the code. Like Overlap, it uses only the files tasks name.
- **Columns:** one per feature.
  - Above the axis, the files the feature introduced.
  - Below the axis, the files of earlier features it modified.
  - A gray dot marks paths its tasks name that are absent today.
- **Arcs:** each arc goes from the feature that introduced some files to a later feature that changed them.

Click a column or an arc to list its files.

![Specification evolution in relego](docs/screenshots/evolution-relego.png)

## Questions Spectra answers

The examples are real results on the repositories listed in [Quick start](#quick-start).

| Question | Where to look | Example |
|---|---|---|
| **Which code implements this story or requirement?** | Click it in *Specification*. The treemap highlights its files and *Selection* lists them with evidence. | relego 004/US1 *Bulk Import Highlights* reaches 7 files. Tasks T007–T012 name 6 of them, such as `SyncRequest.cs` and `SyncEndpoints.cs`. The 7th is inferred. |
| **Why is this file linked to that requirement?** | *Selection*: each link shows the task line or the matching names, and opens the code at the line. | product-api FR-010 → `router.go:36`, `r.Post("/auth/login", authHandler.Login)`, and → the login test that calls `POST /auth/login`. |
| **Which requirements have no code?** | *Gaps → Requirements with no code*, or "no code" in *Specification*. | relego: 35 of 262 requirements. In feature 004 it is FR-021 (single-user operation for the MVP). |
| **Which code does no specification reach?** | *Gaps → Code no specification reaches*, or gray boxes in the treemap. | relego: 125 of 338 code files, such as `install.sh` and `install.ps1`. With **Inferred** turned off, 191. |
| **Do the tasks describe the code that exists?** | *Gaps → Files tasks name that do not exist*, and the gray dots in *Evolution*. | relego: tasks name 102 paths that are not in the repository. Feature 007 alone names 29, a sign the code was reorganized after its tasks were written. |
| **How solid is this traceability?** | The **Show links** filter, and the bar under each story. | product-api's tasks name no files, so all its links are inferred (orange). paper-repo's are mostly explicit (blue). |
| **Which principles guide which features?** | *Constitution axis*: click a principle or a feature. | relego: each of the 5 principles is cited by 11 features. Feature 001 has no Constitution Check. |
| **Is the constitution still honored after an amendment?** | *Stale references* under the constitution axis. | relego: 9 Constitution Check rows still cite "II. CLI-First, No GUI", a principle the constitution no longer has. |
| **Which feature needs attention first?** | **Scorecards** tab, ordered by most issues or least covered. | relego: 007 leads with 29 absent paths; 012 has 0 of 69 tasks checked as done; 016 has the lowest share of requirements with code (61%). |
| **What is implemented but not verified?** | **Verification** tab, filtered to *Code only*. | product-api 002: 7 of 20 requirements are verified, 9 have code but no test (FR-020, failure logging, for example), and 4 reach only tests. |
| **If I change this file, what part of the specification do I touch?** | **Impact** tab, or **Show impact** on a selected file. | relego, explicit links: `SchemaBootstrap.cs` serves 5 features (and their 5 principles), 3 stories and 7 tasks, and 32 files depend on it. |
| **How much can I trust the orange links?** | **Confidence** tab. | relego: 84% of its 1,026 inferred links score below 0.50. Demanding 0.50 leaves 241 spec items without code and 42 files unreached. |
| **Where does the work guided by a principle or a story land in the code?** | **Flow** tab; click the principle or story. | relego, explicit links: feature 004's stories send their files mostly into `src/Relego.Server` and `src/Relego.Core`. |
| **Which specified concepts never appear in the code?** | **Vocabulary** tab, *Only in the specification*. | relego: "tui" is used by 41 items of feature 007 (*Evolve CLI to TUI*) and by no code file, which matches 007's 29 absent paths. `POST /settings/test-email` is specified, with no such route in the code. |
| **In which phase did each feature stop, and what is left?** | **Progress** tab; click the phase marked *stopped here*. | relego: 7 features done; 005, 006 and 009 stopped in their last phase (*Polish*), with documentation and validation tasks left; 012 has none of its 69 tasks checked. |
| **Which features touch the same code?** | **Overlap** tab. | relego: 004 × 005 share 11 files. `Relego.Cli/Program.cs` is touched by 6 features. |
| **Which feature laid the foundation, and which ones reworked it?** | **Evolution** tab. | relego: 004 introduces 29 files, and 14 of them change later. The strongest arc is 004 → 005 (10 files). 009 modifies 15 files of earlier features and introduces only 6. |
| **Which earlier decisions did a later feature change, and what does that reach?** | **Changes** tab; pick a change. | Spectra: 015 and 016 both modify 001/FR-005, whose own text still describes the feature list 015 removed. |
| **I fixed something directly in the code: which part of the specification should change?** | **Changes** tab → *Code changes*, with the commit the work started from. | Spectra, 5db3543 → 2b68700: the backlog code is attributed to 016, and a draft Amendments section is ready to copy. |
| **What did the user actually ask for, and what did the agent add?** | **Intent** tab. | Spectra 001: 30 of its 44 stories, requirements and criteria come from the user's words; 001/I2 (open by URL or folder) motivates US1 and FR-001–FR-003. |
| **How is the code layered?** | *Dependencies*, while navigating the treemap. | Zoom into `backend/src/` in paper-repo: `api/` sits above `services/` and `models/`. |
| **Is the specification well-formed?** | The checks (R1–R6) at the top and in Scorecards, and *Lines not understood* in Gaps. | relego 004's `spec.md` still contains the template's placeholder stories, reported as duplicate ids at their lines. |

## Use cases

- **Review what an agent built.** After an implementation run, go story by story. Check that each requirement reaches code, that the code is the code you expected, and that nothing large appeared without a requirement.
- **Review a pull request against its feature.** Open the branch's folder, filter by the feature and look at its gaps.
- **Keep tasks and code in sync.** Paths tasks name that no longer exist show where `tasks.md` drifted from the code.
- **Audit the constitution.** See which principles each feature claims to follow, which ones nobody cites, and which plans cite principles that were amended away.
- **Plan the next feature.** Overlap and Evolution show which files are hotspots and which features depend on each other's code, which is where a change is risky.
- **Onboard to a codebase built with SDD.** Start from the stories, follow the links into the code, and read the dependency layers.
- **Teach and research SDD.** Compare how explicit different projects are, and how far name matching gets when tasks do not name files.

## How links are found

Every link has a **provenance**, shown by color and in the *Selection* panel:

| Provenance | Source | Example |
|---|---|---|
| **Explicit** (blue) | Written in an artifact. A task tagged with a story (`[US1]`) implements it. A file path in a task's text links the task to the file. A plan's Constitution Check cites a principle. | `T018 [US1] Implement search in backend/src/services/storage.js` |
| **Derived** | Computed from code: imports between files. | `api/papers.js` imports `services/storage.js` |
| **Inferred** (orange) | Proposed by a heuristic, with a confidence from 0 to 1. Requirements and stories are matched to files by shared names: words, identifiers and HTTP routes (with their method, also when a test calls them), weighted so rare names count more. A requirement also borrows, at a quarter of the weight, the names of the story it belongs to; the evidence says which names came from the story. | FR-010 *POST /auth/login* ↔ `router.go` (0.80) |

A story reaches the files its tasks name. A requirement reaches code through its own inferred links. Through explicit links, a chain is only as strong as its weakest link.

Inference by names is useful but imperfect. On product-api, compared with the project's hand-written `tests/feature_traceability.md`, requirement → test links reach **64% precision and 78% recall**. The measures and what was tried are in [feature 005's plan](specs/005-better-inference/plan.md). Turn **Inferred** off to see only what is written down.

## What your repository needs

Spectra follows Spec Kit's conventions and never fails on deviations: what it cannot read is listed as *not understood*, with its location.

| Level | Needs | Without it |
|---|---|---|
| R1 must | `specs/NNN-name/` feature folders | nothing to analyze |
| R2 must | `spec.md` with `### User Story N - Title (Priority: P1)` | the feature is listed with no stories |
| R3 should | `FR-###`, `SC-###` and Given/When/Then scenarios | fewer rows |
| R4 should | `tasks.md` with `- [ ] T### [US1] … path/to/file` | only inferred links |
| R5 may | source code in the repository | specification only |
| R6 may | `.specify/memory/constitution.md` and a *Constitution Check* table in each `plan.md` | no constitution axis |

**Tips for better traceability:**
- tag every task with its story;
- write the file path in each task;
- give each plan a Constitution Check table.

## User intent

Spec Kit keeps apart what the user contributes at each step (the argument of each command, the answers to its questions) from what the agent generates from it. When an agent is driven by conversation, that source is lost. Spectra reads it as its own layer ([feature 018](specs/018-user-intent/spec.md)) from an `intent.md` next to each `spec.md`, and from `.specify/memory/intent.md` for the project:

```markdown
## Clarify

- **I2** (2026-12-02): Open a repository by URL or by choosing a local folder, with nothing to install. → US1, FR-001, FR-002, FR-003
```

Entries go under the step they belong to (Constitution, Specify, Clarify, Plan, Tasks, Implement, Review, Amend); `→` names the elements each one motivated. Without `intent.md`, Spectra shows the `**Input**` line and the clarification answers that Spec Kit already writes.

The **Intent** tab reads *User intent → Specification → Code*:
- each feature's entries by step;
- what the selected entry motivated, and the code that reaches;
- what the agent elaborated on its own.

**View in dashboard** highlights all of it on the axes.

![The Intent tab on Spectra's own feature 001](docs/screenshots/intent-spectra.png)
 In Spectra itself, 44% of the stories, requirements and criteria come from an intent entry. The share is highest where the user reviewed what was built (001: 68%) and lowest where they picked a feature from the agent's proposals (008: 15%).


A specified system keeps changing: a later feature fixes a bug or widens what an earlier one said ([feature 017](specs/017-change-impact/spec.md)). Spectra makes such a change explicit and shows its impact, in both directions.

**Declaring a change.** Add an `## Amendments` section to the later feature's `spec.md`, one line per element it changes:

```markdown
## Amendments

- **MODIFIES 001/FR-005**: Features are chosen in the toolbar only; the list below the dashboard is gone.
- **REMOVES 004/FR-003**: …
- **WITHDRAWS 002**: …
```

Targets are the ids Spectra shows (`NNN/FR-###`, `NNN/US#`, `NNN/SC-###`, `NNN/T###`) or a feature number. A feature whose `**Status**:` starts with *Withdrawn* is a change too. Amended elements are marked on the Specification axis ("modified by 015, 016").

**Estimated impact.** The **Changes** tab lists the declared changes. Picking one shows, following change impact analysis (Bohner and Arnold):
- the *starting set*: the elements it amends and its own;
- the tasks and code files they reach, with each link's provenance;
- the files that import those files, at each depth, with tests marked;
- the other elements that reach the same files and *may regress*.

"Impact of the selection" does the same for whatever is selected on the dashboard, before any amendment is written.

**From code back to the specification.** Code is often maintained with code tools, outside the specification. For a repository opened from GitHub, enter the commit, branch or tag the work started from. Spectra reads the changed files with one request and walks the graph backwards:
- changed files the specification reaches → the elements that may need a MODIFIES;
- changed files nothing reaches → code that needs a specification;
- removed or renamed files that tasks still name → candidates for REMOVES;
- spec files changed in the same range → whether the specification moved with the code.

Each reached element names the user intent behind it, and the draft asks to check that it still holds. Spectra writes this as a draft Amendments section to copy into a new feature; it never writes to the repository. Files that 4 or more features reach (such as a dashboard every view adds to) are summarized in one note instead of one line per feature. With a declared change selected, its estimate is compared with what actually changed: anticipated and changed, anticipated but unchanged, changed but not anticipated, with precision and recall. On Spectra's own feature 016 the estimate had precision 1.00 and recall 0.62; the files nobody anticipated were the dashboard and two summaries no task named.

![Code changes since 016 began, traced back to the specification and to the user's intent](docs/screenshots/changes-spectra.png)

The model behind both directions, and how it extends Spec-Driven Development, is written up in [docs/CHANGE-MODEL.md](docs/CHANGE-MODEL.md).

## Backlog projects

Some projects keep their specification in GitHub issues instead of `specs/` folders. Spectra reads them too ([feature 016](specs/016-backlog-projects/spec.md)) when the repository has no Spec Kit features and is opened from GitHub. Try `https://github.com/aau-cph-sw5/case-b-manning-patrol`.

| In the project | In Spectra |
|---|---|
| Issue titled with an id and a `## User story` section (`MET-B-027  Control-room at-risk notification`) | a story, with its `prio:` label as priority |
| Its `## Acceptance criteria` checkboxes | requirements `MET-B-027 AC1`, …, done when checked; they refine their item explicitly |
| `epic:B-EP6` label, or "Epic B-EP6: Title" in the body | feature 006, titled from the body; items without an epic go to 000 "No epic" |
| A sub-issue of an item, or an issue whose title starts with its id (`MET-B-013-task-001 …`) | a task `#304` of that item, done when closed; paths it names are explicit links |
| An issue with an id that is no item's (`MET-B-DEV-011 …`) | a task of 000 with no story: development work outside the backlog |
| `docs/**/adr/NNNN-name.md` with `**Status.**` and `**Related backlog items.**` | the **Decisions (ADRs)** axis, in place of the constitution: Accepted is drawn faint, Proposed and Superseded stand out |

Each issue opens in the source viewer as `issues/<number>.md`, so its evidence reads like any file. The checks R1–R6 are worded for backlogs: epics, items, acceptance criteria, work issues and ADRs.

Reading issues costs one GitHub request per 100 issues, plus one per item whose sub-issues are not all found by title. On case-b-manning-patrol (110 issues, 228 pull requests) the whole analysis takes **8 requests**. Spectra reads up to 1,000 issues and says so if there are more. Pull requests are not read yet, so most links to code are inferred by names. A local folder has no issues: Spectra then shows only the ADRs and says where the backlog lives.

## Privacy and limits

- **Everything runs in your browser.**
  - Spectra talks only to GitHub (`api.github.com` and `raw.githubusercontent.com`), to read the repository you asked for.
  - A local folder is read from disk and never leaves your machine.
  - There is no server, no account, no analytics and no AI service. An end-to-end test fails if the app ever requests any other host.
- **GitHub limits anonymous use to 60 API requests per hour.** Opening a repository uses a few. If you hit the limit, Spectra says so; use a local folder instead.
- **Up to 1,000 files** per repository. Code is recognized by extension. Folders such as `node_modules`, `dist`, `bin` and `obj` are skipped.
- **Dependencies** are read for JavaScript/TypeScript, Go and C#. Other languages still appear in the treemap and matrix.
- **Public repositories only** by URL. For a private one, clone it and choose the folder.

## Install and develop

You only need to install Spectra to work on it, or to host your own copy.

Requirements: Node.js 24 or later (26 recommended) and npm.

```bash
git clone https://github.com/leonelmerino/spectra.git
cd spectra
npm install
./fixtures/fetch.sh      # example repositories at pinned commits, for the tests
npm run dev              # http://localhost:5173/spectra/
```

Other commands:

```bash
npm test                 # core and component tests (Vitest)
npm run e2e              # end-to-end tests (Playwright, Chromium and WebKit)
npm run typecheck        # TypeScript and Svelte checks
npm run build            # static site in apps/web/dist
```

The build is a static site. The GitHub Actions workflow `.github/workflows/pages.yml` publishes it to GitHub Pages on every push to `main`. Any static host works.

Project layout:

| Path | What it holds |
|---|---|
| `packages/core` | The analysis, as plain TypeScript with no DOM: Spec Kit parsers, link inference, dependencies, the traceability graph (schema in [`graph.schema.json`](specs/001-traceability-matrix/contracts/graph.schema.json)) and the data of every view. It runs in the browser and in Node. |
| `apps/web` | The Svelte 5 app that draws the views. Syntax highlighting uses [highlight.js](https://highlightjs.org/), loaded only when the source viewer first opens. |
| `specs/` | Spectra's own specification, feature by feature. |
| `fixtures/` | The script that fetches the example repositories used as test fixtures. |
| `docs/` | Vision, plan, metamodel and screenshots. |

## How Spectra is built

Spectra is built with Spec-Driven Development, following Spec Kit's templates by hand:

- [Constitution](.specify/memory/constitution.md): the principles every feature is checked against, such as "every link declares its provenance", "read-only analysis" and "test-first".
- [001 Traceability Dashboard](specs/001-traceability-matrix/spec.md): the dashboard, matrix, evidence, gaps and constitution axis.
- [002 AI-Inferred Links](specs/002-ai-inferred-links/spec.md): **withdrawn**. It was built, then removed so that the analysis runs entirely in the browser.
- [003 Feature Overlap](specs/003-feature-overlap/spec.md).
- [004 Specification Evolution](specs/004-spec-evolution/spec.md).
- [005 Better Inferred Links Without AI](specs/005-better-inference/spec.md): HTTP methods in calls and story context, measured on two benchmarks.
- [006 Source Viewer](specs/006-source-viewer/spec.md): read any file from any view, with syntax highlighting.
- [007 Feature Scorecards](specs/007-feature-scorecards/spec.md): one card per feature, to compare their health.
- [008 Requirement Verification](specs/008-requirement-verification/spec.md): which requirements reach tests, and which only code.
- [009 File Impact](specs/009-file-impact/spec.md): the specification and code around one file.
- [010 Confidence Explorer](specs/010-confidence-explorer/spec.md): the confidence of inferred links, and a minimum that applies everywhere.
- [011 Specification Flow](specs/011-spec-flow/spec.md): principles → features → stories → code folders, as a Sankey diagram.
- [012 Specification Vocabulary](specs/012-vocabulary/spec.md): terms only in the spec, in both, and only in code.
- [013 Task Progress](specs/013-task-progress/spec.md): each feature's tasks by phase, and where it stopped.
- [014 Collapsible Axes](specs/014-collapsible-axes/spec.md): features and story groups collapse, so the dashboard's axes scale to large repositories.
- [015 Constitution Exceptions](specs/015-constitution-exceptions/spec.md): pass checks recede so exceptions stand out; the old feature list is gone, its lines not understood now in Gaps.
- [016 Backlog Projects](specs/016-backlog-projects/spec.md): projects whose specification is a backlog of GitHub issues with ADRs: epics, items, acceptance criteria, work issues and decisions.
- [017 Changes and Their Impact](specs/017-change-impact/spec.md): declared amendments to earlier features, their estimated impact, and code changes between two commits traced back to the specification.
- [018 User Intent](specs/018-user-intent/spec.md): the user's contributions at each step, kept apart from the generated specification and code, and part of every change.
- [019 Change Timeline](specs/019-change-timeline/spec.md) (draft): changes across layers over time, where they stopped propagating, and what kind of change each was.

Every commit starts with the task it realizes (`T042 [US5] …`). Spectra's own repository is one of its test fixtures, so you can open it in Spectra and trace Spectra.

More background in [docs/VISION.md](docs/VISION.md) (why), [docs/PLAN.md](docs/PLAN.md) (roadmap) and [docs/METAMODEL.md](docs/METAMODEL.md) (the graph's vocabulary); these three are in Spanish. [docs/CHANGE-MODEL.md](docs/CHANGE-MODEL.md) formalizes changes as deltas on intent, specification and code.

## License

[MIT](LICENSE). A research prototype, not a product.
