# Change in Spec-Driven Development: Intent, Specification and Code Deltas

*A proposed extension of Spec-Driven Development (SDD) for maintenance, in both directions. Draft, 2026-12-03, with its materialization in Spectra (features 017 and 018).*

## 1. The problem

SDD workflows such as GitHub Spec Kit describe one forward pass. The user states an intent; an agent writes a constitution, a specification, a plan and tasks from it; then it writes the code. Each step has a command and a template, and the user's contribution at each step is explicit: it is the argument of the command (`/speckit.specify "…"`) and the answers to its questions (`/speckit.clarify`).

Software then lives on. Bugs are found, functionality is added, decisions are revised. Three things happen that the forward pass does not describe:

1. **Later features change earlier ones without saying so.** In Spec Kit every change is a new feature folder. When feature 015 removes something feature 001 specified, nothing in either folder records it, and 001 still reads as before. In Spectra's own repository, requirement 001/FR-005 was changed by three later features, and its text was never updated.
2. **Code is changed directly.** Generated code is ordinary code, and decades of tools support maintaining it: debuggers, refactorings, linters and code review. A fix made with them does not pass through the specification, so each one widens the distance between what is specified and what runs.
3. **The user's intent is not kept as an artifact.** Spec Kit keeps the argument of `/speckit.specify` as one `**Input**` line and the clarification answers inside the generated spec. Everything else the user said is lost. When an agent is driven by conversation rather than by commands, none of it is kept. Without the source, a reviewer cannot tell a requirement the user asked for from one the agent elaborated.

This document proposes a model where a **change** is a first-class element of SDD. A change is a set of deltas on three layers: intent, specification and code. Traceability links connect the layers, so a delta on any layer can be propagated to the others. It can go forward (intent → specification → code, as an impact estimate) or backward (code → specification → intent, as a proposal to review).

## 2. The model

### 2.1 Layers

A project at a commit is a state

  Σ = (I, K, F, S, T, C, R)

where:

| Symbol | Layer | Elements | Who writes it |
|---|---|---|---|
| I | Intent | entries: what the user contributed at one step | the user (or a faithful summary of their words) |
| K | Constitution | principles | generated from intent |
| F | Features | units of specification, each with a status | generated |
| S | Specification | stories, acceptance scenarios, requirements, success criteria | generated |
| T | Tasks | work items, each optionally naming files and a story | generated |
| C | Code | source files (tests are a subset C_test ⊆ C) | generated, then maintained |
| R | Relations | typed trace links between elements | declared or computed |

The split between I and everything else is the point of the model. **I is authored; K, S, T and C are generated.** They may be edited later, but they are derived from I.

### 2.2 Trace relations

Every link r ∈ R has a kind, two ends, a **provenance** π(r) ∈ {explicit, derived, inferred} and, if inferred, a confidence in [0, 1]:

| Relation | Between | Provenance | Source |
|---|---|---|---|
| motivates μ | I → K ∪ F ∪ S ∪ T | explicit | the intent record names what each entry motivated |
| refines ρ | S → S | explicit or inferred | a requirement refines a story |
| implements | T → S | explicit | the story tag of a task |
| touches | T → C | explicit | the file paths a task names |
| traces | S → C | inferred | shared distinctive names (words, routes) |
| imports δ | C → C | derived | the code's own imports |
| complies κ | F → K | explicit | the Constitution Check of each plan |
| amends α | F → S ∪ F | explicit | the Amendments section of a later feature |

Provenances are ordered: explicit > derived > inferred. A **chain** from an element x to a file c is a path through these relations. The strength of a chain is the provenance of its weakest link, so certain impact can be told apart from suspected impact. Files(x) denotes the files reached by chains from x under the provenance filter in use.

### 2.3 Deltas and changes

For each layer X ∈ {I, K, S, T, C}, a delta between two states is

  Δ_X = (X⁺, X⁻, X~)  (added, removed, modified elements).

On the specification, a delta is declared as **amendments**: pairs (op, target, reason) with op ∈ {modifies, removes, withdraws}. *Adds* need no declaration, because the new feature's own elements are the additions.

