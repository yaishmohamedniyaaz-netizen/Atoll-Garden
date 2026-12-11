// Renders opus-test/fable/splash-lab.html to a PNG.  node opus-test/fable/splash-lab.mjs <out.png> [query]
import { createRequire } from "node:module";
import { serve } from "./lib.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const [out = "/tmp/splash-lab.png", query = ""] = process.argv.slice(2);
const site = await serve();
const browser = await chromium.launch({ args: ["--no-sandbox"] });
try {
  const page = await browser.newPage({ viewport: { width: 1700, height: 700 } });
  const errs = [];
  page.on("pageerror", e => { errs.push(e.message); console.log("PAGEERROR", e.message); });
  await page.goto(site.url + "opus-test/fable/splash-lab.html?" + query);
  await page.waitForFunction(() => window.__done === true, null, { timeout: 10000 });
  await page.locator("#c").screenshot({ path: out });
  console.log("saved", out, errs.length ? "ERRORS " + errs.join(" | ") : "");
} finally { await browser.close(); site.server.close(); }
