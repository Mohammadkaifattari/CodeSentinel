import type { Severity, VerificationState } from "@/lib/domain/finding";

/**
 * Design tokens that components reference. Colors live as CSS custom
 * properties in globals.css; this module exposes typed accessors and the
 * semantic mapping for severity and verification states.
 */

export interface SeverityToken {
  label: string;
  glyph: string; // letter glyph for dense tables (C/H/M/L)
  cssVar: string;
}

export const SEVERITY_TOKENS: Record<Severity, SeverityToken> = {
  critical: { label: "Critical", glyph: "C", cssVar: "--sev-critical" },
  high: { label: "High", glyph: "H", cssVar: "--sev-high" },
  medium: { label: "Medium", glyph: "M", cssVar: "--sev-medium" },
  low: { label: "Low", glyph: "L", cssVar: "--sev-low" },
};

export const SEVERITY_ORDER: Severity[] = [
  "critical",
  "high",
  "medium",
  "low",
];

export const VERIFICATION_LABELS: Record<VerificationState, string> = {
  confirmed: "Confirmed",
  needs_review: "Needs review",
  discarded: "Discarded",
};

export const VERIFICATION_META: Record<
  VerificationState,
  { glyph: string; description: string }
> = {
  confirmed: {
    glyph: "check",
    description: "Evidence traced source to sink",
  },
  needs_review: {
    glyph: "question",
    description: "Plausible, evidence incomplete",
  },
  discarded: {
    glyph: "x",
    description: "Ruled out, with a stated reason",
  },
};
