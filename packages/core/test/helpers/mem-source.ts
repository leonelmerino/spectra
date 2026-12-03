import type { FileEntry, RepoSource } from '../../src/sources/source.ts';

/** A repository held in memory, for small hand-written cases. */
export class MemSource implements RepoSource {
  readonly kind = 'fs' as const;
  readonly label: string;
  readonly #files: Map<string, string>;

  constructor(files: Record<string, string>, label = 'mem') {
    this.#files = new Map(Object.entries(files));
    this.label = label;
  }

  async list(): Promise<FileEntry[]> {
    return [...this.#files].map(([path, c]) => ({ path, size: c.length })).sort((a, b) => (a.path < b.path ? -1 : 1));
  }

  async read(path: string): Promise<string> {
    const c = this.#files.get(path);
    if (c === undefined) throw new Error(`no ${path}`);
    return c;
  }
}

/**
 * Three features: 001 builds a and b; 002 amends 001/FR-001 and builds c (which imports b);
 * 003 is withdrawn. A test imports a.
 */
export const CHANGE_REPO: Record<string, string> = {
  'specs/001-base/spec.md': `# Feature Specification: Base

**Status**: Complete (2026-12-01)

### User Story 1 - Alpha (Priority: P1)

1. **Given** x, **When** y, **Then** z.

### Functional Requirements

- **FR-001**: The system MUST compute the alpha total.
- **FR-002**: The system MUST store the beta record.
`,
  'specs/001-base/tasks.md': `# Tasks

- [X] T001 [US1] Alpha in src/alpha.ts
- [X] T002 [US1] Beta in src/beta.ts
`,
  'specs/002-change/spec.md': `# Feature Specification: Change

**Status**: Complete (2026-12-02)

### User Story 1 - Gamma (Priority: P1)

1. **Given** x, **When** y, **Then** z.

### Functional Requirements

- **FR-001**: The system MUST show gamma.

## Amendments

- **MODIFIES 001/FR-001**: The alpha total excludes cancelled items.
- removes 001/fr-002 - Beta records are no longer stored.
- **MODIFIES 001/FR-999**: No such requirement.
- Not an amendment line
`,
  'specs/002-change/tasks.md': `# Tasks

- [ ] T001 [US1] Gamma in src/gamma.ts
`,
  'specs/003-gone/spec.md': `# Feature Specification: Gone

**Status**: Withdrawn (2026-12-02)

### User Story 1 - Delta (Priority: P2)

1. **Given** x, **When** y, **Then** z.
`,
  'src/alpha.ts': 'export const alphaTotal = (xs: number[]) => xs.reduce((a, b) => a + b, 0);\n',
  'src/beta.ts': 'export function storeBetaRecord(r: string) { return r; }\n',
  'src/gamma.ts': "import { storeBetaRecord } from './beta';\nexport const showGamma = () => storeBetaRecord('gamma');\n",
  'src/alpha.test.ts': "import { alphaTotal } from './alpha';\nexport const t = alphaTotal([1]);\n",
};

/** CHANGE_REPO with user intent (feature 018): the project's, 001's (with a range and a bad target), and 002 without intent.md but with an Input line and a clarification. */
export const INTENT_REPO: Record<string, string> = {
  ...CHANGE_REPO,
  '.specify/memory/constitution.md': `# Constitution

## Core Principles

### I. Keep Totals Right

Totals are exact.

### II. Store Little

Store only what is needed.
`,
  '.specify/memory/intent.md': `# Intent: Mem

## Constitution

- **I1** (2026-12-01): Totals must never be wrong. → P-I
- **I2**: Short cycles, one at a time.
`,
  'specs/001-base/intent.md': `# Intent: Base

## Specify

- **I1** (2026-12-01): Show the alpha total. → US1, FR-001

## Clarify

- **I2** (2026-12-01): Keep beta records too. → FR-001–FR-002
- **I3** (2026-12-02): Something else. → FR-404
- **I1**: A repeated id.

## Review

- **I4** (2026-12-02): The total reads badly. → 001/FR-001, 002
`,
  'specs/002-change/spec.md': CHANGE_REPO['specs/002-change/spec.md']!.replace(
    '**Status**: Complete (2026-12-02)',
    '**Status**: Complete (2026-12-02)\n\n**Input**: User description: "Show gamma, and stop storing beta."\n\n## Clarifications\n\n### Session 2026-12-02\n\n- Q: Keep old beta records? → A: No, drop them.\n',
  ),
};
