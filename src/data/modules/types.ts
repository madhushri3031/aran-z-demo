// Shapes for the per-module content in specs.ts. Only erasable TypeScript syntax, so unit tests run it in Node.
export type Sev = "critical" | "high" | "medium" | "low";

interface Base { t: string; s?: string }
export type ChartSpec =
  | (Base & { k: "sev" }) // open findings by severity, from the module's health counts
  // of: "open" splits the module's open findings across the categories, so totals match the KPI tiles.
  // ranked: keep the category order and give it descending values (first category scores highest).
  | (Base & { k: "bar"; cats: string[]; r?: [number, number]; u?: string; keep?: boolean; of?: "open"; ranked?: boolean })
  | (Base & { k: "stack"; cats: string[]; ser?: string[]; r?: [number, number]; of?: "open" })
  | (Base & { k: "line" | "area"; name: string; from?: number; to?: number; kpi?: number; u?: string; d?: number; max?: number })
  | (Base & { k: "heat"; x: string[]; y: string[]; r?: [number, number]; of?: "open" });

export interface KpiSpec {
  l: string; // label
  v: [number, number] | "open" | "critical"; // range, or a count taken from the module's health
  u?: string; // unit suffix, e.g. "%" or " days"
  d?: number; // decimal digits
  down?: boolean; // lower is better
  nd?: boolean; // no delta (e.g. "Last scan")
  sub?: string; // text after the delta
}

export interface FindingSpec {
  t: string; // title
  w: string; // what we found
  x: string; // how to fix
  r?: string[]; // resources this finding can sit on (else the module pool)
  e?: string; // fixed value for the extra column
  where?: string; // fixed value for the filter column
  sev?: Sev;
}

export interface Cols { title: string; res: string; where: string; extra: string }

export interface ModuleSpec {
  cols?: Partial<Cols>;
  kpis: KpiSpec[];
  charts: ChartSpec[];
  f: FindingSpec[];
  res?: string[];
  where?: string[];
  extra?: string[];
  // Placement of the hand-written incident findings in this module's table.
  fixtures?: Record<string, { res?: string; where?: string; extra?: string }>;
}
