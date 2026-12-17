// Atoll Garden - headless wave simulation.
//   node opus-test/check-waves.mjs [--shots] [--six | --seven]
// Plays the real game in headless Chrome with the requestAnimationFrame loop replaced by a manual
// 50 ms ticker (so a wave takes a second or two of wall time) and a seeded Math.random. A scripted
// player plants through real touch taps, collects Iru, and reacts to Foolhu Dhigu Handi (Mirus) and
// Safaru Kaiydha (Dhunburi). Asserts: waves 1-5 are survived, waves 1-2 cost no Gaadiyaa cart,
// an empty board loses, the wave data has the arc (one new spirit per wave, flag moment, Bodu last),
// every new spirit has a counter plant, and Endless escalates. --shots also writes
// opus-test/overnight/wave3.png and wave5.png from natural mid-wave moments (844x390).
import { launch, sleep, CELL_JS, root } from "./cdp.mjs";
import { createRequire } from "node:module";
import { join } from "node:path";
// --six exercises the new roster with a narrower bank and real packet swaps.
const six = process.argv.includes("--six");
const seven = process.argv.includes("--seven");
const bankRun = six || seven;
if (six && seven) throw Error("Choose one bank size per run");
if (bankRun) process.env.STUDY = "both";
// The seven-packet test must actually exercise the default with no slots override.
process.env.SLOTS = six ? "6" : seven ? "" : process.env.SLOTS || "99";

const wantShots = process.argv.includes("--shots");
const failures = [];
const notes = [];
const ok = (cond, msg) => { console.log((cond ? "PASS " : "FAIL ") + msg); if (!cond) failures.push(msg); };

// ---------- 1. static wave-data checks (plain node, no browser) ----------
globalThis.window = globalThis;
createRequire(import.meta.url)(join(root, "src/data.js"));
const AG = globalThis.AtollGarden;
const WAVES = AG.WAVES;
const counters = {
  kuda_fureytha: ["ruh"], santhi_mariyambu: ["ruh", "banbukeyo"],
  foolhu_dhigu_handi: ["mirus"], safaru_kaiydha: ["dhunburi"]
};
const seen = new Set();
const introduced = [];
WAVES.forEach(w => {
  const fresh = [...new Set(w.spawns.map(s => s.type))].filter(t => !seen.has(t));
  fresh.forEach(t => seen.add(t));
  introduced.push(fresh);
  /* Dec 11 roster: only four spirits, so wave 3 brings no new one (Santhi returns in the crowd) */
  ok(fresh.length <= 1 && (fresh.length === 1 || w.number === 3), `wave ${w.number} introduces ${fresh.join(" + ") || "nothing new"}`);
  ok(w.spawns.filter(s => s.flag).length === 1, `wave ${w.number} has exactly one huge-wave flag`);
  ok(!!w.intro, `wave ${w.number} has an intro banner line`);
  const flag = w.spawns.findIndex(s => s.flag);
  const burst = w.spawns.filter((s, i) => i > flag && s.t - w.spawns[flag].t <= 10).length;
  ok(w.spawns[flag].t >= w.spawns.at(-1).t * 0.65 && burst >= 4, `wave ${w.number} flag at ${w.spawns[flag].t}s of ${w.spawns.at(-1).t}s, ${burst} spirits in the burst behind it`);
  fresh.forEach(t => ok(counters[t].every(p => AG.PLANT_DEFS[p]) && AG.PLANT_ORDER.includes(counters[t][0]),
    `${t} counter plant (${counters[t].join("/")}) is on the shelf`));
  const times = w.spawns.map(s => s.t);
  ok(times.every((t, i) => i === 0 || t >= times[i - 1]), `wave ${w.number} spawn times are sorted`);
});
const bossEnd = (i, type) => WAVES[i].spawns.at(-1).type === type && WAVES[i].spawns.at(-1).boss;
ok(bossEnd(1, "santhi_mariyambu"), "wave 2 ends with Santhi Mariyambu as mini boss");
ok(bossEnd(3, "foolhu_dhigu_handi"), "wave 4 ends with Foolhu Dhigu Handi as boss");
ok(bossEnd(4, "safaru_kaiydha"), "wave 5 ends with Safaru Kaiydha as final boss");
ok(WAVES.slice(0, 4).every(w => !w.spawns.some(s => s.type === "safaru_kaiydha")), "Safaru Kaiydha appears only in the final wave");
const gone = ["kashi_handi", "vigani", "bodu_fureytha"];
ok(WAVES.every(w => !w.spawns.some(s => gone.includes(s.type))) && !gone.some(t => AG.SPIRIT_ORDER.includes(t)), "Kashi-Handi, Vigani and Bodu Fureytha are out of the waves and the almanac");
ok(WAVES[0].spawns.every(s => s.type === "kuda_fureytha"), "wave 1 sends only Kuda Fureytha");
for (let i = 1; i < 5; i++) ok(WAVES[i].spawns.length > WAVES[i - 1].spawns.length, `wave ${i + 1} is denser than wave ${i}`);
const endless = [6, 7, 8, 10, 14].map(n => AG.buildEndlessWave(n));
const bodu = w => w.spawns.filter(s => s.boss).length;
const span = w => w.spawns.at(-1).t - w.spawns[0].t;
ok(endless.every((w, i) => i === 0 || w.spawns.length >= endless[i - 1].spawns.length), "endless waves never get smaller");
ok(bodu(endless[4]) > bodu(endless[0]) && bodu(endless[0]) >= 1, `endless boss count grows (${endless.map(bodu).join(",")})`);
ok(span(endless[3]) / endless[3].spawns.length < span(endless[0]) / endless[0].spawns.length, "endless spawn gap shrinks");
ok(new Set(endless[1].spawns.map(s => s.type)).size >= 3, "endless waves mix the roster");
ok(endless.every(w => !w.spawns.some(s => gone.includes(s.type))), "endless waves send no removed spirit");
ok(endless[0].number === 6 && /Endless/.test(endless[0].stage), "endless wave counter continues from 6");

