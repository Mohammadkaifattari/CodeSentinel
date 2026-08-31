export type Severity = "critical" | "high" | "medium" | "low";

export type VerificationState =
  | "confirmed"
  | "needs_review"
  | "discarded";

export type FindingCategory =
  | "sql_injection"
  | "xss"
  | "path_traversal"
  | "ssrf"
  | "insecure_deserialization"
  | "command_injection"
  | "auth_bypass"
  | "information_disclosure"
  | "other";

export interface Evidence {
  type: "tool_invocation" | "code_location" | "data_flow_step";
  source: string;
  detail: string;
  trajectoryEventId?: number;
}

interface FindingBase {
  id: string;
  runId: string;
  severity: Severity;
  title: string;
  category: FindingCategory;
  cwe: string | null;
  filePath: string;
  startLine: number;
  endLine: number;
  severityReasoning: string;
  createdAt: number;
}

/**
 * A finding with traceable evidence. The product's core claim artifact.
 * Every confirmed / needs-review finding requires at least one evidence entry.
 */
export interface FindingWithEvidence extends FindingBase {
  verificationState: "confirmed" | "needs_review";
  discardReason: null;
  remediation: string | null;
  evidence: Evidence[];
}

/**
 * A discarded candidate. Deliberately carries a stated reason and may have no
 * supporting evidence — this is the explicit "unverified" variant.
 */
export interface FindingDiscarded extends FindingBase {
  verificationState: "discarded";
  discardReason: string;
  remediation: null;
  evidence: Evidence[];
}

export type Finding = FindingWithEvidence | FindingDiscarded;

export interface TracedStep {
  id: number;
  findingId: string;
  stepIndex: number;
  filePath: string;
  startLine: number;
  endLine: number;
  snippet: string;
}

export interface Review {
  id: number;
  findingId: string;
  action: "accept" | "dismiss" | "flag_for_discussion";
  note: string | null;
  reviewer: string;
  createdAt: number;
}

export interface DiscardedCandidate {
  candidateId: string;
  title: string;
  reason: string;
  filePath: string | null;
  startLine: number | null;
  endLine: number | null;
}