A **change** is

  χ = (ΔI, ΔS, ΔT, ΔC, status)

with a status in a lifecycle: *proposed → specified → implemented → verified*, or *withdrawn*. A change may start at any layer:

| Origin | Example | Direction |
|---|---|---|
| ΔI | the user asks for new functionality or changes their mind | forward |
| ΔS | an analyst corrects a requirement | forward, and backward to I |
| ΔC | a developer fixes a bug in the code | backward, then forward |

### 2.4 Consistency

A state is **consistent** with respect to a change when every delta on one layer is accounted for on the layers it relates to. Four properties make this precise. Each one is checkable on a repository.

- **(P1) Grounded specification.** Every element in ΔS is motivated by an entry in I or in ΔI, or is marked as an elaboration. The share of S motivated by I is a property of the specification worth reporting: it tells a reviewer how much was asked for and how much was added.
- **(P2) Declared amendment.** If a change modifies or removes an element of an earlier feature, it declares it: α covers every element of an earlier feature that the change touches.
- **(P3) Anticipated code.** The code that changed is the code the change was estimated to reach: AIS ⊆ EIS (Section 3). Files outside the estimate are code changed outside what the specification said.
- **(P4) Live text.** An element amended by later changes either has its text updated, or is read together with its amendments. Elements with amendments and unchanged text are drift.

Spec Kit already enforces a version of these for one layer: a constitution amendment carries a semantic version and a *Sync Impact Report* listing the principles changed and the templates to update. The model extends that discipline to intent, specification and code.

## 3. Forward: the impact of a change

Following Bohner and Arnold's change impact analysis, a change has three sets.

- **Starting impact set.** SIS(χ) = targets(α_χ) ∪ own(χ): the elements the change amends, plus its own.
- **Estimated impact set.** EIS(χ) is what the trace relations reach from SIS:
  - Tasks(SIS): tasks implementing or naming the files of the starting elements;
  - Files(SIS): code files reached by chains, each with its strongest provenance;
  - Dep(SIS) = ⋃ₖ δ⁻ᵏ(Files(SIS)): files that import those files, transitively, with their depth k;
  - Tests(SIS) = (Files ∪ Dep) ∩ C_test;
  - Regress(SIS) = { s ∈ S \ SIS : Files(s) ∩ Files(SIS) ≠ ∅ }: other elements sharing the same code, which may regress.
- **Intent behind it.** μ⁻¹(SIS) ∪ μ⁻¹(features(SIS)): the user's entries that motivated what is being changed. A change that contradicts one of them is a question for the user, not only for the specification.
- **Actual impact set.** AIS(χ) = the code files that changed in the commits that realized χ.

The estimate is checked against reality, restricted to code files:

  precision = |EIS_C ∩ AIS| / |EIS_C|,  recall = |EIS_C ∩ AIS| / |AIS|.

The three lists behind them are the useful output:
- *anticipated and changed*;
- *anticipated but unchanged*: the estimate was wide, or work is missing;
- *changed but not anticipated*: code changed outside the specification, which is where an agent, or a person, went beyond what was specified.

## 4. Backward: from code to specification to intent

Given the code changes between two commits, ΔC = diff(b, h), the trace relations are walked backwards:

- **Reached** = { s ∈ S : some chain from s reaches a file in ΔC }. These elements may need a *modifies*. Each keeps its strongest provenance.
- **Unspecified** = ΔC \ ⋃ₛ Files(s). This is code nothing specifies: a candidate for a new element (an *add*).
- **Removed** = removed or renamed files still named by tasks. Those tasks are candidates for a *removes*.
- **Spec moved** = features whose specification files changed in the same range. These are the change itself, not amended by it.
- **Intent behind** = μ⁻¹(Reached), plus whether any intent record changed in the range.

The result is a **proposal**, not an update. It is a draft Amendments section that the developer reviews and commits as part of a feature. This differs on purpose from bidirectional transformations in model-driven engineering (lenses and model synchronization), where the backward direction is a function with laws such as GetPut and PutGet. Here the relation between code and specification is many-to-many, partly inferred, and the specification is written in natural language. A backward function would have to invent text. What can be required is weaker:

