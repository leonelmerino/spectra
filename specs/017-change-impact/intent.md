# Intent: Changes and Their Impact, in Both Directions

What the user asked for in feature 017, by step.

## Specify

- **I1** (2026-12-03): Once a system is specified and built, maintenance may modify a specification, a plan or a task. Define an abstraction that encapsulates a maintenance, for bugs or new functionality, to analyze the impact of changes to the specification. → US1, US3, FR-001, FR-002, FR-004, FR-005
- **I2** (2026-12-03): Code generated from the specification is maintained with mature code tools, so one may change it directly. Define a bidirectionality where changes made to the code, or to other artifacts, are reflected back in the specification, perhaps with the same model of change deltas. → US2, FR-007, FR-008, FR-009, FR-010
