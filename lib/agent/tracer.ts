import type { TraceAgentFn, TracedFinding } from "./types";
import { loadPrompt, jsonCompletion, getAdapterForModel } from "./json-llm";

/**
 * Tracer agent — stage 2 of the advanced pipeline.
 * Builds a source-to-sink data flow (traced steps) for each candidate.
 */

export interface TracerOptions {
  model?: string;
}

interface TraceReply {
  traces: Array<{
    findingId: string;
    verdictLikely: "confirmed" | "needs_review";
    steps: Array<{
      filePath: string;
      startLine: number;
      endLine: number;
      snippet: string;
      note: string;
    }>;
  }>;
}

export function createTracerAgent(options: TracerOptions = {}): TraceAgentFn {
  const model = options.model ?? process.env.GROQ_MODEL ?? "qwen/qwen3.8-27b";
  const adapter = getAdapterForModel(model);
  const systemPrompt = loadPrompt("tracer");

  return async (input) => {
    const { context, candidates } = input;

    const payload = {
      stage: "trace",
      candidates: candidates.map((c) => ({
        findingId: c.id,
        title: c.title,
        category: c.category,
        severity: c.severity,
        filePath: c.filePath,
        startLine: c.startLine,
        endLine: c.endLine,
        reason: c.reason,
      })),
    };

    const result = await jsonCompletion<TraceReply>(
      context,
      systemPrompt,
      payload,
      model,
      adapter,
      { maxAttempts: 3, temperature: 0.1 },
    );

    const byId = new Map(candidates.map((c) => [c.id, c]));
    const traces: TracedFinding[] = (result.data.traces ?? [])
      .map((t) => {
        const cand = byId.get(t.findingId ?? "");
        if (!cand) return null;
        return {
          ...cand,
          verdictLikely: t.verdictLikely ?? "needs_review",
          steps: (t.steps ?? []).map((s, i) => ({
            stepIndex: i,
            filePath: s.filePath,
            startLine: Number(s.startLine) || 0,
            endLine: Number(s.endLine) || 0,
            snippet: s.snippet ?? "",
            note: s.note ?? "",
          })),
        } as TracedFinding;
      })
      .filter((t): t is TracedFinding => t !== null);

    context.emit(
      "plan_step",
      `Tracing ${traces.length} candidate(s) to build source-to-sink paths`,
      {
        kind: "plan_step",
        data: { step: "trace", detail: `${traces.length} candidates` },
      },
      "tracer",
    );

    return traces;
  };
}
