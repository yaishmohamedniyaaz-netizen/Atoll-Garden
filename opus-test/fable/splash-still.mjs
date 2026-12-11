// Banbukeyo breadfruit impact, frame by frame at 60 fps, for the splash still.
// node opus-test/fable/splash-still.mjs <outDir> [repoDir] [spirits JSON] [plants JSON]
// Spirits stand still, so the breadfruit lands right on the front one. Saves the phone page (844x390)
// from 4 frames before the impact to 30 frames after, plus a list of who got hit.
import { boot } from "./lib.mjs";
import { resolve, join } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
const [out = ".fable/splash", dir, spiritsArg, plantsArg] = process.argv.slice(2);
const SPIRITS = spiritsArg ? JSON.parse(spiritsArg) : [
  ["kuda_fureytha", 2, 5.6], ["kuda_fureytha", 1, 6.25], ["bodu_fureytha", 3, 5.05],
  ["kuda_fureytha", 2, 6.95], ["kuda_fureytha", 0, 5.7], ["kuda_fureytha", 4, 6.0]];
const PLANTS = plantsArg ? JSON.parse(plantsArg) : [
  ["mirihi", 1, 0], ["mirihi", 2, 0], ["mirihi", 3, 0], ["banbukeyo", 2, 1]];
const root = resolve(new URL("../..", import.meta.url).pathname);
const api = await boot({ w: 844, h: 390, touch: true, dsf: +(process.env.DSF || 1), dir: dir ? resolve(dir) : undefined });
try {
  await api.ev(([plants, spirits]) => {
    window.__step = 1000 / 60;
    const T = window.__agTuner;
    T.stage(plants, spirits);
    const s = T.state; s.prepRemaining = 999; window.__s = s;
    s.spirits.forEach((e, i) => { e.speed = 0; e.attackTimer = 99; e.animSeed = (i * 0.37) % 1; e.hasVaulted = true; e.summonsLeft = 0; });
    s.plants.forEach(p => { if (p.type !== "banbukeyo") p.cooldown = 99; else p.cooldown = 0.3; });
  }, [PLANTS, SPIRITS]);
  const pageDir = resolve(root, out, "page");
  await mkdir(pageDir, { recursive: true });
  const ring = [];
  let seen = false, impact = -1, saved = 0;
  for (let f = 0; f < 400 && saved < 34; f++) {
    await api.tick(1);
    const st = await api.ev(() => {
      const s = window.__s; s.irus.length = 0; s.prepRemaining = 999;
      return { pr: s.projectiles.filter(p => p.kind === "banbukeyo").length, hp: s.spirits.map(e => +e.hp.toFixed(1)), t: +s.time.toFixed(3) };
    });
    if (st.pr > 0) seen = true;
    const buf = await api.pagePng();
    if (impact < 0) {
      ring.push(buf); if (ring.length > 4) ring.shift();
      if (seen && st.pr === 0) {
        impact = f;
        for (let k = 0; k < ring.length; k++) await writeFile(join(pageDir, "m" + (ring.length - k - 1) + ".png"), ring[k]);
        saved = ring.length;
        console.log("impact at frame", f, "time", st.t, "hp", JSON.stringify(st.hp));
      }
    } else {
      await writeFile(join(pageDir, "p" + String(f - impact).padStart(2, "0") + ".png"), buf);
      saved++;
    }
  }
  /* page corners of the 3x3 squares around the square the breadfruit hit (for the picture's outline) */
  const area = await api.ev(([col, row]) => {
    const W3 = AtollGarden.World3D, cfg = AtollGarden.CONFIG, cv = document.getElementById("game-canvas");
    const r = cv.getBoundingClientRect(), k = r.width / cv.width * 2, pad = (AtollGarden.VIEW || {}).padL || 0, sc = W3.scrollPx();
    const at = (x, z) => { const p = W3.project(x, 0, z); return [+(r.left + (p.x + pad - sc) * k).toFixed(1), +(r.top + p.y * k).toFixed(1)]; };
    const x0 = (col - 1) * cfg.CELL_X, x1 = (col + 2) * cfg.CELL_X, z0 = (row - 1) * cfg.CELL_Z, z1 = (row + 2) * cfg.CELL_Z;
    return [at(x0, z0), at(x1, z0), at(x1, z1), at(x0, z1)];
  }, [Math.floor(SPIRITS[0][2]), SPIRITS[0][1]]);
  await writeFile(resolve(root, out, "area.json"), JSON.stringify(area));
  const after = await api.ev(() => window.__s.spirits.map(e => [e.type, e.row, +e.wx.toFixed(2), +e.hp.toFixed(1), e.maxHp]));
  await writeFile(resolve(root, out, "hits.json"), JSON.stringify(after));
  console.log("after", JSON.stringify(after));
  console.log("errors", await api.ev(() => window.__errs), api.logs.slice(0, 5));
} finally { await api.close(); }
