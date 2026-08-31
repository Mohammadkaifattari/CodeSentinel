import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getRun,
  listFindings,
} from "@/lib/persistence/repos";
import { getEvaluationCase, listEvaluationCases } from "@/lib/eval/fixtures";
import { computeCaseOutcome, buildComparison } from "@/lib/eval/metrics";
import { VerdictHeader } from "@/components/compare/VerdictHeader";
import { MetricTable } from "@/components/compare/MetricTable";
import { CaseBreakdown } from "@/components/compare/CaseBreakdown";
import { MethodNote } from "@/components/compare/MethodNote";

export const dynamic = "force-dynamic";

export default async function ComparisonPage({
  params,
}: {
  params: Promise<{ baselineId: string; advancedId: string }>;
}) {
  const { baselineId, advancedId } = await params;
  const baselineRun = getRun(baselineId);
  const advancedRun = getRun(advancedId);
  if (!baselineRun || !advancedRun) notFound();

  if (baselineRun.target !== advancedRun.target) {
    notFound();
  }

  const caseOf = targetCaseOf(baselineRun.target);
  if (!caseOf) notFound();
  const evaluationCase = getEvaluationCase(caseOf);
  if (!evaluationCase) notFound();

  const baselineFindings = listFindings(baselineRun.id);
  const advancedFindings = listFindings(advancedRun.id);

  const baselineDuration =
    baselineRun.startedAt && baselineRun.completedAt
      ? baselineRun.completedAt - baselineRun.startedAt
      : 0;
  const advancedDuration =
    advancedRun.startedAt && advancedRun.completedAt
      ? advancedRun.completedAt - advancedRun.startedAt
      : 0;

  const baselineOutcome = computeCaseOutcome(
    evaluationCase,
    baselineRun.id,
    baselineFindings,
    baselineDuration,
    tokenTotal(baselineRun),
  );
  const advancedOutcome = computeCaseOutcome(
    evaluationCase,
    advancedRun.id,
    advancedFindings,
    advancedDuration,
    tokenTotal(advancedRun),
  );

  const comparison = buildComparison(
    [evaluationCase],
    [baselineOutcome],
    [advancedOutcome],
  );

  return (
    <div className="p-6 max-w-[72rem]">
      <div className="mb-4">
        <Link
          href="/compare"
          className="text-ui text-foreground-muted hover:text-accent transition-colors"
        >
          ← All comparisons
        </Link>
      </div>
      <header className="mb-6">
        <h1 className="font-display font-medium text-[var(--text-display)]">
          Baseline vs advanced
        </h1>
        <p className="mt-1 text-body text-foreground-muted">
          <span className="font-mono text-[var(--text-mono-sm)]">
            {baselineRun.id}
          </span>{" "}
          baseline vs{" "}
          <span className="font-mono text-[var(--text-mono-sm)]">
            {advancedRun.id}
          </span>{" "}
          advanced · target{" "}
          <span className="font-mono text-[var(--text-mono-sm)]">
            {baselineRun.target}
          </span>{" "}
          · case{" "}
          <span className="font-mono text-[var(--text-mono-sm)]">
            {evaluationCase.id}
          </span>{" "}
          ({evaluationCase.name})
        </p>
      </header>

      <VerdictHeader comparison={comparison} />
      <MetricTable comparison={comparison} />
      <CaseBreakdown
        caseComparison={comparison.cases[0]}
        baselineRunId={baselineRun.id}
        advancedRunId={advancedRun.id}
      />
      <MethodNote
        baselineConfig={baselineRun.config}
        advancedConfig={advancedRun.config}
      />
    </div>
  );
}

function targetCaseOf(target: string): string | undefined {
  return listEvaluationCases().find((c) => c.fixturePath === target)?.id;
}

function tokenTotal(run: { config: { promptTokens?: number; completionTokens?: number } }): number {
  return (run.config.promptTokens ?? 0) + (run.config.completionTokens ?? 0);
}
