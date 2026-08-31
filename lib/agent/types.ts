import type {
  EventPayload,
  EventKind,
  AgentName,
} from "@/lib/domain/run";
import type {
  Finding,
  FindingDiscarded,
  FindingCategory,
  Severity,
} from "@/lib/domain/finding";
import type { AgentToolSet } from "./tools";
import { createHash } from "node:crypto";

/**
 * Agent integration contract.
 *
 * Every agent role (scanner, tracer, verifier, baseline) is an async function
 * that receives an input context and an `emit` callback, and returns
 * structured findings plus the events it produced. Agents communicate only
 * through these boundaries — never by mutating shared state.
 */

export type EmitFn = (
  kind: EventKind,
  summary: string,
  payload?: EventPayload,
  agent?: AgentName,
  phase?: string,
) => number;

export interface AgentContext {
  runId: string;
  mode: "baseline" | "advanced";
  target: string;
  tools: AgentToolSet;
  emit: EmitFn;
  recordTokenUsage?: (prompt: number, completion: number) => void;
}

export interface ScanInput {
  context: AgentContext;
  files: string; // concatenated file listing + key file contents
}

export interface CandidateFinding {
  id: string;
  title: string;
  category: FindingCategory;
  severity: Severity;
  filePath: string;
  startLine: number;
  endLine: number;
  cwe: string | null;
  reason: string;
  evidenceDetail: string;
}

export interface TraceInput {
  context: AgentContext;
  candidates: CandidateFinding[];
}

export interface TracedStepWorking {
  stepIndex: number;
  filePath: string;
  startLine: number;
  endLine: number;
  snippet: string;
  note: string;
}

/** A candidate that has been traced: carries its source-to-sink path. */
export interface TracedFinding {
  id: string;
  title: string;
  category: FindingCategory;
  severity: Severity;
  filePath: string;
  startLine: number;
  endLine: number;
  cwe: string | null;
  reason: string;
  evidenceDetail: string;
  verdictLikely: "confirmed" | "needs_review";
  steps: TracedStepWorking[];
}

export interface VerifyInput {
  context: AgentContext;
  findings: TracedFinding[];
}

export interface VerifierOutcome {
  finding: Finding | null;
  discarded: FindingDiscarded | null;
  steps: TracedStepWorking[];
}

export type ScanAgentFn = (input: ScanInput) => Promise<CandidateFinding[]>;
export type TraceAgentFn = (input: TraceInput) => Promise<TracedFinding[]>;
export type VerifyAgentFn = (input: VerifyInput) => Promise<VerifierOutcome[]>;

/** Generate a deterministic finding id from run, file, and lines. */
export function findingId(runId: string, filePath: string, startLine: number, endLine: number): string {
  return createHash("sha256")
    .update(`${runId}|${filePath}|${startLine}|${endLine}`)
    .digest("hex")
    .slice(0, 8);
}
