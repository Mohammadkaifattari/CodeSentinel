export type RunMode = "baseline" | "advanced";

export type RunStatus =
  | "pending"
  | "running"
  | "completed"
  | "completed_with_errors"
  | "failed"
  | "cancelled";

export type EventKind =
  | "phase_started"
  | "phase_completed"
  | "plan_step"
  | "tool_call"
  | "tool_result"
  | "tool_error"
  | "retry"
  | "verification_verdict"
  | "human_checkpoint"
  | "finding_emitted"
  | "candidate_discarded"
  | "run_error";

export interface RunConfig {
  model: string;
  maxTokens: number;
  temperature: number;
  phases: string[];
  promptTokens?: number;
  completionTokens?: number;
}

export interface Run {
  id: string;
  mode: RunMode;
  target: string;
  status: RunStatus;
  startedAt: number | null;
  completedAt: number | null;
  error: string | null;
  config: RunConfig;
}

export interface Phase {
  id: string;
  runId: string;
  name: string;
  status: "pending" | "running" | "completed" | "failed";
  startedAt: number | null;
  completedAt: number | null;
  durationMs: number | null;
}

export interface AgentRole {
  scanner: "scanner";
  tracer: "tracer";
  verifier: "verifier";
  baseline: "baseline";
  orchestrator: "orchestrator";
}

export type AgentName =
  | "scanner"
  | "tracer"
  | "verifier"
  | "baseline"
  | "orchestrator";

/**
 * Tool invocation payload. Structured and intentional only — no raw model reasoning.
 */
export interface ToolCallPayload {
  name: string;
  arguments: Record<string, unknown>;
}

export interface ToolResultPayload {
  name: string;
  output: string;
  truncated: boolean;
}

export interface ToolErrorPayload {
  name: string;
  error: string;
}

export interface RetryPayload {
  target: string;
  attempt: number;
  maxAttempts: number;
  reason: string;
}

export interface VerificationVerdictPayload {
  findingId: string;
  verdict: "confirmed" | "needs_review" | "discarded";
  reason: string;
}

export interface HumanCheckpointPayload {
  checkpoint: string;
  status: "pending" | "approved" | "denied";
  note: string | null;
}

export interface FindingEmittedPayload {
  findingId: string;
  title: string;
  severity: string;
}

export interface CandidateDiscardedPayload {
  candidateId: string;
  title: string;
  reason: string;
}

export interface RunErrorPayload {
  error: string;
  phase: string | null;
}

export interface PhaseEventPayload {
  phase: string;
}

export interface PlanStepPayload {
  step: string;
  detail: string;
}

export type EventPayload =
  | { kind: "tool_call"; data: ToolCallPayload }
  | { kind: "tool_result"; data: ToolResultPayload }
  | { kind: "tool_error"; data: ToolErrorPayload }
  | { kind: "retry"; data: RetryPayload }
  | { kind: "verification_verdict"; data: VerificationVerdictPayload }
  | { kind: "human_checkpoint"; data: HumanCheckpointPayload }
  | { kind: "finding_emitted"; data: FindingEmittedPayload }
  | { kind: "candidate_discarded"; data: CandidateDiscardedPayload }
  | { kind: "run_error"; data: RunErrorPayload }
  | { kind: "phase_started"; data: PhaseEventPayload }
  | { kind: "phase_completed"; data: PhaseEventPayload }
  | { kind: "plan_step"; data: PlanStepPayload };

export interface RunEvent {
  id: number;
  runId: string;
  sequence: number;
  kind: EventKind;
  timestamp: number;
  agent: AgentName | null;
  phase: string | null;
  summary: string;
  payload: EventPayload | null;
}
