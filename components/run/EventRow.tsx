import type { RunEvent, EventKind } from "@/lib/domain/run";

const KIND_STYLE: Record<EventKind, { color: string; label: string }> = {
  phase_started: { color: "text-foreground", label: "phase" },
  phase_completed: { color: "text-foreground", label: "phase" },
  plan_step: { color: "text-foreground-muted", label: "plan" },
  tool_call: { color: "text-foreground-muted", label: "tool" },
  tool_result: { color: "text-[#2f9e44]", label: "→" },
  tool_error: { color: "text-[var(--sev-critical)]", label: "!" },
  retry: { color: "text-foreground-muted", label: "↻" },
  verification_verdict: { color: "text-foreground-muted", label: "verdict" },
  human_checkpoint: { color: "text-foreground-faint", label: "human" },
  finding_emitted: { color: "text-[var(--sev-high)]", label: "finding" },
  candidate_discarded: { color: "text-foreground-faint", label: "discard" },
  run_error: { color: "text-[var(--sev-critical)]", label: "error" },
};

export function EventKindGlyph({ kind }: { kind: EventKind }) {
  const meta = KIND_STYLE[kind];
  return (
    <span className={`font-mono text-[10px] uppercase ${meta.color}`}>
      {meta.label}
    </span>
  );
}

export function EventRow({ event }: { event: RunEvent }) {
  const meta = KIND_STYLE[event.kind];
  return (
    <div className="flex items-start gap-3 px-4 py-1.5 border-b border-border hover:bg-surface-raised transition-colors duration-150">
      <span className="w-10 shrink-0 font-mono text-[var(--text-mono-sm)] text-foreground-faint tabular">
        {event.sequence}
      </span>
      <EventKindGlyph kind={event.kind} />
      <span className="w-16 shrink-0 font-mono text-[10px] text-foreground-faint">
        {event.agent ?? ""}
      </span>
      <span
        className={`flex-1 text-ui min-w-0 ${meta.color === "text-foreground" ? meta.color : "text-foreground-muted"}`}
      >
        {event.summary}
      </span>
      <span className="shrink-0 font-mono text-[var(--text-mono-sm)] text-foreground-faint tabular">
        {formatTime(event.timestamp)}
      </span>
    </div>
  );
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes(),
  ).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}.${String(
    d.getMilliseconds(),
  ).padStart(3, "0")}`;
}
