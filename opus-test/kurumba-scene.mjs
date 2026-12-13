import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Step the real game's RAF loop at 100 Hz. The fixture only controls the clock
// and wave setup, so movement, collisions, animations and effects run normally.
const fixedClock = `(() => {
  let callback, now = 1000, seed = 722;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2**32);
  requestAnimationFrame = (next) => { callback = next; };
  window.boardClockReady = () => typeof callback === "function";
  window.stepBoard = (count = 1) => {
    for (let i = 0; i < count; i++) callback(now += 10);
  };
})()`;

async function setUp({ send, nav, evaluate, tap, tapEl }, url, type, extraSpirits) {
  const { identifier } = await send("Page.addScriptToEvaluateOnNewDocument", { source: fixedClock });
  try {
    await nav(844, 390, true, url + (url.includes("?") ? "&" : "?") + "iru=500"); /* plants two fixtures at once (start Iru is 50 since Dec 13) */
  } finally {
    await send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
  }
  await evaluate(`new Promise((resolve, reject) => {
    const deadline = performance.now() + 10000;
    function ready() {
      if (document.readyState === "complete" && window.boardClockReady?.()) resolve();
      else if (performance.now() >= deadline) reject(Error("Game did not start: " + (window.__opusErrors || []).join(", ")));
      else setTimeout(ready, 50);
    }
    ready();
  })`);
  await evaluate(`(() => {
    const W = AtollGarden.World3D;
    const render = W.render;
    W.render = (ctx, state, sprites) => {
      window.board = state;
      render(ctx, state, sprites);
    };
    stepBoard();
  })()`);
  await tapEl("#btn-start-game", true);
  await evaluate("stepBoard(5); for (let i = 0; i < 3 && document.querySelector('.app-shell.is-intro'); i++) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); stepBoard(i < 2 ? 12 : 260); } stepBoard(150)");

  // The fixed RAF clock skips the intro, but CSS slides the dock in on real time.
  // Wait for its finite transitions before measuring the first touch target.
  await evaluate(`(async () => {
    const dock = document.querySelector(".seed-dock");
    dock.getBoundingClientRect();
    await Promise.all(dock.getAnimations({ subtree: true })
      .filter(a => a instanceof CSSTransition)
      .map(a => a.finished.catch(() => {})));
  })()`);
  for (const [type, col] of [["ruh", 1], ["kashikeyo", 4]]) {
    await tapEl(`[data-tool="${type}"]`, true);
    const point = await evaluate(`(() => {
      const W = AtollGarden.World3D;
      const cell = W.cellToWorldCenter(3, ${col});
      const p = W.project(cell.x, 0, cell.z);
      const cv = document.getElementById("game-canvas");
      const r = cv.getBoundingClientRect();
      const { PIXEL_W, PIXEL_H } = AtollGarden.CONFIG;
      return { x: r.left + (p.x + (AtollGarden.VIEW||{padL:0,padR:0}).padL) / (PIXEL_W + (AtollGarden.VIEW||{padL:0,padR:0}).padL + (AtollGarden.VIEW||{padL:0,padR:0}).padR) * r.width, y: r.top + p.y / PIXEL_H * r.height };
    })()`);
    await tap(point.x, point.y, true);
  }

  await evaluate(`(() => {
    window.palm = board.grid[3][1];
    window.wall = board.grid[3][4];
    if (palm?.type !== "ruh" || wall?.type !== "kashikeyo") throw Error("Fixture plants missing");
    board.currentWave = { ...board.currentWave, spawns: [
      ${extraSpirits ? '{ t: 0, row: 3, type: "kuda_fureytha" }, { t: 0, row: 2, type: "kuda_fureytha" },' : ''}
      { t: 0, row: 3, type: ${JSON.stringify(type)} }
    ] };
    wall.cooldown = 60;
    document.getElementById("btn-send-wave").click();
    stepBoard();
    window.focusSpirit = board.spirits.at(-1);
    focusSpirit.wx = wall.wx + 0.58;
    if (board.spirits.length === 3) {
      board.spirits[1].wx = palm.wx + 1;
      for (const spirit of board.spirits) spirit.attackTimer = 60;
    }
    board.banner = null;
    board.particles.length = 0;
    palm.cooldown = 0;
    stepBoard();
  })()`);
}

