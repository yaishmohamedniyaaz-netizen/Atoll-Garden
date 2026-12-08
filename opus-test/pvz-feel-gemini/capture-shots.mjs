// Multi-device iPhone (UA + DPR 3 + real safe-area insets) verification and screenshot capture
// for brief 05 (PvZ feel pass). Run: node opus-test/pvz-feel-gemini/capture-shots.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { launch, sleep, CELL_JS, root } from "../cdp.mjs";

const OUT_DIR = "opus-test/pvz-feel-gemini";
const LIVE_TAG = "live-2026-12-08";
const IPHONE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1";

const ROSTER_CELLS = [
  ["mirihi", 0, 1],
  ["mirihi", 2, 1],
  ["ruh", 2, 3],
  ["kashikeyo", 2, 5],
  ["bilamagu", 3, 4],
  ["banbukeyo", 4, 1]
];

const SPIRITS_STAGE = [
  ["kuda_fureytha", 0, 5.8],
  ["santhi_mariyambu", 1, 6.9],
  ["kashi_handi", 2, 6.7],
  ["vigani", 3, 7.2],
  ["foolhu_dhigu_handi", 4, 6.6],
  ["safaru_kaiydha", 0, 7.6]
];

function serveTag(tag) {
  const types = {
    html: "text/html", js: "text/javascript", css: "text/css",
    jpg: "image/jpeg", webp: "image/webp", png: "image/png",
    svg: "image/svg+xml", ttf: "font/ttf", woff2: "font/woff2"
  };
  const cache = new Map();
  const server = createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://localhost").pathname.slice(1)) || "index.html";
    try {
      if (!cache.has(p)) {
        cache.set(p, execFileSync("git", ["show", `${tag}:${p}`], {
          cwd: root, maxBuffer: 20 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"]
        }));
      }
      res.writeHead(200, { "Content-Type": types[p.split(".").pop()] || "application/octet-stream" });
      res.end(cache.get(p));
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve({
      url: `http://127.0.0.1:${server.address().port}/index.html`,
      close: () => server.close()
    }));
  });
}

