# Intent: User Intent as Its Own Layer

What the user asked for in feature 018, by step.

## Specify

- **I1** (2026-12-03): The Spec Kit-style files were generated from the user's prompts, which are not kept apart. Isolate the user's instructions, summarized to their essentials, step by step as Spec Kit asks for them (constitution, specify, clarify, plan, tasks), apart from the generated specification and the generated code. → US1, FR-001, FR-002, FR-004, FR-007
- **I2** (2026-12-03): Relate what the user defines, what the SDD workflow generates and the generated code, so that deltas and bidirectional change can be followed across them. → US2, FR-005, FR-006
- **I3** (2026-12-03): Write a document that formalizes deltas and change management as an extension of Spec-Driven Development: the changes, their relation to SDD's concepts, and how Spectra materializes them in its workflow.

## Review

- **I4** (2026-12-03): Ground the formalization in the 2008 model of features as sets of first-class change objects (Ebraert, Merino and D'Hondt, ChEOPS) and its reference models for capturing changes, and in what feature-oriented programming and related fields have contributed since.
- **I5** (2026-12-03): Generation is not deterministic, so the relation between layers is not a bijection: define when two generated codes, or two specifications generated from code, are equivalent, and how to validate the correctness of an intent, a specification and code at each step.
- **I6** (2026-12-03): Testing an intent should be reflective: the system shows the user contradictions, imprecision and missing information in their own definition, and the user decides.