export async function verifyKurumba(cdp, url) {
  const { evaluate } = cdp;
  await setUp(cdp, url, "kuda_fureytha", true);
  const height = await evaluate(`(() => {
    const rig = AtollGarden.RIGS.ruh;
    const scale = 4, ground = 95;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 120 * scale;
    const ctx = canvas.getContext("2d");
    rig.draw(ctx, 65 * scale, ground * scale, scale, {}, 0.4, true);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] > 127) return ground - Math.floor((i - 3) / 4 / canvas.width) / scale;
    }
    throw Error("Ruh rendered no pixels");
  })()`);
  assert.ok(Math.abs(height - 75.6) <= 0.5, `Ruh height at the reference scale was ${height}px`);
  console.log("PASS  Ruh reaches " + height + " logical px at the reference scale");
  const result = await evaluate(`(() => {
    const [far, otherLane, target] = board.spirits;
    const initialHP = [far.hp, otherLane.hp, target.hp, wall.hp];
    const full = palm.kurumbaCount;
    while (!board.projectiles.length && board.waveElapsed < 1) stepBoard();
    const shot = board.projectiles[0];
    if (!shot) throw Error("Ruh did not lob");
    const samples = [];
    const spent = palm.kurumbaCount;
    for (let i = 0; i < 4; i++) {
      stepBoard(12);
      samples.push({ x: shot.wx, y: shot.wy });
    }
    const hpInFlight = target.hp;
    while (!shot.rebound && board.waveElapsed < 2) stepBoard();
    const atImpact = [far.hp, otherLane.hp, target.hp, wall.hp];
    const crossedWall = shot.startX < wall.wx && shot.wx > wall.wx;
    const impactY = shot.wy;
    stepBoard(12);
    const roseAgain = shot.wy > impactY;
    stepBoard(26);
    const bouncedOnce = roseAgain && !board.projectiles.includes(shot) && target.hp === atImpact[2];
    stepBoard(37);
    return { kind: shot.kind, samples, full, spent, refilled: palm.kurumbaCount, initialHP,
      hpInFlight, atImpact, crossedWall, bouncedOnce, damage: AtollGarden.PLANT_DEFS.ruh.damage };
  })()`);
  const [a, b, c, d] = result.samples;
  assert.equal(result.kind, "kurumba");
  assert.ok(a.x < b.x && b.x < c.x && a.y < b.y && b.y > c.y);
  assert.ok(Math.abs((c.y - 2 * b.y + a.y) - (d.y - 2 * c.y + b.y)) < 1e-8, "Arc acceleration should stay constant");
  assert.ok(result.crossedWall);
  assert.equal(result.hpInFlight, result.initialHP[2]);
  assert.deepEqual(result.atImpact, result.initialHP.map((hp, i) => i === 2 ? hp - result.damage : hp));
  assert.deepEqual([result.full, result.spent, result.refilled], [5, 4, 5]);
  assert.ok(result.bouncedOnce, "The fruit should rebound once and disappear without dealing damage again");
  console.log("PASS  Ruh lobs over Kashikeyo, rebounds without a second hit, and refills");

  await setUp(cdp, url, "kashi_handi", false);
  const vault = await evaluate(`(() => {
    const handi = focusSpirit;
    const hp = handi.hp;
    // Begin the real vault partway through the coconut's flight.
    handi.wx = wall.wx + 0.78;
    while (handi.hp === hp && board.waveElapsed < 1.5) stepBoard();
    return { damage: hp - handi.hp, vaultTimer: handi.vaultTimer,
      expected: AtollGarden.PLANT_DEFS.ruh.damage };
  })()`);
  assert.equal(vault.damage, vault.expected);
  assert.ok(vault.vaultTimer > 0, "Kashi-Handi should still be airborne on impact");
  console.log("PASS  Ruh aims into a vault that starts during the throw");
}

