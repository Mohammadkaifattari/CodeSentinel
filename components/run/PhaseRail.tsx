import type { Phase } from "@/lib/domain/run";
import type { RunStatus, RunMode } from "@/lib/domain/run";

const ADVANCED_PHASES = [
  { id: "scan", label: "Scan" },
  { id: "trace", label: "Trace" },
  { id: "verify", label: "Verify" },
];

const BASELINE_PHASES = [
  { id: "scan", label: "Review" },
];

function phaseStatus(
  phase: Phase | undefined,
  runStatus: RunStatus,
  phaseIndex: number,
  activePhaseIndex: number,
): "completed" | "active" | "pending" | "failed" {
  if (phase?.status === "failed") return "failed";
  if (phase?.status === "completed" || (phase && phase.durationMs !== null))
    return "completed";
  if (phase?.status === "running") return "active";
  if (runStatus === "running" && phaseIndex === activePhaseIndex) return "active";
  return "pending";
}

export function PhaseRail({
  phases,
  runStatus,
  mode,
}: {
  phases: Phase[];
  runStatus: RunStatus;
  mode?: RunMode;
}) {
  const phaseMap = new Map(phases.map((p) => [p.name, p]));
  const phaseLabels = mode === "baseline" ? BASELINE_PHASES : ADVANCED_PHASES;

  const activePhaseIndex = phaseLabels.findIndex((p) => {
    const phase = phaseMap.get(p.id);
    return phase?.status === "running";
  });

  return (
    <div className="flex items-center gap-1 border-b border-border px-4 py-1.5 bg-surface-raised">
      {phaseLabels.map((p, i) => {
        const phase = phaseMap.get(p.id);
        const status = phaseStatus(phase, runStatus, i, activePhaseIndex);
        return (
          <div key={p.id} className="flex items-center gap-1">
            <PhaseItem label={p.label} status={status} />
            {i < phaseLabels.length - 1 && (
              <span className="px-1 text-caption text-foreground-faint">→</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function PhaseItem({
  label,
  status,
}: {
  label: string;
  status: "completed" | "active" | "pending" | "failed";
}) {
  const dot =
    status === "completed"
      ? "bg-[#2f9e44]"
      : status === "active"
        ? "bg-[var(--accent)] animate-pulse"
        : status === "failed"
          ? "bg-[var(--sev-critical)]"
          : "bg-[var(--foreground-faint)]";

  const text =
    status === "completed"
      ? "text-foreground"
      : status === "active"
        ? "text-accent"
        : status === "failed"
          ? "text-[var(--sev-critical)]"
          : "text-foreground-faint";

  return (
    <span className={`inline-flex items-center gap-1.5 text-ui ${text}`}>
      <span className={`inline-block h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}
