// QA for the built site. Run `npm run build && npx vite preview` first, then `npm run qa`.
// Checks every route and every guided-tour screen at 1440 and 375 px: console errors, external
// requests, horizontal scroll, axe and the UI wording rules. Also dark-theme axe, reduced motion,
// a keyboard path, the drawer, the tour controls and determinism across reloads.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { launch, openPage } from "./browser.mjs";

const BASE = process.env.QA_URL ?? "http://127.0.0.1:4173/aran-z-demo/";
const nav = JSON.parse(readFileSync(new URL("../data/nav.json", import.meta.url)));
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const routes = ["#/", ...nav.modules.map((m) => `#/m/${m.id}`), "#/story/1", "#/nowhere"];
const out = { base: BASE, routes: [], axe: [], reducedMotion: null, keyboard: null, determinism: null, failures: [] };
const fail = (msg) => { out.failures.push(msg); console.log(`FAIL ${msg}`); };

const browser = await launch();

// UI wording rules: no data disclaimers, and the footer reads "Aran_Z prototype".
const DISCLAIMER = /\b(fictional|sample|samples|dummy|mock|mocked|simulated|invented|demo)\b|\bpreviews? with\b/i;
async function checkWording(page, where) {
  const w = await page.evaluate(() => {
    const attrs = [...document.querySelectorAll("[title],[aria-label],[alt],[placeholder]")]
      .flatMap((e) => ["title", "aria-label", "alt", "placeholder"].map((a) => e.getAttribute(a)).filter(Boolean));
    const text = [document.title, document.body.innerText, ...attrs, document.querySelector('meta[name="description"]')?.getAttribute("content") ?? ""].join("\n");
    return { text, footer: document.querySelector(".footer")?.innerText.trim() ?? "" };
  });
  const bad = w.text.match(DISCLAIMER);
  if (bad) fail(`${where}: forbidden wording "${bad[0]}"`);
  if (w.footer !== "Aran_Z prototype") fail(`${where}: footer is "${w.footer}"`);
  return w;
}
const axeRunPage = (page) => page.evaluate(async () => (await window.axe.run(document, { resultTypes: ["violations"] })).violations
  .map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, sample: v.nodes[0]?.target?.join(" ") })));

// Every route at desktop and phone width: errors, network, overflow, axe and wording.
for (const width of [1440, 375]) for (const r of routes) {
  const { ctx, page, log } = await openPage(browser, BASE + r, { width, height: width < 500 ? 812 : 900, mobile: width < 500, bypassCSP: true });
  await page.waitForTimeout(r === "#/" || r.startsWith("#/m/") ? 1300 : 600);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await page.addScriptTag({ content: axeSource });
  const v = await axeRunPage(page);
  await checkWording(page, `${r} @${width}`);
  out.routes.push({ route: r, width, errors: log.errors.length, external: log.external.length, overflow, axe: v.map((x) => `${x.id}:${x.impact}`) });
  if (log.errors.length) fail(`${r} @${width}: console errors ${JSON.stringify(log.errors)}`);
  if (log.external.length) fail(`${r} @${width}: external requests ${JSON.stringify(log.external)}`);
  if (overflow > 0) fail(`${r} @${width}: horizontal overflow ${overflow}px`);
  for (const x of v) if (x.impact === "serious" || x.impact === "critical") fail(`axe ${r} @${width}: ${x.id} (${x.impact}) x${x.nodes} e.g. ${x.sample}`);
  await ctx.close();
}

// Dark theme: axe on the Command Center, two module pages and an open drawer.
for (const route of ["#/", "#/m/cspm", "#/m/kspm", "#/m/cspm?f=CSPM-1042"]) for (const width of [1440, 375]) {
  const { ctx, page } = await openPage(browser, BASE + route, { width, height: 900, theme: "dark", mobile: width < 500, bypassCSP: true });
  await page.waitForTimeout(1500);
  await page.addScriptTag({ content: axeSource });
  const res = await axeRunPage(page);
  out.axe.push({ route, theme: "dark", width, violations: res });
  for (const x of res) if (x.impact === "serious" || x.impact === "critical") fail(`axe dark ${route} @${width}: ${x.id} (${x.impact}) x${x.nodes} e.g. ${x.sample}`);
  await ctx.close();
}

{ // Reduced motion: final numbers at once, no running animations on the wall.
  const { ctx, page } = await openPage(browser, BASE + "#/", { reducedMotion: true });
  await page.waitForTimeout(50);
  const early = await page.locator(".k-value").allInnerTexts();
  await page.waitForTimeout(1200);
  const late = await page.locator(".k-value").allInnerTexts();
  const anim = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
  out.reducedMotion = { sameImmediately: JSON.stringify(early) === JSON.stringify(late), runningAnimations: anim };
  if (!out.reducedMotion.sameImmediately) fail("reduced motion: numbers still count up");
  if (anim) fail(`reduced motion: ${anim} animations running`);
  await ctx.close();
}

