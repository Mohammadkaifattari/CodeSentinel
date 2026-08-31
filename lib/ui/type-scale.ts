/**
 * Typographic scale, defined as CSS custom properties (see globals.css) with
 * named steps. This module exposes the steps as typed helpers so components
 * can apply consistent text treatments without scattering size literals.
 */
export type TextStep =
  | "display"
  | "title"
  | "heading"
  | "body"
  | "ui"
  | "caption"
  | "mono-sm";

export interface TextStepTokens {
  sizeVar: string;
  trackingVar: string;
  leadingVar: string;
  mono: boolean;
}

export const TEXT_STEPS: Record<TextStep, TextStepTokens> = {
  display: {
    sizeVar: "--text-display",
    trackingVar: "--tracking-display",
    leadingVar: "--leading-display",
    mono: false,
  },
  title: {
    sizeVar: "--text-title",
    trackingVar: "--tracking-title",
    leadingVar: "--leading-title",
    mono: false,
  },
  heading: {
    sizeVar: "--text-heading",
    trackingVar: "--tracking-heading",
    leadingVar: "--leading-heading",
    mono: false,
  },
  body: {
    sizeVar: "--text-body",
    trackingVar: "--tracking-body",
    leadingVar: "--leading-body",
    mono: false,
  },
  ui: {
    sizeVar: "--text-ui",
    trackingVar: "--tracking-ui",
    leadingVar: "--leading-ui",
    mono: false,
  },
  caption: {
    sizeVar: "--text-caption",
    trackingVar: "--tracking-caption",
    leadingVar: "--leading-caption",
    mono: false,
  },
  "mono-sm": {
    sizeVar: "--text-mono-sm",
    trackingVar: "--tracking-mono-sm",
    leadingVar: "--leading-caption",
    mono: true,
  },
};

/**
 * Generate a Tailwind arbitrary-value class string for a given step that sets
 * font-size and letter-spacing from the named CSS variables.
 */
export function textClass(step: TextStep, extra: string[] = []): string {
  const t = TEXT_STEPS[step];
  const base = [
    `text-[var(${t.sizeVar})]`,
    `tracking-[var(${t.trackingVar})]`,
    `leading-[var(${t.leadingVar})]`,
  ];
  if (t.mono) base.push("font-mono");
  return base.concat(extra).join(" ");
}
