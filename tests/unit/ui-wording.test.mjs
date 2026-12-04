// The UI carries no wording that calls the data or the product a demo, sample, fictional or simulated.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SPECS } from "../../src/data/modules/specs.ts";
import { INCIDENT_FINDINGS } from "../../src/data/incident.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const uiFiles = walk(join(root, "src")).filter((p) => /\.(ts|tsx)$/.test(p));
// Code comments are not UI. "s3://" and "https://" are not comments.
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\w])\/\/.*$/gm, "$1");
const sources = uiFiles.map((p) => ({ p: p.slice(root.length).replaceAll("\\", "/"), text: stripComments(readFileSync(p, "utf8")) }));
const site = JSON.parse(readFileSync(join(root, "site.config.json"), "utf8"));
const html = readFileSync(join(root, "index.html"), "utf8");

const DISCLAIMER = /\b(fictional|sample|samples|dummy|mock|mocked|simulated|invented)\b|\bdemo (data|environment)\b|\bpreviews? with\b/i;

test("no disclaimer wording in UI code, data text, page shell or footer", () => {
  for (const { p, text } of sources) assert.doesNotMatch(text, DISCLAIMER, p);
  assert.doesNotMatch(JSON.stringify(SPECS), DISCLAIMER, "specs");
  assert.doesNotMatch(JSON.stringify(INCIDENT_FINDINGS), DISCLAIMER, "incident");
  assert.doesNotMatch(html.replace(/<script[\s\S]*?<\/script>/g, ""), /\b(demo|fictional|sample|simulated)\b/i, "index.html");
  assert.equal(site.footerLine, "Aran_Z prototype");
  assert.equal(site.showFooter, true);
  assert.match(html, /<meta name="robots" content="noindex"/);
});

test("no 'demo' in UI text", () => {
  for (const { p, text } of sources) {
    // UI strings only: identifiers such as demoDate are fine, the word "demo" on its own is not.
    for (const lit of text.match(/(["'`])(?:(?!\1)[^\\\n]|\\.)*\1|>[^<>{}\n]+</g) ?? []) assert.doesNotMatch(lit, /\bdemo\b/i, `${p}: ${lit}`);
  }
});
