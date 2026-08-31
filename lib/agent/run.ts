import type { Run, RunEvent, AgentName } from "@/lib/domain/run";
import type { Finding, FindingCategory, Severity } from "@/lib/domain/finding";
import {
  setRunStarted,
  updateRunStatus,
  updateRunConfig,
  createPhase,
  updatePhase,
  insertEvent,
  nextSequence,
  insertFinding,
  insertTracedStep,
  getRun,
} from "@/lib/persistence/repos";
import type { AgentContext, EmitFn, CandidateFinding, VerifierOutcome } from "./types";
import { createTools } from "./tools";
import { buildFileContext } from "./files";
import { publishEvent } from "./events";
import { createScannerAgent } from "./scanner";
import { createTracerAgent } from "./tracer";
import { createVerifierAgent } from "./verifier";
import { createBaselineAgent } from "./baseline";

/**
 * Run engine — executes a run's pipeline and records every step.
 *
 * The pipeline state flows directly between agent calls: scan produces
 * candidates, trace produces traced findings, verify produces final outcomes.
 * No intermediate store is needed — candidates carry all the way through.
 */

export async function runPipeline(run: Run): Promise<void> {
  const runId = run.id;
  setRunStarted(runId, Date.now());

  const tokenTotals = { prompt: 0, completion: 0 };
  let persistErrors = 0;

  const emit: EmitFn = (kind, summary, payload, agent, phase) => {
    const seq = nextSequence(runId);
    const now = Date.now();
    const eventId = insertEvent(runId, seq, kind, now, agent ?? null, phase ?? null, summary, payload ?? null);
    const event: RunEvent = {
      id: eventId,
      runId,
      sequence: seq,
      kind,
      timestamp: now,
      agent: (agent as AgentName | null) ?? null,
      phase: phase ?? null,
      summary,
      payload: payload ?? null,
    };
    publishEvent(event);
    return seq;
  };

  const context: AgentContext = {
    runId,
    mode: run.mode,
    target: run.target,
    tools: createTools(run.target),
    emit,
    recordTokenUsage: (prompt, completion) => {
      tokenTotals.prompt += prompt;
      tokenTotals.completion += completion;
    },
  };

  try {
    const files = buildFileContext(run.target);
    if (run.mode === "advanced") {
      persistErrors = await runAdvanced(run, context, emit, files);
    } else {
      await runBaseline(run, context, emit, files);
    }

    const latest = getRun(runId);
    if (latest) {
      updateRunConfig(runId, {
        ...latest.config,
        promptTokens: tokenTotals.prompt,
        completionTokens: tokenTotals.completion,
      });
    }

    const finalStatus =
      persistErrors > 0 ? "completed_with_errors" : "completed";
    updateRunStatus(runId, finalStatus, Date.now(), null);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    emit("run_error", `Run failed: ${message}`, {
      kind: "run_error",
      data: { error: message, phase: null },
    }, "orchestrator", "orchestrator");
    updateRunStatus(runId, "failed", null, message);
  }
}

async function runAdvanced(
  run: Run,
  context: AgentContext,
  emit: EmitFn,
  files: string,
): Promise<number> {
  const scanner = createScannerAgent();
  const tracer = createTracerAgent();
  const verifier = createVerifierAgent();

  // Phase 1: scan
  const candidates = await framePhase(run.id, emit, "scan", async () => {
    const c = await scanner({ context, files });
    emit("phase_completed", `Scan complete: ${c.length} candidate(s)`, {
      kind: "phase_completed",
      data: { phase: "scan" },
    }, "scanner", "scan");
    return c;
  });

  // Phase 2: trace
  const traced = await framePhase(run.id, emit, "trace", async () => {
    const t = await tracer({ context, candidates });
    emit("phase_completed", `Trace complete: ${t.length} candidate(s) traced`, {
      kind: "phase_completed",
      data: { phase: "trace" },
    }, "tracer", "trace");
    return t;
  });

  // Phase 3: verify + persist
  let persistErrors = 0;
  await framePhase(run.id, emit, "verify", async () => {
    const outcomes = await verifier({ context, findings: traced });
    persistErrors = persistOutcomes(run.id, outcomes);
    emit("phase_completed", `Verify complete: ${outcomes.length} ruling(s)`, {
      kind: "phase_completed",
      data: { phase: "verify" },
    }, "verifier", "verify");
    return outcomes;
  });

  return persistErrors;
}

