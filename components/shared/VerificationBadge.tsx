import { Check, CircleHelp, X } from "lucide-react";
import type { VerificationState } from "@/lib/domain/finding";
import { VERIFICATION_LABELS, VERIFICATION_META } from "@/lib/ui/theme";

const ICON: Record<VerificationState, "check" | "question" | "x"> = {
  confirmed: "check",
  needs_review: "question",
  discarded: "x",
};

const STYLE: Record<VerificationState, string> = {
  confirmed:
    "border-[var(--verify-confirmed)] text-[var(--verify-confirmed)]",
  needs_review:
    "border-dashed border-[var(--verify-needs-review)] text-[var(--verify-needs-review)]",
  discarded: "border-[var(--verify-discarded)] text-foreground-faint",
};

export function VerificationBadge({
  state,
  showDescription = false,
}: {
  state: VerificationState;
  showDescription?: boolean;
}) {
  const iconKey = ICON[state];
  const label = VERIFICATION_LABELS[state];
  const meta = VERIFICATION_META[state];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[3px] border px-1.5 py-0.5 text-ui font-medium ${STYLE[state]}`}
      title={meta.description}
    >
      {iconKey === "check" && <Check size={13} strokeWidth={2} aria-hidden />}
      {iconKey === "question" && (
        <CircleHelp size={13} strokeWidth={2} aria-hidden />
      )}
      {iconKey === "x" && <X size={13} strokeWidth={2} aria-hidden />}
      <span>{label}</span>
      {showDescription && (
        <span className="font-normal text-foreground-faint">
          — {meta.description}
        </span>
      )}
    </span>
  );
}
