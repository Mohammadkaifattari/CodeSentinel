import type { RunStatus } from "@/lib/domain/run";

const STATUS_META: Record<RunStatus, { color: string; label: string }> = {
  pending: { color: "bg-[var(--foreground-faint)]", label: "Pending" },
  running: { color: "bg-[var(--accent)]", label: "Running" },
  completed: { color: "bg-[#2f9e44]", label: "Completed" },
  completed_with_errors: { color: "bg-[#bd7a05]", label: "Completed with errors" },
  failed: { color: "bg-[#dc2626]", label: "Failed" },
  cancelled: { color: "bg-[var(--foreground-faint)]", label: "Cancelled" },
};

export function StatusDot({
  status,
  label,
}: {
  status: RunStatus;
  label?: string;
}) {
  const meta = STATUS_META[status];
  return (
    <span className="inline-flex items-center gap-1.5 text-ui">
      <span
        className={`inline-block h-1.5 w-1.5 rounded-full ${meta.color}`}
        aria-hidden
      />
      <span className="text-foreground-muted">{label ?? meta.label}</span>
    </span>
  );
}
