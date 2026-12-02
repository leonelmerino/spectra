# Research: Traceability Matrix

## R1. Reading a public GitHub repository from the browser

**Decision**: Resolve the ref to a commit and list files with the GitHub REST API (`GET /repos/{o}/{r}/commits/{ref}`, then `GET /repos/{o}/{r}/git/trees/{sha}?recursive=1`). Read file contents from `raw.githubusercontent.com/{o}/{r}/{sha}/{path}`, at most 16 requests at a time.

**Rationale**: Checked on 2026-12-02. `api.github.com` and `raw.githubusercontent.com` answer with `Access-Control-Allow-Origin: *`. The tarball endpoint redirects to `codeload.github.com`, which only allows `render.githubusercontent.com`, so a browser cannot download the archive. Unauthenticated API calls are limited to 60 per hour per IP. This approach uses 2 API calls per repository. Raw reads do not count against that limit.

**Alternatives considered**:
- Tarball plus in-browser gunzip/untar: blocked by CORS.
- One contents-API call per file: hits the rate limit after 60 files.
- A proxy server: breaks the "no installation, static app" constraint.

## R2. Reading a local folder

**Decision**: Use `<input type="file" webkitdirectory>`. Each `File` carries `webkitRelativePath`. Dot-folders (`.git`, `.claude`, …) and `node_modules` are dropped before any file is read.

**Rationale**: Works in Safari, Chrome and Firefox. The File System Access API (`showDirectoryPicker`) is Chromium-only.

**Alternatives considered**: `showDirectoryPicker` with an input fallback. That means two code paths and buys nothing for read-only use.

## R3. Parsing Spec Kit markdown

**Decision**: A line-based parser with tolerant regular expressions, written for Spec Kit's structure (headings, `**FR-###**` and `FR-###` items, numbered Given/When/Then scenarios, task checkboxes). Every element keeps its 1-based line number. Lines inside a recognized section that match no pattern become `unparsed` entries.

**Rationale**: Spec Kit artifacts are regular, and the fixtures deviate in predictable ways:
- `### User Story 1 - Title (P1)` vs `(Priority: P1)`.
- `- FR-010 The API MUST …` vs `- **FR-001**: System MUST …`.
- Inline lowercase `when … then …`.

A line parser gives exact lines for free and needs no dependency (Constitution VII).

**Alternatives considered**: remark/mdast. It has positions, but adds dependencies, and we would still need regexes inside the paragraphs.

## R4. Inferring links by names

**Decision**: Use a weighted term-overlap score with IDF.

1. **Terms.** Split text on non-alphanumerics, camelCase and snake_case. Lowercase, singularize with simple rules (`ies→y`, `ses→s`, trailing `s`) and drop stopwords: English stopwords plus spec boilerplate such as `system`, `must`, `user`, `api`, `given`, `when`, `then`, `return` and `valid`.
2. **Synonyms.** A small table of operation synonyms maps each group to one term: `create≈add≈post≈new`, `delete≈remove`, `list≈browse≈all`, `get≈retrieve≈fetch≈view`, `update≈edit≈put≈patch`, `search≈find≈query`.
3. **Routes.** Each HTTP route in the spec (`POST /categories/{id}`) yields its path segments as terms, plus a route term (`route:post:/categories/*`) with high weight. The same route term is produced from string literals in code that look like routes.
4. **File terms.** File-path segments (weight 3), route literals (weight 3), and identifiers in the content (weight 1, capped at 3 counts each).
5. **Score.** For a spec element *e* and a file *f*, add `w_e(t) · w_f(t) · idf(t)` over the terms they share. `idf(t) = ln(1 + N / df(t))` over the code files, so a term found in every file is barely distinctive.
6. **Confidence.** The score divided by the element's maximum achievable score: for each of its terms, the term's weight times the highest weight that term reaches in any file, times idf. Links are kept when confidence ≥ θ = 0.35 and the score is at least 0.7 × the element's best file score. Each link records its matched terms.
7. **Requirement → story.** Cosine similarity of tf-idf vectors, with idf over the feature's stories, between the requirement and each story's title plus scenarios. The best story is assigned if its similarity is ≥ 0.2 and beats the runner-up by 0.1. Otherwise the requirement is "unassigned".

**Measured on 2026-12-02 (SC-003, product-api, 18 true requirement → test-file pairs over 36 requirements).** θ = 0.35 with a relative cut of 0.7 gives precision 0.63 and recall 0.67. No combination of θ ∈ {0.35…0.65} and relative ∈ {0.5…1} reaches 0.70/0.70: higher precision costs recall (θ = 0.65 gives 0.89/0.44). Two reasons:
- The reference is coarse. 12 of the 18 pairs point to one file, `auth_integration_test.go`.
- Some requirements are covered by non-test artifacts (a Makefile target, annotations). Our links to plausible test files for those count as false positives.

