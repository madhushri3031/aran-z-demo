// Usage: node scripts/shot.mjs <url> <out.png> [width] [height] [light|dark] [full]
import { launch, openPage } from "./browser.mjs";
const [url, out, w = "1440", h = "900", theme = "light", full] = process.argv.slice(2);
const browser = await launch();
const mobile = Number(w) <= 480;
const { page, log } = await openPage(browser, url, { width: +w, height: +h, theme, mobile });
await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
await page.waitForTimeout(Number(process.env.WAIT ?? 1600));
await page.screenshot({ path: out, fullPage: full === "full" });
const sw = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
console.log(JSON.stringify({ out, errors: log.errors, external: log.external, horizontalOverflow: sw }));
await browser.close();
