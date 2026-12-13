// Optional Playwright smoke test. Run from the repository root. No production hooks.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.ATOLL_CHROME || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("requestfailed", r => errors.push(r.url()));
    await page.goto(pathToFileURL("tools/rig-gallery.html") + "?lab");
    await page.waitForSelector("#actor");
    const ids = await page.evaluate(() => {
      const actor = document.getElementById("actor");
      const roster = Array.from(actor.options, o => o.value);
      for (const id of roster) {
        actor.value = id;
        actor.onchange();
        for (const b of document.querySelectorAll("#beats button")) b.click();
        document.getElementById("quiet").click();
        document.getElementById("quiet").click();
      }
      return roster.sort();
    });
    assert.deepEqual(errors, []);
    console.log("Previewed", ids.length, "characters");
    // Advance the actual game loop deterministically, without sleeping or skipping collisions.
    await page.addInitScript(() => {
      let queue = [], clock = 1000, seed = 12341;
      Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      window.requestAnimationFrame = fn => queue.push(fn);
      window.stepGame = () => {
        clock += 1000 / 30;
        const frame = queue;
        queue = [];
        frame.forEach(fn => fn(clock));
      };
    });
    await page.goto(pathToFileURL("index.html") + "?tuner");
    const registered = await page.evaluate(() => {
      const AG = window.AtollGarden, M = AG.Motion;
      const check = (ok, label) => { if (!ok) throw Error(label); };
      const tuner = window.__agTuner, s = tuner.state;
      stepGame();
      const plants = [["kaashi", 3, 4], ["mirus", 2, 2]];
      const spirits = [["kuda_fureytha", 2, 4], ["vigani", 2, 5.5], ["bodu_fureytha", 2, 7],
        ["kuda_fureytha", 3, 4.93], ["kuda_fureytha", 1, 7]];
      tuner.stage(plants, spirits);
      for (let i = 0; i < 120 && s.phase === "intro"; ++i) stepGame();
      const wall = s.plants.find(p => p.type === "kaashi");
      const attacker = s.spirits.find(e => e.row === 3);
      const heavy = s.spirits.find(e => e.type === "bodu_fureytha");
      const near = s.spirits.find(e => e.row === 1);
      const stats = s.stats.defeated;
      check(M.profile("future").weight === 1, "missing default profile");
      check(AG.defaultSpiritDriver.pose({ type: "future", walkDist: 0, attackAnim: M.release }, 2, false).body.x < 0,
        "a new rig needs a working default attack");
      let struck = false, prepared = false;
      for (let i = 0; i < 40; i++) {
        const hp = wall.hp;
        stepGame();
        const contact = M.contact(attacker, M.profile(attacker.type));
        if (contact < 0) prepared = true;
        if (wall.hp < hp) {
          struck = true;
          check(contact === 1 && wall.hitFlash > 0, "contact must match damage");
        }
        if (s.fires.length) break;
      }
      check(struck && prepared, "missing anticipation or strike");
      check(s.fires.length === 1 && s.spiritGhosts.length === 2, "blast outcome");
      check(s.spiritGhosts.every(g => g.ash && Number.isFinite(g.walkDist)), "lost defeat state");
      check(near.hp === near.maxHp && !near.burnTimer, "adjacent lane changed");
      check(heavy.hp > 0 && heavy.burnTimer > 0, "survivor should burn");
      const age = s.fires[0].age, dying = s.spiritGhosts[0].dying, now = s.time;
      s.paused = true;
      stepGame();
      check(s.time === now && s.fires[0].age === age && s.spiritGhosts[0].dying === dying, "pause advanced visual timers");
      s.paused = false;
      for (let i = 0; i < 9; ++i) stepGame();
      check(heavy.hitFlash <= 0 && heavy.burnTimer > 0, "burn restarted recoil");
      heavy.hp = 0.1;
      stepGame();
      check(s.spiritGhosts.some(g => g.type === heavy.type && g.ash), "burn finish lost ash effect");
      for (let i = 0; i < 62; ++i) stepGame();
      check(!s.fires.length && !s.spiritGhosts.length, "effects leaked");
      check(s.stats.defeated === stats + 3, "defeats counted incorrectly");
      tuner.stage([["mirus", 0, 2]], [["kuda_fureytha", 0, 5]]);
      for (let i = 0; i < 160 && !s.fires.length; ++i) stepGame();
      check(s.fires.length, "second blast missing");
      // Let a real wave transition carry only the visual aftermath.
      s.phase = "wave";
      s.spawnCursor = s.currentWave.spawns.length;
      stepGame();
      check(s.stats.wavesCleared === 1 && s.fires.length && s.spiritGhosts[0]?.ash, "last kill cut short");
      for (let i = 0; i < 62; ++i) stepGame();
      check(!s.fires.length && !s.spiritGhosts.length, "effects stuck through next intro");
      tuner.stage([["mirus", 0, 2]], [["kuda_fureytha", 0, 5]]);
      for (let i = 0; i < 160 && !s.fires.length; ++i) stepGame();
      check(s.fires.length, "restart fixture missing");
      tuner.stage([], []);
      check(!s.fires.length && !s.spiritGhosts.length, "restart left stale effects");
      return [...Object.keys(AG.PLANT_DEFS), ...Object.keys(AG.SPIRIT_DEFS)].sort();
    });
    assert.deepEqual(ids, registered);
    assert.deepEqual(errors, []);
    console.log("PASS contact, lane isolation, survivor, burn finish, pause, last kill, cleanup, restart and gallery parity");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
