# Change in Spec-Driven Development: Intent, Specification and Code Deltas

*A proposed extension of Spec-Driven Development (SDD) for maintenance, in both directions. Draft, 2026-12-03, with its materialization in Spectra (features 017 and 018).*

## 1. The problem

SDD workflows such as GitHub Spec Kit describe one forward pass. The user states an intent; an agent writes a constitution, a specification, a plan and tasks from it; then it writes the code. Each step has a command and a template, and the user's contribution at each step is explicit: it is the argument of the command (`/speckit.specify "…"`) and the answers to its questions (`/speckit.clarify`).

Software then lives on. Bugs are found, functionality is added, decisions are revised. Three things happen that the forward pass does not describe:

1. **Later features change earlier ones without saying so.** In Spec Kit every change is a new feature folder. When feature 015 removes something feature 001 specified, nothing in either folder records it, and 001 still reads as before. In Spectra's own repository, requirement 001/FR-005 was changed by two later features, and its text was never updated.
2. **Code is changed directly.** Generated code is ordinary code, and decades of tools support maintaining it: debuggers, refactorings, linters and code review. A fix made with them does not pass through the specification, so each one widens the distance between what is specified and what runs.
3. **The user's intent is not kept as an artifact.** Spec Kit keeps the argument of `/speckit.specify` as one `**Input**` line and the clarification answers inside the generated spec. Everything else the user said is lost. When an agent is driven by conversation rather than by commands, none of it is kept. Without the source, a reviewer cannot tell a requirement the user asked for from one the agent elaborated.

This document proposes a model where a **change** is a first-class element of SDD. A change is a set of deltas on three layers: intent, specification and code. Traceability links connect the layers, so a delta on any layer can be propagated to the others. It can go forward (intent → specification → code, as an impact estimate) or backward (code → specification → intent, as a proposal to review).

## 2. Foundations

The model reuses four lines of work. Each one contributes one part of the formalization.

### 2.1 Features as sets of first-class changes (2008)

Ebraert, Merino and D'Hondt proposed to specify a feature not by the building blocks that implement it, but by the **transition** that adds it to a system: a set of first-class change objects [Ebraert et al. 2008]. Their model, implemented in the ChEOPS tool, has these parts:

- **Change objects.** An atomic change has a command (*add*, *remove* or *modify*) on a subject, a building block of a FAMIX model of the code: class, method, attribute, statement, invocation or access. A composite change is made of other changes.
- **Attributes.** Each change records its time, its user, whether it is applied, and an **intent**. It can be applied and undone.
- **Dependencies.** Each change records the changes it depends on. *Syntactic* dependencies come from the metamodel: adding an access to `buf` depends on adding the method and the attribute. *Semantic* dependencies come from domain knowledge, recorded by grouping changes into features.
- **Composition.** A composition of features is valid if the union of their change sets contains every change any of its members depends on. A *monolithic* feature applies as a whole. A *flexible* feature may be applied in part, by leaving out the changes whose dependencies are missing.
- **Capture.** Changes are captured as they are made, by instrumenting the IDE, rather than by comparing versions. This also allows a bottom-up practice: develop first, then group the changes into features.

The 2008 model already put an *intent* on every change, as a string. Here intent becomes its own layer, with entries, steps and links. The same model also anticipated *remove* as a feature operation, which later work on deltas made standard.

Later work generalized first-class changes beyond features: as a basis for evolution research [Robbes and Lanza 2007], for scoping execution [Denker et al. 2007], and for test selection [Soetens and Demeyer 2012]. Soetens, Robbes and Demeyer [2017] map the field.

### 2.2 Feature algebras and delta-oriented programming

Feature-oriented programming formalized features as functions on programs. In AHEAD, a feature is a refinement applied to a base, and a product is an expression of features [Batory et al. 2004]. Apel et al. [2010] gave a **feature algebra** with two operators: introduction of new structure (⊕) and modification of existing structure (⊙).

**Delta-oriented programming** [Schaefer et al. 2010] made the 2008 critique concrete. A product line is a core plus *delta modules*. Each delta adds, modifies or *removes* code, and carries an application condition over features. **Abstract delta modeling** [Clarke et al. 2015] made it algebraic:

- deltas form a monoid that acts on products (apply, compose, identity);
- a *delta model* is a set of deltas with a partial order of application;
- two unordered deltas *conflict* if their order matters, and a *conflict-resolving* delta can settle it;
- a delta model is *unambiguous* if every order of application consistent with the partial order gives the same product.

