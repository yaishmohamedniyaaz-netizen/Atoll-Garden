// Banbukeyo mechanics: aims only down its own lane; the burst splashes the 3x3 around the hit.
// node opus-test/fable/bb-mech.mjs [repoDir]
import { boot } from "./lib.mjs";
import { resolve } from "node:path";
const dir = process.argv[2];
async function run(spirits, seconds, stopAfterFirst) {
  const api = await boot({ w: 844, h: 390, dir: dir ? resolve(dir) : undefined });
  try {
    await api.ev((sp) => {
      const T = window.__agTuner;
      T.stage([["banbukeyo", 2, 1]], sp);
      const s = T.state; s.prepRemaining = 999; window.__s = s;
      s.spirits.forEach(e => { e.speed = 0; e.attackTimer = 99; e.hasVaulted = true; e.summonsLeft = 0; });
    }, spirits);
    let shots = 0, had = false;
    for (let i = 0; i < seconds * 30; i++) {
      await api.tick(1);
      const n = await api.ev(() => { const s = window.__s; s.irus.length = 0; s.prepRemaining = 999; return s.projectiles.filter(p => p.kind === "banbukeyo").length; });
      if (n > 0 && !had) shots++;
      if (had && n === 0 && stopAfterFirst) { await api.tick(1); break; }
      had = n > 0;
    }
    const hp = await api.ev(() => window.__s.spirits.map(e => [e.row, +e.wx.toFixed(2), +e.hp.toFixed(0), e.maxHp, +(e.armor || 0).toFixed(0)]));
    return { shots, hp, errors: await api.ev(() => window.__errs) };
  } finally { await api.close(); }
}
const a = await run([["kuda_fureytha", 1, 5.0], ["kuda_fureytha", 3, 5.0]], 6);
console.log("A: spirits only in the lanes next to her ->", JSON.stringify(a));
const b = await run([["kuda_fureytha", 2, 5.0], ["kuda_fureytha", 1, 5.0], ["kuda_fureytha", 3, 6.4], ["kuda_fureytha", 0, 5.0],
  ["kuda_fureytha", 4, 5.0], ["kuda_fureytha", 2, 6.7], ["kuda_fureytha", 1, 3.4]], 8, true);
console.log("B: one shot at the row-2 spirit ->", JSON.stringify(b));