The first measurement, normalizing by a weight of 3 for every term, gave 1.00/0.11. "api" was added as a stopword ("The API MUST…" is boilerplate).

**Rationale**: It is deterministic, explainable (the matched terms are the evidence) and has no dependencies. IDF makes the score depend on how distinctive a name is, not merely on its presence. On `product-api`, `FR-001 Category create` should match `category_create_test.go` and `category_handler.go`, and should not match `product_*`.

**Alternatives considered**:
- Embeddings: need a model and network, and are opaque.
- AI: planned as a later feature.
- Plain substring matching: too noisy.

## R5. UI framework and tests

**Decision**: Svelte 5 with Vite. Unit and component tests use Vitest and @testing-library/svelte (jsdom). End-to-end tests use Playwright on Chromium and WebKit, which covers the Safari requirement. Graphs are validated against the schema with Ajv, in tests only.

**Rationale**: Svelte has a small runtime and the owner already uses it (Fototeca). Playwright's WebKit engine is the closest automatable stand-in for Safari. Playwright supports `setInputFiles` with a directory on `webkitdirectory` inputs, so US1's local-folder path is testable end to end.

**Alternatives considered**: React (heavier for the same result); Cypress (no WebKit).

## R6. Matrix rendering

**Decision**: A plain DOM grid (CSS grid). Folders start collapsed to the first level, and only expanded folders render their files. Cells are rendered only when a row and column are both visible. No virtualization in 001.

**Rationale**: The target is ≤ 1,000 files, which collapse to a few dozen columns at first. Rows (stories plus requirements) number in the tens. DOM keeps cells accessible and testable. Canvas or virtualization can come later if measurements demand it (YAGNI).

## R7. Testing against GitHub without the network

**Decision**: `GitHubSource` takes an injected `fetch`. Tests use a fake `fetch` that serves fixture repositories from disk, shaped like the real API responses (commit, tree, raw). E2E tests intercept the same URLs with `page.route`. One manual live check is listed in quickstart.md.

**Rationale**: Tests become deterministic and do not burn the 60-calls-per-hour budget.

## R8. Expected answers ("inventories")

**Decision**: Hand-written JSON under `packages/core/test/expected/<fixture>.json`. Each lists, per feature: story ids with priorities, requirement ids, success-criterion ids, task ids with story tags and named paths, the explicit story → file links, and the expected gaps. Spectra's own inventory is updated in the same commit that changes its `tasks.md`.

