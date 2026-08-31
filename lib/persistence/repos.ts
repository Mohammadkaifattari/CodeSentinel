import { getDb } from "./db";
import type {
  Run,
  RunMode,
  RunStatus,
  RunConfig,
  Phase,
  RunEvent,
  EventKind,
  EventPayload,
} from "@/lib/domain/run";
import type {
  Finding,
  Review,
  TracedStep,
  Evidence,
  VerificationState,
  Severity,
  FindingCategory,
} from "@/lib/domain/finding";

interface RunRow {
  id: string;
  mode: RunMode;
  target: string;
  status: RunStatus;
  started_at: number | null;
  completed_at: number | null;
  error: string | null;
  config_json: string;
}

interface PhaseRow {
  id: string;
  run_id: string;
  name: string;
  status: "pending" | "running" | "completed" | "failed";
  started_at: number | null;
  completed_at: number | null;
  duration_ms: number | null;
}

interface EventRow {
  id: number;
  run_id: string;
  sequence: number;
  kind: EventKind;
  timestamp: number;
  agent: string | null;
  phase: string | null;
  summary: string;
  payload_json: string;
}

interface FindingRow {
  id: string;
  run_id: string;
  severity: Severity;
  verification_state: VerificationState;
  title: string;
  category: FindingCategory;
  cwe: string | null;
  file_path: string;
  start_line: number;
  end_line: number;
  discard_reason: string | null;
  severity_reasoning: string;
  remediation: string | null;
  evidence_json: string;
  created_at: number;
}

interface TracedStepRow {
  id: number;
  finding_id: string;
  step_index: number;
  file_path: string;
  start_line: number;
  end_line: number;
  snippet: string;
}

interface ReviewRow {
  id: number;
  finding_id: string;
  action: "accept" | "dismiss" | "flag_for_discussion";
  note: string | null;
  reviewer: string;
  created_at: number;
}

/* ---------- Runs ---------- */

export function createRun(
  run: Run,
): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO runs (id, mode, target, status, started_at, completed_at, error, config_json)
     VALUES (@id, @mode, @target, @status, @started_at, @completed_at, @error, @config_json)`,
  ).run({
    id: run.id,
    mode: run.mode,
    target: run.target,
    status: run.status,
    started_at: run.startedAt,
    completed_at: run.completedAt,
    error: run.error,
    config_json: JSON.stringify(run.config),
  });
}

export function getRun(id: string): Run | null {
  const row = getDb()
    .prepare(`SELECT * FROM runs WHERE id = ?`)
    .get(id) as RunRow | undefined;
  return row ? rowToRun(row) : null;
}

export function listRuns(): Run[] {
  const rows = getDb()
    .prepare(`SELECT * FROM runs ORDER BY started_at DESC`)
    .all() as RunRow[];
  return rows.map(rowToRun);
}

export function updateRunStatus(
  id: string,
  status: RunStatus,
  completedAt: number | null = null,
  error: string | null = null,
): void {
  getDb()
    .prepare(
      `UPDATE runs SET status = ?, completed_at = COALESCE(?, completed_at), error = ? WHERE id = ?`,
    )
    .run(status, completedAt, error, id);
}

export function setRunStarted(id: string, startedAt: number): void {
  getDb().prepare(`UPDATE runs SET status = 'running', started_at = ? WHERE id = ?`).run(startedAt, id);
}

export function updateRunConfig(id: string, config: RunConfig): void {
  getDb()
    .prepare(`UPDATE runs SET config_json = ? WHERE id = ?`)
    .run(JSON.stringify(config), id);
}

function rowToRun(row: RunRow): Run {
  return {
    id: row.id,
    mode: row.mode,
    target: row.target,
    status: row.status,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    error: row.error,
    config: JSON.parse(row.config_json) as RunConfig,
  };
}

/* ---------- Phases ---------- */

export function createPhase(phase: Phase): void {
  getDb()
    .prepare(
      `INSERT INTO phases (id, run_id, name, status, started_at, completed_at, duration_ms)
       VALUES (@id, @runId, @name, @status, @startedAt, @completedAt, @durationMs)`,
    )
    .run(phase);
}

export function listPhases(runId: string): Phase[] {
  const rows = getDb()
    .prepare(`SELECT * FROM phases WHERE run_id = ? ORDER BY id`)
    .all(runId) as PhaseRow[];
  return rows.map((r) => ({
    id: r.id,
    runId: r.run_id,
    name: r.name,
    status: r.status,
    startedAt: r.started_at,
    completedAt: r.completed_at,
    durationMs: r.duration_ms,
  }));
}

export function updatePhase(id: string, durationMs: number): void {
  getDb()
    .prepare(
      `UPDATE phases SET status = 'completed', completed_at = ?, duration_ms = ? WHERE id = ?`,
    )
    .run(Date.now(), durationMs, id);
}

/* ---------- Events ---------- */

export function insertEvent(
  runId: string,
  sequence: number,
  kind: EventKind,
  timestamp: number,
  agent: string | null,
  phase: string | null,
  summary: string,
  payload: EventPayload | null,
): number {
  const res = getDb()
    .prepare(
      `INSERT INTO events (run_id, sequence, kind, timestamp, agent, phase, summary, payload_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(runId, sequence, kind, timestamp, agent, phase, summary, payload ? JSON.stringify(payload) : "{}");
  return Number(res.lastInsertRowid);
}

