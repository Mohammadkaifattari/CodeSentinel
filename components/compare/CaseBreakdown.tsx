import Link from "next/link";
import type { CaseComparison } from "@/lib/domain/evaluation";

export function CaseBreakdown({
  caseComparison,
  baselineRunId,
  advancedRunId,
}: {
  caseComparison: CaseComparison;
  baselineRunId: string;
  advancedRunId: string;
}) {
  const c = caseComparison;

  return (
    <section className="mb-6">
      <h2 className="text-ui font-medium text-foreground-muted uppercase tracking-wide mb-2">
        Per-case breakdown
      </h2>
      <div className="rounded-md border border-border overflow-x-auto">
        <table className="w-full text-left table-dense">
          <thead>
            <tr className="border-b border-border text-caption uppercase tracking-wide text-foreground-faint">
              <th className="px-3 py-2 font-medium">Case</th>
              <th className="px-3 py-2 font-medium text-right">TP</th>
              <th className="px-3 py-2 font-medium text-right">FP</th>
              <th className="px-3 py-2 font-medium text-right">FN</th>
              <th className="px-3 py-2 font-medium">Run</th>
              <th className="px-3 py-2 font-medium text-right">Disagreement</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-border">
              <td className="px-3 py-2 text-ui text-foreground" rowSpan={2}>
                {c.caseId} · {c.caseName}
              </td>
              <td className="px-3 py-2 text-right font-mono text-[var(--text-mono-sm)] tabular">
                {c.baseline.truePositives}
              </td>
              <td className="px-3 py-2 text-right font-mono text-[var(--text-mono-sm)] tabular">
                {c.baseline.falsePositives}
              </td>
              <td className="px-3 py-2 text-right font-mono text-[var(--text-mono-sm)] tabular">
                {c.baseline.falseNegatives}
              </td>
              <td className="px-3 py-2">
                <Link
                  href={`/runs/${baselineRunId}`}
                  className="font-mono text-[var(--text-mono-sm)] text-foreground hover:text-accent"
                >
                  {baselineRunId} · baseline
                </Link>
              </td>
              <td className="px-3 py-2 text-right" rowSpan={2}>
                <DisagreementBadge value={c.disagreement} />
              </td>
            </tr>
            <tr className="border-b border-border last:border-b-0">
              <td className="px-3 py-2 text-right font-mono text-[var(--text-mono-sm)] tabular">
                {c.advanced.truePositives}
              </td>
              <td className="px-3 py-2 text-right font-mono text-[var(--text-mono-sm)] tabular">
                {c.advanced.falsePositives}
              </td>
              <td className="px-3 py-2 text-right font-mono text-[var(--text-mono-sm)] tabular">
                {c.advanced.falseNegatives}
              </td>
              <td className="px-3 py-2">
                <Link
                  href={`/runs/${advancedRunId}`}
                  className="font-mono text-[var(--text-mono-sm)] text-foreground hover:text-accent"
                >
                  {advancedRunId} · advanced
                </Link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

function DisagreementBadge({ value }: { value: CaseComparison["disagreement"] }) {
  const style =
    value === "improved"
      ? "border-[#2f9e44] text-[#2f9e44]"
      : value === "regressed"
        ? "border-[var(--sev-critical)] text-[var(--sev-critical)]"
        : "border-border-strong text-foreground-muted";
  return (
    <span
      className={`inline-block rounded-[3px] border px-1.5 py-0.5 font-mono text-[10px] uppercase ${style}`}
    >
      {value}
    </span>
  );
}
