import type { Run } from "@/lib/domain/run";
import { StatusDot } from "@/components/shared/StatusDot";
import { ModeBadge } from "@/components/shared/ModeBadge";

export function RunHeader({
  run,
  findingCount,
}: {
  run: Run;
  findingCount: number;
}) {
  return (
    <div className="border-b border-border px-4 py-3">
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[var(--text-mono-sm)] text-foreground-faint">
            RUN
          </span>
          <span className="font-mono text-[var(--text-title)] text-foreground">
            {run.id}
          </span>
        </div>
        <span className="h-4 w-px bg-border" aria-hidden />
        <span className="text-ui text-foreground-muted">{run.target}</span>
        <ModeBadge mode={run.mode} />
        <div className="flex-1" />
        <StatusDot status={run.status} />
        {run.startedAt !== null && (
          <span className="font-mono text-[var(--text-mono-sm)] text-foreground-faint tabular">
            {run.status === "running" || run.status === "pending"
              ? elapsed(run.startedAt)
              : run.completedAt !== null
                ? `${fmtDur(run.completedAt - run.startedAt)}s`
                : ""}
          </span>
        )}
        <span className="text-caption text-foreground-faint tabular">
          {findingCount} finding{findingCount === 1 ? "" : "s"}
        </span>
      </div>
      {run.error && (
        <p className="mt-2 text-caption text-[var(--sev-critical)]">
          {run.error}
        </p>
      )}
    </div>
  );
}

function elapsed(startedAt: number): string {
  return `${fmtDur(Date.now() - startedAt)}s`;
}

function fmtDur(ms: number): string {
  return (ms / 1000).toFixed(1);
}
