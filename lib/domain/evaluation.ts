import type { Severity } from "./finding";

/**
 * A single evaluation case: one fixture repository with known planted
 * vulnerabilities (ground truth). The same cases run through both the baseline
 * and the advanced pipeline.
 */
export interface EvaluationCase {
  id: string;
  name: string;
  fixturePath: string;
  groundTruth: GroundTruthFinding[];
}

export interface GroundTruthFinding {
  title: string;
  category: string;
  severity: Severity;
  filePath: string;
  startLine: number;
  endLine: number;
  cwe: string | null;
}

/**
 * Outcome of a single mode (baseline | advanced) against a single case.
 */
export interface CaseOutcome {
  caseId: string;
  runId: string;
  truePositives: number;
  falsePositives: number;
  falseNegatives: number;
  confirmedCount: number;
  needsReviewCount: number;
  discardedCount: number;
  findingsPerTruePositive: number;
  wallClockMs: number;
  estimatedTokens: number;
  foundFindingIds: string[];
  discardedCandidateCount: number;
}

export interface CaseComparison {
  caseId: string;
  caseName: string;
  baseline: CaseOutcome;
  advanced: CaseOutcome;
  disagreement: "improved" | "regressed" | "tie";
}

export interface EvaluationMetrics {
  precision: number | null;
  recall: number | null;
  f1: number | null;
  totalTruePositives: number;
  totalFalsePositives: number;
  totalFalseNegatives: number;
  findingsPerTruePositive: number | null;
  avgWallClockMs: number | null;
  totalEstimatedTokens: number;
}

export interface ComparisonResult {
  baseline: EvaluationMetrics;
  advanced: EvaluationMetrics;
  cases: CaseComparison[];
  n: number;
}
