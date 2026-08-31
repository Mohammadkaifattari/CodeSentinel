import type { ScanAgentFn, ScanInput, AgentContext } from "./types";
import type { FindingCategory, Severity } from "@/lib/domain/finding";
import { loadPrompt, jsonCompletion, getAdapterForModel } from "./json-llm";
import { extractList } from "./parse-list";

/**
 * BASELINE agent — the "single-pass" comparison.
 *
 * Mirrors how a developer today would ask an LLM to review their PR: one
 * prompt, no tools, no tracing, no verification. Findings carry no
 * source-to-sink evidence because that work is simply not done. Every baseline
 * finding is created in the needs_review state to make that lack of evidence
 * explicit, which is exactly how the fairness comparison stays honest.
 */

export interface BaselineOptions {
  model?: string;
}

interface BaselineCandidate {
  title: string;
  category: string;
  severity: string;
  filePath: string;
  startLine: number;
  endLine: number;
  cwe: string | null;
  reason: string;
}

interface BaselineReply {
  candidates: BaselineCandidate[];
}

export function createBaselineAgent(options: BaselineOptions = {}): ScanAgentFn {
  const model = options.model ?? process.env.GROQ_MODEL ?? "qwen/qwen3.8-27b";
  const adapter = getAdapterForModel(model);
  const systemPrompt = loadPrompt("baseline");

  return async (input: ScanInput) => {
    const { context, files } = input;
    context.emit("plan_step", "Baseline reviewing code in a single pass", {
      kind: "plan_step",
      data: { step: "baseline", detail: "single pass, no tools" },
    }, "baseline");

    const result = await jsonCompletion<BaselineReply>(
      context,
      systemPrompt,
      { stage: "baseline", files },
      model,
      adapter,
      { maxAttempts: 3, temperature: 0.3 },
    );

    const rawCandidates = extractList<BaselineCandidate>(result.data);

    const candidates = rawCandidates.map((c, i) => ({
      id: c.filePath && c.startLine ? `base-${c.filePath}-${c.startLine}` : `base-${i}`,
      title: c.title,
      category: normalizeCategory(c.category),
      severity: normalizeSeverity(c.severity),
      filePath: c.filePath,
      startLine: Number(c.startLine) || 0,
      endLine: Number(c.endLine) || 0,
      cwe: c.cwe ?? null,
      reason: c.reason ?? "",
      evidenceDetail: c.reason ?? "",
    }));

    for (const c of candidates) {
      context.emit("finding_emitted", `Baseline flagged: ${c.title}`, {
        kind: "finding_emitted",
        data: { findingId: c.id, title: c.title, severity: c.severity },
      }, "baseline");
    }

    return candidates;
  };
}

function normalizeCategory(c: string): FindingCategory {
  const valid: FindingCategory[] = [
    "sql_injection",
    "xss",
    "path_traversal",
    "ssrf",
    "insecure_deserialization",
    "command_injection",
    "auth_bypass",
    "information_disclosure",
    "other",
  ];
  return valid.includes(c as FindingCategory) ? (c as FindingCategory) : "other";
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

export type { ScanAgentFn, AgentContext };