This is the algebra a specification needs once features amend each other (Section 3.4).

### 2.3 Bidirectional transformations on deltas

Bidirectional transformations keep two models consistent: a change to one is *propagated* to the other. Lenses define this on whole states. **Delta lenses** [Diskin et al. 2011] and **edit lenses** [Hofmann et al. 2012] define it on the changes themselves:
- models form a space whose arrows are deltas;
- propagation maps a delta on one model to a delta on the other.

Their main argument applies directly here: aligning two states hides the alignment inside the propagation, while deltas make it explicit. **Multiary delta lenses** [Diskin et al. 2018] keep *n* models consistent. They allow propagation to *amend* the update that started it, when consistency can only be restored that way. Intent, specification and code are three such models.

### 2.4 Lifting and maintaining traces

Three results address the backward direction:

- **Semantic lifting.** A low-level difference between models can be lifted to the edit operations a person would recognize, by rules [Kehrer et al. 2011].
- **Semantic history slicing.** Given tests that define a piece of functionality, it finds the subset of a history's commits that implements it [Li et al. 2015; 2018].
- **Traceability maintenance.** It recognizes development activities in a stream of change events and updates the affected trace links by rules [Mäder and Gotel 2012].

Over all of this, the traceability literature distinguishes pre- and post-requirements-specification traceability [Gotel and Finkelstein 1994]. The intent layer is the pre-RS side.

## 3. The model

### 3.1 Layers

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
| C | Code | source files, or finer building blocks (tests are a subset C_test ⊆ C) | generated, then maintained |
| R | Relations | typed trace links between elements | declared or computed |

The split between I and everything else is the point of the model. **I is authored; K, S, T and C are generated.** They may be edited later, but they are derived from I.

### 3.2 Trace relations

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

### 3.3 Changes as first-class objects, on every layer

Following Section 2.1, an **atomic change** is

  c = (op, subject, layer, before, after, author, time, intent, deps)

where:
- op ∈ {add, modify, remove};
- the subject is an element of one layer: an intent entry, a principle, a story, a requirement, a task, a file or a finer building block;
- *before* and *after* are its contents;
- *intent* ⊆ I names the entries that motivated it;
- deps ⊆ changes are the changes it depends on.

A **composite change** groups changes. A commit, a feature and a maintenance change are all composites.

Dependencies come in three kinds:
- **syntactic**, within one layer and given by its metamodel: modifying 001/FR-005 depends on the change that added it, and a statement depends on its method;
- **trace**, across layers and induced by R: a code change depends on the specification change whose chain reaches the file;
- **semantic**, from domain knowledge.

Trace dependencies are what SDD adds to the 2008 model: they link a change to code with the change to the specification that called for it, and with the intent behind that.

For each layer X, the delta of a composite change χ is its changes on X:

  Δ_X(χ) = (X⁺, X⁻, X~)  (added, removed, modified)

A **maintenance change** is a composite

  χ = (ΔI, ΔS, ΔT, ΔC, status)

with a status in a lifecycle: *proposed → specified → implemented → verified*, or *withdrawn*. It may start at any layer:

| Origin | Example | Direction |
|---|---|---|
| ΔI | the user asks for new functionality or changes their mind | forward |
| ΔS | an analyst corrects a requirement | forward, and backward to I |
| ΔC | a developer fixes a bug in the code | backward, then forward |

A composition of changes is **valid** if it is closed under dependencies: if c is in it, so is every change in deps(c). This is the 2008 rule, now across layers. For example, a code change whose specification change was withdrawn makes the composition invalid.

### 3.4 Features as delta modules over the specification

A Spec Kit feature F_k is a delta module in the sense of Section 2.2. It contributes:

- δ_k^S, a delta on the specification. Its own stories, requirements and criteria are *adds*, and its Amendments are *modify*, *remove* and *withdraw*;
- δ_k^T and δ_k^C, deltas on tasks and code, realized by its commits.

The features form a **delta model** (D, ≺). Feature numbers give an order, and an amendment adds a dependency: if F_j amends F_i, then i ≺ j. The **current specification** is the result of applying the deltas in an order consistent with ≺:

  S_now = δ_n^S ∘ … ∘ δ_2^S ∘ δ_1^S (∅)

This gives three precise notions that Spec Kit leaves implicit:

