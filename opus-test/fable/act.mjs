// One take of a painted spirit acting, drawn big: it walks, stops, attacks, is hit, summons, as timed events.
// The spirit state is stepped the way the game does it (timers count down, the gait speed eases), so the
// clip shows what the game would show. Frames go to .fable/act/<name>-NNN.png (+ <name>.mp4).
// node opus-test/fable/act.mjs --id safaru_kaiydha --story story.json [--name act] [--scale 7] [--w 760] [--h 480]
//      [--fps 30] [--q "bg=ff00ff&oy=-20"] [--repo /other/checkout] [--nomp4]
// story.json: { "seconds": 9, "events": [ { "at": 2.4, "set": { "summonAnim": 0.7 } }, { "at": 5, "walk": false },
//               { "at": 5.3, "set": { "attackAnim": 0.28 } }, { "at": 7, "walk": true } ] }
// set = spirit fields to set at that time (summonAnim, attackAnim, hitFlash, stunTimer, slowTimer, ...).
import { createRequire } from "node:module";
import { mkdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import { root, serve } from "./lib.mjs";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || "playwright");

const { values } = parseArgs({ options: {
  id: { type: "string", default: "safaru_kaiydha" }, story: { type: "string" }, name: { type: "string", default: "act" },
  scale: { type: "string", default: "7" }, w: { type: "string", default: "760" }, h: { type: "string", default: "480" },
  fps: { type: "string", default: "30" }, q: { type: "string", default: "" }, repo: { type: "string", default: "" },
  out: { type: "string", default: ".fable/act" }, nomp4: { type: "boolean", default: false }
} });
const out = resolve(root, values.out);
await mkdir(out, { recursive: true });
const story = JSON.parse(await readFile(values.story, "utf8"));
const site = await serve(values.repo ? resolve(values.repo) : root);
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: +values.w, height: +values.h } });
const errs = [];
page.on("pageerror", e => errs.push(e.message));
page.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
/* the walk page of the served checkout: an older checkout has an older page, which is fine */
await page.goto(`${site.url}opus-test/fable/walk.html?id=${values.id}&scale=${values.scale}&w=${values.w}&h=${values.h}&marks=0${values.q ? "&" + values.q : ""}`);
await page.waitForTimeout(1200);
const q = new URLSearchParams(values.q);
await page.evaluate(([id, ox, oy, bg]) => {
  /* like the page's frame(), but the ground scrolls by the distance really walked */
  const AG = window.AtollGarden, c = document.getElementById("c"), g = c.getContext("2d");
  const S = +new URLSearchParams(location.search).get("scale"), W = c.width, H = c.height, groundY = H - 50;
  const def = AG.SPIRIT_DEFS[id], tileRig = 57.07 / (def.scale * 1.10 * AG.unitSize(id)), pxTile = tileRig * S;
  window.__act = function (t, e) {
    g.fillStyle = bg ? "#" + bg : "#cfe0b0"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#8fb56a"; g.fillRect(0, groundY, W, H - groundY);
    const camX = W * 0.55, off = (e.walkDist * pxTile) % (pxTile / 8);
    g.fillStyle = "#5f7f45";
    for (let x = camX + off - pxTile * 8; x < W; x += pxTile / 8) g.fillRect(Math.round(x), groundY, 2, 10);
    AG.SPIRIT_RIGS[id].draw(g, camX + ox, groundY + oy, S, e, t, false);
  };
}, [values.id, +(q.get("ox") || 0), +(q.get("oy") || 0), q.get("bg") || ""]);
const fps = +values.fps, dt = 1 / fps, n = Math.round(story.seconds * fps);
const speed = story.speed ?? await page.evaluate(id => window.AtollGarden.SPIRIT_DEFS[id].speed, values.id);
const e = { type: values.id, hp: 100, maxHp: 100, speed, walkDist: story.walkDist ?? 0, gaitSpeed: speed, gaitLastWx: 0, wx: 0,
  animSeed: story.seed ?? 0, hitFlash: 0, attackAnim: 0, summonAnim: 0, slowTimer: 0, burnTimer: 0, stunTimer: 0, armor: 0, maxArmor: 0 };
const events = [...(story.events || [])].sort((a, b) => a.at - b.at);
let walking = true, next = 0;
const log = [];
for (let i = 0; i < n; i++) {
  const t = (story.t0 ?? 0) + i * dt;
  while (next < events.length && events[next].at <= i * dt + 1e-9) {
    const ev = events[next++];
    if ("walk" in ev) walking = ev.walk;
    Object.assign(e, ev.set || {});
  }
  const moved = walking && !(e.stunTimer > 0) ? speed * (e.slowTimer > 0 ? 0.5 : 1) * dt : 0;
  e.walkDist += moved;
  e.gaitSpeed += (moved / dt - e.gaitSpeed) * Math.min(1, dt * 9);
  await page.evaluate(([t, e]) => window.__act(t, e), [t, e]);
  await page.locator("canvas").screenshot({ path: join(out, `${values.name}-${String(i).padStart(3, "0")}.png`) });
  log.push([+(i * dt).toFixed(3), +e.walkDist.toFixed(4), +e.gaitSpeed.toFixed(3), +e.summonAnim.toFixed(3), +e.attackAnim.toFixed(3), +e.hitFlash.toFixed(3)]);
  for (const k of ["hitFlash", "attackAnim", "summonAnim", "slowTimer", "stunTimer"]) if (e[k] > 0) e[k] = Math.max(0, e[k] - dt);
}
if (errs.length) console.log("ERRORS", errs);
await browser.close(); site.server.close();
if (!values.nomp4) execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", join(out, `${values.name}-%03d.png`),
  "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2", join(out, `${values.name}.mp4`)]);
console.log(join(out, values.name), n, "frames");
