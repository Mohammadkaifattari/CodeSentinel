/**
 * Re-run advanced mode only on all fixtures (with rate-limit cooldown).
 * Usage: node --env-file=.env ./node_modules/tsx/dist/cli.mjs scripts/run-advanced-only.ts
 */

import Database from "better-sqlite3";
import path from "node:path";
import { listEvaluationCases } from "../lib/eval/fixtures";

const API_BASE = process.env.CODESENTINEL_API ?? "http://localhost:3000";
const DB_PATH = path.join(process.cwd(), "data", "codesentinel.db");
const POLL_MS = 2000;
const TIMEOUT_MS = 20 * 60 * 1000;
const BETWEEN_RUNS_MS = 25_000;

async function main() {
  const cases = listEvaluationCases();
  const db = new Database(DB_PATH, { readonly: true });
  const stmt = db.prepare(`SELECT status, error FROM runs WHERE id = ?`);

  console.log(`\nCodeSentinel — advanced-only batch (${API_BASE})\n`);

  for (const evalCase of cases) {
    const res = await fetch(`${API_BASE}/api/runs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ caseId: evalCase.id, mode: "advanced" }),
    });
    const body = (await res.json()) as { runId?: string; error?: string };
    if (!res.ok) {
      throw new Error(`${evalCase.id}: ${body.error ?? res.statusText}`);
    }
    const runId = body.runId!;
    console.log(`  Started ${runId} (advanced) — ${evalCase.id}`);
    const status = await waitForRun(stmt, runId);
    console.log(`  → ${status}`);
    console.log(`  (cooldown ${BETWEEN_RUNS_MS / 1000}s)`);
    await sleep(BETWEEN_RUNS_MS);
  }

  db.close();
  console.log("\nAdvanced runs complete.\n");
}

async function waitForRun(
  stmt: Database.Statement,
  runId: string,
): Promise<string> {
  const start = Date.now();
  while (Date.now() - start < TIMEOUT_MS) {
    const row = stmt.get(runId) as { status: string; error: string | null } | undefined;
    if (!row) throw new Error(`Run ${runId} not found`);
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
  throw new Error(`Timed out waiting for ${runId}`);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

main().catch((err) => {
  console.error("Fatal:", err instanceof Error ? err.message : err);
  process.exit(1);
});
