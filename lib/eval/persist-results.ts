/**
 * Persist evaluation metrics from the latest comparable runs into SQLite.
 */
import type { CaseComparison, ComparisonResult } from "../domain/evaluation";
import {
  clearEvalResults,
  insertEvalResult,
} from "../persistence/repos";

export function persistEvalResults(comparison: ComparisonResult): void {
  if (comparison.cases.length === 0) return;

  const baselineRunId = comparison.cases[0].baseline.runId;
  const advancedRunId = comparison.cases[0].advanced.runId;

  clearEvalResults();

  for (const caseCmp of comparison.cases) {
    persistCaseMetrics(caseCmp, baselineRunId, advancedRunId);
  }

  persistAggregateMetrics(comparison, baselineRunId, advancedRunId);
}

function persistCaseMetrics(
  caseCmp: CaseComparison,
  baselineRunId: string,
  advancedRunId: string,
): void {
  const metrics: Array<{
    name: string;
    baseline: number;
    advanced: number;
  }> = [
    {
      name: "true_positives",
      baseline: caseCmp.baseline.truePositives,
      advanced: caseCmp.advanced.truePositives,
    },
    {
      name: "false_positives",
      baseline: caseCmp.baseline.falsePositives,
      advanced: caseCmp.advanced.falsePositives,
    },
    {
      name: "false_negatives",
      baseline: caseCmp.baseline.falseNegatives,
      advanced: caseCmp.advanced.falseNegatives,
    },
    {
      name: "confirmed_count",
      baseline: caseCmp.baseline.confirmedCount,
      advanced: caseCmp.advanced.confirmedCount,
    },
    {
      name: "wall_clock_ms",
      baseline: caseCmp.baseline.wallClockMs,
      advanced: caseCmp.advanced.wallClockMs,
    },
    {
      name: "estimated_tokens",
      baseline: caseCmp.baseline.estimatedTokens,
      advanced: caseCmp.advanced.estimatedTokens,
    },
  ];

  for (const m of metrics) {
    insertEvalResult({
      baselineRunId,
      advancedRunId,
      caseId: caseCmp.caseId,
      metricName: m.name,
      baselineValue: m.baseline,
      advancedValue: m.advanced,
      delta: m.advanced - m.baseline,
    });
  }
}

function persistAggregateMetrics(
  comparison: ComparisonResult,
  baselineRunId: string,
  advancedRunId: string,
): void {
  const aggregateMetrics: Array<{
    name: string;
    baseline: number | null;
    advanced: number | null;
  }> = [
    { name: "precision", baseline: comparison.baseline.precision, advanced: comparison.advanced.precision },
    { name: "recall", baseline: comparison.baseline.recall, advanced: comparison.advanced.recall },
    { name: "f1", baseline: comparison.baseline.f1, advanced: comparison.advanced.f1 },
    {
      name: "total_true_positives",
      baseline: comparison.baseline.totalTruePositives,
      advanced: comparison.advanced.totalTruePositives,
    },
    {
      name: "total_false_positives",
      baseline: comparison.baseline.totalFalsePositives,
      advanced: comparison.advanced.totalFalsePositives,
    },
    {
      name: "total_false_negatives",
      baseline: comparison.baseline.totalFalseNegatives,
      advanced: comparison.advanced.totalFalseNegatives,
    },
    {
      name: "total_estimated_tokens",
      baseline: comparison.baseline.totalEstimatedTokens,
      advanced: comparison.advanced.totalEstimatedTokens,
    },
  ];

  for (const m of aggregateMetrics) {
    insertEvalResult({
      baselineRunId,
      advancedRunId,
      caseId: "_aggregate",
      metricName: m.name,
      baselineValue: m.baseline,
      advancedValue: m.advanced,
      delta:
        m.baseline !== null && m.advanced !== null
          ? m.advanced - m.baseline
          : null,
    });
  }
}
