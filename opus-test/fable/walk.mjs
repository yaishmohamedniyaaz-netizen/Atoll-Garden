// Spirit walk test capture: frames of opus-test/fable/walk.html -> sheet PNG + GIF in .fable/walk/.
// node opus-test/fable/walk.mjs [--id kuda_fureytha] [--speed 0.44] [--scale 7] [--frames 24] [--fps 30] [--name walk] [--gait '{"surge":0.5}']
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import { root, serve } from "./lib.mjs";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || "playwright");

const { values } = parseArgs({ options: {
  id: { type: "string", default: "kuda_fureytha" }, speed: { type: "string", default: "0.44" }, scale: { type: "string", default: "7" },
  frames: { type: "string", default: "24" }, fps: { type: "string", default: "30" },
  seconds: { type: "string", default: "" }, name: { type: "string", default: "walk" },
  gait: { type: "string", default: "" }, w: { type: "string", default: "760" }, h: { type: "string", default: "420" },
  sheet: { type: "string", default: "12" }, pose: { type: "string", default: "" }, q: { type: "string", default: "" }, nogif: { type: "boolean", default: false }
} });
const out = join(root, ".fable/walk");
await mkdir(out, { recursive: true });
const site = await serve();
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: +values.w, height: +values.h } });
const errs = [];
page.on("pageerror", e => errs.push(e.message));
page.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
await page.goto(`${site.url}opus-test/fable/walk.html?id=${values.id}&speed=${values.speed}&scale=${values.scale}&w=${values.w}&h=${values.h}${values.q ? "&" + values.q : ""}`);
await page.waitForTimeout(1200);   /* cutout rigs load their part images */
if (values.gait) await page.evaluate(g => Object.assign(window.AtollGarden.KUDA_GAIT, JSON.parse(g)), values.gait);
const fps = +values.fps;
const n = values.seconds ? Math.round(+values.seconds * fps) : +values.frames;
const pose = values.pose ? JSON.parse(values.pose) : {};
const files = [];
for (let i = 0; i < n; i++) {
  await page.evaluate(([t, p]) => window.frame(t, p), [i / fps, pose]);
  const f = join(out, `${values.name}-${String(i).padStart(3, "0")}.png`);
  await page.locator("canvas").screenshot({ path: f });
  files.push(f);
}
if (errs.length) console.log("ERRORS", errs);
await browser.close(); site.server.close();
// GIF
if (!values.nogif) execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", join(out, `${values.name}-%03d.png`),
  "-vf", "split[a][b];[a]palettegen=max_colors=160[p];[b][p]paletteuse=dither=sierra2_4a", "-loop", "0", join(out, `${values.name}.gif`)]);
// sheet of the first `sheet` frames
const k = Math.min(n, +values.sheet);
execFileSync("convert", [...files.slice(0, k), "-crop", `${Math.round(+values.w * 0.62)}x${+values.h}+${Math.round(+values.w * 0.2)}+0`, "+repage",
  "-resize", "50%", "+append", join(out, `${values.name}-sheet.png`)]);
console.log(join(out, `${values.name}.gif`), n, "frames");
