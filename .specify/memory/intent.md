# Intent: Spectra

What the user asked for at the level of the project: the vision and the constitution. Each entry summarizes the user's own words, not the agent's proposals; `→` lists what it motivated. Written on 2026-12-03 from the conversation that built Spectra.

## Constitution

- **I1** (2026-12-02): A system that supports building software with Spec-Driven Development, where specifying is today a very textual workflow whose files an AI agent then builds from. Support that part first, then visualize the construction.
- **I2** (2026-12-02): Start from a different focus: visualize an already-written specification, the generated source code and the compiled system, and how they connect: traceability. → P-V
- **I3** (2026-12-02): An initial prototype whose user is the requester, a developer who uses SDD; follow the most popular SDD format (Spec Kit).
- **I4** (2026-12-02): A web application, with an architecture decoupled enough to be carried to other modes later (such as XR). → P-III
- **I5** (2026-12-02): Build Spectra itself following SDD, refining each input together; ask what is missing.
- **I6** (2026-12-02): Write the artifacts by hand from Spec Kit's templates (no CLI), in English, cut into vertical slices, with TDD everywhere. → P-IV
- **I7** (2026-12-02): Spectra is one of its own fixtures; commits name their task and go straight to `main`; a public repository; repositories of hundreds of files. → P-V
- **I8** (2026-12-02): Use relego for testing, but Spectra must apply to any repository that defines specifications; state the requirements a repository must meet. → P-V, P-VI
- **I9** (2026-12-02): Follow the whole workflow once, then iterate in short, agile cycles, one at a time.

## Amend

- **I10** (2026-12-02): Analysis with AI at run time is not needed: remove that dependency so that the whole analysis happens in the browser. → P-II, 002
- **I11** (2026-12-02): The README must explain the purpose, how to install and use Spectra, use cases, and the questions its visualizations answer, with examples.
- **I12** (2026-12-03): Keep the user's instructions apart from the specification generated from them and from the generated code, and relate the three. → 018
