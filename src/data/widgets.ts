// Data for the centrepiece widgets. Every number is derived from the generated module data
// (or a seeded generator), never typed by hand. Pure and Node-runnable for unit tests.
import { createRng } from "./rng.ts";
import { split, SEVS, type Chart, type ModuleData } from "./modules/build.ts";
import { CLUSTERS, WORKLOADS } from "./entities.ts";
import { FRAMEWORKS } from "./modules/specs.ts";

export const WIDGET_MODULES = ["cspm", "cwpp", "ciem", "kspm", "aspm"] as const;
export type WidgetModule = (typeof WIDGET_MODULES)[number];

const chart = (d: ModuleData, title: string): Chart => {
  const c = d.charts.find((x) => x.spec.t === title);
  if (!c) throw new Error(`widget: chart "${title}" missing`);
  return c;
};
const catsOf = (c: Chart) => ("cats" in c ? { cats: c.cats, values: c.values } : (() => { throw new Error("widget: not a category chart"); })());

// CSPM: compliance per framework around the pass rate, and failing checks by service.
export function frameworkScores(d: ModuleData, seedVersion: string) {
  const r = createRng(`${seedVersion}/widget/cspm`);
  const pass = d.kpis.find((k) => k.label === "Pass rate")!.value;
  const frameworks = FRAMEWORKS.map((name) => ({ name, score: Math.max(30, Math.min(98, pass + r.int(-12, 10))) }));
  const svc = catsOf(chart(d, "Failing checks by service"));
  return { frameworks, services: svc.cats.map((name, i) => ({ name, value: svc.values[i] })) };
}

// KSPM: cluster cards with namespace tiles from the cluster x namespace chart.
export function clusterTiles(d: ModuleData) {
  const c = chart(d, "Failures by cluster and namespace");
  if (c.spec.k !== "heat" || !("values" in c)) throw new Error("widget: KSPM heat chart missing");
  const values = c.values as number[][];
  const max = Math.max(1, ...values.flat());
  return {
    max,
    clusters: c.spec.y.map((id, y) => {
      const e = CLUSTERS.find((x) => x.id === id);
      return { id, nodes: e?.nodes ?? 0, version: e?.version ?? "", total: values[y].reduce((a, b) => a + b, 0),
        namespaces: (c.spec as { x: string[] }).x.map((ns, x) => ({ ns, failures: values[y][x] })) };
    }),
  };
}

// CWPP: images with critical counts, and a runtime alert feed from runtime findings.
const RUNTIME = /^(Shell started|Write below|Package manager run|Unexpected outbound)/;
export function workloadView(d: ModuleData, seedVersion: string) {
  const imgs = catsOf(chart(d, "Most critical vulnerabilities by image"));
  const r = createRng(`${seedVersion}/widget/cwpp`);
  const feed = d.findings.filter((f) => RUNTIME.test(f.title))
    // The namespace comes from the shared workload entity, so workload and namespace always agree.
    .map((f) => ({ id: f.id, title: f.title, workload: f.resource, namespace: WORKLOADS.find((w) => w.id === f.resource)?.namespace ?? f.where, severity: f.severity, minutesAgo: f.incident ? r.int(1, 4) : r.int(5, 180) }))
    .sort((a, b) => b.minutesAgo - a.minutesAgo); // oldest first, so the replay ends on the newest
  const max = Math.max(1, ...imgs.values);
  return { max, images: imgs.cats.map((name, i) => ({ name, tag: WORKLOADS.find((w) => w.id === name)?.image ?? name, critical: imgs.values[i] })), feed };
}

// CIEM: identities to the permission risks the findings put on them.
const RULE_OF: Record<string, string> = {
  "Admin-equivalent access (Allow * on *)": "Admin-equivalent access", "Admin role not used in 90 days": "Admin-equivalent access",
  "Can escalate its own privileges": "Can escalate privileges", "Console user has no MFA": "No MFA",
  "Access key unused for 120 days": "Unused access key", "Role trusts an external account without an external ID": "External trust",
  "PassRole allowed on any role": "Wildcard PassRole",
};
export function identityGraph(d: ModuleData) {
  const rules = catsOf(chart(d, "Findings by rule"));
  const scores = catsOf(chart(d, "Riskiest identities"));
  const edges = d.findings.filter((f) => RULE_OF[f.title]).map((f) => ({ from: f.resource, to: RULE_OF[f.title], id: f.id, severity: f.severity, risky: f.severity === "critical" || f.severity === "high" }));
  const ids = [...new Set(edges.map((e) => e.from))];
  const scoreOf = (id: string) => { const i = scores.cats.indexOf(id); return i >= 0 ? scores.values[i] : null; };
  return {
    identities: ids.map((id) => ({ id, score: scoreOf(id), type: d.findings.find((f) => f.resource === id)?.extra ?? "" }))
      .sort((a, b) => (b.score ?? -1) - (a.score ?? -1)),
    rules: rules.cats.map((name, i) => ({ name, findings: rules.values[i] })),
    edges,
  };
}

// ASPM: findings by rule x severity; each row adds up to the rule's count in "Most common rules".
export function ruleMatrix(d: ModuleData, seedVersion: string) {
  const rules = catsOf(chart(d, "Most common rules"));
  const r = createRng(`${seedVersion}/widget/aspm`);
  const rows = rules.cats.map((rule, i) => ({ rule, total: rules.values[i], bySev: split(r, rules.values[i], SEVS.length, 1.2) }));
  return { rows, max: Math.max(1, ...rows.flatMap((x) => x.bySev)), sevTotals: SEVS.map((_, j) => rows.reduce((n, x) => n + x.bySev[j], 0)) };
}
