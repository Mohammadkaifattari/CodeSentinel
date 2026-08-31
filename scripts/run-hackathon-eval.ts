/**
 * Full hackathon evaluation: baseline + advanced on all fixtures, then metrics + exports.
 *
 * Usage: node --env-file=.env ./node_modules/tsx/dist/cli.mjs scripts/run-hackathon-eval.ts
 *
 * Designed for judges: sequential runs, key rotation, cooldowns between LLM calls.
 */

import { listEvaluationCases } from "../lib/eval/fixtures";
import { generateRunId } from "../lib/persistence/run-id";
import {
  createRun,
  getRun,
  listFindings,
  updateRunStatus,
} from "../lib/persistence/repos";
import { runPipeline } from "../lib/agent/run";
import { groqKeyCount } from "../lib/agent/groq-keys";
import type { Run, RunConfig, RunMode } from "../lib/domain/run";
import { execSync } from "node:child_process";

const MODEL = process.env.GROQ_MODEL ?? "qwen/qwen3.8-27b";
const COOLDOWN_MS = Number(process.env.RUN_COOLDOWN_MS ?? 60_000);

async function main() {
  const cases = listEvaluationCases();
  const modes: RunMode[] = ["baseline", "advanced"];

  console.log("\n══════════════════════════════════════════════════════════");
  console.log("  CodeSentinel — Hackathon evaluation batch");
  console.log("══════════════════════════════════════════════════════════\n");
  console.log(`  Model:    ${MODEL}`);
  console.log(`  Keys:     ${groqKeyCount()} Groq API key(s)`);
  console.log(`  Cooldown: ${COOLDOWN_MS / 1000}s between runs`);
  console.log(`  Cases:    ${cases.map((c) => c.id).join(", ")}\n`);

  if (groqKeyCount() === 0) {
    throw new Error("No Groq API keys in .env — set GROQ_API_KEY and optional _2 … _5");
  }

  const results: Array<{
    caseId: string;
    mode: RunMode;
    runId: string;
    status: string;
    findings: number;
    seconds: number;
  }> = [];

  for (const evalCase of cases) {
    for (const mode of modes) {
      const run = await executeRun(evalCase.id, evalCase.fixturePath, evalCase.name, mode);
      results.push(run);
      console.log(`  (cooldown ${COOLDOWN_MS / 1000}s)\n`);
      await sleep(COOLDOWN_MS);
    }
  }

  console.log("──────────────────────────────────────────────────────────");
  console.log("  Run summary\n");
  for (const r of results) {
    const icon = r.status.startsWith("completed") ? "✓" : "✗";
    console.log(
      `  ${icon} ${r.caseId.padEnd(8)} ${r.mode.padEnd(8)} ${r.runId}  ${r.findings} findings  ${r.seconds}s  ${r.status}`,
    );
  }

  console.log("\n  Running evaluate.ts …\n");
  execSync(
    "node --env-file=.env ./node_modules/tsx/dist/cli.mjs scripts/evaluate.ts",
    { stdio: "inherit", cwd: process.cwd() },
  );

  console.log("\n  Exporting trajectories …\n");
  execSync(
    "node --env-file=.env ./node_modules/tsx/dist/cli.mjs scripts/export-trajectories.ts",
    { stdio: "inherit", cwd: process.cwd() },
  );

  console.log("\n══════════════════════════════════════════════════════════");
  console.log("  Done. Open http://localhost:3000/compare for judges.");
  console.log("══════════════════════════════════════════════════════════\n");
}

async function executeRun(
  caseId: string,
  target: string,
  name: string,
  mode: RunMode,
): Promise<{
  caseId: string;
  mode: RunMode;
  runId: string;
  status: string;
  findings: number;
  seconds: number;
}> {
  const config: RunConfig = {
    model: MODEL,
    maxTokens: 8192,
    temperature: 0.1,
    phases: mode === "advanced" ? ["scan", "trace", "verify"] : ["single"],
  };

  const run: Run = {
    id: generateRunId(mode, caseId),
    mode,
    target,
    status: "pending",
    startedAt: null,
    completedAt: null,
    error: null,
    config,
  };

  createRun(run);
  const label = `${caseId} (${name}) — ${mode}`;
  process.stdout.write(`  ▶ ${label} … `);

  const start = Date.now();
  try {
    await runPipeline(run);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    updateRunStatus(run.id, "failed", null, msg);
  }

  const final = getRun(run.id);
  const findings = listFindings(run.id).length;
  const seconds = Math.round((Date.now() - start) / 1000);
  const status = final?.error ? `${final.status} — ${final.error}` : (final?.status ?? "unknown");

  console.log(`${final?.status ?? "unknown"} (${seconds}s, ${findings} findings)`);
  if (final?.error) {
    console.log(`    error: ${final.error.slice(0, 200)}`);
  }

  return { caseId, mode, runId: run.id, status, findings, seconds };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

main().catch((err) => {
  console.error("\nFatal:", err instanceof Error ? err.message : err);
  process.exit(1);
});
