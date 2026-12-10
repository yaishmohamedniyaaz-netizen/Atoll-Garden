// Motion capture helpers for the Fable revamp pass.
// Serves the repo over http (so the canvas can be read back), replaces requestAnimationFrame
// with a manual ticker, and takes frames either from the game canvas or from the whole page.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || "playwright");
import http from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { extname, join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

export const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ttf": "font/ttf", ".json": "application/json", ".webmanifest": "application/manifest+json" };

export async function serve(dir = root) {
  const server = http.createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (p.endsWith("/")) p += "index.html";
      const file = join(dir, p);
      if (!file.startsWith(dir)) { res.writeHead(403); res.end(); return; }
      const data = await readFile(file);
      res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream", "cache-control": "no-store" });
      res.end(data);
    } catch { res.writeHead(404); res.end("not found"); }
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  return { server, url: "http://127.0.0.1:" + server.address().port + "/" };
}

const INIT = `(function(){
  let a=0x9e3779b9; Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  window.__raf=null; window.__ts=1000; window.__step=1000/30;
  window.requestAnimationFrame=function(cb){window.__raf=cb;return 1};
  window.__tick=function(n){for(let i=0;i<(n||1);i++){const cb=window.__raf;if(!cb)return;window.__raf=null;window.__ts+=window.__step;cb(window.__ts);}};
  window.__errs=[];addEventListener('error',e=>window.__errs.push(String(e.message)));
})();`;

/* opts: w, h, touch, dsf, query, dir (another checkout to serve), manual (false keeps the real clock) */
export async function boot(opts = {}) {
  const { w = 844, h = 390, touch = true, dsf = 1, query = "tuner", dir = root, manual = true, reducedMotion = false } = opts;
  const site = await serve(dir);
  const browser = await chromium.launch({ args: ["--no-sandbox", "--mute-audio"] });
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, hasTouch: touch, isMobile: touch,
    reducedMotion: reducedMotion ? "reduce" : "no-preference" });
  const page = await context.newPage();
  const logs = [];
  page.on("console", m => { if (m.type() === "error") logs.push(m.text()); });
  page.on("pageerror", e => logs.push("PAGEERROR " + e.message));
  if (manual) await page.addInitScript(INIT);
  await page.goto(site.url + "index.html?" + query + "&t=" + Date.now());
  await sleep(900);
  const tick = async (n = 1) => manual ? page.evaluate(k => window.__tick(k), n) : sleep(n * 33);
  await tick(3);
  const api = {
    page, browser, logs, tick, site,
    ev: (fn, arg) => page.evaluate(fn, arg),
    /* PNG buffer of the game canvas at its backing resolution (1280x720 plus the wide-view pads) */
    async canvasPng() {
      const url = await page.evaluate(() => document.getElementById("game-canvas").toDataURL("image/png"));
      return Buffer.from(url.split(",")[1], "base64");
    },
    async pagePng(clip) { return page.screenshot({ type: "png", clip }); },
    async save(file, buf) { const f = resolve(root, file); await mkdir(dirname(f), { recursive: true }); await writeFile(f, buf); return f; },
    async close() { await browser.close(); site.server.close(); }
  };
  return api;
}

/* Record frames: every `every` ticks take one frame. source "canvas" or "page". Returns file list. */
export async function record(api, outDir, { frames = 60, every = 1, source = "canvas", clip, before } = {}) {
  const dir = resolve(root, outDir);
  await mkdir(dir, { recursive: true });
  const files = [];
  for (let i = 0; i < frames; i++) {
    if (before) await before(i);
    await api.tick(every);
    const buf = source === "canvas" ? await api.canvasPng() : await api.pagePng(clip);
    const f = join(dir, "f" + String(i).padStart(4, "0") + ".png");
    await writeFile(f, buf);
    files.push(f);
  }
  return files;
}

/* Contact sheet and GIF through the Python helper (PIL) next to this file. */
export function sheet(files, out, { cols = 6, crop, scale = 1, pick } = {}) {
  const args = [join(root, "opus-test/fable/sheet.py"), "--out", resolve(root, out), "--cols", String(cols), "--scale", String(scale)];
  if (crop) args.push("--crop", crop.join(","));
  if (pick) args.push("--pick", String(pick));
  execFileSync("python3", args.concat(files), { stdio: "inherit" });
  return out;
}
export function gif(files, out, { crop, scale = 1, fps = 30 } = {}) {
  const args = [join(root, "opus-test/fable/sheet.py"), "--gif", resolve(root, out), "--fps", String(fps), "--scale", String(scale)];
  if (crop) args.push("--crop", crop.join(","));
  execFileSync("python3", args.concat(files), { stdio: "inherit" });
  return out;
}
