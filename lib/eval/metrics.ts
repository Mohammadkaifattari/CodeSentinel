import type {
  EvaluationCase,
  CaseOutcome,
  EvaluationMetrics,
  CaseComparison,
  ComparisonResult,
} from "@/lib/domain/evaluation";
import type { Finding } from "@/lib/domain/finding";

/**
 * Evaluation metrics computed from run findings against known ground truth.
 * All reported numbers derive from actual run data and the checked-in ground
 * truth — never hardcoded.
 */

export function computeCaseOutcome(
  caseDef: EvaluationCase,
  runId: string,
  findings: Finding[],
  wallClockMs: number,
  estimatedTokens: number,
): CaseOutcome {
  const confirmed = findings.filter(
    (f) => f.verificationState === "confirmed",
  );

  // A finding is a true positive if it matches ground truth by category and
  // overlapping location in the same file.
  let truePositives = 0;
  const foundFindingIds: string[] = [];

  for (const ground of caseDef.groundTruth) {
    const hit = confirmed.find(
      (f) =>
        f.category === ground.category &&
        f.filePath === ground.filePath &&
        overlaps(f.startLine, f.endLine, ground.startLine, ground.endLine),
    );
    if (hit) {
      truePositives++;
      foundFindingIds.push(hit.id);
    }
  }

  const falsePositives = Math.max(
    0,
    confirmed.length - truePositives,
  );
  const falseNegatives = Math.max(
    0,
    caseDef.groundTruth.length - truePositives,
  );

  return {
    caseId: caseDef.id,
    runId,
    truePositives,
    falsePositives,
    falseNegatives,
    confirmedCount: confirmed.length,
    needsReviewCount: findings.filter(
      (f) => f.verificationState === "needs_review",
    ).length,
    discardedCount: findings.filter(
      (f) => f.verificationState === "discarded",
    ).length,
    findingsPerTruePositive:
      truePositives === 0 ? 0 : confirmed.length / truePositives,
    wallClockMs,
    estimatedTokens,
    foundFindingIds,
    discardedCandidateCount: 0,
  };
}

export function aggregateMetrics(
  outcomes: CaseOutcome[],
): EvaluationMetrics {
  if (outcomes.length === 0) {
    return {
      precision: null,
      recall: null,
      f1: null,
      totalTruePositives: 0,
      totalFalsePositives: 0,
      totalFalseNegatives: 0,
      findingsPerTruePositive: null,
      avgWallClockMs: null,
      totalEstimatedTokens: 0,
    };
  }

  const tp = outcomes.reduce((a, o) => a + o.truePositives, 0);
  const fp = outcomes.reduce((a, o) => a + o.falsePositives, 0);
  const fn = outcomes.reduce((a, o) => a + o.falseNegatives, 0);
  const confirmed = outcomes.reduce((a, o) => a + o.confirmedCount, 0);

  const precision = tp + fp === 0 ? null : tp / (tp + fp);
  const recall = tp + fn === 0 ? null : tp / (tp + fn);
  const f1 =
    precision === null || recall === null || precision + recall === 0
      ? null
      : (2 * precision * recall) / (precision + recall);

  return {
    precision,
    recall,
    f1,
    totalTruePositives: tp,
    totalFalsePositives: fp,
    totalFalseNegatives: fn,
    findingsPerTruePositive: tp === 0 ? null : confirmed / tp,
    avgWallClockMs:
      outcomes.reduce((a, o) => a + o.wallClockMs, 0) / outcomes.length,
    totalEstimatedTokens: outcomes.reduce(
      (a, o) => a + o.estimatedTokens,
      0,
    ),
  };
}

export function buildComparison(
  cases: EvaluationCase[],
  baselineOutcomes: CaseOutcome[],
  advancedOutcomes: CaseOutcome[],
): ComparisonResult {
  const caseComparisons: CaseComparison[] = cases
    .map((c) => {
      const bl = baselineOutcomes.find((o) => o.caseId === c.id);
      const ad = advancedOutcomes.find((o) => o.caseId === c.id);
      if (!bl || !ad) return null;
      const disagreement =
        ad.truePositives > bl.truePositives ||
        ad.falsePositives < bl.falsePositives
          ? "improved"
          : ad.truePositives < bl.truePositives ||
              ad.falsePositives > bl.falsePositives
            ? "regressed"
            : "tie";
      return { caseId: c.id, caseName: c.name, baseline: bl, advanced: ad, disagreement };
    })
    .filter((c): c is CaseComparison => c !== null);

  return {
    baseline: aggregateMetrics(baselineOutcomes),
    advanced: aggregateMetrics(advancedOutcomes),
    cases: caseComparisons,
    n: caseComparisons.length,
  };
}

function overlaps(a1: number, a2: number, b1: number, b2: number): boolean {
  return a1 <= b2 && b1 <= a2;
}
