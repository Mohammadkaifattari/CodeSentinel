import type { VerifyAgentFn, VerifierOutcome, TracedFinding } from "./types";
import type { FindingWithEvidence, FindingDiscarded, Severity } from "@/lib/domain/finding";
import { loadPrompt, jsonCompletion, getAdapterForModel } from "./json-llm";

/**
 * Verifier agent — stage 3 of the advanced pipeline.
 * Rules each traced finding in (confirmed / needs_review) or out (discarded),
 * building the persisted Finding / DiscardedCandidate records.
 */

export interface VerifierOptions {
  model?: string;
}

interface VerifierReply {
  id: string;
  verdict: "confirmed" | "needs_review" | "discarded";
  severity: string;
  severityReasoning: string;
  cwe: string | null;
  discardReason: string | null;
  remediation: string | null;
  evidenceDetail: string;
}

export function createVerifierAgent(options: VerifierOptions = {}): VerifyAgentFn {
  const model = options.model ?? process.env.GROQ_MODEL ?? "qwen/qwen3.8-27b";
  const adapter = getAdapterForModel(model);
  const systemPrompt = loadPrompt("verifier");

  return async (input) => {
    const { context, findings } = input;

    const payload = {
      stage: "verify",
      findings: findings.map((f) => ({
        id: f.id,
        title: f.title,
        category: f.category,
        severity: f.severity,
        filePath: f.filePath,
        startLine: f.startLine,
        endLine: f.endLine,
        reason: f.reason,
        evidenceDetail: f.evidenceDetail,
        tracedSteps: f.steps.map((s) => ({
          filePath: s.filePath,
          startLine: s.startLine,
          endLine: s.endLine,
          snippet: s.snippet,
          note: s.note,
        })),
      })),
    };

    const result = await jsonCompletion<VerifierReply[]>(
      context,
      systemPrompt,
      payload,
      model,
      adapter,
      { maxAttempts: 3, temperature: 0.1 },
    );

    const replies = Array.isArray(result.data) ? result.data : [];
    const replyById = new Map(
      replies
        .filter((r): r is VerifierReply => typeof r?.id === "string")
        .map((r) => [r.id, r]),
    );

    const outcomes: VerifierOutcome[] = [];
    for (const f of findings) {
      const reply = replyById.get(f.id);
      if (!reply) {
        context.emit(
          "run_error",
          `Verifier returned no ruling for finding ${f.id}`,
          {
            kind: "run_error",
            data: { error: `Missing verifier reply for ${f.id}`, phase: "verify" },
          },
          "verifier",
          "verify",
        );
        continue;
      }
      const outcome = buildOutcome(f, reply, context.runId);
      outcomes.push(outcome);

      if (outcome.discarded) {
        const eventSeq = context.emit(
          "candidate_discarded",
          `Discarded candidate: ${outcome.discarded.title} — ${outcome.discarded.discardReason}`,
          {
            kind: "candidate_discarded",
            data: {
              candidateId: outcome.discarded.id,
              title: outcome.discarded.title,
              reason: outcome.discarded.discardReason,
            },
          },
          "verifier",
          "verify",
        );
        void eventSeq;
      } else if (outcome.finding) {
        const eventSeq = context.emit(
          "verification_verdict",
          `✓ ${outcome.finding.title} [${outcome.finding.verificationState}]`,
          {
            kind: "verification_verdict",
            data: {
              findingId: outcome.finding.id,
              verdict: outcome.finding.verificationState,
              reason: outcome.finding.evidence[0]?.detail ?? "",
            },
          },
          "verifier",
          "verify",
        );
        if (outcome.finding.evidence[0]) {
          outcome.finding.evidence[0].trajectoryEventId = eventSeq;
        }
      }
    }

    return outcomes;
  };
}

function buildOutcome(
  f: TracedFinding,
  reply: VerifierReply,
  runId: string,
): VerifierOutcome {
  const severity = normalizeSeverity(reply.severity);
  const category = f.category;
  const base = {
    id: f.id,
    runId,
    title: f.title,
    category,
    severity,
    cwe: reply.cwe ?? null,
    filePath: f.filePath,
    startLine: f.startLine,
    endLine: f.endLine,
    severityReasoning: reply.severityReasoning ?? "",
    createdAt: Date.now(),
    evidence: [],
  };

  if (reply.verdict === "discarded") {
    const discarded: FindingDiscarded = {
      ...base,
      verificationState: "discarded",
      discardReason: reply.discardReason ?? "Ruled out during verification.",
      remediation: null,
    };
    return { finding: null, discarded, steps: f.steps };
  }

  const state = reply.verdict === "needs_review" ? "needs_review" : "confirmed";
  const finding: FindingWithEvidence = {
    ...base,
    verificationState: state,
    discardReason: null,
    remediation: reply.remediation ?? null,
    evidence: [
      {
        type: "data_flow_step",
        source: f.filePath,
        detail: reply.evidenceDetail || f.evidenceDetail,
      },
    ],
  };
  return { finding, discarded: null, steps: f.steps };
}

function normalizeSeverity(s: string): Severity {
  switch ((s ?? "").toLowerCase()) {
    case "critical":
      return "critical";
    case "high":
      return "high";
    case "medium":
      return "medium";
    default:
      return "low";
  }
}

export type { VerifyAgentFn };
