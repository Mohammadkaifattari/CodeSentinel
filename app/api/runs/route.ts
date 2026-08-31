import { NextRequest, NextResponse } from "next/server";
import { hasGroqApiKey } from "@/lib/agent/groq-keys";
import { getEvaluationCase } from "@/lib/eval/fixtures";
import { generateRunId } from "@/lib/persistence/run-id";
import { createRun } from "@/lib/persistence/repos";
import { runPipeline } from "@/lib/agent/run";
import type { Run, RunMode, RunConfig } from "@/lib/domain/run";

export const runtime = "nodejs";

const MODELS: Record<RunMode, string> = {
  advanced: process.env.GROQ_MODEL ?? "qwen/qwen3.8-27b",
  baseline: process.env.GROQ_MODEL ?? "qwen/qwen3.8-27b",
};

export async function POST(req: NextRequest) {
  let body: { caseId?: string; mode?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { caseId, mode } = body;

  if (mode !== "baseline" && mode !== "advanced") {
    return NextResponse.json(
      { error: "mode must be 'baseline' or 'advanced'" },
      { status: 400 },
    );
  }

  if (!caseId) {
    return NextResponse.json(
      { error: "caseId is required in request body" },
      { status: 400 },
    );
  }

  const evaluationCase = getEvaluationCase(caseId);
  if (!evaluationCase) {
    return NextResponse.json(
      { error: `Unknown evaluation case: ${caseId}` },
      { status: 400 },
    );
  }

  if (!hasGroqApiKey()) {
    return NextResponse.json(
      {
        error:
          "No Groq API keys configured. Add GROQ_API_KEY (and optional GROQ_API_KEY_2 … _5) to .env.",
      },
      { status: 500 },
    );
  }

  const config: RunConfig = {
    model: MODELS[mode],
    maxTokens: 8192,
    temperature: 0.1,
    phases:
      mode === "advanced" ? ["scan", "trace", "verify"] : ["single"],
  };

  const run: Run = {
    id: generateRunId(mode, evaluationCase.id),
    mode: mode as RunMode,
    target: evaluationCase.fixturePath,
    status: "pending",
    startedAt: null,
    completedAt: null,
    error: null,
    config,
  };

  createRun(run);

  // Fire-and-forget: kick off the pipeline in the background. The SSE stream
  // route subscribes to the in-process publisher and streams events live.
  void runPipeline(run);

  return NextResponse.json(
    { runId: run.id, status: run.status },
    { status: 201 },
  );
}