- **The current text of an element** is its text in S_now, not its text in its own folder. In Spectra, 001/FR-005 as written in 001 is not its current text: 015 and 016 have each amended it.
- **Conflict.** Two features that amend the same element and are not ordered conflict. This happens with parallel branches, or when two changes are specified at once. The delta model is ambiguous until a conflict-resolving change orders or merges them.
- **Flexible features.** A feature can be withdrawn in part. Its changes are kept only if their dependencies survive, as with ChEOPS's flexible features.

### 3.5 Consistency

A state is **consistent** with respect to a change when every delta on one layer is accounted for on the layers it relates to. Four properties make this precise. Each one is checkable on a repository.

- **(P1) Grounded specification.** Every element in ΔS is motivated by an entry in I or in ΔI, or is marked as an elaboration. The share of S motivated by I is worth reporting: it tells a reviewer how much was asked for and how much was added.
- **(P2) Declared amendment.** If a change modifies or removes an element of an earlier feature, it declares it: α covers every element of an earlier feature that the change touches.
- **(P3) Anticipated code.** The code that changed is the code the change was estimated to reach: AIS ⊆ EIS (Section 4). Files outside the estimate are code changed outside what the specification said.
- **(P4) Live text.** The text of each element in its folder equals its text in S_now, or is read together with its amendments. Elements with amendments and unchanged text are drift.

The intent layer also gives a **classification of changes by what they preserve**. It is in the spirit of safe evolution of product lines, where a change is safe if it preserves the behavior of every existing product [Borba et al. 2012]:

- **conservative**: ΔS only adds; no existing element changes;
- **elaborative**: α touches only elements no intent motivates. The agent's elaboration changes, the user's intent does not;
- **intentional**: α touches elements that intent motivates. Such a change needs a ΔI: a recorded change of the user's mind. Without one, it violates P1.

Spec Kit already enforces a version of this discipline for one layer: a constitution amendment carries a semantic version and a *Sync Impact Report* listing the principles changed and the templates to update. The model extends it to intent, specification and code.

## 4. Forward: the impact of a change

Following Bohner and Arnold's change impact analysis, a change has three sets.

- **Starting impact set.** SIS(χ) = targets(α_χ) ∪ own(χ): the elements the change amends, plus its own.
- **Estimated impact set.** EIS(χ) is what the trace relations reach from SIS:
  - Tasks(SIS): tasks implementing or naming the files of the starting elements;
  - Files(SIS): code files reached by chains, each with its strongest provenance;
  - Dep(SIS) = ⋃ₖ δ⁻ᵏ(Files(SIS)): files that import those files, transitively, with their depth k;
  - Tests(SIS) = (Files ∪ Dep) ∩ C_test;
  - Regress(SIS) = { s ∈ S \ SIS : Files(s) ∩ Files(SIS) ≠ ∅ }: other elements sharing the same code, which may regress.
- **Intent behind it.** μ⁻¹(SIS) ∪ μ⁻¹(features(SIS)): the user's entries that motivated what is being changed. They decide whether the change is elaborative or intentional (Section 3.5).
- **Actual impact set.** AIS(χ) = the code files that changed in the commits that realized χ.

The estimate is checked against reality, restricted to code files:

  precision = |EIS_C ∩ AIS| / |EIS_C|,  recall = |EIS_C ∩ AIS| / |AIS|.

The three lists behind them are the useful output:
- *anticipated and changed*;
- *anticipated but unchanged*: the estimate was wide, or work is missing;
- *changed but not anticipated*: code changed outside the specification, which is where an agent, or a person, went beyond what was specified.

When the commits of a range mix several changes, as they did in Spectra's measurement below, AIS is too wide. Untangling the range, for example by semantic history slicing with the change's tests [Li et al. 2018], would give each change its own actual set.

## 5. Backward: from code to specification to intent

Given the code changes between two commits, ΔC = diff(b, h), the trace relations are walked backwards:

- **Reached** = { s ∈ S : some chain from s reaches a file in ΔC }. These elements may need a *modifies*. Each keeps its strongest provenance.
- **Unspecified** = ΔC \ ⋃ₛ Files(s). This is code nothing specifies: a candidate for a new element (an *add*).
- **Removed** = removed or renamed files still named by tasks. Those tasks are candidates for a *removes*.
- **Spec moved** = features whose specification files changed in the same range. These are the change itself, not amended by it.
- **Intent behind** = μ⁻¹(Reached), plus whether any intent record changed in the range.

