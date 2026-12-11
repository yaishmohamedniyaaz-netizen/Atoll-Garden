// A boss walking in on the board (Dec 11 bosses): the real wave spawn, banner, health bar.
// node opus-test/fable/boss-clip.mjs <waveIndex 1|3|4> [outDir] [frames]
// Saves page frames (844x390) and spawn.json with the frame the boss spawned on, so the
// sound (rendered by .fable/cackle.mjs) can be laid on at the right time.
import { boot } from "./lib.mjs";
import { resolve, join } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
const [wi = "1", out = ".fable/boss-" + wi, frames = "210", W = "844", H = "390"] = process.argv.slice(2);
const api = await boot({ w: +W, h: +H, touch: +W < 1000 });
const root = resolve(new URL("../..", import.meta.url).pathname);
try {
  await api.ev(() => {
    const T = window.__agTuner;
    T.stage([["mirihi", 0, 0], ["mirihi", 1, 0], ["mirihi", 2, 0], ["mirihi", 3, 0], ["mirihi", 4, 0],
      ["ruh", 1, 1], ["ruh", 2, 1], ["ruh", 3, 1], ["ruh", 2, 2]], []);
    const s = T.state; s.prepRemaining = 0.01; window.__s = s;
  });
  await api.tick(64);
  for (let i = 0; i < 200 && await api.ev(() => window.__s.calloutTimer > 0 || window.__s.phase !== "wave"); i++) await api.tick(1);
  await api.ev((wi) => {
    const s = window.__s, AG = window.AtollGarden, w = AG.WAVES[wi];
    const bi = w.spawns.findIndex(x => x.boss);
    s.waveIndex = wi; s.currentWave = w; s.spawnCursor = bi; s.waveElapsed = w.spawns[bi].t - 0.4;
    s.spirits.length = 0; s.projectiles.length = 0; s.irus.length = 0;
  }, +wi);
  const dir = resolve(root, out, "page");
  await mkdir(dir, { recursive: true });
  let spawnFrame = -1;
  for (let i = 0; i < +frames; i++) {
    await api.tick(1);
    if (spawnFrame < 0 && await api.ev(() => window.__s.spirits.some(e => e.boss))) spawnFrame = i;
    await writeFile(join(dir, "f" + String(i).padStart(4, "0") + ".png"), await api.pagePng());
  }
  const info = await api.ev(() => window.__s.spirits.map(e => [e.type, e.boss, Math.round(e.hp), Math.round(e.armor), +e.wx.toFixed(2)]));
  await writeFile(resolve(root, out, "spawn.json"), JSON.stringify({ spawnFrame, fps: 30, info }));
  console.log("spawnFrame", spawnFrame, JSON.stringify(info), "errors", await api.ev(() => window.__errs), api.logs.slice(0, 5));
} finally { await api.close(); }
