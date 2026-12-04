import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildModule, SEVS } from "../../src/data/modules/build.ts";
import { SPECS } from "../../src/data/modules/specs.ts";
import { INCIDENT_FINDINGS } from "../../src/data/incident.ts";

const nav = JSON.parse(readFileSync(new URL("../../data/nav.json", import.meta.url)));
const open = { critical: 2, high: 9, medium: 20, low: 31 };
const build = (m, seedVersion = "v1") => buildModule({ id: m.id, short: m.short, archetype: m.archetype, seedVersion, demoDate: "2026-11-16", open });

test("five modules, in order, and every one has a spec with 4 KPIs and 3 or 4 charts", () => {
  assert.deepEqual(nav.modules.map((m) => m.id), ["cspm", "cwpp", "ciem", "kspm", "aspm"]);
  const full = JSON.parse(readFileSync(new URL("../../data/modules.json", import.meta.url)));
  assert.deepEqual(full.modules.map((m) => m.id), nav.modules.map((m) => m.id));
  assert.deepEqual(Object.keys(SPECS).sort(), nav.modules.map((m) => m.id).sort());
  for (const m of nav.modules) {
    const s = SPECS[m.id];
    assert.ok(s, `${m.id}: no spec`);
    assert.equal(s.kpis.length, 4, `${m.id}: KPI count`);
    assert.ok(s.charts.length >= 3 && s.charts.length <= 4, `${m.id}: chart count`);
    assert.ok(new Set(s.charts.map((c) => c.k === "area" ? "line" : c.k)).size >= 3, `${m.id}: fewer than 3 chart types`);
  }
});

test("same seed, same page; different seed version re-rolls", () => {
  for (const m of nav.modules) assert.deepEqual(build(m), build(m), m.id);
  const cspm = nav.modules.find((m) => m.id === "cspm");
  assert.notDeepEqual(build(cspm).findings.map((f) => f.id), build(cspm, "v2").findings.map((f) => f.id));
});

test("tables have 12 to 20 rows with unique ids, and incident findings sit in their modules", () => {
  const all = new Map();
  for (const m of nav.modules) {
    const d = build(m);
    assert.ok(d.findings.length >= 12 && d.findings.length <= 20, `${m.id}: ${d.findings.length} rows`);
    for (const f of d.findings) { assert.ok(!all.has(f.id), `duplicate id ${f.id}`); all.set(f.id, m.id); }
  }
  for (const f of INCIDENT_FINDINGS) assert.equal(all.get(f.id), f.module, `${f.id} not in ${f.module}`);
  for (const m of nav.modules) for (const f of build(m).findings) for (const r of f.related) assert.ok(all.has(r), `${f.id} links to unknown ${r}`);
});

test("severity chart and open-findings tile use the shared health counts", () => {
  for (const m of nav.modules) {
    const d = build(m);
    for (const c of d.charts) if (c.spec.k === "sev") assert.deepEqual(c.values, SEVS.map((s) => open[s]));
    for (const [i, k] of SPECS[m.id].kpis.entries()) if (k.v === "open") assert.equal(d.kpis[i].value, 62);
  }
});

test("trend charts linked to a tile end on the tile's value", () => {
  for (const m of nav.modules) {
    const d = build(m);
    for (const c of d.charts) if ((c.spec.k === "line" || c.spec.k === "area") && c.spec.kpi !== undefined) {
      assert.equal(c.values.at(-1), d.kpis[c.spec.kpi].value, `${m.id}: ${c.spec.t}`);
    }
  }
});

test("no real-looking identifiers: emails are example.com and IPs are documentation ranges", () => {
  const text = JSON.stringify(SPECS);
  for (const e of text.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi) ?? []) assert.match(e, /@example\.com$/);
  // Only the exact CIDR 0.0.0.0/0 ("any address") is allowed besides the RFC 5737 documentation ranges.
  const rest = text.replace(/(?<![\d.])0\.0\.0\.0\/0(?!\d)/g, "");
  for (const ip of rest.match(/\b\d{1,3}(\.\d{1,3}){3}\b/g) ?? []) assert.match(ip, /^(192\.0\.2|198\.51\.100|203\.0\.113)\./);
});

test('charts marked of: "open" add up to the open-findings count', () => {
  for (const m of nav.modules) for (const c of build(m).charts) {
    if (c.spec.of !== "open") continue;
    const flat = c.values.flat();
    assert.equal(flat.reduce((a, b) => a + b, 0), 62, `${m.id}: ${c.spec.t}`);
    if (c.spec.k === "stack") SEVS.forEach((s, j) => assert.equal(c.values.reduce((n, row) => n + row[j], 0), open[s], `${m.id}: ${c.spec.t} ${s}`));
  }
});
