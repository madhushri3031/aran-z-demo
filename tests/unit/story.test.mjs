import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createStoryContext, fill, STEPS, SUMMARY, ENTITY_IDS, storyFindings, fmt } from "../../src/story/steps.ts";
import { buildModule } from "../../src/data/modules/build.ts";
import { healthOf } from "../../src/data/health.ts";
import { SPECS } from "../../src/data/modules/specs.ts";
import { ACCOUNTS } from "../../src/data/entities.ts";
import { WIDGET_MODULES } from "../../src/data/widgets.ts";
import { INCIDENT_FINDINGS } from "../../src/data/incident.ts";

const nav = JSON.parse(readFileSync(new URL("../../data/nav.json", import.meta.url)));
const site = JSON.parse(readFileSync(new URL("../../site.config.json", import.meta.url)));
const input = { modules: nav.modules, seedVersion: site.seedVersion, demoDate: "2026-11-16" };
const c = createStoryContext(input);
const navOf = (id) => nav.modules.find((m) => m.id === id);
// Independent rebuild, not through the story context.
const built = (id) => { const m = navOf(id); return buildModule({ id, short: m.short, archetype: m.archetype, seedVersion: site.seedVersion, demoDate: "2026-11-16", open: healthOf(m, site.seedVersion).open }); };
const kpiOf = (id, label) => built(id).kpis.find((k) => k.label === label);
const templates = (s) => [s.text, s.look, ...s.talk, ...s.also.map((l) => l.label)];

test("7 steps, each pointing at a real screen, finding, KPI, chart and account", () => {
  assert.equal(STEPS.length, 7);
  for (const [i, s] of STEPS.entries()) {
    const where = `step ${i + 1}`;
    if (s.screen !== "home") assert.ok(navOf(s.screen), `${where}: unknown module ${s.screen}`);
    if (s.finding) assert.ok(built(s.screen).findings.some((f) => f.id === s.finding), `${where}: ${s.finding} not in ${s.screen}`);
    for (const l of s.also) {
      assert.ok(navOf(l.module), `${where}: link to unknown module ${l.module}`);
      if (l.id) assert.ok(built(l.module).findings.some((f) => f.id === l.id), `${where}: link ${l.id} not in ${l.module}`);
    }
    for (const f of s.focus) {
      if (f.type === "kpi") assert.ok(SPECS[s.screen].kpis.some((k) => k.l === f.key), `${where}: no KPI ${f.key}`);
      if (f.type === "chart") assert.ok(SPECS[s.screen].charts.some((ch) => ch.t === f.key), `${where}: no chart ${f.key}`);
      if (f.type === "row") assert.ok(built(s.screen).findings.some((x) => x.id === f.key), `${where}: no row ${f.key}`);
      if (f.type === "account") assert.ok(ACCOUNTS.some((a) => a.id === f.key), `${where}: no account ${f.key}`);
      if (f.type === "panel") assert.ok(f.key === "accounts" && s.screen === "home" || f.key === `widget-${s.screen}` && WIDGET_MODULES.includes(s.screen), `${where}: panel ${f.key}`);
    }
  }
});

test("steps use the shared fictional entities, and name them on screen", () => {
  for (const [i, s] of STEPS.entries()) {
    const facts = s.facts(c);
    const shown = [fill(s.text, facts), fill(s.look, facts), ...(s.finding ? [c.f(s.screen, s.finding).resource] : [])].join(" ");
    for (const e of s.entities) {
      assert.ok(ENTITY_IDS.has(e), `step ${i + 1}: ${e} is not a shared entity`);
      assert.ok(shown.includes(e), `step ${i + 1}: ${e} not named in caption or finding`);
    }
  }
});

test("caption templates contain no hand-typed numbers", () => {
  for (const [i, s] of STEPS.entries()) for (const t of templates(s)) assert.doesNotMatch(t, /\d/, `step ${i + 1}: "${t}"`);
  for (const t of [SUMMARY.text, ...SUMMARY.talk]) assert.doesNotMatch(t, /\d/, `summary: "${t}"`);
});

test("every number in a rendered caption comes from a fact, and every placeholder resolves", () => {
  const check = (where, list, facts) => {
    for (const t of list) {
      const out = fill(t, facts);
      assert.doesNotMatch(out, /[{}]/, `${where}: unresolved placeholder in "${out}"`);
      let rest = out;
      for (const v of Object.values(facts).map((v) => (typeof v === "number" ? fmt(v) : String(v))).sort((a, b) => b.length - a.length)) rest = rest.split(v).join("");
      assert.doesNotMatch(rest, /\d/, `${where}: a number in "${out}" is not a fact`);
    }
  };
  for (const [i, s] of STEPS.entries()) check(`step ${i + 1}`, templates(s), s.facts(c));
  check("summary", [SUMMARY.text, ...SUMMARY.talk], SUMMARY.facts(c));
});

test("quoted numbers match the generated data", () => {
  const f = STEPS.map((s) => s.facts(c));
  assert.equal(f[0].accounts, ACCOUNTS.length);
  assert.equal(f[0].prodAssets, fmt(ACCOUNTS.find((a) => a.id === "acme-prod").assets));
  assert.equal(f[1].checks, fmt(kpiOf("cspm", "Checks evaluated").value));
  assert.equal(f[1].failing, fmt(kpiOf("cspm", "Failing checks").value));
  const open = healthOf(navOf("cspm"), site.seedVersion).open;
  assert.equal(kpiOf("cspm", "Failing checks").value, open.critical + open.high + open.medium + open.low, "CSPM tile equals the Command Center wall");
  const s = SUMMARY.facts(c);
  assert.equal(s.steps, 7);
  assert.equal(s.findings, storyFindings().length);
  assert.equal(s.open, INCIDENT_FINDINGS.filter((x) => built(x.module).findings.find((r) => r.id === x.id).status === "Open").length);
});

test("captions, links and talking points carry no data disclaimer", () => {
  const bad = /\b(fictional|sample|dummy|mock|simulated|invented|demo)\b/i;
  const check = (where, text) => assert.doesNotMatch(text, bad, `${where}: "${text}"`);
  for (const [i, s] of STEPS.entries()) { const f = s.facts(c); for (const t of [s.theme, s.text, s.look, ...s.talk, ...s.also.map((l) => l.label)]) check(`step ${i + 1}`, fill(t, f)); }
  for (const t of [SUMMARY.text, ...SUMMARY.talk]) check("summary", fill(t, SUMMARY.facts(c)));
});

test("presenter timing adds up to under two minutes", () => {
  const total = STEPS.reduce((n, s) => n + s.seconds, 0) + SUMMARY.seconds;
  assert.ok(total > 0 && total < 120, `total ${total}s`);
});