// ---------- 2. browser simulation ----------
const INIT = `(function(){
  let a=0x9e3779b9; Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  window.__raf=null; window.__ts=1000;
  window.requestAnimationFrame=function(cb){window.__raf=cb;return 1};
  window.__tick=function(n){for(let i=0;i<n;i++){const cb=window.__raf;if(!cb)return;window.__raf=null;window.__ts+=50;cb(window.__ts);}};
})();`;

// Scripted layout: [type,row,col,minWave]. Earlier entries have priority.
const LAYOUT = [
  ["mirihi", 2, 0, 1], ["ruh", 2, 2, 1], ["mirihi", 1, 0, 1], ["ruh", 1, 2, 1], ["ruh", 3, 2, 1], ["mirihi", 3, 0, 1],
  ["ruh", 0, 2, 1], ["ruh", 4, 2, 1], ["mirihi", 0, 0, 1], ["mirihi", 4, 0, 1],
  ["bilamagu", 2, 3, 2], ["bilamagu", 1, 3, 2], ["bilamagu", 3, 3, 2],
  ["kashikeyo", 2, 5, 3], ["kashikeyo", 1, 5, 3], ["kashikeyo", 3, 5, 3], ["kashikeyo", 0, 5, 3], ["kashikeyo", 4, 5, 3],
  ["banbukeyo", 2, 1, 4], ["banbukeyo", 1, 1, 4], ["banbukeyo", 3, 1, 4],
  ["bilamagu", 0, 3, 4], ["bilamagu", 4, 3, 4]
];
// A starter player: the wave-1 toolkit only (four Mirihi, five Ruh), never learns the new counters.
const LITE = LAYOUT.filter(e => e[3] === 1);
// Ruh spam: the same four Mirihi, then every spare Iru into more Dhivehi Ruh (cols 2, 3, 4, 1), no counters, no reactions.
const RUHSPAM = [["mirihi", 2, 0, 1], ["mirihi", 1, 0, 1], ["mirihi", 3, 0, 1], ["mirihi", 0, 0, 1], ["mirihi", 4, 0, 1]];
for (const col of [2, 3, 4, 1]) for (const row of [2, 1, 3, 0, 4]) RUHSPAM.push(["ruh", row, col, 1]);
const COST = Object.fromEntries(Object.entries(AG.PLANT_DEFS).map(([k, d]) => [k, d.cost]));

