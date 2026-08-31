import type { RunMode } from "@/lib/domain/run";

const MODE_STYLE: Record<RunMode, string> = {
  baseline: "border-border-strong text-foreground-muted",
  advanced: "border-accent text-accent",
};

export function ModeBadge({ mode }: { mode: RunMode }) {
  return (
    <span
      className={`inline-flex items-center rounded-[3px] border px-1.5 py-0.5 font-mono text-[var(--text-mono-sm)] uppercase tracking-wide ${MODE_STYLE[mode]}`}
    >
      {mode}
    </span>
  );
}
