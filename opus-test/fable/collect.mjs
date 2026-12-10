// Iru collect flight, recorded from the page: node opus-test/fable/collect.mjs [outDir] [w] [h] [backdrop]
import { boot, record, sheet, gif } from "./lib.mjs";
const [out = ".fable/collect", w = "844", h = "390", bg = "hendhunu"] = process.argv.slice(2);
const api = await boot({ w: +w, h: +h, touch: +w < 1000, query: "tuner&backdrop=" + bg });
try {
  await api.ev(() => {
    const T = window.__agTuner;
    T.stage([["mirihi", 2, 0], ["mirihi", 1, 0], ["ruh", 2, 2], ["kashikeyo", 1, 4], ["bilamagu", 3, 2], ["banbukeyo", 3, 1]], [["kuda_fureytha", 2, 7.6]]);
    window.__s = T.state; T.state.prepRemaining = 0.01;
  });
  for (let k = 0; k < 40 && !(await api.ev(() => window.__s.phase === "wave" || window.__s.phase === "prep")); k++) await api.tick(10);
  await api.ev(() => { window.__agTuner.hold(); window.__s.iru = 150; });
  await api.tick(30);
  const pts = await api.ev(() => {
    const s = window.__s, W = AtollGarden.World3D;
    function orb(wx, wz, value) { const wy = 0.34; const p = W.project(wx, wy, wz); s.irus.push({ id: s.nextId++, wx, swayBaseWx: wx, wz, wy, targetWx: wx, targetWz: wz, vy: 0, fromSky: true, landed: true, bounceTimer: 0, value, life: 10.5, phase: 1.3, collecting: false, collectPop: 0, flyT: 0, startSx: p.x, startSy: p.y, sx: p.x, sy: p.y, lastSx: p.x, lastSy: p.y }); }
    orb(5.2, 3.5 * 1.25, 25); orb(6.4, 1.5 * 1.25, 50);
    return null;
  });
  await api.tick(3);
  const click = async i => {
    const pt = await api.ev(k => { const o = window.__s.irus.filter(o => !o.collecting)[k]; const c = document.getElementById("game-canvas").getBoundingClientRect(); const V = AtollGarden.VIEW; const vw = 640 + V.padL + V.padR; return { x: c.left + (o.lastSx + V.padL) / vw * c.width, y: c.top + o.lastSy / 360 * c.height }; }, i);
    await api.page.mouse.click(pt.x, pt.y);
  };
  const files = await record(api, out + "/frames", { frames: 36, every: 1, source: "page", before: async i => { if (i === 2) await click(0); if (i === 12) await click(0); } });
  sheet(files, out + "/sheet.png", { cols: 6, pick: 36, scale: 0.6, crop: [0, 0, +w, Math.round(+h * 0.72)] });
  gif(files, out + "/collect.gif", { scale: 1, fps: 24 });
  console.log("iru", await api.ev(() => [window.__s.iru, window.__s.iruShown, window.__s.iruPending, document.getElementById("hud-iru").textContent]), "errors", await api.ev(() => window.__errs), api.logs.slice(0, 5));
} finally { await api.close(); }
