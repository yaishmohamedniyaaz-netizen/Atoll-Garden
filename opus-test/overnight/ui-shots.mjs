// Run from the worktree root with node opus-test/overnight/ui-shots.mjs.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { launch, sleep, CELL_JS, root } from "../cdp.mjs";
import { APPROVED_TAG, serveApprovedBoard } from "../approved-board.mjs";

const out = "opus-test/overnight/";
const raw = "opus-test/rig-output/";
const roster = [
  ["mirihi", 1, 1], ["ruh", 2, 3], ["kashikeyo", 2, 5], ["bilamagu", 4, 4],
  ["mirus", 1, 4], ["banbukeyo", 3, 1], ["dhunburi", 3, 6]
];
const baseline = "6f05307";
const scene = `(function() {
  const W = AtollGarden.World3D;
  const original = W.render;
  W.render = function(ctx, state) {
    window.shotState = state;
    if (window.holdScene) {
      state.time = 9;
      state.iru = 425;
      state.prepRemaining = 9;
      state.banner = null;
      state.hoverCell = null;
      state.projectiles.length = 0;
      state.particles.length = 0;
      state.floatTexts.length = 0;
      for (const p of state.plants) {
        p.fuseTimer = 30;
        p.animTimer = 0;
        p.animState = "idle";
        p.spawnPop = 0;
        p.cooldown = 30;
      }
    } else {
      for (const p of state.plants) if (p.fuseTimer > 0) p.fuseTimer = 30;
    }
    return original.apply(this, arguments);
  };
})()`;

async function serveBaseline() {
  const types = { html: "text/html", js: "text/javascript", css: "text/css",
    jpg: "image/jpeg", webp: "image/webp", png: "image/png", svg: "image/svg+xml", ttf: "font/ttf" };
  const cache = new Map();
  const server = createServer((req, res) => {
    const path = new URL(req.url, "http://localhost").pathname.slice(1) || "index.html";
    try {
      if (!cache.has(path)) {
        cache.set(path, execFileSync("git", ["show", baseline + ":" + path], {
          cwd: root, maxBuffer: 20 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"]
        }));
      }
      res.writeHead(200, { "Content-Type": types[path.split(".").pop()] || "application/octet-stream" });
      res.end(cache.get(path));
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  return { url: "http://127.0.0.1:" + server.address().port + "/", close: () => server.close() };
}

async function capture(browser, width, height, name, {
  url, title = false, approved = false, wave = false, directory = out
} = {}) {
  await browser.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: true });
  await browser.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
  const page = new URL(url || "../../index.html", import.meta.url);
  if (!approved) page.searchParams.set("backdrop", "mendhuru");
  await browser.send("Page.navigate", { url: page.href });
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await browser.evaluate("Boolean(window.AtollGarden?.World3D && document.querySelector('.seed-card') && !document.getElementById('btn-start-game').disabled)")) break;
    if (attempt === 99) throw new Error("Game did not load for " + name);
    await sleep(100);
  }
  await browser.evaluate("document.fonts.ready.then(() => true)");
  if (title) await browser.shot(out + "ui-title.png");
  await browser.tapEl("#btn-start-game");
  await browser.evaluate(scene);
  await sleep(2200);
  await browser.evaluate("window.shotState.iru = 5000");
  for (const [id, row, col] of roster) {
    await browser.tapEl(`[data-tool="${id}"]`);
    const p = await browser.evaluate(`(${CELL_JS})(${row}, ${col})`);
    await browser.tap(p.x, p.y);
  }
  const planted = await browser.evaluate("window.shotState.plants.map(p => [p.type, p.row, p.col])");
  if (JSON.stringify(planted) !== JSON.stringify(roster)) {
    throw new Error(name + " planted a different layout: " + JSON.stringify(planted));
  }
  if (wave) await browser.tapEl("#btn-send-wave");
  await browser.evaluate(`(() => {
    const s = window.shotState;
    const z = AtollGarden.CONFIG.CELL_Z;
    s.cardCooldowns = {};
    s.skyIruTimer = 99;
    s.spirits = [];
    if (${!approved}) {
      const spirits = [["kuda_fureytha", 0, 6.2], ["santhi_mariyambu", 1, 7.4],
        ["kashi_handi", 2, 6.8], ["vigani", 3, 7.6], ["foolhu_dhigu_handi", 4, 6.4],
        ["safaru_kaiydha", 0, 8.05], ["bodu_fureytha", 3, 8.6]];
      s.spirits = spirits.map(([type, row, wx], i) => ({
        id: 900 + i, type, row, wx, wz: (row + 0.5) * z, hp: 9999, maxHp: 9999,
        armor: 0, maxArmor: 0, speed: 0, attackTimer: 999, attackAnim: 0, hitFlash: 0,
        slowTimer: 0, burnTimer: 0, burnDps: 0, stunTimer: 0, panicTimer: 0,
        hasVaulted: true, vaultTimer: 0, dashCooldown: 999, dashTimer: 0, tetherCooldown: 999,
        tetherTimer: 0, tetherTargetX: null, summonCooldown: 999, summonsLeft: 0,
        summonAnim: 0, animSeed: i * 1.7
      }));
    }
    s.irus = [{ id: 800, wx: 2.7, wy: 0.6, wz: 1.16 * z, vy: 0, fromSky: false,
      landed: true, targetWx: 2.7, targetWz: 1.16 * z, value: 25, life: 9, phase: 0 }];
    s.waveDefeatedSpirits = Math.round(s.waveTotalSpirits * 0.38);
    document.activeElement.blur();
    window.holdScene = true;
  })()`);
  await sleep(150);
  await browser.evaluate(`document.getElementById("feedback-bar").textContent =
    "Kashikeyo (3) stuns Vigani. Githeyo Mirus (5) scatters Foolhu Dhigu Handi!"`);
  await browser.shot(directory + name + ".png");
  const info = await browser.evaluate(`({
    errors: window.__opusErrors,
    canvas: Array.from(["left", "top", "width", "height"], key =>
      Math.round(document.querySelector("#game-canvas").getBoundingClientRect()[key] * 100) / 100),
    bands: [".hud-top", ".hud-bottom", ".seed-dock"].map(selector =>
      document.querySelector(selector).getBoundingClientRect().height),
    iru: document.querySelector("#hud-iru").textContent
  })`);
  if (info.errors.length) throw new Error(name + " browser errors: " + info.errors.join(", "));
  console.log(name, info);
  return info;
}

