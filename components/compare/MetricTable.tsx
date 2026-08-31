import type { ComparisonResult } from "@/lib/domain/evaluation";

function fmt(v: number | null, prec = 3): string {
  return v === null ? "—" : v.toFixed(prec);
}

function delta(a: number | null, b: number | null, prec = 3): string {
  if (a === null || b === null) return "—";
  const d = b - a;
  return `${d >= 0 ? "+" : ""}${d.toFixed(prec)}`;
}

export function MetricTable({
  comparison,
}: {
  comparison: ComparisonResult;
}) {
  const { baseline: bl, advanced: ad } = comparison;

  const rows = [
    { label: "Precision", b: bl.precision, a: ad.precision, prec: 3, lowerBetter: false },
    { label: "Recall", b: bl.recall, a: ad.recall, prec: 3, lowerBetter: false },
    { label: "F1", b: bl.f1, a: ad.f1, prec: 3, lowerBetter: false },
    {
      label: "False positives (total)",
      b: bl.totalFalsePositives,
      a: ad.totalFalsePositives,
      prec: 0,
      lowerBetter: true,
    },
    {
      label: "False negatives (total)",
      b: bl.totalFalseNegatives,
      a: ad.totalFalseNegatives,
      prec: 0,
      lowerBetter: true,
    },
    {
      label: "Findings per true positive",
      b: bl.findingsPerTruePositive,
      a: ad.findingsPerTruePositive,
      prec: 2,
      lowerBetter: true,
    },
    {
      label: "Avg wall-clock / case (s)",
      b: bl.avgWallClockMs === null ? null : bl.avgWallClockMs / 1000,
      a: ad.avgWallClockMs === null ? null : ad.avgWallClockMs / 1000,
      prec: 1,
      lowerBetter: true,
    },
    {
      label: "Total estimated tokens",
      b: bl.totalEstimatedTokens,
      a: ad.totalEstimatedTokens,
      prec: 0,
      lowerBetter: true,
    },
  ];

  return (
    <section className="mb-6">
      <h2 className="text-ui font-medium text-foreground-muted uppercase tracking-wide mb-2">
        Per-metric comparison
      </h2>
      <div className="rounded-md border border-border overflow-x-auto">
        <table className="w-full text-left table-dense">
          <thead>
            <tr className="border-b border-border text-caption uppercase tracking-wide text-foreground-faint">
              <th className="px-3 py-2 font-medium">Metric</th>
              <th className="px-3 py-2 font-medium text-right">Baseline</th>
              <th className="px-3 py-2 font-medium text-right">Advanced</th>
              <th className="px-3 py-2 font-medium text-right">Delta</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.label}
                className="border-b border-border last:border-b-0"
              >
                <td className="px-3 py-2 text-ui text-foreground">
                  {row.label}
                </td>
                <td className="px-3 py-2 text-right font-mono text-[var(--text-mono-sm)] text-foreground-muted tabular">
                  {fmt(row.b, row.prec)}
                </td>
                <td className="px-3 py-2 text-right font-mono text-[var(--text-mono-sm)] text-foreground tabular">
                  {fmt(row.a, row.prec)}
                </td>
                <td className="px-3 py-2 text-right font-mono text-[var(--text-mono-sm)] tabular">
                  <DeltaCell a={row.a} b={row.b} prec={row.prec} lowerBetter={row.lowerBetter} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-caption text-foreground-faint">
        Computed from confirmed findings matched against checked-in ground
        truth. n={comparison.n} evaluation case(s).
      </p>
    </section>
  );
}

function DeltaCell({
  a,
  b,
  prec,
  lowerBetter,
}: {
  a: number | null;
  b: number | null;
  prec: number;
  lowerBetter: boolean;
}) {
  if (a === null || b === null) {
    return <span className="text-foreground-faint">—</span>;
  }
  const d = a - b;
  // For "higher is better" metrics (precision, recall, F1): positive delta = green
  // For "lower is better" metrics (FP, FN, cost): negative delta = green
  const improved = lowerBetter ? d < 0 : d > 0;
  const regressed = lowerBetter ? d > 0 : d < 0;
  return (
    <span
      className={
        d === 0
          ? "text-foreground-faint"
          : improved
            ? "text-[#2f9e44]"
            : regressed
              ? "text-[var(--sev-critical)]"
              : "text-foreground"
      }
    >
      {delta(b, a, prec)}
    </span>
  );
}
