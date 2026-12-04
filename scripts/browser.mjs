// Shared Playwright launcher for QA and screenshots. Uses an already-installed Chromium;
// set CHROME_PATH to override. No browser download happens here.
import { chromium } from "playwright-core";
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";

export function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const base = `${homedir()}/.cache/ms-playwright`;
  const dirs = existsSync(base) ? readdirSync(base).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse() : [];
  for (const d of dirs) {
    const p = `${base}/${d}/chrome-linux64/chrome`;
    if (existsSync(p)) return p;
  }
  throw new Error("No Chromium found. Set CHROME_PATH.");
}

export async function launch() {
  return chromium.launch({ executablePath: chromePath(), headless: true });
}

// Opens a page and records console errors, page errors and any request that leaves the local origin.
export async function openPage(browser, url, { width = 1440, height = 900, theme, reducedMotion, mobile = false, bypassCSP = false } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile,
    colorScheme: theme === "dark" ? "dark" : "light", reducedMotion: reducedMotion ? "reduce" : "no-preference", bypassCSP,
  });
  const page = await ctx.newPage();
  const log = { errors: [], external: [] };
  const origin = new URL(url).origin;
  page.on("console", (m) => { if (m.type() === "error") log.errors.push(m.text()); });
  page.on("pageerror", (e) => log.errors.push(String(e)));
  page.on("request", (r) => { const u = r.url(); if (!u.startsWith(origin) && !u.startsWith("data:") && !u.startsWith("blob:")) log.external.push(u); });
  await page.goto(url, { waitUntil: "networkidle" });
  return { ctx, page, log };
}