For large fixtures (relego: 12 features, ~480 tasks), counts per feature come from an independent shell script (grep, not Spectra's parser) and are reviewed by hand. One feature (`004-rest-api-storage`) is inventoried in full.

**Rationale**: Constitution V requires answers curated by hand. JSON keeps them diffable and easy to load in tests.

## R9. Deployment

**Decision**: GitHub Actions builds `apps/web` with base path `/spectra/` and publishes it to GitHub Pages. CI runs typecheck, unit/component tests and Playwright (Chromium and WebKit) after fetching the fixtures.

## R10. Treemap layout

**Decision**: Squarified treemap from `d3-hierarchy` (runtime dependency of `apps/web`), rendered as absolutely positioned DOM boxes. The treemap shows three levels below the current focus as nested boxes, so the files inside a subfolder are visible without zooming. Clicking any folder box zooms into it. Zooming into a folder re-lays out its subtree. Area is lines of code, counted in the core as newline-separated lines of each code file.

When a folder has a single subfolder and no files of its own, zooming continues into that subfolder, so no click is spent on a level that shows nothing new. With three visible levels, a file six levels deep in relego is reached in two interactions (SC-008).

**Rationale**: Squarify is the standard algorithm for readable aspect ratios. `d3-hierarchy` is small (about 10 KB minified), pure and well tested; writing it again buys nothing (Constitution VII). DOM boxes keep selection accessible and testable, like the matrix.

**Alternatives considered**:
- Canvas: faster for thousands of boxes, but not accessible. ≤ 1,000 files does not need it.
- A full treemap library: more than we need.

## R11. Dependency extraction

**Decision**: One extractor per language, each producing file → file `imports` links with provenance *derived* and the import or usage line as evidence.

- **JS/TS** (`.js .jsx .mjs .cjs .ts .tsx .mts .svelte .vue`): read `import … from '…'`, `import '…'`, `export … from '…'`, `require('…')` and `import('…')`. Only relative specifiers (`./`, `../`) are resolved:
  - first the exact path;
  - then with each extension;
  - then as `<dir>/index.*`;
  - and a `.js` specifier also tries `.ts`/`.tsx` (the TypeScript ESM convention).
- **Go**: read `module` from `go.mod` (at the root or the nearest parent folder). An import `"<module>/<dir>"` links to the files of `<dir>` that declare an identifier the importing file uses as `<pkg>.<Ident>`. If none match, it links to every non-test file of the package.
- **C#**: for each file, read its namespace (block or file-scoped), its `using` directives and the types it declares (`class`, `record`, `interface`, `enum`, `struct`). The candidate namespaces are the file's own namespace, its enclosing namespaces and its `using`s. A file links to another file that declares a type in a candidate namespace when that type's name appears as a whole word in the file, outside the declaring file itself. Only types declared at namespace level count; nested types are ignored, because names like `Settings` are repeated as nested classes in many files. A type the file declares itself shadows same-named types elsewhere. Found while reviewing the relego inventory on 2026-12-02: every CLI command nests its own `Settings` class.

**Rationale**: The fixtures use exactly these three: relego (C# plus TS), product-api (Go) and paper-repo (JS ES modules). On relego, C# `using` directives name project namespaces 160+ times (e.g. 60 × `Relego.Core.Contracts`), but a namespace holds up to 24 files. Linking to every file of a namespace would overstate dependencies, so matching the used type names brings them down to the file. No compiler or language server is needed, and everything runs in the browser.

**Alternatives considered**:
- Roslyn, tsc or go/packages: exact, but not runnable in a static browser app.
- Namespace-level edges only: too coarse for C#.

## R12. Dependency graph layout by levels

**Decision**: A small layered layout written in the core (`view/dependencies.ts`):

1. Build the graph of the focus's children (files and subfolders) plus one aggregated node per outside folder. Aggregate file → file `imports` links into node → node edges with a count.
2. Collapse strongly connected components (Tarjan). Members of a cycle share a level, and their edges are marked `cycle`.
3. Assign levels by longest path: a node that uses nothing is level 0; a node's level is 1 + the highest level among the nodes it uses. Draw the highest level on top, so what depends on others sits above its foundations.
4. Order nodes within each level by the barycenter of their neighbors, with 4 alternating sweeps to reduce crossings.
5. If there are more than 60 nodes, the 59 with the most edges stay and the rest are grouped into one "other" node. The focus's children are already folders or files directly inside it, so there is no subfolder left to group by.

**Rationale**: A deterministic layout that is easy to test, needs no dependency, and fits ≤ 60 nodes. ELK (`elkjs`) produces better Sugiyama layouts, but weighs more than 1 MB. It stays an option if measurements demand it.

## R13. Coordinated views

**Decision**: The dashboard state is `{ feature filter, provenance filter, focus folder, selection }`. Pure functions in the core derive each view from the graph and this state:
- `specTree` (with coverage);
- `codeTree` (lines and link state);
- `taskStrip`;
- `dependencyView`;
- `related(selection)`, which returns the ids to highlight in every view.

The web app only renders them and updates the state.

**Rationale**: Constitution III: any client, such as a future XR client, can rebuild the same views from the graph. Pure functions also make SC-006 (≤ 200 ms) testable without a browser.

## R14. Constitution and Constitution Check

**Decision**:
- **Principles.** Read them from `.specify/memory/constitution.md` headings `### <numeral>. <Name>` under "Core Principles" (any `##` section whose title contains "Principles").
- **Compliance rows.** In each `plan.md`, find the first markdown table after a heading that contains "Constitution Check". The principle is the first column; the status is the column whose header contains "Status" (Spectra's own plans put it last).
- **Matching a row to a principle.** Compare the row's name and the principle names as sets of words: lowercase, numeral and markup removed, words of three or more letters, stopwords dropped. A row matches the principle with the highest overlap coefficient, |A∩B| / min(|A|,|B|), if it is ≥ 0.5. The numeral breaks ties.
- **Unmatched rows.** If such a row starts with a roman numeral, it is a stale principle reference. Otherwise (e.g. `Tech: SQLite only`, `Exclusion: No auth`) it is a non-principle constraint, kept out of the axis.
- **Status.** Normalized from the cell text: `fail` → fail, `deviation` → deviation, `deferred` → deferred, `simplified` → simplified, `pass` together with `note` → pass-with-note, `pass` or ✅ → pass, anything else → other.

**Rationale**: Spec Kit's plan template asks every feature to run a Constitution Check, so the links are already written down; they only need reading. Name matching is needed because constitutions are amended. relego's early plans cite "II. CLI-First, No GUI" and "VI. Simplicity Over Premature Generalization", and its current constitution has five principles with "V. Simplicity Over Premature Generalization". The overlap coefficient matches "VI. Simplicity / YAGNI" to it (1 of 2 words), and leaves "CLI-First, No GUI" as stale.

**Alternatives considered**: Matching by numeral, which is wrong after amendments. Inferring links from spec text, which is weaker than what the plans state; it is a later option for features without a check.