async function configureDevice(c, { width, height, dpr, mobile, ua, insets }) {
  if (ua) {
    await c.send("Emulation.setUserAgentOverride", { userAgent: ua, platform: "iPhone" });
  } else {
    await c.send("Emulation.setUserAgentOverride", { userAgent: "", platform: "" });
  }
  await c.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: dpr,
    mobile,
    screenOrientation: {
      type: width > height ? "landscapePrimary" : "portraitPrimary",
      angle: width > height ? 90 : 0
    }
  });
  await c.send("Emulation.setTouchEmulationEnabled", { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
  let safeAreaNative = false;
  if (insets) {
    try {
      await c.send("Emulation.setSafeAreaInsetsOverride", {
        insets: {
          top: insets.top || 0,
          bottom: insets.bottom || 0,
          left: insets.left || 0,
          right: insets.right || 0
        }
      });
      safeAreaNative = true;
    } catch (_) {
      safeAreaNative = false;
    }
  } else {
    try {
      await c.send("Emulation.setSafeAreaInsetsOverride", {
        insets: { top: 0, bottom: 0, left: 0, right: 0 }
      });
    } catch (_) {}
  }
  return safeAreaNative;
}

const SCENE_HOOK = `(function(){
  const W = AtollGarden.World3D;
  const orig = W.render;
  W.render = function(ctx, state) {
    window.__st = state;
    if (window.__freeze) {
      state.time = 11.4;
      state.banner = window.__banner || null;
      state.hoverCell = window.__hover || null;
      state.particles.length = 0;
      state.floatTexts.length = 0;
    }
    return orig.apply(this, arguments);
  };
})()`;

async function waitReady(c) {
  for (let i = 0; i < 100; i++) {
    const ok = await c.evaluate(
      `Boolean(window.AtollGarden?.World3D && document.querySelector('.seed-card') && !document.getElementById('btn-start-game').disabled)`
    );
    if (ok) break;
    await sleep(80);
  }
  await c.evaluate("document.fonts.ready.then(() => true)");
}

async function stageMidWave(c, { touch, showHover = true, showBanner = null, showWin = false, iruAmount = 150, waveRatio = 0.56 } = {}) {
  await c.tapEl("#btn-start-game");
  await c.evaluate(SCENE_HOOK);
  await sleep(1600);
  await c.evaluate(`(() => {
    const s = window.__st;
    s.cameraPan = 0;
    s.cameraTargetPan = 0;
    AtollGarden.World3D.setCameraPan(0);
    s.iru = 5000;
    s.prepRemaining = 99;
    s.skyIruTimer = 99;
  })()`);
  await sleep(80);

  for (const [id, r, col] of ROSTER_CELLS) {
    await c.tapEl(`.seed-card[data-tool="${id}"]`);
    const pt = await c.evaluate(`(function(){${CELL_JS};return cellClient(${r},${col})})()`);
    if (touch) await c.tap(pt.x, pt.y);
    else {
      await c.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 });
      await c.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 });
      await sleep(80);
    }
  }

  await c.tapEl("#btn-send-wave");
  await sleep(120);

  await c.evaluate(`(() => {
    const s = window.__st;
    const z = AtollGarden.CONFIG.CELL_Z;
    s.iru = ${iruAmount};
    s.selectedTool = "ruh";
    s.cardCooldowns = { mirihi: 0, ruh: 0, kashikeyo: 7.4, bilamagu: 0, mirus: 0, banbukeyo: 0, dhunburi: 0 };
    s.spirits = ${JSON.stringify(SPIRITS_STAGE)}.map(([type, row, wx], i) => ({
      id: 900 + i, type, row, wx, wz: (row + 0.5) * z,
      hp: AtollGarden.SPIRIT_DEFS[type].hp, maxHp: AtollGarden.SPIRIT_DEFS[type].hp,
      armor: AtollGarden.SPIRIT_DEFS[type].armor || 0, maxArmor: AtollGarden.SPIRIT_DEFS[type].armor || 0,
      speed: 0, attackTimer: 999, attackAnim: 0, hitFlash: i === 2 ? 0.12 : 0,
      slowTimer: i === 3 ? 2.5 : 0, burnTimer: 0, burnDps: 0, stunTimer: 0, panicTimer: 0,
      hasVaulted: true, vaultTimer: 0, dashCooldown: 999, dashTimer: 0,
      tetherCooldown: 999, tetherTimer: 0, tetherTargetX: null,
      summonCooldown: 999, summonsLeft: 0, summonAnim: 0, animSeed: i * 1.3
    }));
    /* Add a lobbed green kurumba mid-flight from Dhivehi Ruh at (2,3) toward (2,6.7) */
    s.projectiles = [{
      kind: "kurumba", lob: true, row: 2, targetId: 902,
      startX: 4.04, startY: 1.52, startZ: 2.5 * z,
      targetX: 6.6, targetY: 0.72, targetZ: 2.5 * z,
      wx: 5.02, wy: 2.28, wz: 2.5 * z,
      elapsed: 0.24, duration: 0.56, peakH: 1.2, damage: 18, armorDamage: 18, knockback: 0
    }];
    /* Radiant golden Wave-1 double Iru orb floating gracefully ready to tap */
    s.irus = [{
      id: 801, wx: 4.2, swayBaseWx: 4.2, wy: 1.65, wz: 0.7 * z,
      vy: 0, fromSky: true, landed: false, bounceTimer: 0,
      value: 50, life: 9, phase: 0.5, collecting: false, collectPop: 0, flyT: 0,
      sx: 350, sy: 100, lastSx: 350, lastSy: 100
    }];
    const lastT = s.currentWave.spawns[s.currentWave.spawns.length - 1].t || 50;
    s.waveElapsed = lastT * ${waveRatio};
    s.spawnCursor = ${waveRatio >= 0.7 ? "Math.min(s.currentWave.spawns.length, 8)" : "4"};
    s.waveDefeatedSpirits = Math.round(s.waveTotalSpirits * ${waveRatio} * 0.72);
    s.feedbackAge = 10;
    const fb = document.getElementById("feedback-bar");
    if (fb) fb.classList.add("is-quiet");
    s.plants.forEach(p => { p.spawnPop = 0; p.animTimer = 0; p.cooldown = 30; });
    window.__hover = ${showHover ? "{ row: 1, col: 2 }" : "null"};
    window.__banner = ${JSON.stringify(showBanner)};
    if (${showWin}) {
      s.phase = "win";
      document.getElementById("stage-overlay").hidden = false;
      document.getElementById("overlay-win").hidden = false;
      document.getElementById("win-stats").innerHTML =
        '<div class="result-stat-item"><dt>Waves cleared</dt><dd>5</dd></div>' +
        '<div class="result-stat-item"><dt>Spirits repelled</dt><dd>143</dd></div>' +
        '<div class="result-stat-item"><dt>Plants grown</dt><dd>38</dd></div>' +
        '<div class="result-stat-item"><dt>Iru orbs gathered</dt><dd>64</dd></div>' +
        '<div class="result-stat-item"><dt>Broom sweeps</dt><dd>4</dd></div>' +
        '<div class="result-stat-item"><dt>Gaadiyaas intact</dt><dd>5 / 5</dd></div>';
    }
    window.__freeze = true;
    document.activeElement && document.activeElement.blur();
  })()`);
  await sleep(420);
}