async function runGame({ bot, profile = "full", maxSim = 900, shots = false, endlessWaves = 0 }) {
  const layout = { starter: LITE, ruhspam: RUHSPAM }[profile] || LAYOUT;
  const reactive = profile === "full";
  const c = await launch(six ? 9393 : seven ? 9394 : 9391);
  const result = { phase: null, waves: [], carts: 0, log: [] };
  try {
    await c.send("Page.addScriptToEvaluateOnNewDocument", { source: INIT });
    await c.open(844, 390);
    await c.evaluate(`(function(){const W=AtollGarden.World3D,orig=W.render;window.__draw=false;W.render=function(ctx,s,sp){window.__s=s;if(window.__draw)return orig.apply(this,arguments)};})()`);
    await c.evaluate("window.__tick(2)");
    const S = expr => c.evaluate(`(function(){const s=window.__s;return ${expr}})()`);
    const tick = n => c.evaluate(`window.__tick(${n})`);
    const press = key => c.evaluate(`document.dispatchEvent(new KeyboardEvent('keydown',{key:${JSON.stringify(key)},bubbles:true}))`);
    const snap = () => S(`({phase:s.phase,bank:s.loadout,bn:!!s.banner,wi:s.waveIndex,wn:s.currentWave.number,iru:s.iru,t:s.waveElapsed,cursor:s.spawnCursor,
      carts:s.gaadiyaas.filter(g=>!g.active).length,planted:s.stats.planted,alive:s.plants.length,defeated:s.stats.defeated,
      sp:s.spirits.map(e=>({type:e.type,row:e.row,wx:e.wx})),
      grid:s.grid.map(r=>r.map(p=>p?p.type:null)),cd:s.cardCooldowns,
      planthp:s.plants.reduce((a,p)=>a+p.hp,0)})`);
    async function plant(type, row, col) {
      await c.tapEl(`[data-tool="${type}"]`);
      const p = await c.evaluate(`(function(){${CELL_JS};return cellClient(${row},${col})})()`);
      await c.tap(p.x, p.y);
    }
    async function botStep(st) {
      if (!bot || (bankRun && st.phase !== "prep" && st.phase !== "wave")) return;
      await press("c");
      const wave = st.wn;
      const lane = (type) => st.sp.filter(e => e.type === type && e.wx < 8.3);
      // reactive picks first
      if (reactive && wave >= 3 && st.iru >= COST.mirus && !(st.cd.mirus > 0.05)) {
        for (const e of lane("foolhu_dhigu_handi")) {
          const col = [6, 5, 4, 3, 2, 1].find(cc => !st.grid[e.row][cc]);
          if (col !== undefined && e.wx < 6.8) { await plant("mirus", e.row, col); return; }
        }
      }
      if (reactive && wave >= 4 && st.iru >= COST.dhunburi && !(st.cd.dhunburi > 0.05)) {
        for (const e of lane("safaru_kaiydha")) {
          const want = Math.max(1, Math.min(6, Math.floor(e.wx) - 1));
          const col = [want, want + 1, want - 1].find(cc => cc >= 0 && cc <= 7 && !st.grid[e.row][cc]);
          if (col !== undefined && e.wx < 6.2) { await plant("dhunburi", e.row, col); return; }
        }
      }
      if (reactive && wave >= 5 && st.iru >= COST.banbukeyo && !(st.cd.banbukeyo > 0.05)) {
        const boss = st.sp.find(e => e.type === "safaru_kaiydha");
        if (boss) {
          const spot = [[2, 1], [0, 1], [4, 1], [2, 2]].find(([r, cc]) => !st.grid[r][cc]);
          if (spot) { await plant("banbukeyo", spot[0], spot[1]); return; }
        }
      }
      for (const [type, row, col, minWave] of layout) {
        if (bankRun && !st.bank.includes(type)) continue;
        if (wave < minWave || st.grid[row][col]) continue;
        if (st.iru < COST[type] || st.cd[type] > 0.05) continue;
        await plant(type, row, col);
        return;
      }
    }

    const swaps = new Map([[2, ["kattala","bilamagu"]], [3, ["kaashi","banbukeyo"]], [5, ["mirihi","dhunburi"]]]);
    if (seven) {
      const bank = await S("s.loadout");
      if (bank.length !== 7 || !bank.includes("banbukeyo")) throw Error("Unexpected default " + bank);
      swaps.delete(3);
      console.log("PASS default bank", bank.join(", "));
    }
    let lostBase = 0;
    const lostNow = st => { const l = st.planted - st.alive - lostBase; lostBase += l; return l; };
    let simT = 0, lastWave = 1, waveStartCarts = 0, waveStartTime = 0, bossShot = false;
    const taken = { 3: false, 5: false };
    let guard = 0;
    while (simT < maxSim && guard++ < 6000) {
      await tick(6); simT += 0.3;
      const st = await snap();
      if (st.phase === "lose") break;
      if (st.wn !== lastWave) {
        result.waves.push({ wave: lastWave, carts: st.carts - waveStartCarts, lost: lostNow(st), planted: st.planted, killed: st.defeated, secs: Number((simT - waveStartTime).toFixed(0)), iru: st.iru });
        lastWave = st.wn; waveStartCarts = st.carts; waveStartTime = simT;
      }
      if (st.phase === "win") break;
      if (shots && st.phase === "wave") {
        const onBoard = st.sp.filter(e => e.wx > 0.5 && e.wx < 8.4);
        // Capture actual rushes. Wave three has only two species in this roster.
        const w3 = st.wn === 3 && !taken[3] && !st.bn && st.t > 38 && onBoard.length >= 2;
        const w5 = st.wn === 5 && !taken[5] && !st.bn && st.t > 48 && onBoard.length >= 3;
        if (w3 || w5) {
          const n = w3 ? 3 : 5;
          await c.evaluate("window.__draw=true"); await tick(1);
          await c.evaluate(`document.activeElement&&document.activeElement.blur()`);
          await c.shot(`opus-test/overnight/wave${n}.png`);
          await c.evaluate("window.__draw=false");
          taken[n] = true;
          notes.push(`wave${n}.png at t=${st.t.toFixed(1)}s: ` + onBoard.map(e => `${e.type}@${e.wx.toFixed(1)}`).join(" "));
        }
      }
      if (bankRun && reactive && st.phase === "prep" && swaps.has(st.wn)) {
        await sleep(450);
        const [out, into] = swaps.get(st.wn);
        swaps.delete(st.wn);
        await c.tapEl("#btn-change-seeds");
        await sleep(500);
        await c.tapEl('[data-pick="' + out + '"]');
        await c.tapEl('[data-pick="' + into + '"]');
        await sleep(300);
        await c.tapEl("#btn-chooser-go");
        const valid = await S('s.phase==="prep" && s.loadout.length===' + (seven ? 7 : 6) + ' && s.loadout.includes("' + into + '") && !s.loadout.includes("' + out + '")');
        if (!valid) throw new Error("Seed change failed on wave " + st.wn + ": " + await S("s.loadout"));
        console.log("PASS wave " + st.wn + " swapped " + out + " for " + into);
        continue;
      }
      await botStep(st);
    }
    const fin = await snap();
    result.phase = fin.phase; result.carts = fin.carts; result.simT = simT; result.final = fin;
    if (fin.phase === "win") result.waves.push({ wave: fin.wn, carts: fin.carts - waveStartCarts, lost: lostNow(fin), planted: fin.planted, killed: fin.defeated, secs: Number((simT - waveStartTime).toFixed(0)), iru: fin.iru });

    if (endlessWaves && fin.phase === "win") {
      await c.tapEl("#btn-win-endless");
      await tick(2);
      const hud = await c.evaluate(`document.getElementById('hud-wave-num').textContent`);
      const e = await snap();
      result.endless = { hud, wn: e.wn, phase: e.phase };
      // let the bot hold the line for the next endless wave(s)
      let t2 = 0, endWaves = 0, last = e.wn;
      while (t2 < 260 && endWaves < endlessWaves) {
        await tick(6); t2 += 0.3;
        const st = await snap();
        if (st.phase === "lose") break;
        if (st.wn !== last) { endWaves++; last = st.wn; }
        await botStep(st);
      }
      const e2 = await snap();
      result.endless.after = { wn: e2.wn, phase: e2.phase, secs: Number(t2.toFixed(0)) };
    }
    result.errors = await c.evaluate("window.__opusErrors");
  } finally { await c.close(); }
  return result;
}