{ // Keyboard: skip link first, "/" opens search, type + Enter navigates; Escape closes mobile nav.
  const { ctx, page } = await openPage(browser, BASE + "#/");
  await page.keyboard.press("Tab");
  const first = await page.evaluate(() => document.activeElement?.textContent?.trim());
  await page.keyboard.press("Escape");
  await page.locator("body").click({ position: { x: 600, y: 300 } });
  await page.keyboard.press("/");
  const searchFocused = await page.evaluate(() => document.activeElement?.id === "global-search");
  await page.keyboard.type("ciem");
  await page.waitForTimeout(200);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);
  const hash = await page.evaluate(() => location.hash);
  out.keyboard = { firstTab: first, searchFocused, landedOn: hash };
  if (first !== "Skip to content") fail(`keyboard: first tab stop is "${first}"`);
  if (!searchFocused) fail("keyboard: / did not focus search");
  if (hash !== "#/m/ciem") fail(`keyboard: search Enter landed on ${hash}`);
  await ctx.close();
}

{ // Drawer: deep link opens it, Escape closes it and keeps the module route.
  const { ctx, page } = await openPage(browser, BASE + "#/m/cspm?f=CSPM-1042");
  await page.waitForTimeout(800);
  const opened = await page.locator('.drawer[role="dialog"]').count();
  const title = await page.locator("#dr-title").innerText().catch(() => "");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  const closed = (await page.locator(".drawer").count()) === 0;
  const hash = await page.evaluate(() => location.hash);
  out.drawer = { opened: !!opened, title, closed, hash };
  if (!opened || title !== "Bucket allows public read") fail(`drawer: deep link did not open CSPM-1042 (${title})`);
  if (!closed || hash !== "#/m/cspm") fail(`drawer: Escape left ${hash}`);
  await ctx.close();
}

// ---------- Story mode: walk every step by keyboard on desktop and phone ----------
// Step count read from the story source so QA and the tour cannot disagree.
const STORY_TOTAL = [...readFileSync(new URL("../src/story/steps.ts", import.meta.url), "utf8").matchAll(/screen: "([a-z-]+)"/g)].length + 1; // the steps and the summary
out.story = { walks: [], checks: {} };
const axeRun = (page) => page.evaluate(async () => (await window.axe.run(document, { resultTypes: ["violations"] })).violations
  .map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, sample: v.nodes[0]?.target?.join(" ") })));
for (const width of [1440, 375]) {
  const { ctx, page, log } = await openPage(browser, BASE + "#/story/1", { width, height: width < 500 ? 812 : 900, mobile: width < 500, bypassCSP: true });
  await page.waitForTimeout(1500);
  await page.addScriptTag({ content: axeSource });
  const walk = { width, steps: [] };
  for (let k = 1; k <= STORY_TOTAL; k++) {
    const hash = await page.evaluate(() => location.hash);
    if (hash !== `#/story/${k}`) fail(`story ${width}: expected #/story/${k}, at ${hash}`);
    const title = (await page.locator(".story h2").innerText()).trim();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const drawer = await page.locator(".drawer").count();
    const v = await axeRun(page);
    await checkWording(page, `story ${width} step ${k}`);
    const bad = v.filter((x) => x.impact === "serious" || x.impact === "critical");
    walk.steps.push({ k, title, overflow, drawer, axe: v.map((x) => `${x.id}:${x.impact}`) });
    if (overflow > 0) fail(`story ${width} step ${k}: horizontal overflow ${overflow}px`);
    for (const x of bad) fail(`story ${width} step ${k}: axe ${x.id} (${x.impact}) e.g. ${x.sample}`);
    if (k < STORY_TOTAL) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(1100); }
  }
  await page.keyboard.press("ArrowRight"); await page.waitForTimeout(300);
  if ((await page.evaluate(() => location.hash)) !== `#/story/${STORY_TOTAL}`) fail(`story ${width}: Next moved past the summary`);
  await page.keyboard.press("ArrowLeft"); await page.waitForTimeout(700);
  const back = await page.evaluate(() => location.hash);
  await page.keyboard.press(" "); await page.waitForTimeout(700);
  const space = await page.evaluate(() => location.hash);
  if (back !== `#/story/${STORY_TOTAL - 1}`) fail(`story ${width}: ArrowLeft went to ${back}`);
  if (space !== `#/story/${STORY_TOTAL}`) fail(`story ${width}: Space went to ${space}`);
  walk.errors = log.errors; walk.external = log.external;
  if (log.errors.length) fail(`story ${width}: console errors ${JSON.stringify(log.errors)}`);
  if (log.external.length) fail(`story ${width}: external requests ${JSON.stringify(log.external)}`);
  out.story.walks.push(walk);
  await ctx.close();
}

