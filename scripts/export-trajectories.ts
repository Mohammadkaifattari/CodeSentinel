/**
 * Export representative agent trajectories for hackathon submission.
 *
 * Usage: npx tsx scripts/export-trajectories.ts
 *
 * Writes JSONL files to data/trajectories/ for the latest completed
 * baseline and advanced run per evaluation case.
 */

import fs from "node:fs";
import path from "node:path";
import { listRuns, listEvents } from "../lib/persistence/repos";
import { listEvaluationCases } from "../lib/eval/fixtures";
import { selectLatestRunPair } from "../lib/eval/run-pairs";

const OUT_DIR = path.join(process.cwd(), "data", "trajectories");

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const cases = listEvaluationCases();
  const allRuns = listRuns();
  let exported = 0;

  console.log("\nCodeSentinel — Export trajectories\n");

  for (const evalCase of cases) {
    const targetRuns = allRuns.filter((r) => r.target === evalCase.fixturePath);
    const { baseline, advanced } = selectLatestRunPair(targetRuns);

    if (!baseline && !advanced) {
      console.log(`  ⚠ ${evalCase.id}: no completed run found for export`);
    }

    for (const run of [baseline, advanced]) {
      if (!run) continue;
      if (run.status !== "completed" && run.status !== "completed_with_errors") continue;
      const events = listEvents(run.id);
      if (events.length === 0) continue;

      const filename = `${evalCase.id}-${run.mode}-${run.id}.jsonl`;
      const filepath = path.join(OUT_DIR, filename);
      const lines = events.map((e) =>
        JSON.stringify({
          runId: run.id,
          mode: run.mode,
          caseId: evalCase.id,
          target: run.target,
          sequence: e.sequence,
          kind: e.kind,
          timestamp: new Date(e.timestamp).toISOString(),
          agent: e.agent,
          phase: e.phase,
          summary: e.summary,
          payload: e.payload,
        }),
      );

      fs.writeFileSync(filepath, lines.join("\n") + "\n", "utf-8");
      console.log(`  ${filename} (${events.length} events)`);
      exported++;
    }
  }

  if (exported === 0) {
    console.log("  No completed runs with events found. Run scripts/run-all.ts first.\n");
    return;
  }

  console.log(`\nExported ${exported} trajectory file(s) to ${OUT_DIR}\n`);
}

main();