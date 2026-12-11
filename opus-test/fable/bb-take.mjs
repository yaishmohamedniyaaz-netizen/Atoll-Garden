// Frames of the Banbukeyo close-up (bb-take.html), for clips and the zoomed see-through check.
// node opus-test/fable/bb-take.mjs [--repo dir] [--q "scale=8&bg=ff00ff&throws=1,3"] [--seconds 5] [--fps 60] [--out .fable/bb/take] [--w 900] [--h 520]
//   [--start 0] [--slow 1]   (slow 4 = four times slower: --seconds is video time, starting at game time --start)
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import { join, resolve, dirname } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { serve } from "./lib.mjs";
const here = dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || "playwright");
const { values } = parseArgs({ options: {
  repo: { type: "string", default: resolve(here, "../..") }, q: { type: "string", default: "" },
  seconds: { type: "string", default: "5" }, fps: { type: "string", default: "60" },
  out: { type: "string", default: ".fable/bb/take" }, w: { type: "string", default: "900" }, h: { type: "string", default: "520" },
  start: { type: "string", default: "0" }, slow: { type: "string", default: "1" }
} });
const out = resolve(values.out);
await mkdir(out, { recursive: true });
const site = await serve(resolve(values.repo));
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: +values.w, height: +values.h } });
const errs = [];
page.on("pageerror", e => errs.push(e.message));
await page.goto(`${site.url}opus-test/fable/bb-take.html?w=${values.w}&h=${values.h}&${values.q}`);
await page.waitForTimeout(1500);
const n = Math.round(+values.seconds * +values.fps);
for (let i = 0; i < n; i++) {
  await page.evaluate(t => window.frame(t), +values.start + i / +values.fps / +values.slow);
  await page.locator("canvas").screenshot({ path: join(out, "f" + String(i).padStart(4, "0") + ".png") });
}
console.log("frames", n, "errors", JSON.stringify(errs));
await browser.close(); site.server.close();