This is a **semantic lifting** across layers (Section 2.4). A file-level difference is lifted to the specification-level edit operations it suggests, and then to the intent they rest on. In delta-lens terms (Section 2.3), it is propagation from the code space to the specification space. It differs from a lens in one way: the result is a *set of candidate deltas* ranked by provenance, not one delta. The specification is natural language, and a propagation that chose one delta would have to invent text. A person chooses among the candidates. After that choice, the laws of delta lenses apply as consistency checks:

- **(L1) Identity.** An empty code delta proposes nothing.
- **(L2) Soundness of reach.** Every proposed amendment names the file and the chain that put it there, with its provenance.
- **(L3) Round trip.** For a change χ realized by commits b..h, the backward walk from AIS should reach SIS(χ). An element in SIS that the walk does not reach was amended without its code moving, or its trace links are missing.
- **(L4) Amendment.** When the intent behind a reached element contradicts the code change, consistency may be restored by revising the code change rather than the specification. This is the *amendment* of multiary delta lenses.

**Hub files.** A file that many features reach, such as a dashboard every view adds a tab to, would put every one of those features into Reached. Elements reached only through files shared by k or more features (k = 4 in Spectra) are summarized as one note instead of one amendment each.

## 6. Capturing changes: states or operations

There are two ways to obtain ΔC, and they correspond to the two families of change tools:

- **State-based.** Compare two versions, as `git diff` and GitHub's compare do. This works on any repository after the fact. But it loses the order of operations and their grouping, and it cannot tell which change caused which edit.
- **Operation-based.** Record each change as it is made, as a first-class object, as ChEOPS, SpyWare [Robbes and Lanza 2007] and ChEOPSJ did by instrumenting the IDE. This keeps order, grouping and dependencies, and it can record the intent of each change at the moment it is made.

With coding agents, the operation-based option becomes cheap. The agent's harness already sees every edit as a tool call, and hooks can record each one together with the user's instruction that caused it. This is the 2008 instrumentation of the IDE applied to the agent. The result is first-class change objects whose `intent` is an entry of I. The links ΔI → ΔC then become explicit, and the forward estimate can be checked edit by edit rather than file by file. Trace links can also be maintained from the same events, by rules [Mäder and Gotel 2012].

## 7. Relation to the steps of SDD

| SDD step (Spec Kit) | User contribution (I) | Generated layer | Delta in this model |
|---|---|---|---|
| `/speckit.constitution` | principles the user wants | K | ΔK, already versioned with a Sync Impact Report |
| `/speckit.specify` | the feature description (`**Input**`) | F, S | a delta module δ_k^S: own elements are adds; **Amendments** declare α on earlier ones |
| `/speckit.clarify` | answers to the agent's questions | S | ΔI (Clarify) and the ΔS it causes |
| `/speckit.plan` | technical direction | plan, κ | complies links; a deviation in the Constitution Check is a local exception to K |
| `/speckit.tasks` | — | T | ΔT; tasks name the files that become explicit links |
| `/speckit.analyze` | — | — | today, consistency between artifacts of one feature; with this model, also P1–P4, conflicts and validity across features |
| `/speckit.implement` | review of what was built | C | ΔC, recorded as operations if the harness is instrumented; AIS for the estimate |
| *(new)* amend | a change of mind, a bug report | I, S | ΔI (Amend) and declared α |
| *(new)* impact | — | — | EIS and the intent behind it, before implementing |
| *(new)* reconcile | — | — | the backward lifting from ΔC to candidate ΔS and the intent to check |
| *(new)* verify change | — | — | precision and recall of EIS against AIS; classification of the change |

Two designs are possible for where the truth lives after a change:

- **Layered features (Spec Kit).** Each change is a new feature folder, and earlier folders stay as they were. The current specification is the fold S_now of Section 3.4. This needs nothing new beyond the Amendments section, and it keeps the history of decisions in place.
- **Living specification with change folders (OpenSpec).** A folder holds the current specification. Each change is a folder with a proposal, tasks and deltas (ADDED, MODIFIED, REMOVED), merged into the specification when the change is done. The merge computes S_now eagerly, so the text is always current, at the cost of a new structure and a merge step.

Both are delta models. They differ only in when the fold is computed: lazily, when reading, or eagerly, when merging.

