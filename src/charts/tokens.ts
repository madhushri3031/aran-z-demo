// Reads design tokens from CSS so charts follow the active theme.
export interface ChartTokens {
  ink: string; ink2: string; muted: string; surface: string; rule: string; grid: string; axis: string; path: string; good: string;
  sev: Record<"critical" | "high" | "medium" | "low" | "info", string>;
  cat: string[]; seq: string[]; font: string; reduced: boolean;
}
export function readTokens(): ChartTokens {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string) => cs.getPropertyValue(n).trim();
  return {
    ink: v("--ink"), ink2: v("--ink-2"), muted: v("--muted"), surface: v("--surface"), rule: v("--rule-strong"),
    grid: v("--chart-grid"), axis: v("--chart-axis"), path: v("--path"), good: v("--good"),
    sev: { critical: v("--sev-critical"), high: v("--sev-high"), medium: v("--sev-medium"), low: v("--sev-low"), info: v("--sev-info") },
    cat: [1, 2, 3, 4, 5, 6].map((i) => v(`--chart-${i}`)),
    seq: [1, 2, 3, 4, 5, 6, 7].map((i) => v(`--seq-${i}`)),
    font: v("--font-sans"),
    reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
}

// Shared base: recessive axes, hairline grid, token-coloured tooltip, motion off under reduced motion.
export function base(t: ChartTokens) {
  return {
    animation: !t.reduced,
    animationDuration: 600,
    animationEasing: "cubicOut",
    textStyle: { fontFamily: t.font, color: t.ink2, fontSize: 13 },
    aria: { enabled: true },
    tooltip: {
      backgroundColor: t.surface, borderColor: t.rule, borderWidth: 1, padding: [8, 10],
      textStyle: { color: t.ink, fontFamily: t.font, fontSize: 13 },
      extraCssText: "box-shadow: var(--e-2); border-radius: 4px;",
    },
  };
}
export const axisCommon = (t: ChartTokens) => ({
  axisLine: { lineStyle: { color: t.axis } },
  axisTick: { show: false },
  axisLabel: { color: t.muted, fontSize: 13, fontFamily: t.font },
  splitLine: { lineStyle: { color: t.grid } },
});
