// Spirits walking on the board, for the walk tests (Kuda Fureytha unless an id is given).
// node opus-test/fable/kuda-board.mjs [outDir] [repoDir] [frames] [spiritId] [spots]
// spots: JSON [[row, wx], ...] for the spirits (default three Kudas in rows 1-3).
// plants: JSON [[plantId, row, col], ...] to plant instead of the default yard (6th argument).
// summon: seconds until the first spirit may summon once (7th argument; by default nobody summons).
// NOSUNS=1 in the environment takes Iru suns away as they appear, so they do not cover the spirits.
// Each tick saves the phone page (844x390) and the game canvas. Only Mirihi and Kashikeyo are planted,
// so nothing shoots the Kudas and they walk the whole time. repoDir runs the same scene on another
// checkout (the live build), for a before/after pair.
import { boot, sheet, gif } from "./lib.mjs";
import { resolve, join } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
const [out = ".fable/kuda-board", dir, frames = "90", id = "kuda_fureytha", spotsArg, plantsArg, summonArg] = process.argv.slice(2);
const spots = spotsArg ? JSON.parse(spotsArg) : [[1, 7.0], [2, 6.5], [3, 7.5]];
const api = await boot({ w: 844, h: 390, touch: true, dir: dir ? resolve(dir) : undefined });
const root = resolve(new URL("../..", import.meta.url).pathname);
try {
  await api.ev(([id, spots, plants]) => {
    const T = window.__agTuner;
    T.stage(plants || [["mirihi", 0, 0], ["mirihi", 1, 0], ["mirihi", 2, 0], ["mirihi", 3, 0], ["mirihi", 4, 0],
      ["kashikeyo", 1, 2], ["kashikeyo", 2, 2], ["kashikeyo", 3, 2]],
      spots.map(([row, wx]) => [id, row, wx]));
    const s = T.state; s.prepRemaining = 0.01;
    s.spirits.forEach((e, i) => { e.animSeed = [0.1, 0.55, 0.85][i] || 0; e.summonsLeft = 0; });   /* a walk test: no Safaru summons */
    window.__s = s;
  }, [id, spots, plantsArg ? JSON.parse(plantsArg) : null]);
  await api.tick(64);   /* the wave starts about 2 s after staging */
  /* The "Fureytha are coming!" banner covers the right lanes for 2.4 s. Let it end, then put the
     Kudas back where they started and give their legs a moment to settle into the walk. */
  for (let i = 0; i < 150 && await api.ev(() => window.__s.calloutTimer > 0); i++) await api.tick(1);
  await api.ev(spots => window.__s.spirits.forEach((e, i) => { e.wx = spots[i] ? spots[i][1] : e.wx; e.gaitLastWx = undefined; }), spots);
  if (summonArg) await api.ev(wait => { const e = window.__s.spirits[0]; e.summonsLeft = 1; e.summonCooldown = wait; }, +summonArg);
  await api.tick(12);
  const pageDir = resolve(root, out, "page"), canvasDir = resolve(root, out, "canvas");
  await mkdir(pageDir, { recursive: true }); await mkdir(canvasDir, { recursive: true });
  const pages = [], canvases = [], track = [];
  for (let i = 0; i < +frames; i++) {
    if (process.env.NOSUNS === "1") await api.ev(() => { window.__s.irus.length = 0; });
    await api.tick(1);
    const p = join(pageDir, "f" + String(i).padStart(4, "0") + ".png");
    const c = join(canvasDir, "f" + String(i).padStart(4, "0") + ".png");
    await writeFile(p, await api.pagePng()); await writeFile(c, await api.canvasPng());
    pages.push(p); canvases.push(c);
    track.push(await api.ev(() => {
      const e = window.__s.spirits[1] || window.__s.spirits[0], P = AtollGarden.World3D.project(e.wx, 0, e.wz);
      return [+P.x.toFixed(1), +P.y.toFixed(1), +e.wx.toFixed(3), e.hitFlash > 0 ? 1 : 0];
    }));
  }
  await writeFile(resolve(root, out, "track.json"), JSON.stringify(track));
  await api.save(out + "/still.png", await api.pagePng());
  gif(pages.filter((_, i) => i % 2 === 0), out + "/board.gif", { fps: 15 });
  sheet(pages, out + "/sheet.png", { cols: 4, pick: 8, scale: 0.6 });
  console.log("errors", await api.ev(() => window.__errs), api.logs.slice(0, 5));
  console.log("spirits", JSON.stringify(await api.ev(() => window.__s.spirits.map(e => [e.type, e.row, +e.wx.toFixed(2), +(e.walkDist || 0).toFixed(3), +e.speed.toFixed(3)]))));
  console.log("track first/last", JSON.stringify(track[0]), JSON.stringify(track[track.length - 1]));
} finally { await api.close(); }