export function listEvents(runId: string): RunEvent[] {
  const rows = getDb()
    .prepare(`SELECT * FROM events WHERE run_id = ? ORDER BY sequence ASC`)
    .all(runId) as EventRow[];
  return rows.map(rowToEvent);
}

export function countEvents(runId: string): number {
  const r = getDb()
    .prepare(`SELECT COUNT(*) AS c FROM events WHERE run_id = ?`)
    .get(runId) as { c: number };
  return r.c;
}

export function nextSequence(runId: string): number {
  return countEvents(runId) + 1;
}

function rowToEvent(row: EventRow): RunEvent {
  let payload: EventPayload | null = null;
  try {
    const parsed = JSON.parse(row.payload_json);
    if (parsed && typeof parsed === "object" && parsed.kind) {
      payload = parsed as EventPayload;
    }
  } catch {
    payload = null;
  }
  return {
    id: row.id,
    runId: row.run_id,
    sequence: row.sequence,
    kind: row.kind,
    timestamp: row.timestamp,
    agent: row.agent as RunEvent["agent"],
    phase: row.phase,
    summary: row.summary,
    payload,
  };
}

/* ---------- Findings ---------- */

export function insertFinding(finding: Finding): void {
  getDb()
    .prepare(
      `INSERT INTO findings
         (id, run_id, severity, verification_state, title, category, cwe, file_path,
          start_line, end_line, discard_reason, severity_reasoning, remediation,
          evidence_json, created_at)
       VALUES
         (@id, @runId, @severity, @verificationState, @title, @category, @cwe, @filePath,
          @startLine, @endLine, @discardReason, @severityReasoning, @remediation,
          @evidenceJson, @createdAt)`,
    )
    .run({
      id: finding.id,
      runId: finding.runId,
      severity: finding.severity,
      verificationState: finding.verificationState,
      title: finding.title,
      category: finding.category,
      cwe: finding.cwe,
      filePath: finding.filePath,
      startLine: finding.startLine,
      endLine: finding.endLine,
      discardReason: finding.discardReason,
      severityReasoning: finding.severityReasoning,
      remediation: finding.remediation,
      evidenceJson: JSON.stringify(finding.evidence),
      createdAt: finding.createdAt,
    });
}

export function listFindings(runId: string): Finding[] {
  const rows = getDb()
    .prepare(`SELECT * FROM findings WHERE run_id = ?`)
    .all(runId) as FindingRow[];
  return rows.map(rowToFinding);
}

export function getFinding(id: string): Finding | null {
  const row = getDb()
    .prepare(`SELECT * FROM findings WHERE id = ?`)
    .get(id) as FindingRow | undefined;
  return row ? rowToFinding(row) : null;
}

export function countFindings(runId: string): number {
  const r = getDb()
    .prepare(`SELECT COUNT(*) AS c FROM findings WHERE run_id = ?`)
    .get(runId) as { c: number };
  return r.c;
}