async function pair(browser, left, right, filename, labels) {
  const sources = [left, right].map(path => "data:image/png;base64," + readFileSync(join(root, path + ".png")).toString("base64"));
  const png = await browser.evaluate(`(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1712;
    canvas.height = 430;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#39281f";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const labels = ${JSON.stringify(labels)};
    for (const [i, src] of ${JSON.stringify(sources)}.entries()) {
      const image = new Image();
      image.src = src;
      await image.decode();
      const x = 8 + i * 852;
      ctx.drawImage(image, x, 32);
      ctx.fillStyle = "#ffebc7";
      ctx.font = 'bold 15px Georgia';
      ctx.fillText(labels[i], x, 22);
    }
    return canvas.toDataURL("image/png").split(",")[1];
  })()`);
  writeFileSync(join(root, out, filename + ".png"), Buffer.from(png, "base64"));
}

const browser = await launch(9387);
const before = await serveBaseline();
const approved = await serveApprovedBoard(root);
try {
  await browser.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  const result = await capture(browser, 844, 390, "ui-844", { title: true });
  const base = await capture(browser, 844, 390, "ui-original", { url: before.url, directory: raw });
  if (String(result.canvas) !== String(base.canvas)) throw new Error("Landscape playfield dimensions changed");
  await pair(browser, raw + "ui-original", out + "ui-844", "ui-before-after", ["Overnight HUD", "UI remaster"]);
  await pair(browser, out + "ui-mockup", out + "ui-844", "ui-mockup-vs-build", ["Painted concept", "UI remaster"]);
  await capture(browser, 1280, 720, "ui-1280", { wave: true });
  const portrait = await capture(browser, 390, 844, "ui-portrait");
  const basePortrait = await capture(browser, 390, 844, "ui-original-portrait", { url: before.url, directory: raw });
  if (String(portrait.canvas) !== String(basePortrait.canvas)) throw new Error("Portrait playfield dimensions changed");
  await capture(browser, 844, 390, "ui-tag", { url: approved.url, approved: true, directory: raw });
  await pair(browser, raw + "ui-tag", out + "ui-844", "ui-approved-comparison", [APPROVED_TAG + " · tagged yard", "UI remaster · painted yard"]);
} finally {
  before.close();
  approved.close();
  await browser.close();
}
