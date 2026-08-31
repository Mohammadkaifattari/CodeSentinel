"use client";

import type { Run, Phase } from "@/lib/domain/run";
import type { Finding } from "@/lib/domain/finding";
import { StatusDot } from "@/components/shared/StatusDot";
import { ModeBadge } from "@/components/shared/ModeBadge";
import { SeverityBadge } from "@/components/shared/SeverityBadge";

export function RunSummary({
  run,
  phases,
  findings,
}: {
  run: Run;
  phases: Phase[];
  findings: Finding[];
}) {
  const confirmed = findings.filter((f) => f.verificationState === "confirmed");
  const needsReview = findings.filter((f) => f.verificationState === "needs_review");
  const discarded = findings.filter((f) => f.verificationState === "discarded");

  const severityCounts = {
    critical: findings.filter((f) => f.severity === "critical").length,
    high: findings.filter((f) => f.severity === "high").length,
    medium: findings.filter((f) => f.severity === "medium").length,
    low: findings.filter((f) => f.severity === "low").length,
  };

  const duration =
    run.startedAt && run.completedAt
      ? ((run.completedAt - run.startedAt) / 1000).toFixed(1)
      : null;

  return (
    <div className="rounded-md border border-border bg-surface-raised px-5 py-4 mb-4">
      <div className="flex items-center gap-3 mb-4">
        <h2 className="font-display font-medium text-[var(--text-heading)]">
          Run summary
        </h2>
        <StatusDot status={run.status} />
        <ModeBadge mode={run.mode} />
        {duration && (
          <span className="font-mono text-[var(--text-mono-sm)] text-foreground-faint tabular">
            {duration}s
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
        <StatBox label="Total findings" value={findings.length} />
        <StatBox
          label="Confirmed"
          value={confirmed.length}
          color="text-[#2f9e44]"
        />
        <StatBox
          label="Needs review"
          value={needsReview.length}
          color="text-[var(--sev-medium)]"
        />
        <StatBox
          label="Discarded"
          value={discarded.length}
          color="text-foreground-faint"
        />
      </div>

      {/* Severity breakdown */}
      <div className="mb-4">
        <p className="text-caption uppercase tracking-wide text-foreground-faint mb-2">
          By severity
        </p>
        <div className="flex items-center gap-3">
          {(["critical", "high", "medium", "low"] as const).map((sev) => (
            <div key={sev} className="flex items-center gap-1.5">
              <SeverityBadge severity={sev} showLabel={false} />
              <span className="font-mono text-[var(--text-mono-sm)] text-foreground-muted tabular">
                {severityCounts[sev]}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Phase durations */}
      {phases.length > 0 && (
        <div>
          <p className="text-caption uppercase tracking-wide text-foreground-faint mb-2">
            Phase durations
          </p>
          <div className="flex items-center gap-4 flex-wrap">
            {phases.map((p) => (
              <div key={p.id} className="flex items-center gap-1.5">
                <span className="text-ui text-foreground-muted capitalize">
                  {p.name}
                </span>
                <span className="font-mono text-[var(--text-mono-sm)] text-foreground-faint tabular">
                  {p.durationMs !== null
                    ? `${(p.durationMs / 1000).toFixed(1)}s`
                    : p.status === "running"
                      ? "…"
                      : "—"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatBox({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color?: string;
}) {
  return (
    <div className="rounded-[3px] border border-border px-3 py-2">
      <p className="text-caption uppercase tracking-wide text-foreground-faint">
        {label}
      </p>
      <p
        className={`font-mono text-[var(--text-title)] font-medium tabular ${color ?? "text-foreground"}`}
      >
        {value}
      </p>
    </div>
  );
}