## 8. Materialization in Spectra

Spectra is a browser application that reads a repository and draws its traceability. It is built with SDD in its own repository, which is also one of its test fixtures. The model is implemented as follows.

**Files.** No new structure: two Markdown conventions in Spec Kit's style.

- `intent.md` next to each `spec.md`, and `.specify/memory/intent.md` for the project. Entries are grouped under the step they belong to (Constitution, Specify, Clarify, Plan, Tasks, Implement, Review, Amend), each with the elements it motivated:

  ```markdown
  ## Clarify

  - **I2** (2026-12-02): Open a repository by URL or by choosing a local folder, with nothing to install. → US1, FR-001, FR-002, FR-003
  ```

  Without `intent.md`, Spectra reads the `**Input**` line and the clarification answers Spec Kit already writes.
- An `## Amendments` section in the `spec.md` of the feature that makes the change, which declares the modify and remove part of its delta module:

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
- From a base commit, the *Changes* tab also reads the code changes with one request to GitHub's compare (state-based capture). It lifts them back to the specification and the intent, writes the draft Amendments section to copy, and checks a declared change's estimate against the code.

**Workflow rule.** The agent records the user's instructions in `intent.md` before generating from them, and a feature that changes an earlier one declares it in its Amendments section.

**Measurements on Spectra itself** (18 features):

- **Intent.** 58 entries, written from the conversation that built Spectra, motivate 108 of the 243 stories, requirements and criteria (44%). The rest were elaborated by the agent. The share is highest where the user reviewed what was built:
  - 001: 30 of 44, 68%;
  - 015: 6 of 8, 75%;
  - 017: 11 of 17, 65%.

  It is lowest where the user chose a feature from a list of proposals:
  - 008: 2 of 13, 15%;
  - 010 and 012: 2 of 10 each, 20%.
- **Declared changes.** Features 005, 006 and 014–018 amend 001, and 018 also amends 017. 002 is withdrawn. 001/FR-005 and 001/FR-026 have two amendments each (by 015 and 016), and 001/FR-006 two (by 017 and 018), all with unchanged text: drift by property P4.
- **Forward estimate against reality.** Feature 016 as a change, with explicit and derived links, has precision 1.00 and recall 0.62 (16 of 26 changed code files anticipated). The unanticipated files were:
  - the dashboard and two summaries that no task named;
  - a fix to an unrelated view that landed in the same range;
  - test fixtures.

  The fix in the same range is the tangling Section 4 describes.
- **Hub files.** In the backward lifting for the same range, summarizing elements reached only through files shared by 4 or more features brought the draft from 15 amendments to 4 and one note.

**Not yet implemented.**
- The fold S_now and the P4 check against it.
- Conflict detection between unordered amendments.
- Classifying each change as conservative, elaborative or intentional.
- Operation-based capture through the agent's hooks.

## 9. Limitations and open questions

- **Intent is a summary.** Whoever records it chooses what is essential. Spectra's own intent was summarized by the agent after the fact. Recording it at the time, with the user's approval, is the intended practice, and operation-based capture (Section 6) would do it per edit.
- **Granularity.** Spectra traces files. The 2008 model traced statements and accesses, and finer subjects would sharpen both the estimate and the lifting. Feature location work is the source for doing it without annotations.
- **Inferred links make estimates fuzzy.** With inferred links included, the precision of 016's estimate drops from 1.00 to 0.89. Every item keeps its provenance, so the reviewer can choose the confidence they need.
- **Plans are only partly modeled.** Technical decisions in `plan.md` beyond the Constitution Check, such as the stack, structure and contracts, are not yet elements. Changes to them are invisible to the model.
- **Backlog projects.** In projects whose specification is a backlog of issues with ADRs, declared changes have natural carriers: maintenance issues, and ADRs marked *Superseded by*. They are not read yet.
- **Questions for evaluation:**
  - Does an agent implementing a change stay within the estimated impact?
  - Are intentional changes, those touching what the user asked for, more often left undeclared than elaborative ones?
  - Does showing the intent behind an element change how reviewers judge a direct code fix?
  - How does the share of agent-elaborated specification relate to later amendments and drift?

## References

