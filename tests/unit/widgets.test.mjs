import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createModuleContext } from "../../src/data/context.ts";
import { SEVS } from "../../src/data/modules/build.ts";
import { WORKLOADS } from "../../src/data/entities.ts";
import { frameworkScores, clusterTiles, workloadView, identityGraph, ruleMatrix, WIDGET_MODULES } from "../../src/data/widgets.ts";
import { FRAMEWORKS } from "../../src/data/modules/specs.ts";

const nav = JSON.parse(readFileSync(new URL("../../data/nav.json", import.meta.url)));
const site = JSON.parse(readFileSync(new URL("../../site.config.json", import.meta.url)));
const c = createModuleContext({ modules: nav.modules, seedVersion: site.seedVersion, demoDate: "2026-11-16" });
const sv = site.seedVersion;
const exists = (module, id) => c.mod(module).findings.some((f) => f.id === id);
const chart = (m, t) => c.mod(m).charts.find((x) => x.spec.t === t);

test("one widget per module, in module order", () => {
  assert.deepEqual([...WIDGET_MODULES], nav.modules.map((m) => m.id));
  for (const id of WIDGET_MODULES) assert.ok(nav.modules.some((m) => m.id === id), id);
});

test("CSPM: framework scores in range, services equal the bar chart", () => {
  const w = frameworkScores(c.mod("cspm"), sv);
  assert.equal(w.frameworks.length, FRAMEWORKS.length);
  for (const f of w.frameworks) assert.ok(f.score >= 30 && f.score <= 98);
  assert.deepEqual(w.services.map((s) => s.value), chart("cspm", "Failing checks by service").values);
});

test("KSPM tiles add up to the module's open findings", () => {
  const t = clusterTiles(c.mod("kspm"));
  const open = c.kpi("kspm", "Failing checks").value;
  assert.equal(t.clusters.reduce((n, cl) => n + cl.total, 0), open);
  for (const cl of t.clusters) assert.equal(cl.total, cl.namespaces.reduce((n, x) => n + x.failures, 0));
});

test("CWPP: images match the chart, the feed holds real runtime findings ending on the incident alert", () => {
  const w = workloadView(c.mod("cwpp"), sv);
  assert.deepEqual(w.images.map((i) => i.critical), chart("cwpp", "Most critical vulnerabilities by image").values);
  assert.ok(w.feed.length >= 2);
  for (const f of w.feed) assert.ok(exists("cwpp", f.id));
  assert.equal(w.feed.at(-1).id, "CWPP-RT-0091");
  for (const f of w.feed) { const e = WORKLOADS.find((x) => x.id === f.workload); if (e) assert.equal(f.namespace, e.namespace, f.id); }
});

test("CIEM graph: edges are real findings, rules match the chart", () => {
  const g = identityGraph(c.mod("ciem"));
  for (const e of g.edges) { assert.ok(exists("ciem", e.id)); assert.ok(g.rules.some((r) => r.name === e.to), e.to); }
  assert.deepEqual(g.rules.map((r) => r.findings), chart("ciem", "Findings by rule").values);
  assert.ok(g.identities.some((i) => i.id === "svc-deploy"));
});

test("ASPM matrix rows add up to the Most common rules chart", () => {
  const m = ruleMatrix(c.mod("aspm"), sv);
  assert.deepEqual(m.rows.map((r) => r.total), chart("aspm", "Most common rules").values);
  for (const r of m.rows) { assert.equal(r.bySev.length, SEVS.length); assert.equal(r.bySev.reduce((a, b) => a + b, 0), r.total); }
});

test("the incident role is the riskiest identity", () => {
  const g = identityGraph(c.mod("ciem"));
  assert.equal(g.identities[0].id, "svc-deploy");
  assert.equal(chart("ciem", "Riskiest identities").cats[0], "svc-deploy");
});