async function auditLayout(c, { name, width, height, insets, landscape }) {
  return c.evaluate(`(function(){
    ${CELL_JS};
    const cv = document.getElementById('game-canvas');
    const cvR = cv.getBoundingClientRect();
    const shell = document.querySelector('.app-shell');
    const shellCS = getComputedStyle(shell);
    const dock = document.querySelector('.seed-dock').getBoundingClientRect();
    const cards = Array.from(document.querySelectorAll('#shelf-plants .seed-card')).map(el => {
      const r = el.getBoundingClientRect();
      const port = el.querySelector('.seed-portrait');
      const pr = port.getBoundingClientRect();
      const cost = el.querySelector('.seed-cost').getBoundingClientRect();
      const pctx = port.getContext('2d');
      const hasInk = pctx.getImageData(0, 0, port.width, port.height).data.some((v, i) => i % 4 === 3 && v > 20);
      return {
        id: el.dataset.tool,
        w: Math.round(r.width), h: Math.round(r.height),
        portW: Math.round(pr.width), portH: Math.round(pr.height),
        portBacking: [port.width, port.height],
        costInside: cost.left >= r.left - 1 && cost.right <= r.right + 1 && cost.bottom <= r.bottom + 1,
        hasInk
      };
    });
    const topL = document.querySelector('.hud-top-left').getBoundingClientRect();
    const topR = document.querySelector('.hud-top-right').getBoundingClientRect();
    const topOverlap = ${landscape ? "topL.right > topR.left - 2" : "false"};
    const badCells = [];
    for (let r = 0; r < 5; r++) {
      for (let col = 0; col < 8; col++) {
        const p = cellClient(r, col);
        const top = document.elementFromPoint(p.x, p.y);
        const back = AtollGarden.World3D.screenToCell(p.lx, p.ly);
        if (top !== cv || !back || back.row !== r || back.col !== col) {
          badCells.push({ r, col, top: top && (top.id || top.className) });
        }
      }
    }
    const sec = ['#btn-broom','#btn-udhali','#btn-almanac','#btn-mute','#btn-pause'].map(sel => {
      const el = document.querySelector(sel);
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
      return { sel, w: Math.round(r.width), h: Math.round(r.height), top: hit === el || el.contains(hit) };
    });
    return {
      name: ${JSON.stringify(name)},
      viewport: [${width}, ${height}],
      dpr: window.devicePixelRatio,
      uaMobile: /iPhone/.test(navigator.userAgent),
      safeLeftApplied: parseFloat(shellCS.paddingLeft),
      overflow: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
      dock: [Math.round(dock.left), Math.round(dock.top), Math.round(dock.width), Math.round(dock.height)],
      canvas: [Math.round(cvR.left), Math.round(cvR.top), Math.round(cvR.width), Math.round(cvR.height)],
      topGap: Math.round(topR.left - topL.right),
      topOverlap,
      minCardW: Math.min(...cards.map(x => x.w)),
      minCardH: Math.min(...cards.map(x => x.h)),
      minPortW: Math.min(...cards.map(x => x.portW)),
      allPortraitsPainted: cards.every(x => x.hasInk),
      allCostsInside: cards.every(x => x.costInside),
      badCells,
      sec,
      errors: window.__opusErrors || []
    };
  })()`);
}

