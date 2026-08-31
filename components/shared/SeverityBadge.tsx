import type { Severity } from "@/lib/domain/finding";
import { SEVERITY_TOKENS } from "@/lib/ui/theme";

export function SeverityBadge({
  severity,
  showLabel = true,
}: {
  severity: Severity;
  showLabel?: boolean;
}) {
  const token = SEVERITY_TOKENS[severity];
  return (
    <span className="inline-flex items-center gap-1.5 text-ui">
      <span
        className="inline-flex h-4 w-4 items-center justify-center rounded-[3px] font-mono text-[10px] font-semibold text-white"
        style={{ backgroundColor: `var(${token.cssVar})` }}
        aria-hidden
      >
        {token.glyph}
      </span>
      {showLabel && (
        <span className="text-foreground-muted">{token.label}</span>
      )}
    </span>
  );
}