async function runBaseline(
  run: Run,
  context: AgentContext,
  emit: EmitFn,
  files: string,
): Promise<void> {
  const baseline = createBaselineAgent();

  await framePhase(run.id, emit, "scan", async () => {
    const candidates = await baseline({ context, files });
    persistBaselineFindings(run, candidates);
    emit("phase_completed", `Baseline complete: ${candidates.length} finding(s)`, {
      kind: "phase_completed",
      data: { phase: "scan" },
    }, "baseline", "scan");
    return candidates;
  });
}

async function framePhase<T>(
  runId: string,
  emit: EmitFn,
  name: string,
  fn: () => Promise<T>,
): Promise<T> {
  const phaseId = `${runId}-${name}`;
  const startedAt = Date.now();
  createPhase({
    id: phaseId,
    runId,
    name,
    status: "running",
    startedAt,
    completedAt: null,
    durationMs: null,
  });
  emit("phase_started", `Started phase: ${name}`, {
    kind: "phase_started",
    data: { phase: name },
  }, "orchestrator", name);

  const result = await fn();
  const completedAt = Date.now();
  updatePhase(phaseId, completedAt - startedAt);
  return result;
}

/* ---------------- persistence helpers ---------------- */

function persistOutcomes(
  runId: string,
  outcomes: VerifierOutcome[],
): number {
  let errors = 0;
  outcomes.forEach((o, index) => {
    try {
      if (o.finding) {
        const newId = uniqueFindingId(runId, o.finding.id, index);
        const finding = { ...o.finding, id: newId };
        insertFinding(finding);
        for (const s of o.steps) {
          insertTracedStep({
            id: 0,
            findingId: newId,
            stepIndex: s.stepIndex,
            filePath: s.filePath,
            startLine: s.startLine,
            endLine: s.endLine,
            snippet: s.snippet,
          });
        }
      } else if (o.discarded) {
        const discardedFinding: Finding = {
          id: uniqueFindingId(runId, o.discarded.id, index),
          runId,
          category: o.discarded.category,
          severity: o.discarded.severity,
          title: o.discarded.title,
          cwe: null,
          filePath: o.discarded.filePath,
          startLine: o.discarded.startLine,
          endLine: o.discarded.endLine,
          severityReasoning: "",
          createdAt: Date.now(),
          verificationState: "discarded",
          discardReason: o.discarded.discardReason,
          remediation: null,
          evidence: [],
        };
        insertFinding(discardedFinding);
      }
    } catch (err) {
      errors++;
      // Log but don't crash the entire run — remaining findings may still persist.
      console.error(`Failed to persist finding from outcome:`, err);
    }
  });
  return errors;
}

function persistBaselineFindings(run: Run, candidates: CandidateFinding[]): void {
  candidates.forEach((c, index) => {
    const finding: Finding = {
      id: uniqueFindingId(run.id, c.id, index),
      runId: run.id,
      category: c.category as FindingCategory,
      severity: c.severity as Severity,
      title: c.title,
      cwe: c.cwe,
      filePath: c.filePath,
      startLine: c.startLine,
      endLine: c.endLine,
      severityReasoning: c.reason,
      createdAt: Date.now(),
      verificationState: "needs_review",
      discardReason: null,
      remediation: null,
      evidence: [],
    };
    insertFinding(finding);
  });
}

/** Globally unique finding id per run (index disambiguates duplicate candidate ids). */
function uniqueFindingId(runId: string, id: string, index: number): string {
  return `${runId}-${index}-${id}`.slice(0, 120);
}

export type { FindingCategory, Severity };
