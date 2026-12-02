// TraceGraph types. Mirror of specs/001-traceability-matrix/contracts/graph.schema.json.

export const SCHEMA_VERSION = '1.3.0';

export type Provenance = 'explicit' | 'derived' | 'inferred';
export type NodeKind = 'story' | 'scenario' | 'requirement' | 'criterion' | 'task' | 'file' | 'principle';
export type LinkKind = 'implements' | 'touches' | 'refines' | 'traces' | 'imports' | 'complies';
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
  /** For inferred links: inferred by name matching or by AI (feature 002) */
  method?: 'names' | 'ai';
  /** For AI links: the model's one-sentence explanation */
  rationale?: string;
  /** A name-matching link the AI did not confirm; views ignore it */
  discarded?: { by: 'ai'; reason: string };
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
  code: 'too-large';
  message: string;
}

export interface TraceGraph {
  schemaVersion: typeof SCHEMA_VERSION;
  source: { kind: SourceKind; label: string; commit?: string; fileCount?: number };
  features: Feature[];
  nodes: TraceNode[];
  links: TraceLink[];
  gaps: Gap[];
  unparsed: Unparsed[];
  checks: Check[];
  warnings: Warning[];
}
