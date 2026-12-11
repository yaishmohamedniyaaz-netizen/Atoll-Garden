// Planted-feet check for a spirit's walk: where each ankle lands in the world, frame by frame.
// node opus-test/fable/feetcheck.mjs [--id santhi_mariyambu] [--cycles 2] [--steps 60] [--gait '{"sink":0.8}'] [--rows 1]
// Runs the real driver (src/spirits.js) and rig in a browser, then redoes paint-rig's transforms
// (body, then each layer's parent chain) to find each drawn ankle. While a foot is on the ground its
// world x and y must not change; the summary prints the worst drift per leg and the joint ranges.
import { createRequire } from "node:module";
import { parseArgs } from "node:util";
import { serve } from "./lib.mjs";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || "playwright");
const { values } = parseArgs({ options: {
  id: { type: "string", default: "kuda_fureytha" }, cycles: { type: "string", default: "2" },
  steps: { type: "string", default: "60" }, gait: { type: "string", default: "" }, rows: { type: "string", default: "0" }
} });
const site = await serve();
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
page.on("pageerror", e => console.log("ERR", e.message));
await page.goto(`${site.url}opus-test/fable/walk.html?id=${values.id}`);
await page.waitForTimeout(300);
const res = await page.evaluate(([id, cycles, steps, gait]) => {
  const AG = window.AtollGarden;
  const g = AG.GAITS[id];
  Object.assign(g, gait);
  const D = AG.SPIRIT_DRIVERS[id], rig = AG.SPIRIT_RIGS[id], def = AG.SPIRIT_DEFS[id];
  const tile = 57.07 / (def.scale * 1.10 * AG.unitSize(id));
  const cycT = g.cycleRig ? g.cycleRig / tile : g.cycle;   /* tiles per cycle */
  const frac = v => v - Math.floor(v);
  const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  function place(m, i, x, y) {          /* a point in layer i's own space -> body space */
    const layer = rig.layers[i], k = m.parts[layer.id] || {};
    const sway = layer.sway ? (m.swayGain ?? 1) * layer.sway * Math.sin((m.phase || 0) - layer.depth * 0.53) : 0;
    const a = sway + (k.angle || 0);
    const [rx, ry] = rot((x - layer.px) * (1 + (k.sx || 0)), (y - layer.py) * (1 + (k.sy || 0)), a);
    const px = layer.px + (k.x || 0) + rx, py = layer.py + (k.y || 0) + ry;
    return layer.parent >= 0 ? place(m, layer.parent, px, py) : [px, py];
  }
  const index = sid => rig.layers.findIndex(l => l.id === sid);
  const rows = [];
  const n = cycles * steps;
  for (let i = 0; i <= n; i++) {
    const dist = i / steps * cycT;
    const e = { type: id, hp: 100, maxHp: 100, speed: def.speed, walkDist: dist, gaitSpeed: def.speed, gaitLastWx: 0, wx: 0,
      animSeed: 0, hitFlash: 0, attackAnim: 0, slowTimer: 0, burnTimer: 0, stunTimer: 0, armor: 0, maxArmor: 0 };
    const m = D.pose(e, i / 30, false);
    const b = m.body, ba = b.angle || 0, sx = 1 + (b.sx || 0), sy = 1 + (b.sy || 0);
    const row = { i, u: +(dist / cycT).toFixed(3), legs: {}, by: +(m.body.y || 0).toFixed(2) };
    for (const side of Object.keys(g.legs)) {
      const names = g.legs[side].parts || {};
      const ids = { thigh: names.thigh === undefined ? "thigh-" + side : names.thigh, shin: names.shin || "shin-" + side,
        foot: g.feet ? g.feet[side] : names.foot || "foot-" + side };
      const fi = index(ids.foot), L = rig.layers[fi];
      const [ax, ay] = place(m, fi, L.px, L.py);
      const [qx, qy] = rot(ax * sx, ay * sy, ba);
      const cfg = g.legs[side], duty = cfg.duty ?? g.duty;
      const p = frac(dist / cycT - cfg.phase);
      row.legs[side] = { x: qx + (b.x || 0) - dist * tile, y: qy + (b.y || 0), down: p < duty - 0.02 && p > 0.02,
        thigh: (m.parts[ids.thigh] || {}).angle || 0, shin: (m.parts[ids.shin] || {}).angle || 0, foot: (m.parts[ids.foot] || {}).angle || 0 };
    }
    rows.push(row);
  }
  return rows;
}, [values.id, +values.cycles, +values.steps, values.gait ? JSON.parse(values.gait) : {}]);
const f2 = v => (v >= 0 ? " " : "") + v.toFixed(2);
if (+values.rows) for (const r of res) console.log(r.i, "u", r.u.toFixed(2), "body y", r.by, Object.entries(r.legs).map(([s, l]) =>
  `${s} ${l.down ? "DOWN" : "air "} x${f2(l.x)} y${f2(l.y)} th${f2(l.thigh)} sh${f2(l.shin)} ft${f2(l.foot)}`).join(" | "));
for (const side of Object.keys(res[0].legs)) {
  let drift = 0, dy = 0, prev = null, minY = Infinity, maxY = -Infinity;
  const range = k => { const v = res.map(r => r.legs[side][k]); return `${Math.min(...v).toFixed(2)}..${Math.max(...v).toFixed(2)}`; };
  for (const r of res) {
    const l = r.legs[side];
    minY = Math.min(minY, l.y); maxY = Math.max(maxY, l.y);
    if (l.down && prev && prev.down) { drift = Math.max(drift, Math.abs(l.x - prev.x)); dy = Math.max(dy, Math.abs(l.y - prev.y)); }
    prev = l;
  }
  console.log(`${side}: planted drift x ${drift.toFixed(3)} y ${dy.toFixed(3)} rig px per step | ankle y ${minY.toFixed(2)}..${maxY.toFixed(2)} | thigh ${range("thigh")} shin ${range("shin")} foot ${range("foot")}`);
}
await browser.close(); site.server.close();