console.log("-- scripted player, waves 1-5 --");
const win = await runGame({ bot: true, shots: wantShots, endlessWaves: 1 });
console.log(JSON.stringify({ phase: win.phase, simT: win.simT, waves: win.waves, endless: win.endless }));
ok(win.phase === "win", `scripted player survives waves 1-5 (phase ${win.phase})`);
ok(win.waves.length >= 5, `five waves cleared (${win.waves.length})`);
ok(win.waves.slice(0, 2).every(w => w.carts === 0), "waves 1-2 are won without losing a Gaadiyaa cart");
ok(win.carts >= 1 && win.carts <= 3, `full counter layout wins but pays for it: 1-3 of 5 Gaadiyaa carts used (${win.carts})`);
ok(!(win.errors && win.errors.length), "no page errors during the run");
if (win.endless) {
  ok(/Wave 6/.test(win.endless.hud) && /∞/.test(win.endless.hud), `endless HUD counter reads "${win.endless.hud}"`);
  ok(win.endless.after.wn >= 7 && win.endless.after.phase !== "lose", `endless escalates to wave ${win.endless.after.wn} (${win.endless.after.phase})`);
}
if (wantShots) ok(notes.length === 2, "captured both mid-wave screenshots");
notes.forEach(n => console.log("note", n));

