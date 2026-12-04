// Command Center data: deterministic, derived from the seed and the shared entities.
import { createRng } from "./rng";
import { ACCOUNTS } from "./entities";
import { INCIDENT_FINDINGS, type Severity } from "./incident";
import { healthOf, SEVERITIES, type ModuleHealth } from "./health";
import nav from "../../data/nav.json";
import { config } from "../config";

export type NavModule = (typeof nav.modules)[number];
export { SEVERITIES } from "./health";
export type { ModuleHealth } from "./health";
// Bends a series linearly so its last point equals `target` without a jump.
function endAt(series: number[], target: number, digits: number): number[] {
  const gap = target - series[series.length - 1];
  const f = 10 ** digits;
  return series.map((v, i) => Math.round((v + (gap * i) / (series.length - 1)) * f) / f);
}

// Same numbers everywhere: the module pages and the story read this too.
export const moduleHealth = (m: NavModule): ModuleHealth => healthOf(m, config.seedVersion);

export function buildHome() {
  const r = createRng(`${config.seedVersion}/home`);
  const modules = nav.modules.map(moduleHealth);
  const totals = SEVERITIES.reduce((a, s) => ({ ...a, [s]: modules.reduce((n, m) => n + m.open[s], 0) }), {} as Record<Exclude<Severity, "info">, number>);
  const openTotal = SEVERITIES.reduce((n, s) => n + totals[s], 0);
  const weighted = totals.critical * 10 + totals.high * 4 + totals.medium * 1.5 + totals.low * 0.5;
  // Saturating score: 0 with nothing open, approaches 100 as weighted severity grows.
  const risk = Math.round((100 * weighted) / (weighted + 1200));

  // 90 daily points ending at the demo date, ending exactly at today's risk score.
  const end = new Date(`${config.demoDate}T00:00:00Z`).getTime();
  const days = Array.from({ length: 90 }, (_, i) => new Date(end - (89 - i) * 86400000).toISOString().slice(0, 10));
  const riskSeries = endAt(r.walk(90, risk + 14, -0.15, 1.4, 5, 98), risk, 1);
  const findingsSeries = endAt(r.walk(90, openTotal * 1.12, -openTotal * 0.0013, openTotal * 0.012, 0), openTotal, 0);

  const assets = ACCOUNTS.reduce((n, a) => n + a.assets, 0);
  const kpis = [
    { id: "critical", label: "Open critical findings", value: totals.critical, delta: -r.int(2, 6), unit: "", goodWhenDown: true, sub: `across ${nav.modules.length} modules` },
    { id: "open", label: "Open findings", value: openTotal, delta: findingsSeries[89] - findingsSeries[59], unit: "", goodWhenDown: true, sub: "vs 30 days ago" },
    { id: "assets", label: "Assets monitored", value: assets, delta: r.int(40, 160), unit: "", goodWhenDown: false, sub: `in ${ACCOUNTS.length} accounts` },
    { id: "mttr", label: "Mean time to remediate", value: r.float(3.2, 6.8, 1), delta: -r.float(0.4, 1.6, 1), unit: " days", goodWhenDown: true, sub: "critical and high" },
  ];

  const sevRank: Record<string, number> = { critical: 3, high: 2, medium: 1, low: 0 };
  const titles = nav.modules.reduce<Record<string, string>>((a, m) => ({ ...a, [m.id]: m.short }), {});
  const topRisks = INCIDENT_FINDINGS
    .map((f) => ({ id: f.id, module: f.module, moduleShort: titles[f.module], title: f.title, resource: f.resource, severity: f.severity,
      score: Math.min(99, 70 + sevRank[f.severity] * 8 + r.int(0, 6)) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  const accounts = ACCOUNTS.map((a) => {
    const ar = createRng(`${config.seedVersion}/account/${a.id}`);
    const isProd = a.id === "acme-prod";
    return { ...a, critical: isProd ? totals.critical - ar.int(4, 8) : ar.int(0, 3), high: ar.int(6, 40), posture: isProd ? ar.int(68, 76) : ar.int(74, 92), lastScanMin: ar.int(3, 48) };
  });

  return { risk, riskSeries, findingsSeries, days, totals, openTotal, kpis, topRisks, modules, accounts };
}

export type HomeData = ReturnType<typeof buildHome>;
