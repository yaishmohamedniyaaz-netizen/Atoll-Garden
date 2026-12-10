// "Before" motion capture of the current build: node opus-test/fable/before.mjs [outDir] [w] [h]
import { boot, record, sheet, gif, sleep } from "./lib.mjs";
const [out = ".fable/before", w = "844", h = "390"] = process.argv.slice(2);
const api = await boot({ w: +w, h: +h, touch: +w < 1000 });
try {
  await api.ev(() => {
    const T = window.__agTuner;
    T.stage([["mirihi", 2, 0], ["mirihi", 1, 0], ["ruh", 2, 2], ["ruh", 1, 2], ["kashikeyo", 1, 4], ["kashikeyo", 3, 5], ["bilamagu", 3, 2], ["banbukeyo", 3, 1], ["banbukeyo", 0, 1]],
      [["kuda_fureytha", 2, 7.2], ["santhi_mariyambu", 1, 6.6], ["safaru_kaiydha", 3, 7.4], ["kashi_handi", 0, 7.8], ["vigani", 4, 7.5]]);
    const s = T.state; s.prepRemaining = 0.01;
    window.__s = s;
  });
  await api.tick(20);
  // sun orbs: one falling from the sky, one landed
  await api.ev(() => {
    const s = window.__s, W = AtollGarden.World3D;
    function orb(wx, wz, wy, sky) { const p = W.project(wx, wy, wz); s.irus.push({ id: s.nextId++, wx, swayBaseWx: wx, wz, wy, targetWx: wx, targetWz: wz, vy: sky ? -0.64 : 2.55, fromSky: sky, landed: false, bounceTimer: 0, value: 25, life: 10.5, phase: 1.3, collecting: false, collectPop: 0, flyT: 0, startSx: p.x, startSy: p.y, sx: p.x, sy: p.y, lastSx: p.x, lastSy: p.y }); }
    orb(4.5, 2.5 * 1.25, 2.2, true); orb(3.4, 3.5 * 1.25, 0.6, false); orb(5.6, 1.5 * 1.25, 0.6, false);
  });
  await api.save(out + "/still-a.png", await api.canvasPng());
  await api.save(out + "/page-a.png", await api.pagePng());
  const files = await record(api, out + "/frames", { frames: 150, every: 1 });
  sheet(files, out + "/sheet-all.png", { cols: 5, pick: 20, scale: 0.4 });
  gif(files.filter((_, i) => i % 2 === 0), out + "/board.gif", { scale: 0.5, fps: 15 });
  console.log("errors", await api.ev(() => window.__errs), api.logs.slice(0, 5));
  console.log(JSON.stringify(await api.ev(() => ({ phase: window.__s.phase, irus: window.__s.irus.length, spirits: window.__s.spirits.length, cv: [document.getElementById("game-canvas").width, document.getElementById("game-canvas").height] }))));
} finally { await api.close(); }