async function composePair(c, leftBuf, rightBuf, outPath, labels, targetW = 874, targetH = 402) {
  const gap = 16;
  const labelH = 32;
  const totalW = targetW * 2 + gap * 3;
  const totalH = targetH + labelH + gap * 2;
  await configureDevice(c, { width: totalW, height: totalH, dpr: 1, mobile: false });
  await c.send("Page.navigate", { url: "about:blank" });
  await sleep(100);
  const b64 = await c.evaluate(`(async () => {
    const cv = document.createElement('canvas');
    cv.width = ${totalW}; cv.height = ${totalH};
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#241712';
    ctx.fillRect(0, 0, cv.width, cv.height);
    const srcs = [${JSON.stringify("data:image/png;base64," + leftBuf.toString("base64"))}, ${JSON.stringify("data:image/png;base64," + rightBuf.toString("base64"))}];
    const labels = ${JSON.stringify(labels)};
    for (let i = 0; i < 2; i++) {
      const im = new Image();
      im.src = srcs[i];
      await im.decode();
      const x = ${gap} + i * (${targetW} + ${gap});
      const y = ${labelH + gap};
      ctx.fillStyle = '#f6dfb0';
      ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(labels[i], x + 2, ${labelH + 4});
      ctx.drawImage(im, x, y, ${targetW}, ${targetH});
      ctx.strokeStyle = '#9c6c42';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, ${targetW}, ${targetH});
    }
    return cv.toDataURL('image/png').split(',')[1];
  })()`);
  writeFileSync(join(root, outPath), Buffer.from(b64, "base64"));
}

