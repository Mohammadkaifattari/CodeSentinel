/**
 * Compute and print comparison metrics for all evaluation cases.
 *
 * Usage: node --env-file=.env -r ./scripts/preload-cli.cjs ./node_modules/tsx/dist/cli.mjs scripts/evaluate.ts
 */

import { listRuns, listFindings } from "../lib/persistence/repos";
import { listEvaluationCases } from "../lib/eval/fixtures";
import { computeCaseOutcome, buildComparison } from "../lib/eval/metrics";
import { selectLatestRunPair } from "../lib/eval/run-pairs";
import { persistEvalResults } from "../lib/eval/persist-results";

function main() {
  const cases = listEvaluationCases();
  const allRuns = listRuns();

  console.log("\nCodeSentinel — Evaluation Results\n");

  // Group runs by target
  const runsByTarget = new Map<string, typeof allRuns>();
  for (const run of allRuns) {
    if (run.status !== "completed" && run.status !== "completed_with_errors") continue;
    const arr = runsByTarget.get(run.target) ?? [];
    arr.push(run);
    runsByTarget.set(run.target, arr);
  }

  const baselineOutcomes = [];
  const advancedOutcomes = [];
  let caseCount = 0;

  for (const evalCase of cases) {
    const runs = runsByTarget.get(evalCase.fixturePath) ?? [];
    const { baseline, advanced } = selectLatestRunPair(runs);

    if (!baseline || !advanced) {
      console.log(`  ${evalCase.id} (${evalCase.name}): skipped — missing ${!baseline ? "baseline" : "advanced"} run`);
      continue;
    }

    caseCount++;

    const baselineFindings = listFindings(baseline.id);
    const advancedFindings = listFindings(advanced.id);

    const baselineDuration =
      baseline.startedAt && baseline.completedAt
        ? baseline.completedAt - baseline.startedAt
        : 0;
    const advancedDuration =
      advanced.startedAt && advanced.completedAt
        ? advanced.completedAt - advanced.startedAt
        : 0;

    const baselineOutcome = computeCaseOutcome(
      evalCase,
      baseline.id,
      baselineFindings,
      baselineDuration,
      tokenTotal(baseline),
    );
    const advancedOutcome = computeCaseOutcome(
      evalCase,
      advanced.id,
      advancedFindings,
      advancedDuration,
      tokenTotal(advanced),
    );

    baselineOutcomes.push(baselineOutcome);
    advancedOutcomes.push(advancedOutcome);

    // Per-case summary
    const bl = baselineOutcome;
    const ad = advancedOutcome;
    console.log(`  ${evalCase.id} (${evalCase.name})`);
    console.log(`    Baseline:  TP=${bl.truePositives}  FP=${bl.falsePositives}  FN=${bl.falseNegatives}  confirmed=${bl.confirmedCount}`);
    console.log(`    Advanced:  TP=${ad.truePositives}  FP=${ad.falsePositives}  FN=${ad.falseNegatives}  confirmed=${ad.confirmedCount}`);
    const improved =
      ad.truePositives > bl.truePositives || ad.falsePositives < bl.falsePositives
        ? "IMPROVED"
        : ad.truePositives < bl.truePositives || ad.falsePositives > bl.falsePositives
          ? "REGRESSED"
          : "TIE";
    console.log(`    Result:    ${improved}`);
    console.log();
  }

  if (caseCount === 0) {
    console.log("  No comparable runs found. Run `npx tsx scripts/run-all.ts` first.\n");
    return;
  }

  // Aggregate
  const comparison = buildComparison(cases, baselineOutcomes, advancedOutcomes);
  persistEvalResults(comparison);
  console.log("  (Results persisted to eval_results table)\n");

  console.log("─".repeat(72));
  console.log("\n  Aggregate Metrics\n");

  const fmt = (v: number | null, dec = 3) => (v === null ? "—" : v.toFixed(dec));

  const rows = [
    { label: "Precision", bl: comparison.baseline.precision, ad: comparison.advanced.precision },
    { label: "Recall", bl: comparison.baseline.recall, ad: comparison.advanced.recall },
    { label: "F1", bl: comparison.baseline.f1, ad: comparison.advanced.f1 },
    { label: "True positives", bl: comparison.baseline.totalTruePositives, ad: comparison.advanced.totalTruePositives },
    { label: "False positives", bl: comparison.baseline.totalFalsePositives, ad: comparison.advanced.totalFalsePositives },
    { label: "False negatives", bl: comparison.baseline.totalFalseNegatives, ad: comparison.advanced.totalFalseNegatives },
  ];

  const colW = 14;
  const labelW = 22;
  console.log(`  ${"Metric".padEnd(labelW)} ${"Baseline".padStart(colW)} ${"Advanced".padStart(colW)} ${"Delta".padStart(colW)}`);
  console.log(`  ${"─".repeat(labelW)} ${"─".repeat(colW)} ${"─".repeat(colW)} ${"─".repeat(colW)}`);

  for (const row of rows) {
    const blStr = fmt(row.bl);
    const adStr = fmt(row.ad);
    const delta =
      row.bl !== null && row.ad !== null
        ? (row.ad - row.bl) >= 0
          ? `+${(row.ad - row.bl).toFixed(3)}`
          : (row.ad - row.bl).toFixed(3)
        : "—";
    console.log(`  ${row.label.padEnd(labelW)} ${blStr.padStart(colW)} ${adStr.padStart(colW)} ${delta.padStart(colW)}`);
  }

  console.log(`\n  n=${comparison.n} evaluation case(s)\n`);
  console.log("─".repeat(72));
}

main();

function tokenTotal(run: { config: { promptTokens?: number; completionTokens?: number } }): number {
  return (run.config.promptTokens ?? 0) + (run.config.completionTokens ?? 0);
}