**First-class changes**
- Ebraert, P., Merino, L., and D'Hondt, T. Software variation by means of first-class change objects. *Symposium on Software Variability (SVPP)*, Vrije Universiteit Brussel, 2008.
- Ebraert, P., Depoortere, B., and D'Hondt, T. A meta-model for expressing first-class changes. *Third International ERCIM Symposium on Software Evolution*, 2007.
- Ebraert, P., Vallejos, J., Costanza, P., Van Paesschen, E., and D'Hondt, T. Change-oriented software engineering. *Proc. International Conference on Dynamic Languages (ICDL)*, 2007.
- Robbes, R., and Lanza, M. A change-based approach to software evolution. *Electronic Notes in Theoretical Computer Science* 166, 2007.
- Denker, M., Gîrba, T., Lienhard, A., Nierstrasz, O., Renggli, L., and Zumkehr, P. Encapsulating and exploiting change with changeboxes. *Proc. ICDL*, 2007.
- Soetens, Q. D., and Demeyer, S. ChEOPSJ: change-based test optimization. *Proc. CSMR*, 2012.
- Soetens, Q. D., Robbes, R., and Demeyer, S. Changes as first-class citizens: a research perspective on modern software tooling. *ACM Computing Surveys* 50(2), 2017.

**Features, deltas and product lines**
- Batory, D., Sarvela, J. N., and Rauschmayer, A. Scaling step-wise refinement. *IEEE Transactions on Software Engineering* 30(6), 2004 (first at ICSE 2003).
- Apel, S., Lengauer, C., Möller, B., and Kästner, C. An algebraic foundation for automatic feature-based program synthesis. *Science of Computer Programming* 75(11), 2010.
- Schaefer, I., Bettini, L., Bono, V., Damiani, F., and Tanzarella, N. Delta-oriented programming of software product lines. *Proc. SPLC*, LNCS 6287, 2010.
- Clarke, D., Helvensteijn, M., and Schaefer, I. Abstract delta modelling. *Mathematical Structures in Computer Science* 25(3), 2015 (first at GPCE 2010).
- Borba, P., Teixeira, L., and Gheyi, R. A theory of software product line refinement. *Theoretical Computer Science* 455, 2012.

**Bidirectional transformations**
- Diskin, Z., Xiong, Y., and Czarnecki, K. From state- to delta-based bidirectional model transformations: the asymmetric case. *Journal of Object Technology* 10, 2011.
- Hofmann, M., Pierce, B. C., and Wagner, D. Edit lenses. *Proc. POPL*, 2012.
- Diskin, Z., König, H., and Lawford, M. Multiple model synchronization with multiary delta lenses. *Proc. FASE*, LNCS 10802, 2018; extended with amendment in *Formal Aspects of Computing* 31(5), 2019.
- Czarnecki, K., Foster, J. N., Hu, Z., Lämmel, R., Schürr, A., and Terwilliger, J. F. Bidirectional transformations: a cross-discipline perspective. *Proc. ICMT*, 2009.

**Differences, histories and traces**
- Kehrer, T., Kelter, U., and Taentzer, G. A rule-based approach to the semantic lifting of model differences in the context of model versioning. *Proc. ASE*, 2011.
- Li, Y., Rubin, J., and Chechik, M. Semantic slicing of software version histories. *Proc. ASE*, 2015; extended with Zhu, C. in *IEEE Transactions on Software Engineering*, 2018.
- Mäder, P., and Gotel, O. Towards automated traceability maintenance. *Journal of Systems and Software* 85(10), 2012.
- Gotel, O., and Finkelstein, A. An analysis of the requirements traceability problem. *Proc. IEEE International Conference on Requirements Engineering*, 1994.
- Ramesh, B., and Jarke, M. Toward reference models for requirements traceability. *IEEE Transactions on Software Engineering* 27(1), 2001.

**Change impact and evolution**
- Arnold, R. S., and Bohner, S. A. Impact analysis: towards a framework for comparison. *Proc. Conference on Software Maintenance*, 1993.
- Bohner, S. A., and Arnold, R. S. *Software Change Impact Analysis*. IEEE Computer Society Press, 1996.
- Lehman, M. M. Programs, life cycles, and laws of software evolution. *Proceedings of the IEEE* 68(9), 1980.
- Nygard, M. Documenting architecture decisions. 2011.

**Spec-Driven Development**
- GitHub Spec Kit: https://github.com/github/spec-kit
- OpenSpec: https://github.com/Fission-AI/OpenSpec
- Spec-Driven Development as prescribed and as practiced. arXiv:2608.25202, 2026.