- **(R1) Soundness of reach.** Every proposed amendment names the file and the chain that put it there, with its provenance.
- **(R2) Round trip.** For a change χ realized by commits b..h, the backward walk from AIS should reach SIS(χ). An element in SIS that the walk does not reach was amended without its code moving, or its trace links are missing.

**Hub files.** A file that many features reach, such as a dashboard every view adds a tab to, would put every one of those features into Reached. Elements reached only through files shared by k or more features (k = 4 in Spectra) are summarized as one note instead of one amendment each.

## 5. Relation to the steps of SDD

| SDD step (Spec Kit) | User contribution (I) | Generated layer | Delta in this model |
|---|---|---|---|
| `/speckit.constitution` | principles the user wants | K | ΔK, already versioned with a Sync Impact Report |
| `/speckit.specify` | the feature description (`**Input**`) | F, S | a new feature: own elements are additions; **Amendments** declare α on earlier ones |
| `/speckit.clarify` | answers to the agent's questions | S | ΔI (Clarify) and the ΔS it causes |
| `/speckit.plan` | technical direction | plan, κ | complies links; a deviation in the Constitution Check is a local exception to K |
| `/speckit.tasks` | — | T | ΔT; tasks name the files that become explicit links |
| `/speckit.analyze` | — | — | today, consistency between artifacts of one feature; with this model, also P1–P4 across features and changes |
| `/speckit.implement` | review of what was built | C | ΔC, and AIS for the estimate |
| *(new)* amend | a change of mind, a bug report | I, S | ΔI (Amend) and declared α |
| *(new)* impact | — | — | EIS and the intent behind it, before implementing |
| *(new)* reconcile | — | — | the backward walk from ΔC to a draft ΔS and the intent to check |
| *(new)* verify change | — | — | precision and recall of EIS against AIS |

Two designs are possible for where the truth lives after a change:

- **Layered features (Spec Kit).** Each change is a new feature folder, and earlier folders stay as they were. The current specification is the earlier text read together with its amendments. This needs nothing new beyond the Amendments section, and it keeps the history of decisions in place.
- **Living specification with change folders (OpenSpec).** A folder holds the current specification. Each change is a folder with a proposal, tasks and deltas (ADDED, MODIFIED, REMOVED), merged into the specification when the change is done. The text is always current, but it requires a new structure and a merge step.

The model applies to both. In the layered design, P4 (live text) is satisfied by reading amendments together with their targets. In the living design, it is satisfied by the merge.

## 6. Materialization in Spectra

Spectra is a browser application that reads a repository and draws its traceability. It is built with SDD in its own repository, which is also one of its test fixtures. The model above is implemented as follows.

**Files.** No new structure: two Markdown conventions in Spec Kit's style.

- `intent.md` next to each `spec.md`, and `.specify/memory/intent.md` for the project. Entries are grouped under the step they belong to (Constitution, Specify, Clarify, Plan, Tasks, Implement, Review, Amend), each with the elements it motivated:

  ```markdown
  ## Clarify

  - **I2** (2026-12-02): Open a repository by URL or by choosing a local folder, with nothing to install. → US1, FR-001, FR-002, FR-003
  ```

  Without `intent.md`, Spectra reads the `**Input**` line and the clarification answers Spec Kit already writes.
- An `## Amendments` section in the `spec.md` of the feature that makes the change:

  ```markdown
  ## Amendments

  - **MODIFIES 001/FR-005**: Features are chosen in the toolbar only; the list below the dashboard is gone.
  - **WITHDRAWS 002**: Analysis with AI at run time is not needed.
  ```

  A feature whose `**Status**:` starts with *Withdrawn* is its own withdrawal.

**Graph contract** (version 2.4.0). Node kind `intent`. Link kinds `motivates` (explicit) and `amends` (explicit, with `change` and `reason`). An optional `status` on each feature. Unknown targets are reported as lines not understood, not dropped.

