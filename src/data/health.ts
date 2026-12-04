// Per-module health and open-finding counts. Pure (seed in, numbers out), so the Command Center,
// the module pages, the story captions and the unit tests all read the same values.
import { createRng } from "./rng.ts";
import { INCIDENT_FINDINGS, type Severity } from "./incident.ts";

export type OpenSeverity = Exclude<Severity, "info">;
export const SEVERITIES: OpenSeverity[] = ["critical", "high", "medium", "low"];

export interface ModuleHealth {
  id: string; short: string; name: string;
  health: number; worst: OpenSeverity | null;
  open: Record<OpenSeverity, number>; weeks: number[];
}
export interface HealthInput { id: string; short: string; name: string }

const INCIDENT_MODULES = new Set(INCIDENT_FINDINGS.map((f) => f.module));

export function healthOf(m: HealthInput, seedVersion: string): ModuleHealth {
  const r = createRng(`${seedVersion}/health/${m.id}`);
  const base = r.int(64, 86);
  const open = {
    critical: INCIDENT_MODULES.has(m.id) ? r.int(1, 4) : 0,
    high: r.int(4, 18),
    medium: r.chance(0.8) ? r.int(12, 48) : 0,
    low: r.int(10, 60),
  };
  const health = Math.max(20, Math.min(96, base - open.critical * 2));
  const weeks = r.walk(12, health - r.int(4, 12), 0.8, 3, 15, 98);
  weeks[11] = health;
  const worst = SEVERITIES.find((s) => open[s] > 0) ?? null;
  return { id: m.id, short: m.short, name: m.name, health, worst, open, weeks };
}
