// Kaashi on the board: spirits chew on it; one Kaashi is worn down fast so every damage stage shows.
// node opus-test/fable/kaashi-board.mjs <outDir> [frames] [every]
// env DSF (default 2), FMT (jpg or png), DRAIN = seconds for the fast Kaashi to go from full to gone (default 7),
// CHROME = chrome binary when Playwright has no browser of its own.
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || "playwright");
if (process.env.CHROME) { const l = pw.chromium.launch.bind(pw.chromium); pw.chromium.launch = o => l({ ...o, executablePath: process.env.CHROME }); }
const { boot } = await import("./lib.mjs");
import { resolve, join } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
const [out = ".fable/kaashi/board", framesArg = "240", everyArg = "2"] = process.argv.slice(2);
const PLANTS = [["mirihi", 0, 0], ["mirihi", 1, 0], ["mirihi", 3, 0], ["ruh", 1, 1], ["kashikeyo", 3, 2], ["banbukeyo", 4, 1],
  ["kaashi", 0, 4], ["kaashi", 2, 4], ["kaashi", 4, 4], ["kaashi", 1, 4]];
const SPIRITS = [["kuda_fureytha", 0, 5.05], ["kuda_fureytha", 2, 5.05], ["kuda_fureytha", 4, 5.05], ["kuda_fureytha", 1, 6.6], ["kuda_fureytha", 3, 7.4]];
const FMT = process.env.FMT || "jpg", DRAIN = +(process.env.DRAIN || 7);
const root = resolve(new URL("../..", import.meta.url).pathname);
const api = await boot({ w: 844, h: 390, touch: true, dsf: +(process.env.DSF || 2), query: "tuner&slots=8" });
try {
  await api.ev(([plants, spirits]) => {
    window.__step = 1000 / 60;
    const T = window.__agTuner;
    T.stage(plants, spirits);
    const s = T.state; s.prepRemaining = 999; window.__s = s;
    s.spirits.forEach((e, i) => { e.animSeed = (i * 0.37) % 1; e.hasVaulted = true; e.summonsLeft = 0; e.hp = e.maxHp = 99999; });
    s.plants.forEach(p => { if (p.type !== "kaashi" && p.type !== "mirihi") p.cooldown = 99; });
    /* row 0: 100% held, row 4: 60% held, row 2: worn down fast */
    const k = r => s.plants.find(p => p.type === "kaashi" && p.row === r);
    k(4).hp = k(4).maxHp * 0.6; k(4).hpFracSeen = 0.6;
  }, [PLANTS, SPIRITS]);
  await api.page.addStyleTag({ content: "#stage-callout{display:none !important}" });
  const pageDir = resolve(root, out);
  await mkdir(pageDir, { recursive: true });
  const log = [];
  for (let f = 0; f < +framesArg; f++) {
    await api.tick(+everyArg);
    const st = await api.ev(drain => {
      const s = window.__s; s.irus.length = 0; s.prepRemaining = 999;
      const k = r => s.plants.find(p => p.type === "kaashi" && p.row === r);
      if (k(0)) k(0).hp = k(0).maxHp;
      if (k(4)) k(4).hp = Math.max(k(4).hp, k(4).maxHp * 0.6);
      const fast = k(2);
      if (fast) fast.hp = Math.min(fast.hp, fast.maxHp * Math.max(0, 1 - s.time / drain));
      s.spirits.forEach(e => { e.hp = 99999; });
      return { t: +s.time.toFixed(3), hp: s.plants.filter(p => p.type === "kaashi").map(p => [p.row, +(p.hp / p.maxHp).toFixed(3)]) };
    }, DRAIN);
    log.push(st);
    const buf = await api.page.screenshot(FMT === "png" ? { type: "png" } : { type: "jpeg", quality: 94 });
    await writeFile(join(pageDir, "f" + String(f).padStart(4, "0") + "." + FMT), buf);
  }
  await writeFile(join(pageDir, "log.json"), JSON.stringify(log));
  console.log("frames", framesArg, "errors", await api.ev(() => window.__errs), api.logs.slice(0, 5));
} finally { await api.close(); }
