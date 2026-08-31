/**
 * Quick smoke test: one advanced run on FIX-001 using all configured Groq keys.
 * Usage: node --env-file=.env ./node_modules/tsx/dist/cli.mjs scripts/test-one-advanced.ts
 */

import { getEvaluationCase } from "../lib/eval/fixtures";
import { generateRunId } from "../lib/persistence/run-id";
import { createRun, getRun, listFindings } from "../lib/persistence/repos";
import { runPipeline } from "../lib/agent/run";
import { groqKeyCount } from "../lib/agent/groq-keys";
import type { Run, RunConfig } from "../lib/domain/run";

async function main() {
  console.log(`\nGroq keys loaded: ${groqKeyCount()}\n`);

  const evalCase = getEvaluationCase("FIX-001");
  if (!evalCase) throw new Error("FIX-001 not found");

  const config: RunConfig = {
    model: process.env.GROQ_MODEL ?? "qwen/qwen3.8-27b",
    maxTokens: 8192,
    temperature: 0.1,
    phases: ["scan", "trace", "verify"],
  };

  const run: Run = {
    id: generateRunId("advanced", evalCase.id),
    mode: "advanced",
    target: evalCase.fixturePath,
    status: "pending",
    startedAt: null,
    completedAt: null,
    error: null,
    config,
  };

  createRun(run);
  console.log(`Running advanced ${evalCase.id} → ${run.id}`);
  const start = Date.now();

  await runPipeline(run);

  const final = getRun(run.id);
  const findings = listFindings(run.id);
  const elapsed = ((Date.now() - start) / 1000).toFixed(1);

  console.log(`Status:   ${final?.status}`);
  if (final?.error) console.log(`Error:    ${final.error}`);
  console.log(`Findings: ${findings.length}`);
  console.log(
    `Tokens:   ${final?.config.promptTokens ?? 0} prompt + ${final?.config.completionTokens ?? 0} completion`,
  );
  console.log(`Elapsed:  ${elapsed}s\n`);
}

main().catch((err) => {
  console.error("Failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
