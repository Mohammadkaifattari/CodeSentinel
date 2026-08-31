/**
 * Run both baseline and advanced pipelines on all evaluation fixtures.
 *
 * Usage: node --env-file=.env -r ./scripts/preload-cli.cjs ./node_modules/tsx/dist/cli.mjs scripts/run-all.ts
 *
 * Requires GROQ_API_KEY in environment or .env.
 * Each run executes sequentially; polls until complete.
 */

import { listEvaluationCases } from "../lib/eval/fixtures";
import { createRun, getRun, updateRunStatus } from "../lib/persistence/repos";
import { runPipeline } from "../lib/agent/run";
import { generateRunId } from "../lib/persistence/run-id";
import type { Run, RunConfig } from "../lib/domain/run";

const MODEL = process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile";

async function main() {
  const cases = listEvaluationCases();
  const modes = ["baseline", "advanced"] as const;

  console.log(`\nCodeSentinel — Running ${cases.length} cases × ${modes.length} modes\n`);
  console.log(`Model: ${MODEL}`);
  console.log(`Cases: ${cases.map((c) => c.id).join(", ")}\n`);

  const runs: Run[] = [];

  for (const evalCase of cases) {
    for (const mode of modes) {
      const config: RunConfig = {
        model: MODEL,
        maxTokens: 8192,
        temperature: 0.1,
        phases: mode === "advanced" ? ["scan", "trace", "verify"] : ["single"],
      };

      const run: Run = {
        id: generateRunId(mode, evalCase.id),
        mode,
        target: evalCase.fixturePath,
        status: "pending",
        startedAt: null,
        completedAt: null,
        error: null,
        config,
      };

      createRun(run);
      runs.push(run);
      console.log(`  Created run ${run.id} (${mode}) for ${evalCase.id} — ${evalCase.name}`);
    }
  }

  console.log(`\nStarting ${runs.length} runs...\n`);

  // Run sequentially to avoid rate limits
  for (const run of runs) {
    const label = `${run.mode.padEnd(8)} ${run.target}`;
    process.stdout.write(`  ${label} ... `);
    const start = Date.now();
    try {
      await runPipeline(run);
      const elapsed = ((Date.now() - start) / 1000).toFixed(1);
      const finalRun = getRun(run.id);
      const status = finalRun?.status ?? "unknown";
      console.log(`${status} (${elapsed}s)`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.log(`FAILED — ${msg}`);
      updateRunStatus(run.id, "failed", null, msg);
    }
  }

  console.log(`\nAll runs complete. Run \`npx tsx scripts/evaluate.ts\` to see results.\n`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
