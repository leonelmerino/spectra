# Intent: Traceability Dashboard

What the user asked for in feature 001, by step. Entries summarize the user's own words; `→` lists the elements each motivated. Elements no entry names were elaborated by the agent.

## Specify

- **I1** (2026-12-02): Visualize how the specification connects to the code that was built and to the system's functionality. → US1, US5

## Clarify

- **I2** (2026-12-02): Open a repository by the URL of a public repository or by choosing a local folder from the web page, with no commands: everything self-contained. → US1, FR-001, FR-002, FR-003
- **I3** (2026-12-02): The first view is a matrix of specification × files. → US2, FR-012
- **I4** (2026-12-02): Selecting a file or a requirement shows its content, opened at the exact line. → US3, FR-013, SC-004
- **I5** (2026-12-02): Show the gap that is likely most frequent (perhaps requirements without tasks). → US4, FR-014, SC-005
- **I6** (2026-12-02): Try to link by names where tasks name no files. → FR-009, SC-003
- **I7** (2026-12-02): Test against relego, but stay applicable to any repository; state the requirements a repository must meet. → FR-017
- **I8** (2026-12-02): Lower the inferred-link goal to what was measured, and explain simply what a false link means and what the matrix shows. → SC-003

## Review

- **I9** (2026-12-02): Few columns in the matrix; instead, a treemap to navigate the hierarchy, and coordinated views giving an overview of the specification (spec, plan, tasks, research and generated code). → US5, FR-018, FR-019, FR-020
- **I10** (2026-12-02): Choose the dashboard (option B), and add a graph of the system's files and their dependencies, laid out by levels, to navigate the treemap top-down down to technical details. → US6, FR-021, FR-022, SC-008
- **I11** (2026-12-02): The treemap sizes by lines of code and colors by link state; the dependency graph is by levels; the whole repository is shown, filtered by feature. → FR-005, FR-019, FR-022
- **I12** (2026-12-02): Show the constitution and its relation to the features' specifications with edges, as a vertical axis left of the specification, inspired by parallel coordinates; find principles without features and features with more weight. → US7, FR-024, FR-025, FR-026
- **I13** (2026-12-02): Requirements are not visible; the hierarchy is unclear (code should come last); the bar on stories cannot be read. → FR-020, FR-027
- **I14** (2026-12-02): Connect tasks with their user stories; selecting a task highlights the code that implements it and shows a card explaining what it represents. → FR-028
