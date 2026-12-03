// TraceGraph types. Mirror of specs/001-traceability-matrix/contracts/graph.schema.json.

export const SCHEMA_VERSION = '2.4.0';

export type Provenance = 'explicit' | 'derived' | 'inferred';
export type NodeKind = 'story' | 'scenario' | 'requirement' | 'criterion' | 'task' | 'file' | 'principle' | 'intent';
export type LinkKind = 'implements' | 'touches' | 'refines' | 'traces' | 'imports' | 'complies' | 'amends' | 'motivates';
/** What an amends link does to its target (feature 017) */
export type ChangeOp = 'modifies' | 'removes' | 'withdraws';
export type GapKind =
  | 'unlinked-requirement'
  | 'unlinked-file'
  | 'missing-file'
  | 'missing-artifact'
  | 'unused-principle'
  | 'feature-without-check'
  | 'stale-principle';
export type ComplianceStatus = 'pass' | 'pass-with-note' | 'deferred' | 'simplified' | 'deviation' | 'fail' | 'other';
export type CheckId = 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6';
export type SourceKind = 'github' | 'local' | 'fs';
/** Spec Kit folders, or a backlog of GitHub issues with ADRs (feature 016) */
export type SpecFormat = 'speckit' | 'backlog';

export interface Loc {
  path: string;
  /** 1-based */
  line: number;
}

export interface Evidence extends Loc {
  excerpt: string;
}

export interface Feature {
  /** Digits of the folder prefix, e.g. "001" */
  id: string;
  dir: string;
  title: string;
  /** The spec's **Status** line (feature 017) */
  status?: string;
  artifacts: { spec: string | null; tasks: string | null };
}

export interface TraceNode {
  id: string;
  kind: NodeKind;
  featureId?: string;
  label: string;
  text?: string;
  loc?: Loc;
  attrs: Record<string, unknown>;
}

export interface TraceLink {
  id: string;
  kind: LinkKind;
  from: string;
  to: string;
  provenance: Provenance;
  confidence?: number;
  matched?: string[];
  /** For `complies` links: the status declared in the plan */
  status?: ComplianceStatus;
  /** For `amends` links: the operation and the reason (feature 017) */
  change?: ChangeOp;
  reason?: string;
  evidence: Evidence[];
}

export interface Gap {
  kind: GapKind;
  featureId?: string;
  nodeId?: string;
  path?: string;
  loc?: Loc;
  message: string;
}

export interface Unparsed extends Loc {
  text: string;
  reason: string;
}

export interface Check {
  id: CheckId;
  featureId?: string;
  met: boolean;
  detail: string;
}

export interface Warning {
  code: 'too-large' | 'issues-truncated';
  message: string;
}

export interface TraceGraph {
  schemaVersion: typeof SCHEMA_VERSION;
  source: { kind: SourceKind; label: string; commit?: string; fileCount?: number; format?: SpecFormat };
  features: Feature[];
  nodes: TraceNode[];
  links: TraceLink[];
  gaps: Gap[];
  unparsed: Unparsed[];
  checks: Check[];
  warnings: Warning[];
  /** Terms of the specification and the code (feature 012); optional since 2.1.0 */
  vocabulary?: Vocabulary;
}

/** Name-matching terms with the spec items and code files that use them (feature 012). Files are stored once and referenced by index. */
export interface Vocabulary {
  /** Code file ids */
  files: string[];
  terms: { term: string; items: string[]; files: number[] }[];
}

/** A vocabulary term with its files expanded */
export interface VocabularyTerm {
  term: string;
  items: string[];
  files: string[];
}
