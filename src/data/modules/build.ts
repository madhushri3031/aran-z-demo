// Builds one module page's data from its spec and a fixed seed. Pure: same input, same output.
// Only erasable TypeScript syntax and explicit .ts imports, so unit tests run it in Node.
import { createRng, type Rng } from "../rng.ts";
import { INCIDENT_FINDINGS } from "../incident.ts";
import { ARCHETYPES } from "./archetypes.ts";
import { SPECS } from "./specs.ts";
import type { ChartSpec, Cols, KpiSpec, Sev } from "./types.ts";

export const SEVS: Sev[] = ["critical", "high", "medium", "low"];
export const STATUSES = ["Open", "In progress", "Risk accepted", "Fixed"] as const;
export type FindingStatus = (typeof STATUSES)[number];

export interface BuildInput {
  id: string; short: string; archetype: string;
  seedVersion: string; demoDate: string;
  open: Record<Sev, number>; // open findings by severity, shared with the Command Center
}
export interface Kpi { label: string; value: number; delta: number | null; unit: string; digits: number; goodWhenDown: boolean; sub: string }
export interface Finding {
  id: string; severity: Sev; title: string; resource: string; where: string; extra: string;
  status: FindingStatus; firstSeen: string; found: string; fix: string; related: string[]; incident: boolean;
}
export type Chart =
  | { spec: Extract<ChartSpec, { k: "sev" }>; values: number[] }
  | { spec: Extract<ChartSpec, { k: "bar" }>; cats: string[]; values: number[] }
  | { spec: Extract<ChartSpec, { k: "stack" }>; ser: string[]; values: number[][] } // values[cat][series]
  | { spec: Extract<ChartSpec, { k: "line" | "area" }>; days: string[]; values: number[] }
  | { spec: Extract<ChartSpec, { k: "heat" }>; values: number[][] }; // values[y][x]
export interface ModuleData { cols: Cols; kpis: Kpi[]; charts: Chart[]; findings: Finding[] }

export const SEV_WORD: Record<Sev, string> = { critical: "Critical", high: "High", medium: "Medium", low: "Low" };

const round = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d;
const inRange = (r: Rng, [a, b]: [number, number], d = 0) => (d ? r.float(a, b, d) : r.int(a, b));
const isoDay = (end: number, back: number) => new Date(end - back * 86400000).toISOString().slice(0, 10);

// Bends a walk so it ends exactly on `target` without a jump.
function endAt(series: number[], target: number, d: number): number[] {
  const gap = target - series[series.length - 1];
  return series.map((v, i) => round(v + (gap * i) / (series.length - 1), d));
}

// Splits `total` into whole parts with random weights (largest remainder), so parts always sum to total.
export function split(r: Rng, total: number, n: number, skew = 1.6): number[] {
  const w = Array.from({ length: n }, () => r.next() ** skew + 0.05);
  const sum = w.reduce((x, y) => x + y, 0);
  const raw = w.map((x) => (x / sum) * total);
  const out = raw.map(Math.floor);
  const order = raw.map((x, i) => [x - Math.floor(x), i]).sort((p, q) => q[0] - p[0]);
  const missing = total - out.reduce((x, y) => x + y, 0);
  for (let k = 0; k < missing; k++) out[order[k % n][1]]++;
  return out;
}

function kpiValue(k: KpiSpec, r: Rng, open: Record<Sev, number>): number {
  if (k.v === "open") return SEVS.reduce((n, s) => n + open[s], 0);
  if (k.v === "critical") return open.critical;
  return inRange(r, k.v, k.d ?? 0);
}

