// Banbukeyo on the board, every frame of a few seconds, for clips and the zoomed check.
// node opus-test/fable/bb-board.mjs <outDir> [repoDir] [spirits JSON] [plants JSON] [frames] [every]
// env DSF (pixel density, default 2), FMT (png or jpg, default jpg), WALK=1 lets the spirits walk,
// PRE = game ticks (1/60 s) to run before the first saved frame (plants start acting ~1.8 s after staging),
// SLOW = slow motion while recording (3 = each tick is 1/180 s of game time).
// Same staging on any checkout, so the live build and a new one can be put side by side.
import { boot } from "./lib.mjs";
import { resolve, join } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
const [out = ".fable/bb/board", dir, spiritsArg, plantsArg, framesArg = "150", everyArg = "2"] = process.argv.slice(2);
const SPIRITS = spiritsArg ? JSON.parse(spiritsArg) : [
  ["kuda_fureytha", 2, 5.6], ["bodu_fureytha", 1, 6.1], ["kuda_fureytha", 3, 5.1], ["kuda_fureytha", 2, 6.6],
  ["kuda_fureytha", 0, 4.6], ["kuda_fureytha", 4, 7.7], ["kuda_fureytha", 2, 7.85]];
const PLANTS = plantsArg ? JSON.parse(plantsArg) : [["mirihi", 1, 0], ["mirihi", 2, 0], ["mirihi", 3, 0], ["banbukeyo", 2, 1]];
const FMT = process.env.FMT || "jpg", WALK = process.env.WALK === "1";
const root = resolve(new URL("../..", import.meta.url).pathname);
const api = await boot({ w: 844, h: 390, touch: true, dsf: +(process.env.DSF || 2), dir: dir ? resolve(dir) : undefined });
try {
  await api.ev(([plants, spirits, walk]) => {
    window.__step = 1000 / 60;
    const T = window.__agTuner;
    T.stage(plants, spirits);
    const s = T.state; s.prepRemaining = 999; window.__s = s;
    s.spirits.forEach((e, i) => { if (!walk) e.speed = 0; e.attackTimer = 99; e.animSeed = (i * 0.37) % 1; e.hasVaulted = true; e.summonsLeft = 0; });
    s.plants.forEach(p => { if (p.type !== "banbukeyo") p.cooldown = 99; else p.cooldown = 0.5; });
  }, [PLANTS, SPIRITS, WALK]);
  /* the level-start "Ready... Set... PLANT!" lettering would cover the middle lanes */
  await api.page.addStyleTag({ content: "#stage-callout{display:none !important}" });
  if (+(process.env.PRE || 0)) {
    for (let k = 0; k < +process.env.PRE; k++) { await api.tick(1); await api.ev(() => { window.__s.irus.length = 0; window.__s.prepRemaining = 999; }); }
  }
  if (+(process.env.SLOW || 1) !== 1) await api.ev(k => { window.__step = 1000 / 60 / k; }, +process.env.SLOW);
  const pageDir = resolve(root, out);
  await mkdir(pageDir, { recursive: true });
  const log = [];
  for (let f = 0; f < +framesArg; f++) {
    await api.tick(+everyArg);
    const st = await api.ev(() => {
      const s = window.__s; s.irus.length = 0; s.prepRemaining = 999;
      const b = s.plants.find(p => p.type === "banbukeyo");
      return { t: +s.time.toFixed(3), anim: b ? +(b.animTimer || 0).toFixed(3) : null, shot: b && b.lastShotAt !== undefined ? +b.lastShotAt.toFixed(3) : null,
        pr: s.projectiles.filter(p => p.kind === "banbukeyo").map(p => [+p.wx.toFixed(2), +p.wy.toFixed(2)]), hp: s.spirits.map(e => +e.hp.toFixed(1)) };
    });
    log.push(st);
    const buf = await api.page.screenshot(FMT === "png" ? { type: "png" } : { type: "jpeg", quality: 94 });
    await writeFile(join(pageDir, "f" + String(f).padStart(4, "0") + "." + FMT), buf);
  }
  await writeFile(join(pageDir, "log.json"), JSON.stringify(log));
  console.log("frames", framesArg, "errors", await api.ev(() => window.__errs), api.logs.slice(0, 5));
} finally { await api.close(); }