{ // Restart, deep-link reload, Esc exit, presenter toggle, entry points.
  const { ctx, page, log } = await openPage(browser, BASE + "#/story/5");
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "Restart" }).click(); await page.waitForTimeout(800);
  const restart = await page.evaluate(() => location.hash);
  await page.goto(BASE + "#/story/7"); await page.reload({ waitUntil: "networkidle" }); await page.waitForTimeout(1200);
  const reloadTitle = (await page.locator(".story h2").innerText()).trim();
  const reloadDrawer = (await page.locator("#dr-title").innerText().catch(() => "")).trim();
  await page.keyboard.press("p"); await page.waitForTimeout(300);
  const presenterOn = await page.locator(".presenter").count();
  await page.keyboard.press("p"); await page.waitForTimeout(200);
  const presenterOff = await page.locator(".presenter").count();
  await page.keyboard.press("Escape"); await page.waitForTimeout(900);
  const exitHash = await page.evaluate(() => location.hash);
  const storyGone = (await page.locator(".story").count()) === 0;
  await page.goto(BASE + "#/"); await page.waitForTimeout(800);
  const entries = await page.locator('a[href="#/story/1"]').count();
  const tourLabel = await page.locator(".topbar a[href='#/story/1']").getAttribute("aria-label");
  if (tourLabel !== "Guided tour") fail(`story: top bar entry is labelled "${tourLabel}"`);
  out.story.checks = { tourLabel, restart, reloadTitle, reloadDrawer, presenterOn, presenterOff, exitHash, storyGone, entries, errors: log.errors, external: log.external };
  if (restart !== "#/story/1") fail(`story: Restart went to ${restart}`);
  if (reloadTitle !== "7. Identity" || !reloadDrawer.startsWith("Admin-equivalent access")) fail(`story: reload of step 7 shows "${reloadTitle}" / "${reloadDrawer}"`);
  if (presenterOn !== 1 || presenterOff !== 0) fail("story: P does not toggle the presenter panel");
  if (exitHash !== "#/m/ciem?f=CIEM-0001-SD" || !storyGone) fail(`story: Esc exit went to ${exitHash}`);
  if (entries < 2) fail(`story: expected the guided tour in the top bar and on the Command Center, found ${entries}`);
  if (log.errors.length || log.external.length) fail(`story checks: errors ${JSON.stringify(log.errors)} external ${JSON.stringify(log.external)}`);
  await ctx.close();
}

for (const k of [3, STORY_TOTAL - 1, STORY_TOTAL]) { // axe in dark mode on a module step, the last step and the summary
  const { ctx, page } = await openPage(browser, BASE + `#/story/${k}`, { theme: "dark", bypassCSP: true });
  await page.waitForTimeout(1500);
  await page.addScriptTag({ content: axeSource });
  for (const x of (await axeRun(page)).filter((x) => x.impact === "serious" || x.impact === "critical")) fail(`story dark step ${k}: axe ${x.id} (${x.impact}) e.g. ${x.sample}`);
  await ctx.close();
}

{ // Determinism: two fresh loads of a module show identical numbers and rows.
  const read = async () => {
    const { ctx, page } = await openPage(browser, BASE + "#/m/ciem", { reducedMotion: true });
    await page.waitForTimeout(600);
    const t = await page.locator(".k-value, table.findings tbody tr").allInnerTexts();
    await ctx.close();
    return t;
  };
  const a = await read(), b = await read();
  out.moduleDeterminism = { identical: JSON.stringify(a) === JSON.stringify(b), rows: a.length };
  if (!out.moduleDeterminism.identical) fail("determinism: module page differs between loads");
}

{ // Determinism: two fresh loads show identical numbers.
  const read = async () => {
    const { ctx, page } = await openPage(browser, BASE + "#/", { reducedMotion: true });
    await page.waitForTimeout(300);
    const t = await page.locator(".k-value, .r-score, .donut-center b, .mod-risk .m-val").allInnerTexts();
    await ctx.close();
    return t;
  };
  const a = await read(), b = await read();
  out.determinism = { identical: JSON.stringify(a) === JSON.stringify(b), sample: a.slice(0, 6) };
  if (!out.determinism.identical) fail("determinism: numbers differ between loads");
}

await browser.close();
mkdirSync("qa", { recursive: true });
writeFileSync("qa/report.json", JSON.stringify(out, null, 1));
console.log(`routes checked: ${out.routes.length}, failures: ${out.failures.length}`);
process.exit(out.failures.length ? 1 : 0);
