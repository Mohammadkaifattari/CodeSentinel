import { describe, expect, it } from "vitest";
import {
  computeCaseOutcome,
  aggregateMetrics,
  buildComparison,
} from "./metrics";
import type { EvaluationCase } from "@/lib/domain/evaluation";
import type { Finding } from "@/lib/domain/finding";

const makeCase = (overrides?: Partial<EvaluationCase>): EvaluationCase => ({
  id: "TEST-001",
  name: "Test Case",
  fixturePath: "fixtures/test",
  groundTruth: [
    {
      title: "SQL injection in search",
      category: "sql_injection",
      severity: "critical",
      filePath: "app.ts",
      startLine: 10,
      endLine: 12,
      cwe: "CWE-89",
    },
  ],
  ...overrides,
});

function makeFinding(overrides: Partial<Finding> = {}): Finding {
  const base = {
    id: `f-${Math.random().toString(36).slice(2, 8)}`,
    runId: "run-1",
    severity: "critical" as const,
    title: "SQL injection",
    category: "sql_injection" as const,
    cwe: "CWE-89",
    filePath: "app.ts",
    startLine: 10,
    endLine: 12,
    severityReasoning: "Critical because data exposure",
    createdAt: Date.now(),
    evidence: [],
  };
  return {
    ...base,
    verificationState: "confirmed",
    discardReason: null,
    remediation: "Use parameterized queries",
    ...overrides,
  } as Finding;
}

function makeDiscardedFinding(
  overrides: Partial<Finding> = {},
): Finding {
  const base = {
    id: `f-${Math.random().toString(36).slice(2, 8)}`,
    runId: "run-1",
    severity: "low" as const,
    title: "False positive",
    category: "other" as const,
    cwe: null,
    filePath: "utils.ts",
    startLine: 5,
    endLine: 5,
    severityReasoning: "Not exploitable",
    createdAt: Date.now(),
    evidence: [],
  };
  return {
    ...base,
    verificationState: "discarded",
    discardReason: "Not reachable",
    remediation: null,
    ...overrides,
  } as Finding;
}

describe("computeCaseOutcome", () => {
  it("computes true positives when finding matches ground truth", () => {
    const evalCase = makeCase();
    const findings = [makeFinding()];
    const outcome = computeCaseOutcome(evalCase, "run-1", findings, 5000, 1000);

    expect(outcome.truePositives).toBe(1);
    expect(outcome.falsePositives).toBe(0);
    expect(outcome.falseNegatives).toBe(0);
    expect(outcome.confirmedCount).toBe(1);
  });

  it("computes false positives when confirmed finding does not match ground truth", () => {
    const evalCase = makeCase();
    const findings = [
      makeFinding({
        category: "xss",
        filePath: "other.ts",
        startLine: 1,
        endLine: 3,
      }),
    ];
    const outcome = computeCaseOutcome(evalCase, "run-1", findings, 5000, 1000);

    expect(outcome.truePositives).toBe(0);
    expect(outcome.falsePositives).toBe(1);
    expect(outcome.falseNegatives).toBe(1);
  });

  it("computes false negatives when no findings match ground truth", () => {
    const evalCase = makeCase();
    const outcome = computeCaseOutcome(evalCase, "run-1", [], 5000, 0);

    expect(outcome.truePositives).toBe(0);
    expect(outcome.falsePositives).toBe(0);
    expect(outcome.falseNegatives).toBe(1);
  });

  it("counts discarded findings separately", () => {
    const evalCase = makeCase();
    const findings = [makeFinding(), makeDiscardedFinding()];
    const outcome = computeCaseOutcome(evalCase, "run-1", findings, 5000, 1000);

    expect(outcome.confirmedCount).toBe(1);
    expect(outcome.discardedCount).toBe(1);
  });

  it("handles multiple ground truth entries", () => {
    const evalCase = makeCase({
      groundTruth: [
        {
          title: "SQLi 1",
          category: "sql_injection",
          severity: "critical",
          filePath: "app.ts",
          startLine: 10,
          endLine: 12,
          cwe: "CWE-89",
        },
        {
          title: "SQLi 2",
          category: "sql_injection",
          severity: "high",
          filePath: "app.ts",
          startLine: 20,
          endLine: 22,
          cwe: "CWE-89",
        },
      ],
    });
    const findings = [
      makeFinding({ startLine: 10, endLine: 12 }),
      makeFinding({ startLine: 20, endLine: 22, severity: "high" }),
    ];
    const outcome = computeCaseOutcome(evalCase, "run-1", findings, 5000, 2000);

    expect(outcome.truePositives).toBe(2);
    expect(outcome.falsePositives).toBe(0);
    expect(outcome.falseNegatives).toBe(0);
  });

  it("records wall clock and token counts", () => {
    const evalCase = makeCase();
    const outcome = computeCaseOutcome(evalCase, "run-1", [], 10000, 5000);

    expect(outcome.wallClockMs).toBe(10000);
    expect(outcome.estimatedTokens).toBe(5000);
  });
});

