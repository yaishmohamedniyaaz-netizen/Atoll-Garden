// Pose test for one painted spirit: draws fixed poses (no driver) big, over two background colours, so
// every cut can be checked for see-through spots. Writes <out>/<name>-a.png, <name>-b.png per pose.
// node opus-test/fable/pose.mjs --id safaru_kaiydha --poses poses.json [--scale 14] [--w 1300] [--h 1000] [--out .fable/pose]
// poses.json: [{ "name": "head-back", "body": {..}, "parts": { "head": { "angle": 0.15 } },
//               "bend": [["skirt", 0.1], ["belly", 0.05]], "ride": [["hair", "head"]] }]
// bend = bendAt(layer, angle) calls in order, ride = ride(child, parent) calls (see src/spirits.js).
import { createRequire } from "node:module";
import { mkdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { root, serve } from "./lib.mjs";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || "playwright");

const { values } = parseArgs({ options: {
  id: { type: "string", default: "safaru_kaiydha" }, poses: { type: "string" }, scale: { type: "string", default: "14" },
  w: { type: "string", default: "1300" }, h: { type: "string", default: "1000" }, out: { type: "string", default: ".fable/pose" },
  ox: { type: "string", default: "0" }, oy: { type: "string", default: "0" }, a: { type: "string", default: "ff00ff" }, b: { type: "string", default: "00ff40" }
} });
const out = resolve(root, values.out);
await mkdir(out, { recursive: true });
const poses = JSON.parse(await readFile(values.poses, "utf8"));
const site = await serve();
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const errs = [];
for (const [tag, bg] of [["a", values.a], ["b", values.b]]) {
  const page = await browser.newPage({ viewport: { width: +values.w, height: +values.h } });
  page.on("pageerror", e => errs.push(e.message));
  await page.goto(`${site.url}opus-test/fable/walk.html?id=${values.id}&speed=0.3&scale=${values.scale}&w=${values.w}&h=${values.h}&marks=0&ox=${values.ox}&oy=${values.oy}&bg=${bg}`);
  await page.waitForTimeout(1200);
  for (const pose of poses) {
    await page.evaluate(([id, pose]) => {
      const AG = window.AtollGarden, T = AG.SPIRIT_POSE_TOOLS;
      AG.SPIRIT_DRIVERS[id] = { pose() {
        const m = { body: { ...(pose.body || {}) }, parts: JSON.parse(JSON.stringify(pose.parts || {})), alpha: 1, swayGain: 0, ownBody: true };
        for (const [layer, a] of pose.bend || []) T.bendAt(m, id, layer, a);
        for (const [child, parent] of pose.ride || []) T.ride(m, id, child, parent);
        return m;
      } };
      window.frame(pose.t ?? 1, { paintRest: false, ...(pose.state || {}) });
    }, [values.id, pose]);
    await page.locator("canvas").screenshot({ path: join(out, `${pose.name}-${tag}.png`) });
  }
  await page.close();
}
if (errs.length) console.log("ERRORS", errs);
await browser.close(); site.server.close();
console.log(out, poses.length, "poses");