async function tagServer(root) {
  const ref = "plants-painted-v1";
  const types = { html: "text/html", js: "text/javascript", css: "text/css", png: "image/png", webp: "image/webp", svg: "image/svg+xml", ttf: "font/ttf" };
  const server = createServer((req, res) => {
    const file = new URL(req.url, "http://localhost").pathname.slice(1);
    if (!/^[\w./-]+$/.test(file)) return res.writeHead(404).end();
    try {
      const blob = execFileSync("git", ["show", `${ref}:${file}`], { cwd: root, maxBuffer: 16 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
      res.writeHead(200, { "Content-Type": types[file.split(".").at(-1)] || "application/octet-stream" }).end(blob);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  return server;
}

export async function captureKurumba(cdp, url, root) {
  const { send, evaluate } = cdp;
  const dir = join(root, "opus-test", "overnight");
  mkdirSync(dir, { recursive: true });
  const save = (file, png) => writeFileSync(join(dir, file), Buffer.from(png, "base64"));
  const png = async () => (await send("Page.captureScreenshot", { format: "png" })).data;
  await setUp(cdp, url, "kuda_fureytha", false);
  const frames = [];
  for (let i = 0; i <= 41; i++) {
    frames.push(await png());
    await evaluate("stepBoard(4)");
  }
  const windup = frames[5], release = frames[7], flight = frames[12], land = frames[23];
  save("kurumba-board.png", land);
  const server = await tagServer(root);
  let baseline;
  try {
    await setUp(cdp, `http://127.0.0.1:${server.address().port}/index.html`, "kuda_fureytha", false);
    await evaluate("stepBoard(92)");
    baseline = await png();
  } finally {
    server.close();
  }

  const compose = async (panels, cols) => evaluate(`(async () => {
    const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
    const width = 844, height = 390, labelHeight = 29;
    canvas.width = width * ${cols};
    canvas.height = (height + labelHeight) * Math.ceil(${panels.length} / ${cols});
    for (const [i, [label, data]] of ${JSON.stringify(panels)}.entries()) {
      const im = new Image(); im.src = "data:image/png;base64," + data; await im.decode();
      if (im.width !== width || im.height !== height) throw Error("Phone frame dimensions changed");
      const x = i % ${cols} * width, y = Math.floor(i / ${cols}) * (height + labelHeight);
      ctx.fillStyle = "#252018"; ctx.fillRect(x, y, width, labelHeight);
      ctx.fillStyle = "#f4e8cd"; ctx.font = "15px system-ui";
      ctx.fillText(label, x + 12, y + 20);
      ctx.drawImage(im, x, y + labelHeight);
    }
    return canvas.toDataURL().split(",")[1];
  })()`);
  save("kurumba-strip.png", await compose([["Full stack", frames[0]], ["Windup", windup], ["Release", release],
    ["Flight", flight], ["Impact", land], ["Regrowth", frames[28]]], 2));
  save("kurumba-comparison.png", await compose([["plants-painted-v1", baseline], ["Kurumba lobber", land]], 2));

  const mimeType = "video/mp4;codecs=avc1.42001f";
  const canRecord = await evaluate(`MediaRecorder.isTypeSupported(${JSON.stringify(mimeType)})`);
  if (canRecord) {
    // Pass in frames individually to keep DevTools messages small.
    await evaluate("window.movieFrames = []");
    for (const frame of frames) {
      await evaluate(`movieFrames.push("${frame}"); void 0`);
    }
    const movie = await evaluate(`(async () => {
      const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
      canvas.width = 844; canvas.height = 390;
      const images = await Promise.all(movieFrames.map(async frame => {
        const im = new Image(); im.src = "data:image/png;base64," + frame; await im.decode(); return im;
      }));
      const stream = canvas.captureStream(25);
      const recorder = new MediaRecorder(stream, { mimeType: ${JSON.stringify(mimeType)}, videoBitsPerSecond: 2500000 });
      const chunks = [];
      recorder.ondataavailable = e => chunks.push(e.data);
      const stopped = new Promise(resolve => recorder.onstop = resolve);
      recorder.start();
      for (const frame of images) {
        ctx.drawImage(frame, 0, 0);
        await new Promise(resolve => setTimeout(resolve, 40));
      }
      recorder.stop(); await stopped;
      stream.getTracks().forEach(track => track.stop());
      const reader = new FileReader();
      const read = new Promise(resolve => reader.onload = resolve);
      reader.readAsDataURL(new Blob(chunks, { type: "video/mp4" })); await read;
      return reader.result.split(",")[1];
    })()`);
    save("kurumba-motion.mp4", movie);
  }
  console.log("Wrote kurumba phone captures" + (canRecord ? " and MP4" : ""));
}
