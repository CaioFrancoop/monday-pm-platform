/**
 * Mesmos valores de src/app/globals.css (--primary/--success/--warning/--danger).
 * Duplicados aqui porque SVG (Recharts) nem sempre resolve var(--...) de forma
 * confiável no atributo fill entre navegadores.
 */
export const CHART_COLORS = {
  primary: "oklch(0.546 0.245 262.881)",
  success: "oklch(0.627 0.194 149.214)",
  warning: "oklch(0.769 0.188 70.08)",
  danger: "oklch(0.577 0.245 27.325)",
  muted: "oklch(0.708 0 0)",
} as const;

export const HEALTH_CHART_COLOR = {
  GREEN: CHART_COLORS.success,
  YELLOW: CHART_COLORS.warning,
  RED: CHART_COLORS.danger,
} as const;

export const CATEGORICAL_PALETTE = [
  CHART_COLORS.primary,
  CHART_COLORS.success,
  CHART_COLORS.warning,
  CHART_COLORS.danger,
  "oklch(0.556 0.144 264.5)",
  "oklch(0.7 0.15 197)",
];
