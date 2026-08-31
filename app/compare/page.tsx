import Link from "next/link";
import { listRuns } from "@/lib/persistence/repos";
import type { Run } from "@/lib/domain/run";
import { ModeBadge } from "@/components/shared/ModeBadge";
import { listLatestComparablePairs } from "@/lib/eval/run-pairs";

export const dynamic = "force-dynamic";

export default function ComparePage() {
  const runs = listRuns();
  const pairs = listLatestComparablePairs(runs);

  return (
    <div className="p-6 max-w-[52rem]">
      <header className="mb-6">
        <h1 className="font-display font-medium text-[var(--text-display)]">
          Baseline vs advanced
        </h1>
        <p className="mt-1 max-w-[var(--measure-prose)] text-body text-foreground-muted">
          Select a target that has both a baseline and an advanced run. The
          comparison reports real data from identical evaluation cases for
          both modes.
        </p>
      </header>

      {pairs.length === 0 ? (
        <div className="rounded-md border border-border rule-pattern p-8 text-center">
          <p className="font-mono text-[var(--text-mono-sm)] text-foreground-faint">
            no-comparable-runs
          </p>
          <p className="mt-2 text-body text-foreground-muted">
            Run both the baseline and advanced pipeline on the same target to
            unlock a comparison.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {pairs.map((pair) => (
            <div
              key={pair.target}
              className="rounded-md border border-border p-4"
            >
              <div className="flex items-center gap-3">
                <span className="text-ui font-medium text-foreground">
                  {pair.target}
                </span>
                <div className="flex-1" />
              </div>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <RunCell run={pair.baseline} />
                <RunCell run={pair.advanced} />
              </div>
              <Link
                href={`/compare/${pair.baseline.id}/${pair.advanced.id}`}
                className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-ui font-medium text-accent-contrast hover:bg-accent-hover transition-colors"
              >
                Compare this pair
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RunCell({ run }: { run: Run }) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-border bg-surface-raised px-3 py-2">
      <span className="font-mono text-[var(--text-mono-sm)] text-foreground">
        {run.id}
      </span>
      <ModeBadge mode={run.mode} />
      <span className="flex-1 text-right text-ui text-foreground-muted">
        {run.status}
      </span>
    </div>
  );
}