export function buildModule(input: BuildInput): ModuleData {
  const spec = SPECS[input.id];
  if (!spec) throw new Error(`no spec for module ${input.id}`);
  const arch = ARCHETYPES[input.archetype];
  if (!arch) throw new Error(`no archetype ${input.archetype}`);
  const root = `${input.seedVersion}/module/${input.id}`;
  const end = new Date(`${input.demoDate}T00:00:00Z`).getTime();
  const cols: Cols = { ...arch.cols, ...spec.cols };

  // KPI tiles. Deltas are filled from linked trend charts where a chart names the tile.
  const kr = createRng(`${root}/kpi`);
  const kpis: Kpi[] = spec.kpis.map((k) => {
    const value = kpiValue(k, kr, input.open);
    const d = k.d ?? 0;
    const good = kr.chance(0.72);
    const mag = Math.max(d ? 0.1 : 1, round(Math.abs(value) * kr.float(0.03, 0.12, 3), d));
    const better = k.down ? -mag : mag;
    return { label: k.l, value, unit: k.u ?? "", digits: d, goodWhenDown: !!k.down,
      delta: k.nd ? null : good ? better : -better, sub: k.sub ?? (k.nd ? "" : "vs 30 days ago") };
  });

  // Charts.
  const cr = createRng(`${root}/charts`);
  const openTotal = SEVS.reduce((n, s) => n + input.open[s], 0);
  const days = Array.from({ length: 30 }, (_, i) => isoDay(end, 29 - i));
  const charts: Chart[] = spec.charts.map((c, ci): Chart => {
    const r = cr.fork(String(ci));
    switch (c.k) {
      case "sev": return { spec: c, values: SEVS.map((s) => input.open[s]) };
      case "bar": {
        const names = c.cats;
        const parts = c.of === "open" ? split(r, openTotal, names.length) : null;
        const items = names.map((cat, i) => [cat, parts ? parts[i] : inRange(r, c.r ?? [5, 50])] as const);
        const ranked = c.ranked ? (() => { const v = items.map((x) => x[1]).sort((a, b) => b - a); return items.map((x, i) => [x[0], v[i]] as const); })() : null;
        const sorted = ranked ?? (!c.keep ? items.slice().sort((a, b) => b[1] - a[1]) : items);
        return { spec: c, cats: sorted.map((x) => x[0]), values: sorted.map((x) => x[1]) };
      }
      case "stack": {
        const ser = c.ser ?? SEVS.map((s) => SEV_WORD[s]);
        const w = c.ser ? [1, 0.38, 0.16, 0.08] : [0.12, 0.32, 0.62, 1];
        if (c.of === "open" && !c.ser) { // each severity's open count spread across the categories
          const cols = SEVS.map((s) => split(r, input.open[s], c.cats.length));
          return { spec: c, ser, values: c.cats.map((_, i) => SEVS.map((_, j) => cols[j][i])) };
        }
        const values = c.cats.map(() => { const base = Math.max(4, inRange(r, c.r ?? [4, 40])); /* never an empty bar */ return ser.map((_, i) => Math.round(base * w[i] * r.float(0.6, 1.3, 2))); });
        return { spec: c, ser, values };
      }
      case "line": case "area": {
        const d = c.d ?? 0;
        const linked = c.kpi !== undefined ? kpis[c.kpi] : undefined;
        const target = linked ? linked.value : (c.to ?? 50);
        const down = linked ? linked.goodWhenDown : (c.from ?? target) > target;
        const start = c.from ?? (target === 0 ? 2 : target * (down ? r.float(1.08, 1.3, 2) : r.float(0.78, 0.94, 2)));
        const span = Math.max(Math.abs(target), Math.abs(start), 1);
        let values = endAt(r.walk(30, start, (target - start) / 29, span * 0.04, 0, c.max ?? Infinity), target, d);
        values = values.map((v) => Math.min(c.max ?? Infinity, Math.max(0, v)));
        values[29] = round(target, d);
        if (linked && linked.delta !== null) linked.delta = round(values[29] - values[0], d);
        return { spec: c, days, values };
      }
      case "heat": {
        if (c.of === "open") { const flat = split(r, openTotal, c.x.length * c.y.length, 2.2); return { spec: c, values: c.y.map((_, y) => flat.slice(y * c.x.length, (y + 1) * c.x.length)) }; }
        return { spec: c, values: c.y.map(() => c.x.map(() => inRange(r, c.r ?? [0, 20]))) };
      }
    }
  });

  // Findings table: the incident fixtures for this module, then rows from the spec's titles.
  const fr = createRng(`${root}/findings`);
  const prefix = input.id.toUpperCase();
  const fixtures = INCIDENT_FINDINGS.filter((f) => f.module === input.id);
  const used = new Set<string>(fixtures.map((f) => f.id));
  const nextId = () => { let id: string; do id = `${prefix}-${String(fr.int(1100, 9899)).padStart(4, "0")}`; while (used.has(id)); used.add(id); return id; };
  const pick = (pool: string[]) => fr.pick(pool);
  const statusOf = () => fr.weighted(STATUSES, [62, 20, 6, 12]);
  const seen = () => isoDay(end, fr.int(1, 120));

  const findings: Finding[] = fixtures.map((f) => {
    const p = spec.fixtures?.[f.id] ?? {};
    return { id: f.id, severity: f.severity as Sev, title: f.title, resource: p.res ?? f.resource, where: p.where ?? pick(spec.where ?? arch.where),
      extra: p.extra ?? pick(spec.extra ?? arch.extra), status: "Open", firstSeen: isoDay(end, fr.int(1, 4)), found: f.detail, fix: f.fix, related: [], incident: true };
  });

  const combos = new Set<string>();
  const total = fr.int(14, 18);
  const order = fr.shuffle(spec.f);
  for (let i = 0; findings.length < total && i < total * 4; i++) {
    const f = order[i % order.length];
    const pool = f.r ?? spec.res ?? arch.res;
    let res = pick(pool);
    for (let t = 0; t < 6 && combos.has(`${f.t}|${res}`); t++) res = pick(pool);
    if (combos.has(`${f.t}|${res}`)) continue;
    combos.add(`${f.t}|${res}`);
    let where = f.where ?? pick(spec.where ?? arch.where);
    if (cols.where === "Location" && !where.includes(":")) where = `${where}:${fr.int(12, 380)}`;
    findings.push({ id: nextId(), severity: f.sev ?? fr.weighted(SEVS, [1, 3, 5, 4]), title: f.t, resource: res, where,
      extra: f.e ?? pick(spec.extra ?? arch.extra), status: statusOf(), firstSeen: seen(), found: f.w, fix: f.x, related: [], incident: false });
  }

  // Related links: incident neighbours on the attack path, then same title or same resource here.
  const path = INCIDENT_FINDINGS.map((f) => f.id);
  for (const f of findings) {
    if (f.incident) {
      const i = path.indexOf(f.id);
      for (const j of [i - 1, i + 1]) if (path[j]) f.related.push(path[j]);
    }
    for (const o of findings) {
      if (f.related.length >= 4) break;
      if (o !== f && !f.related.includes(o.id) && (o.title === f.title || o.resource === f.resource)) f.related.push(o.id);
    }
  }

  const rank = (s: Sev) => SEVS.indexOf(s);
  findings.sort((a, b) => rank(a.severity) - rank(b.severity) || Number(b.incident) - Number(a.incident) || b.firstSeen.localeCompare(a.firstSeen));
  return { cols, kpis, charts, findings };
}
