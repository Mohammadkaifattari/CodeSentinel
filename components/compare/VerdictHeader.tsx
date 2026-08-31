import type { ComparisonResult } from "@/lib/domain/evaluation";

function fmt(v: number | null): string {
  return v === null ? "—" : v.toFixed(3);
}

function delta(a: number | null, b: number | null): string {
  if (a === null || b === null) return "—";
  const d = b - a;
  return `${d >= 0 ? "+" : ""}${d.toFixed(3)}`;
}

export function VerdictHeader({
  comparison,
}: {
  comparison: ComparisonResult;
}) {
  const bl = comparison.baseline.f1;
  const ad = comparison.advanced.f1;
  const direction =
    bl === null || ad === null
      ? "no data"
      : ad > bl
        ? "improved"
        : ad < bl
          ? "regressed"
          : "unchanged";

  return (
    <section className="rounded-md border border-border p-5 mb-6">
      <p className="text-ui font-medium text-foreground-muted uppercase tracking-wide mb-2">
        Primary outcome
      </p>
      <div className="flex items-end gap-6 flex-wrap">
        <Metric label="Baseline F1" value={fmt(bl)} />
        <span className="text-foreground-faint pb-1">vs</span>
        <Metric label="Advanced F1" value={fmt(ad)} accent />
        <span className="pb-1 text-foreground-faint">Δ {delta(bl, ad)}</span>
        <span
          className={`pb-1 text-ui font-medium ${
            direction === "improved"
              ? "text-[#2f9e44]"
              : direction === "regressed"
                ? "text-[var(--sev-critical)]"
                : "text-foreground-muted"
          }`}
        >
          {direction}
        </span>
        <span className="pb-1 font-mono text-[var(--text-mono-sm)] text-foreground-faint">
          n={comparison.n}
        </span>
      </div>
    </section>
  );
}

function Metric({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div>
      <p className="text-caption text-foreground-faint uppercase">{label}</p>
      <p
        className={`font-mono text-[clamp(1.5rem,3vw,2.25rem)] tabular leading-none ${
          accent ? "text-accent" : "text-foreground"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