describe("aggregateMetrics", () => {
  it("returns nulls for empty outcomes", () => {
    const m = aggregateMetrics([]);
    expect(m.precision).toBeNull();
    expect(m.recall).toBeNull();
    expect(m.f1).toBeNull();
  });

  it("computes precision, recall, F1 from aggregated TP/FP/FN", () => {
    const m = aggregateMetrics([
      {
        caseId: "c1",
        runId: "r1",
        truePositives: 8,
        falsePositives: 2,
        falseNegatives: 1,
        confirmedCount: 10,
        needsReviewCount: 0,
        discardedCount: 0,
        findingsPerTruePositive: 1.25,
        wallClockMs: 5000,
        estimatedTokens: 1000,
        foundFindingIds: [],
        discardedCandidateCount: 0,
      },
    ]);

    expect(m.precision).toBeCloseTo(0.8, 5);
    expect(m.recall).toBeCloseTo(0.8888, 3);
    expect(m.f1).toBeCloseTo(0.8421, 3);
    expect(m.totalTruePositives).toBe(8);
    expect(m.totalFalsePositives).toBe(2);
    expect(m.totalFalseNegatives).toBe(1);
  });

  it("handles perfect precision (no false positives)", () => {
    const m = aggregateMetrics([
      {
        caseId: "c1",
        runId: "r1",
        truePositives: 5,
        falsePositives: 0,
        falseNegatives: 2,
        confirmedCount: 5,
        needsReviewCount: 0,
        discardedCount: 0,
        findingsPerTruePositive: 1,
        wallClockMs: 3000,
        estimatedTokens: 500,
        foundFindingIds: [],
        discardedCandidateCount: 0,
      },
    ]);

    expect(m.precision).toBe(1);
    expect(m.recall).toBeCloseTo(0.714, 2);
    expect(m.f1).toBeCloseTo(0.833, 2);
  });

  it("handles perfect recall (no false negatives)", () => {
    const m = aggregateMetrics([
      {
        caseId: "c1",
        runId: "r1",
        truePositives: 3,
        falsePositives: 4,
        falseNegatives: 0,
        confirmedCount: 7,
        needsReviewCount: 0,
        discardedCount: 0,
        findingsPerTruePositive: 2.33,
        wallClockMs: 2000,
        estimatedTokens: 300,
        foundFindingIds: [],
        discardedCandidateCount: 0,
      },
    ]);

    expect(m.precision).toBeCloseTo(0.428, 2);
    expect(m.recall).toBe(1);
  });

  it("aggregates multiple cases", () => {
    const m = aggregateMetrics([
      {
        caseId: "c1",
        runId: "r1",
        truePositives: 3,
        falsePositives: 1,
        falseNegatives: 0,
        confirmedCount: 4,
        needsReviewCount: 0,
        discardedCount: 0,
        findingsPerTruePositive: 1.33,
        wallClockMs: 5000,
        estimatedTokens: 1000,
        foundFindingIds: [],
        discardedCandidateCount: 0,
      },
      {
        caseId: "c2",
        runId: "r2",
        truePositives: 2,
        falsePositives: 1,
        falseNegatives: 1,
        confirmedCount: 3,
        needsReviewCount: 0,
        discardedCount: 0,
        findingsPerTruePositive: 1.5,
        wallClockMs: 4000,
        estimatedTokens: 800,
        foundFindingIds: [],
        discardedCandidateCount: 0,
      },
    ]);

    expect(m.totalTruePositives).toBe(5);
    expect(m.totalFalsePositives).toBe(2);
    expect(m.totalFalseNegatives).toBe(1);
    expect(m.precision).toBeCloseTo(0.714, 2);
    expect(m.recall).toBeCloseTo(0.833, 2);
    expect(m.totalEstimatedTokens).toBe(1800);
    expect(m.avgWallClockMs).toBe(4500);
  });
});

