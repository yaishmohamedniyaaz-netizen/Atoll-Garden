// Staged board stills for each time of day: node opus-test/fable/shot.mjs [outDir] [w] [h] [backdrops,comma]
import { boot, sleep } from "./lib.mjs";
const [out = ".fable/shots", w = "844", h = "390", list = "hendhunu,mendhuru,hulhangu,maghrib,handhuvaru,fireland"] = process.argv.slice(2);
for (const bg of list.split(",")) {
  const api = await boot({ w: +w, h: +h, touch: +w < 1000, query: "tuner&backdrop=" + bg });
  try {
    await api.ev(() => {
      const T = window.__agTuner;
      T.stage([["mirihi", 2, 0], ["mirihi", 1, 0], ["ruh", 2, 2], ["ruh", 1, 2], ["kashikeyo", 1, 4], ["kashikeyo", 3, 5], ["bilamagu", 3, 2], ["banbukeyo", 3, 1], ["banbukeyo", 0, 1], ["dhunburi", 4, 3], ["mirus", 0, 4]],
        [["kuda_fureytha", 2, 7.2], ["santhi_mariyambu", 1, 6.6], ["safaru_kaiydha", 3, 7.4], ["kashi_handi", 0, 7.8], ["vigani", 4, 7.5], ["bodu_fureytha", 2, 5.6], ["foolhu_dhigu_handi", 4, 6.2]]);
      const s = T.state; s.prepRemaining = 0.01; window.__s = s;
      T.hold();
    });
    for (let k = 0; k < 40 && !(await api.ev(() => window.__s.phase === "wave" || window.__s.phase === "prep")); k++) await api.tick(10);
    await api.ev(() => window.__agTuner.hold());
    await api.tick(40);
    await api.ev(() => {
      const s = window.__s, W = AtollGarden.World3D;
      window.__agTuner.hold();
      function orb(wx, wz, wy, sky, landed) { const p = W.project(wx, wy, wz); s.irus.push({ id: s.nextId++, wx, swayBaseWx: wx, wz, wy, targetWx: wx, targetWz: wz, vy: sky ? -0.64 : 0, fromSky: sky, landed: !!landed, bounceTimer: 0, value: 25, life: 10.5, phase: 1.3, collecting: false, collectPop: 0, flyT: 0, startSx: p.x, startSy: p.y, sx: p.x, sy: p.y, lastSx: p.x, lastSy: p.y }); }
      orb(4.5, 2.5 * 1.25, 2.2, true, false); orb(3.4, 3.5 * 1.25, 0.34, true, true); orb(5.6, 1.5 * 1.25, 0.34, true, true);
      s.irus[2].value = 50;
    });
    await api.tick(4);
    await api.save(out + "/" + bg + "-canvas.png", await api.canvasPng());
    await api.save(out + "/" + bg + "-page.png", await api.pagePng());
    const errs = await api.ev(() => window.__errs);
    if (errs.length || api.logs.length) console.log(bg, "errors", errs.slice(0, 4), api.logs.slice(0, 4));
    else console.log(bg, "ok");
  } finally { await api.close(); }
}