function rowToFinding(row: FindingRow): Finding {
  const evidence = safeParse<Evidence[]>(row.evidence_json, []);
  const base = {
    id: row.id,
    runId: row.run_id,
    severity: row.severity,
    title: row.title,
    category: row.category,
    cwe: row.cwe,
    filePath: row.file_path,
    startLine: row.start_line,
    endLine: row.end_line,
    severityReasoning: row.severity_reasoning,
    createdAt: row.created_at,
  } as const;

  if (row.verification_state === "discarded") {
    return {
      ...base,
      verificationState: "discarded" as const,
      discardReason: row.discard_reason ?? "No reason provided.",
      remediation: null,
      evidence,
    };
  }
  return {
    ...base,
    verificationState: row.verification_state as "confirmed" | "needs_review",
    discardReason: null,
    remediation: row.remediation,
    evidence,
  };
}

/* ---------- Traced steps ---------- */

export function insertTracedStep(step: TracedStep): void {
  getDb()
    .prepare(
      `INSERT INTO traced_steps (finding_id, step_index, file_path, start_line, end_line, snippet)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(step.findingId, step.stepIndex, step.filePath, step.startLine, step.endLine, step.snippet);
}

export function listTracedSteps(findingId: string): TracedStep[] {
  const rows = getDb()
    .prepare(`SELECT * FROM traced_steps WHERE finding_id = ? ORDER BY step_index ASC`)
    .all(findingId) as TracedStepRow[];
  return rows.map((r) => ({
    id: r.id,
    findingId: r.finding_id,
    stepIndex: r.step_index,
    filePath: r.file_path,
    startLine: r.start_line,
    endLine: r.end_line,
    snippet: r.snippet,
  }));
}

/* ---------- Reviews ---------- */

export function insertReview(review: Review): void {
  getDb()
    .prepare(
      `INSERT INTO reviews (finding_id, action, note, reviewer, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(review.findingId, review.action, review.note, review.reviewer, review.createdAt);
}

export function listReviews(findingId: string): Review[] {
  const rows = getDb()
    .prepare(`SELECT * FROM reviews WHERE finding_id = ? ORDER BY created_at ASC`)
    .all(findingId) as ReviewRow[];
  return rows.map((r) => ({
    id: r.id,
    findingId: r.finding_id,
    action: r.action,
    note: r.note,
    reviewer: r.reviewer,
    createdAt: r.created_at,
  }));
}

/* ---------- Eval results ---------- */

export interface EvalResultRow {
  baselineRunId: string;
  advancedRunId: string;
  caseId: string;
  metricName: string;
  baselineValue: number | null;
  advancedValue: number | null;
  delta: number | null;
}

export function clearEvalResults(): void {
  getDb().prepare(`DELETE FROM eval_results`).run();
}

export function insertEvalResult(row: EvalResultRow): void {
  getDb()
    .prepare(
      `INSERT INTO eval_results
         (baseline_run_id, advanced_run_id, case_id, metric_name,
          baseline_value, advanced_value, delta)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      row.baselineRunId,
      row.advancedRunId,
      row.caseId,
      row.metricName,
      row.baselineValue,
      row.advancedValue,
      row.delta,
    );
}

export function listEvalResults(): EvalResultRow[] {
  const rows = getDb()
    .prepare(
      `SELECT baseline_run_id, advanced_run_id, case_id, metric_name,
              baseline_value, advanced_value, delta
       FROM eval_results
       ORDER BY case_id, metric_name`,
    )
    .all() as Array<{
    baseline_run_id: string;
    advanced_run_id: string;
    case_id: string;
    metric_name: string;
    baseline_value: number | null;
    advanced_value: number | null;
    delta: number | null;
  }>;

  return rows.map((r) => ({
    baselineRunId: r.baseline_run_id,
    advancedRunId: r.advanced_run_id,
    caseId: r.case_id,
    metricName: r.metric_name,
    baselineValue: r.baseline_value,
    advancedValue: r.advanced_value,
    delta: r.delta,
  }));
}

/* ---------- Util ---------- */

function safeParse<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}