describe("buildComparison", () => {
  it("builds a comparison from baseline and advanced outcomes", () => {
    const evalCase = makeCase();
    const baselineOutcomes = [
      {
        caseId: "TEST-001",
        runId: "bl-1",
        truePositives: 1,
        falsePositives: 2,
        falseNegatives: 0,
        confirmedCount: 3,
        needsReviewCount: 0,
        discardedCount: 0,
        findingsPerTruePositive: 3,
        wallClockMs: 5000,
        estimatedTokens: 1000,
        foundFindingIds: [],
        discardedCandidateCount: 0,
      },
    ];
    const advancedOutcomes = [
      {
        caseId: "TEST-001",
        runId: "ad-1",
        truePositives: 1,
        falsePositives: 0,
        falseNegatives: 0,
        confirmedCount: 1,
        needsReviewCount: 0,
        discardedCount: 2,
        findingsPerTruePositive: 1,
        wallClockMs: 8000,
        estimatedTokens: 2000,
        foundFindingIds: [],
        discardedCandidateCount: 0,
      },
    ];

    const comparison = buildComparison(
      [evalCase],
      baselineOutcomes,
      advancedOutcomes,
    );

    expect(comparison.n).toBe(1);
    expect(comparison.cases).toHaveLength(1);
    expect(comparison.cases[0].disagreement).toBe("improved");
    expect(comparison.baseline.precision).toBeCloseTo(0.333, 2);
    expect(comparison.advanced.precision).toBe(1);
  });

  it("detects regression", () => {
    const evalCase = makeCase();
    const baselineOutcomes = [
      {
        caseId: "TEST-001",
        runId: "bl-1",
        truePositives: 1,
        falsePositives: 0,
        falseNegatives: 0,
        confirmedCount: 1,
        needsReviewCount: 0,
        discardedCount: 0,
        findingsPerTruePositive: 1,
        wallClockMs: 5000,
        estimatedTokens: 1000,
        foundFindingIds: [],
        discardedCandidateCount: 0,
      },
    ];
    const advancedOutcomes = [
      {
        caseId: "TEST-001",
        runId: "ad-1",
        truePositives: 0,
        falsePositives: 1,
        falseNegatives: 1,
        confirmedCount: 1,
        needsReviewCount: 0,
        discardedCount: 0,
        findingsPerTruePositive: 0,
        wallClockMs: 8000,
        estimatedTokens: 2000,
        foundFindingIds: [],
        discardedCandidateCount: 0,
      },
    ];

    const comparison = buildComparison(
      [evalCase],
      baselineOutcomes,
      advancedOutcomes,
    );

    expect(comparison.cases[0].disagreement).toBe("regressed");
  });

  it("detects tie", () => {
    const evalCase = makeCase();
    const outcome = {
      caseId: "TEST-001",
      runId: "r-1",
      truePositives: 1,
      falsePositives: 0,
      falseNegatives: 0,
      confirmedCount: 1,
      needsReviewCount: 0,
      discardedCount: 0,
      findingsPerTruePositive: 1,
      wallClockMs: 5000,
      estimatedTokens: 1000,
      foundFindingIds: [],
      discardedCandidateCount: 0,
    };

    const comparison = buildComparison(
      [evalCase],
      [{ ...outcome, runId: "bl-1" }],
      [{ ...outcome, runId: "ad-1" }],
    );

    expect(comparison.cases[0].disagreement).toBe("tie");
  });

  it("skips cases where one side has no outcome", () => {
    const evalCase = makeCase();
    const otherCase = makeCase({ id: "TEST-002", name: "Other" });
    const baselineOutcomes = [
      {
        caseId: "TEST-001",
        runId: "bl-1",
        truePositives: 1,
        falsePositives: 0,
        falseNegatives: 0,
        confirmedCount: 1,
        needsReviewCount: 0,
        discardedCount: 0,
        findingsPerTruePositive: 1,
        wallClockMs: 5000,
        estimatedTokens: 1000,
        foundFindingIds: [],
        discardedCandidateCount: 0,
      },
    ];

    const comparison = buildComparison(
      [evalCase, otherCase],
      baselineOutcomes,
      [],
    );

    expect(comparison.n).toBe(0);
    expect(comparison.cases).toHaveLength(0);
  });
});