async function run() {
  mkdirSync(join(root, OUT_DIR), { recursive: true });
  const c = await launch(9384);
  const gameUrl = pathToFileURL(join(root, "index.html")).href;
  const audits = [];
  let tagServer;
  try {
    // 1. Check Wave 1 double Iru & slowed early Kuda Fureytha speed live
    await configureDevice(c, { width: 874, height: 402, dpr: 3, mobile: true, ua: IPHONE_UA, insets: { left: 59, right: 0, top: 0, bottom: 21 } });
    await c.send("Page.navigate", { url: gameUrl + "?t=" + Date.now() });
    await waitReady(c);
    await c.tapEl("#btn-start-game");
    await c.evaluate(SCENE_HOOK);
    await sleep(500);
    await c.evaluate(`window.__st.skyIruTimer = 0.05; window.__st.prepRemaining = 0.05;`);
    await sleep(300);
    const wave1Check = await c.evaluate(`(() => {
      const s = window.__st;
      const orb = s.irus[0];
      const baseSpeed = AtollGarden.SPIRIT_DEFS.kuda_fureytha.speed;
      const firstSpawn = AtollGarden.WAVES[0].spawns[0];
      return {
        orbValue: orb ? orb.value : null,
        firstSpawnSpeedMul: firstSpawn.speedMul,
        firstSpawnEffectiveSpeed: Number((baseSpeed * (firstSpawn.speedMul || 1)).toFixed(3)),
        baseSpeed
      };
    })()`);
    console.log("WAVE1_CHECK", JSON.stringify(wave1Check));

    // 2. Capture all target viewports (real iPhone UA + DPR 3 + safe-area insets!)
    const configs = [
      { file: "iphone-874x402.png", name: "iPhone 16 Pro (874x402 @3x, safe-L 59, B 21)", width: 874, height: 402, dpr: 3, mobile: true, ua: IPHONE_UA, insets: { left: 59, right: 0, top: 0, bottom: 21 }, landscape: true },
      { file: "932x430.png", name: "iPhone 16 Pro Max (932x430 @3x, safe-L 59, B 21)", width: 932, height: 430, dpr: 3, mobile: true, ua: IPHONE_UA, insets: { left: 59, right: 0, top: 0, bottom: 21 }, landscape: true },
      { file: "844x390.png", name: "iPhone 14 (844x390 @3x, safe-L 47, B 21)", width: 844, height: 390, dpr: 3, mobile: true, ua: IPHONE_UA, insets: { left: 47, right: 0, top: 0, bottom: 21 }, landscape: true },
      { file: "812x375.png", name: "iPhone X/Mini (812x375 @3x, safe-L 47, B 21)", width: 812, height: 375, dpr: 3, mobile: true, ua: IPHONE_UA, insets: { left: 47, right: 0, top: 0, bottom: 21 }, landscape: true },
      { file: "667x375.png", name: "iPhone SE (667x375 @2x, no notch)", width: 667, height: 375, dpr: 2, mobile: true, ua: IPHONE_UA, insets: { left: 0, right: 0, top: 0, bottom: 0 }, landscape: true },
      { file: "1280x720.png", name: "Desktop (1280x720 @1x)", width: 1280, height: 720, dpr: 1, mobile: false, ua: null, insets: null, landscape: true },
      { file: "portrait.png", name: "iPhone Portrait (390x844 @3x, safe-T 47, B 34)", width: 390, height: 844, dpr: 3, mobile: true, ua: IPHONE_UA, insets: { left: 0, right: 0, top: 47, bottom: 34 }, landscape: false }
    ];

    for (const cfg of configs) {
      const nativeSafe = await configureDevice(c, cfg);
      await c.send("Page.navigate", { url: gameUrl + "?t=" + Date.now() });
      await waitReady(c);
      await stageMidWave(c, { touch: cfg.mobile, showHover: true });
      const audit = await auditLayout(c, cfg);
      audit.nativeSafeAreaAPI = nativeSafe;
      audits.push(audit);
      await c.shot(`${OUT_DIR}/${cfg.file}`);
      console.log("SHOT", cfg.file, JSON.stringify({
        safeLeft: audit.safeLeftApplied,
        dock: audit.dock,
        canvas: audit.canvas,
        minCard: [audit.minCardW, audit.minCardH],
        topGap: audit.topGap,
        badCells: audit.badCells.length,
        overflow: audit.overflow,
        errors: audit.errors.length
      }));
    }

    // Also test symmetric safe-area (left: 59, right: 59, bottom: 21) on 874x402 (Safari landscape)
    await configureDevice(c, { width: 874, height: 402, dpr: 3, mobile: true, ua: IPHONE_UA, insets: { left: 59, right: 59, top: 0, bottom: 21 } });
    await c.send("Page.navigate", { url: gameUrl + "?t=" + Date.now() });
    await waitReady(c);
    await stageMidWave(c, { touch: true, showHover: false });
    const symAudit = await auditLayout(c, { name: "iPhone 16 Pro symmetric safe-L59/R59", width: 874, height: 402, landscape: true });
    audits.push(symAudit);
    console.log("SYMMETRIC_SAFE_AUDIT", JSON.stringify({
      safeLeft: symAudit.safeLeftApplied, topGap: symAudit.topGap, topOverlap: symAudit.topOverlap,
      badCells: symAudit.badCells.length, minCard: [symAudit.minCardW, symAudit.minCardH]
    }));

    // 3. Capture Epic Huge Wave Banner shot + Win Screen Moment shot at 874x402 @ 2x
    await configureDevice(c, { width: 874, height: 402, dpr: 2, mobile: true, ua: IPHONE_UA, insets: { left: 59, right: 0, top: 0, bottom: 21 } });
    await c.send("Page.navigate", { url: gameUrl + "?t=" + Date.now() });
    await waitReady(c);
    await stageMidWave(c, {
      touch: true, showHover: false, waveRatio: 0.85,
      showBanner: {
        text: "BODU FUREYTHA RAALHEH!",
        sub: "A HUGE WAVE OF SPIRITS APPROACHES!",
        thaana: "ބޮޑު ފުރޭތަ ރާޅެއް!",
        urgent: true, epic: true, timer: 2.2, duration: 3.2
      }
    });
    await c.evaluate(`document.getElementById('hud-wave-meter').classList.add('is-surge');`);
    await sleep(80);
    await c.shot(`${OUT_DIR}/huge-wave-banner.png`);

    await c.send("Page.navigate", { url: gameUrl + "?t=" + Date.now() });
    await waitReady(c);
    await stageMidWave(c, { touch: true, showHover: false, showWin: true, waveRatio: 1.0 });
    await c.shot(`${OUT_DIR}/win-screen.png`);

    // 4. Capture 844x390 exact DPR-1 shot of current branch AND current live tag on main (`live-2026-12-08`)
    await configureDevice(c, { width: 844, height: 390, dpr: 1, mobile: true, ua: IPHONE_UA, insets: null });
    await c.send("Page.navigate", { url: gameUrl + "?t=" + Date.now() });
    await waitReady(c);
    await stageMidWave(c, { touch: true, showHover: false, iruAmount: 150 });
    await c.shot(`${OUT_DIR}/current-844x390-1x.png`);

    tagServer = await serveTag(LIVE_TAG);
    await c.send("Page.navigate", { url: tagServer.url + "?t=" + Date.now() });
    await waitReady(c);
    await stageMidWave(c, { touch: true, showHover: false, iruAmount: 150 });
    await c.shot(`${OUT_DIR}/main-tag-844x390-1x.png`);

    // 5. Compose side-by-side comparison PNGs
    await composePair(
      c,
      readFileSync(join(root, "refs/his-phone-live.png")),
      readFileSync(join(root, `${OUT_DIR}/iphone-874x402.png`)),
      `${OUT_DIR}/before-after-phone-live.png`,
      ["BEFORE · Live on Yaish's iPhone (his-phone-live.png)", "AFTER · pass/pvz-feel-gemini (874x402 @3x, safe-L 59, B 21)"],
      874, 402
    );

    await composePair(
      c,
      readFileSync(join(root, `${OUT_DIR}/mockup-concept.jpg`)),
      readFileSync(join(root, `${OUT_DIR}/iphone-874x402.png`)),
      `${OUT_DIR}/mockup-vs-build.png`,
      ["CONCEPT MOCKUP · ImageGen Direction", "LIVE BUILD · pass/pvz-feel-gemini (874x402 @3x)"],
      874, 402
    );

    await composePair(
      c,
      readFileSync(join(root, `${OUT_DIR}/main-tag-844x390-1x.png`)),
      readFileSync(join(root, `${OUT_DIR}/current-844x390-1x.png`)),
      `${OUT_DIR}/main-tag-comparison-844x390.png`,
      [`MAIN TAG · ${LIVE_TAG} (844x390, same plants & Hendhunu)`, "RESULT · pass/pvz-feel-gemini (844x390, same plants & Hendhunu)"],
      844, 390
    );

    writeFileSync(join(root, `${OUT_DIR}/audit.json`), JSON.stringify({ wave1Check, audits }, null, 2));
    console.log("ALL CAPTURES COMPLETE");
  } finally {
    tagServer && tagServer.close();
    await c.close();
  }
}

run().catch((e) => { console.error(e); process.exit(1); });
