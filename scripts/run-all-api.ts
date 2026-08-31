/**
 * Run baseline + advanced on all fixtures via the Next.js API.
 *
 * Usage (dev server must be running on port 3000):
 *   node --env-file=.env ./node_modules/tsx/dist/cli.mjs scripts/run-all-api.ts
 */

import Database from "better-sqlite3";
import path from "node:path";
import { listEvaluationCases } from "../lib/eval/fixtures";

const API_BASE = process.env.CODESENTINEL_API ?? "http://localhost:3000";
const DB_PATH = path.join(process.cwd(), "data", "codesentinel.db");
const POLL_MS = 2000;
const TIMEOUT_MS = 15 * 60 * 1000;
const BETWEEN_RUNS_MS = 20_000;

async function main() {
  const cases = listEvaluationCases();
  const modes = ["baseline", "advanced"] as const;
  const created: Array<{ runId: string; mode: string; caseId: string }> = [];

  console.log(`\nCodeSentinel — API batch run (${API_BASE})\n`);

  const db = new Database(DB_PATH, { readonly: true });
  const stmt = db.prepare(`SELECT status, error FROM runs WHERE id = ?`);

  for (const evalCase of cases) {
    for (const mode of modes) {
      const res = await fetch(`${API_BASE}/api/runs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId: evalCase.id, mode }),
      });
      const body = (await res.json()) as { runId?: string; error?: string };
      if (!res.ok) {
        throw new Error(`${evalCase.id} ${mode}: ${body.error ?? res.statusText}`);
      }
      const runId = body.runId!;
      console.log(`  Started ${runId} (${mode}) — ${evalCase.id}`);
      const status = await waitForRun(db, stmt, runId);
      console.log(`  → ${status}`);
      created.push({ runId, mode, caseId: evalCase.id });
      console.log(`  (waiting ${BETWEEN_RUNS_MS / 1000}s for rate limit cooldown)`);
      await sleep(BETWEEN_RUNS_MS);
    }
  }

  db.close();
  console.log(`\nAll ${created.length} runs complete. Run evaluate next.\n`);
}

async function waitForRun(
  db: Database.Database,
  stmt: Database.Statement,
  runId: string,
): Promise<string> {
  const start = Date.now();
  while (Date.now() - start < TIMEOUT_MS) {
    const row = stmt.get(runId) as { status: string; error: string | null } | undefined;
    if (!row) throw new Error(`Run ${runId} not found in database`);
    if (
      row.status === "completed" ||
      row.status === "completed_with_errors" ||
      row.status === "failed" ||
      row.status === "cancelled"
    ) {
      return row.error ? `${row.status} — ${row.error}` : row.status;
    }
    await sleep(POLL_MS);
  }
  throw new Error(`Timed out waiting for run ${runId}`);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

main().catch((err) => {
  console.error("Fatal:", err instanceof Error ? err.message : err);
  process.exit(1);
});