**Views.**
- The *Intent* tab shows User intent → Specification → Code. It lists each feature's entries by step, what each entry motivated, the code that reaches, and the share of the feature that comes from intent versus elaborated by the agent.
- The *Changes* tab lists the declared changes and shows their estimated impact, with the intent behind it. "Impact of the selection" estimates a change not yet written.
- From a base commit, the *Changes* tab also reads the code changes with one request to GitHub's compare. It walks them back to the specification and the intent, writes the draft Amendments section to copy, and checks a declared change's estimate against the code.

**Workflow rule.** The agent records the user's instructions in `intent.md` before generating from them, and a feature that changes an earlier one declares it in its Amendments section.

**Measurements on Spectra itself** (18 features):

- **Intent.** 58 entries, written from the conversation that built Spectra, motivate 108 of the 243 stories, requirements and criteria (44%). The rest were elaborated by the agent. The share is highest where the user reviewed what was built:
  - 001: 30 of 44, 68%;
  - 015: 6 of 8, 75%;
  - 017: 11 of 17, 65%.

  It is lowest where the user chose a feature from a list of proposals:
  - 008: 2 of 13, 15%;
  - 010 and 012: 2 of 10 each, 20%.
- **Declared changes.** Features 005, 006 and 014–018 amend 001, and 018 also amends 017. 002 is withdrawn. 001/FR-005 and 001/FR-026 have three amendments each and unchanged text: drift by property P4.
- **Forward estimate against reality.** Feature 016 as a change, with explicit and derived links, has precision 1.00 and recall 0.62 (16 of 26 changed code files anticipated). The unanticipated files were:
  - the dashboard and two summaries that no task named;
  - a fix to an unrelated view that landed in the same range;
  - test fixtures.
- **Hub files.** In the backward walk for the same range, summarizing elements reached only through files shared by 4 or more features brought the draft from 15 amendments to 4 and one note.

## 7. Limitations and open questions

- **Intent is a summary.** Whoever records it chooses what is essential. Spectra's own intent was summarized by the agent after the fact. Recording it at the time, with the user's approval, is the intended practice.
- **Inferred links make estimates fuzzy.** With inferred links included, the precision of 016's estimate drops from 1.00 to 0.89. The model keeps provenance on every item, so the reviewer can choose the confidence they need.
- **Plans are only partly modeled.** Technical decisions in `plan.md` beyond the Constitution Check, such as the stack, structure and contracts, are not yet elements. Changes to them are invisible to the model.
- **Backlog projects.** In projects whose specification is a backlog of issues with ADRs, declared changes have natural carriers: maintenance issues, and ADRs marked *Superseded by*. They are not read yet.
- **Questions for evaluation:**
  - Does an agent implementing a change stay within the estimated impact?
  - Does showing the intent behind an element change how reviewers judge a direct code fix?
  - How does the share of agent-elaborated specification relate to later amendments and drift?

## References

- Arnold, R. S., and Bohner, S. A. Impact analysis: towards a framework for comparison. *Proc. Conference on Software Maintenance*, 1993.
- Bohner, S. A., and Arnold, R. S. *Software Change Impact Analysis*. IEEE Computer Society Press, 1996.
- Gotel, O., and Finkelstein, A. An analysis of the requirements traceability problem. *Proc. IEEE International Conference on Requirements Engineering*, 1994. (Pre- and post-requirements-specification traceability; intent is the pre-RS side.)
- Ramesh, B., and Jarke, M. Toward reference models for requirements traceability. *IEEE Transactions on Software Engineering* 27(1), 2001.
- Foster, J. N., Greenwald, M. B., Moore, J. T., Pierce, B. C., and Schmitt, A. Combinators for bidirectional tree transformations: a linguistic approach to the view-update problem. *ACM TOPLAS* 29(3), 2007.
- Czarnecki, K., Foster, J. N., Hu, Z., Lämmel, R., Schürr, A., and Terwilliger, J. F. Bidirectional transformations: a cross-discipline perspective. *Proc. ICMT*, 2009.
- Lehman, M. M. Programs, life cycles, and laws of software evolution. *Proceedings of the IEEE* 68(9), 1980.
- Nygard, M. Documenting architecture decisions. 2011.
- GitHub Spec Kit: https://github.com/github/spec-kit
- OpenSpec: https://github.com/Fission-AI/OpenSpec