if (!bankRun) {
  console.log("-- starter player: Mirihi + Ruh only, never adapts --");
  const lite = await runGame({ bot: true, profile: "starter", maxSim: 900 });
  console.log(JSON.stringify({ phase: lite.phase, simT: lite.simT, waves: lite.waves, reachedWave: lite.final && lite.final.wn }));
  ok(lite.waves.length >= 2 && lite.waves[0].carts === 0, "a plain Mirihi + Ruh layout clears wave 1 cart-free and survives wave 2");
  ok(lite.phase === "lose" && lite.final.wn === 3, `the same layout dies in wave 3 when the new spirits arrive (${lite.phase} in wave ${lite.final && lite.final.wn})`);

  console.log("-- Ruh spam: Mirihi + as many Ruh as Iru allows, no counters --");
  const spam = await runGame({ bot: true, profile: "ruhspam", maxSim: 900 });
  console.log(JSON.stringify({ phase: spam.phase, simT: spam.simT, waves: spam.waves, reachedWave: spam.final && spam.final.wn }));
  ok(spam.phase === "lose" && spam.final.wn >= 4 && spam.final.wn <= 5, `Ruh spam (20 Ruh, no counters) loses in wave 4-5 (${spam.phase} in wave ${spam.final && spam.final.wn})`);

  console.log("-- empty board --");
  const lose = await runGame({ bot: false, maxSim: 400 });
  console.log(JSON.stringify({ phase: lose.phase, simT: lose.simT, carts: lose.carts }));
  ok(lose.phase === "lose", `an empty board loses (phase ${lose.phase} after ${lose.simT && lose.simT.toFixed(0)}s)`);

}
console.log(failures.length ? `\nFAILED ${failures.length}:\n - ` + failures.join("\n - ") : "\nALL PASS");
process.exit(failures.length ? 1 : 0);
