import type { ScanAgentFn, CandidateFinding } from "./types";
import type { FindingCategory, Severity } from "@/lib/domain/finding";
import { loadPrompt, jsonCompletion, getAdapterForModel } from "./json-llm";
import { extractList } from "./parse-list";

/**
 * Scanner agent — stage 1 of the advanced pipeline.
 * Produces candidate findings (locations + reasoning) from the file listing
 * and the key file contents.
 */

export interface ScannerOptions {
  model?: string;
}

interface ScanReply {
  candidates: Array<{
    title: string;
    category: string;
    severity: string;
    filePath: string;
    startLine: number;
    endLine: number;
    cwe: string | null;
    reason: string;
    evidenceDetail: string;
  }>;
}

export function createScannerAgent(options: ScannerOptions = {}): ScanAgentFn {
  const model = options.model ?? process.env.GROQ_MODEL ?? "qwen/qwen3.8-27b";
  const adapter = getAdapterForModel(model);
  const systemPrompt = loadPrompt("scanner");

  return async (input) => {
    const { context, files } = input;
    context.emit("plan_step", "Starting scan pass over the file listing", {
      kind: "plan_step",
      data: { step: "scan", detail: "reading files" },
    }, "scanner");

    const result = await jsonCompletion<ScanReply>(
      context,
      systemPrompt,
      { stage: "scan", files },
      model,
      adapter,
      { maxAttempts: 3, temperature: 0.1 },
    );

    const candidates: CandidateFinding[] = extractList<
      ScanReply["candidates"][number]
    >(result.data).map((c, i) => ({
      id: c.filePath && c.startLine ? `scan-${c.filePath}-${c.startLine}` : `scan-${i}`,
      title: c.title,
      category: normalizeCategory(c.category),
      severity: normalizeSeverity(c.severity),
      filePath: c.filePath,
      startLine: Number(c.startLine) || 0,
      endLine: Number(c.endLine) || 0,
      cwe: c.cwe ?? null,
      reason: c.reason ?? "",
      evidenceDetail: c.evidenceDetail ?? "",
    }));

    for (const c of candidates) {
      context.emit("finding_emitted", `Scanner marked candidate: ${c.title}`, {
        kind: "finding_emitted",
        data: { findingId: c.id, title: c.title, severity: c.severity },
      }, "scanner");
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
