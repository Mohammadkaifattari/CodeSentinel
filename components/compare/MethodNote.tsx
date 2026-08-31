import type { RunConfig } from "@/lib/domain/run";

export function MethodNote({
  baselineConfig,
  advancedConfig,
}: {
  baselineConfig: RunConfig;
  advancedConfig: RunConfig;
}) {
  return (
    <section className="rounded-md border border-border p-4">
      <h2 className="text-ui font-medium text-foreground uppercase tracking-wide mb-2">
        Method &amp; fairness
      </h2>
      <p className="max-w-[var(--measure-prose)] text-ui text-foreground-muted leading-relaxed">
        This comparison is run over the same evaluation case in both modes. The
        baseline applies a{" "}
        <span className="font-mono text-[var(--text-mono-sm)]">
          {baselineConfig.phases.join(", ")}
        </span>{" "}
        single-pass review; the advanced pipeline runs the{" "}
        <span className="font-mono text-[var(--text-mono-sm)]">
          {advancedConfig.phases.join(" → ")}
        </span>{" "}
        stages. Both used model{" "}
        <span className="font-mono text-[var(--text-mono-sm)]">
          {advancedConfig.model}
        </span>
        . The resource asymmetry is intentional: the advanced pipeline spends
        more tokens on verification and tracing, which is where this product
        claims its value.
      </p>
      <p className="mt-2 max-w-[var(--measure-prose)] text-ui text-foreground-muted leading-relaxed">
        Every metric derives from findings matched against the checked-in ground
        truth for the fixture — no numbers are invented.
      </p>
    </section>
  );
}
