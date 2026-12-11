// Run with Node 22+ and local Chrome or Edge: node opus-test/check-rigs.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { once } from "node:events";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setTimeout as wait } from "node:timers/promises";
import { APPROVED_TAG, serveApprovedBoard } from "./approved-board.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = join(root, "opus-test", "rig-output");
const current = pathToFileURL(join(root, "index.html")).href + "?slots=99"; /* every plant in the bank, no choosing board */
const testChrome = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
].find(path => path && existsSync(path));
assert(testChrome, "Set CHROME_PATH to a Chromium browser");
mkdirSync(output, { recursive: true });
const profile = mkdtempSync(join(output, "chrome-"));
const chrome = spawn(testChrome, [
  "--headless=new", "--no-first-run", "--no-default-browser-check", "--mute-audio",
  "--remote-debugging-port=0", "--user-data-dir=" + profile, "about:blank"
], { stdio: "ignore" });

let ws, nextId = 0;
const pending = new Map();
function send(method, params = {}) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(Error("Browser did not answer " + method));
    }, 12_000);
    pending.set(id, { resolve, reject, timeout });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(fn, ...args) {
  const expression = "(" + fn + ")(..." + JSON.stringify(args) + ")";
  const { result, exceptionDetails } = await send("Runtime.evaluate", {
    expression, returnByValue: true, awaitPromise: true
  });
  if (exceptionDetails) throw Error(result.description || exceptionDetails.text);
  return result.value;
}

async function until(check, message, timeout = 6000) {
  const end = Date.now() + timeout;
  do {
    const result = await check();
    if (result) return result;
    await wait(40);
  } while (Date.now() < end);
  throw Error(message);
}

async function capture(name) {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(output, name), Buffer.from(data, "base64"));
  console.log("Saved " + join(output, name));
  return data;
}

async function openBoard(url, width, height, touch) {
  await send("Emulation.setDeviceMetricsOverride", {
    width, height, deviceScaleFactor: 1, mobile: touch,
    screenOrientation: { type: "landscapePrimary", angle: 90 }
  });
  await send("Emulation.setTouchEmulationEnabled", { enabled: touch });
  await send("Page.navigate", { url });
  await until(() => evaluate(() => Boolean(window.AtollGarden?.Sprites && document.querySelector(".seed-card"))),
    "Game failed to load");
  await evaluate(async () => {
    const AG = window.AtollGarden;
    const proof = window.__rigProof;
    const render = AG.World3D.render;
    AG.World3D.render = function (ctx, state, sprites) {
      proof.state = state;
      if (proof.still) {
        AG.World3D.setCameraPan(state.cameraTargetPan);
        state = { ...state, time: 4, hoverCell: null, hoverPoint: { x: -1, y: -1 }, banner: null };
      }
      render.call(this, ctx, state, sprites);
    };
    document.getElementById("btn-start-game").click();
    await proof.raf();
    await new Promise(function(res){var n=0;(function w(){var b=document.getElementById("btn-send-wave");if((b&&!b.hidden)||n++>900)return res(n);if(n%20===1&&document.querySelector(".app-shell.is-intro"))document.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}));if(window.__tick)window.__tick(4);setTimeout(w,16)})()});
    await proof.raf();
    proof.state.iru = 2000;
    proof.state.prepRemaining = 100;
    proof.state.cameraPan = proof.state.cameraTargetPan;
    AG.World3D.setCameraPan(proof.state.cameraPan);
  });
}

async function checkRigs() {
  const heights = { mirihi: 42, ruh: 80.4 /* 75.6 above ground (kurumba-scene check) + the sand mound below the anchor */, kashikeyo: 43.7 /* Dec 10: new painting, approved bigger by Yaish */, bilamagu: 58.8, mirus: 31.5, banbukeyo: 69.3, dhunburi: 33.6, kaashi: 36 };
  const rigs = await evaluate(expected => {
    const AG = window.AtollGarden;
    const results = [];
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const sample = (id, pose, time, quiet) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      AG.drawRigPreview(ctx, id, 256, 384, 4, pose, time, quiet);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let top = canvas.height, bottom = -1, left = canvas.width, right = -1;
      for (let i = 3; i < data.length; i += 4) {
        if (!data[i]) continue;
        const x = ((i - 3) / 4) % canvas.width;
        const y = Math.floor(i / 4 / canvas.width);
        top = Math.min(top, y); bottom = Math.max(bottom, y);
        left = Math.min(left, x); right = Math.max(right, x);
      }
      if (bottom < top || top === 0 || bottom === canvas.height - 1 || left === 0 || right === canvas.width - 1) {
        throw Error("Empty or clipped rig: " + id + " at " + JSON.stringify(pose));
      }
      return (bottom - top + 1) / 4;
    };
    for (const [id, rig] of Object.entries(AG.RIGS)) {
      const height = sample(id, {}, 0.4, false);
      for (const { pose, t } of rig.demo) {
        sample(id, pose, t, false);
        sample(id, pose, t, true);
      }
      const still = AG.Sprites.plants[id][0];
      const pixels = c => c.getContext("2d").getImageData(0, 0, still.w, still.h).data;
      const plain = pixels(still.canvas), flash = pixels(still.flash);
      let tinted = false;
      for (let i = 0; i < plain.length; i += 4) {
        if (plain[i + 3] !== flash[i + 3]) throw Error("Flash changed alpha: " + id);
        if (plain[i + 3] === 255) {
          for (let c = 0; c < 3; c++) {
            const want = plain[i + c] + 0.55 * (255 - plain[i + c]);
            if (Math.abs(flash[i + c] - want) > 2) throw Error("Incorrect flash tint: " + id);
            tinted ||= flash[i + c] > plain[i + c];
          }
        }
      }
      if (!tinted) throw Error("Missing white-tinted still: " + id);
      results.push({ id, height, expected: expected[id], poses: rig.demo.length });
    }
    return results;
  }, heights);
  assert(rigs.some(rig => rig.id === "ruh"), "Reference rig did not load");
  for (const { id, height, expected, poses } of rigs) {
    console.log(id + " idle " + height.toFixed(2) + " px / " + expected + " px; " + poses + " demo poses at both motion settings");
    assert(Math.abs(height - expected) <= expected * 0.06, id + " outside the STYLE.md height tolerance");
  }
  console.log("PASS rig poses, heights and still-frame hit tint (" + rigs.length + "/7 rigs registered)");
}

async function checkPortraitsAndMotion() {
  const seed = '.seed-card[data-tool="ruh"] canvas';
  const portraitMatches = (selector, dpr) => evaluate((selector, dpr) => {
    const canvas = document.querySelector(selector);
    const cssWidth = parseFloat(getComputedStyle(canvas).width);
    const style = getComputedStyle(canvas);
    const border = parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
    const ctx = canvas.getContext("2d");
    return canvas.width === Math.round((cssWidth - border) * dpr) &&
      ctx.imageSmoothingEnabled && style.imageRendering === "auto" &&
      ctx.getImageData(0, 0, canvas.width, canvas.height).data.some((value, i) => i % 4 === 3 && value);
  }, selector, dpr);
  await until(() => portraitMatches(seed, 1), "Seed portrait did not render at DPR 1");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 2, mobile: false });
  await until(() => portraitMatches(seed, 2), "Seed portrait did not repaint at DPR 2");
  await evaluate(() => document.getElementById("btn-almanac").click());
  await until(() => portraitMatches("#almanac-plants article:nth-child(2) canvas", 2), "Foth portrait did not render at DPR 2");
  await evaluate(() => document.querySelector("#modal-almanac .modal-close").click());
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  console.log("PASS seed portrait backing size at DPR 1 and 2, Foth at DPR 2, smoothing enabled");

  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  const motion = await evaluate(() => {
    const AG = window.AtollGarden;
    const proof = window.__rigProof;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 200;
    const ctx = canvas.getContext("2d");
    const draw = (pose, t, quiet) => {
      ctx.clearRect(0, 0, 200, 200);
      AG.drawRigPreview(ctx, "ruh", 100, 160, 1.5, pose, t, quiet);
      return canvas.toDataURL();
    };
    const quietIdle = draw({}, 0, true);
    const motion = {
      idleStill: quietIdle === draw({}, 1, true),
      idleMoves: draw({}, 0, false) !== draw({}, 1, false),
      actionDrawn: quietIdle !== draw({ animState: "windup", windupTimer: 0 }, 1, true),
      hitDrawn: quietIdle !== draw({ hitFlash: 0.1 }, 1, true)
    };
    document.querySelector('.seed-card[data-tool="ruh"]').click();
    proof.state.hoverCell = { row: 2, col: 3 };
    const rig = AG.RIGS.ruh;
    const drawRig = rig.draw;
    return new Promise(resolve => {
      rig.draw = function (ctx, x, y, scale, plant, t, quiet) {
        if (Math.abs(ctx.globalAlpha - 0.52) < 0.0001) {
          rig.draw = drawRig;
          resolve({ ...motion, ghostQuiet: quiet });
        }
        drawRig.call(this, ctx, x, y, scale, plant, t, quiet);
      };
    });
  });
  assert(Object.values(motion).every(Boolean), JSON.stringify(motion));
  await send("Emulation.setEmulatedMedia", { features: [] });
  console.log("PASS reduced-motion idle, action, hit flash and semitransparent rig ghost");
}

const board = [[1, 1], [2, 3], [2, 5], [4, 4], [1, 4], [3, 1], [3, 6]];
async function plantRoster(touch) {
  const order = await evaluate(() => window.AtollGarden.PLANT_ORDER);
  for (const [i, id] of order.entries()) {
    const [row, col] = board[i];
    const point = await evaluate((id, row, col) => {
      const AG = window.AtollGarden;
      document.querySelector('.seed-card[data-tool="' + id + '"]').click();
      const { x, z } = AG.World3D.cellToWorldCenter(row, col);
      const ground = AG.World3D.project(x, 0, z);
      const rect = document.getElementById("game-canvas").getBoundingClientRect();
      return { x: rect.left + (ground.x + (AtollGarden.VIEW||{padL:0,padR:0}).padL) / (AG.CONFIG.PIXEL_W + (AtollGarden.VIEW||{padL:0,padR:0}).padL + (AtollGarden.VIEW||{padL:0,padR:0}).padR) * rect.width,
        y: rect.top + ground.y / AG.CONFIG.PIXEL_H * rect.height };
    }, id, row, col);
    if (touch) {
      await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
      await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } else {
      await send("Input.dispatchMouseEvent", { type: "mousePressed", ...point, button: "left", clickCount: 1 });
      await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...point, button: "left", clickCount: 1 });
    }
    const planted = await evaluate((row, col) => window.__rigProof.state.grid[row][col]?.type, row, col);
    assert.equal(planted, id, "Plant at " + row + "," + col);
  }
  const count = await evaluate(() => {
    const proof = window.__rigProof;
    proof.still = true;
    proof.state.dialogPaused = true;
    proof.state.particles.length = 0;
    proof.state.plants.forEach((plant, i) => {
      plant.bobPhase = i / 3;
      plant.spawnPop = 0;
    });
    document.activeElement.blur();
    return proof.state.plants.length;
  });
  assert.equal(count, 7);
  await wait(80);
  console.log("PASS planted all seven species in matching cells");
}

async function benchmark() {
  const { frame, count, rigCount } = await evaluate(async () => {
    const proof = window.__rigProof;
    const AG = window.AtollGarden;
    const state = proof.state;
    const plants = state.plants.slice();
    proof.still = false;
    state.hoverCell = null;
    state.hoverPoint = { x: -1, y: -1 };
    // Fill the board from plants placed through the game and keep the fuses alive for the sample.
    for (let row = 0; row < state.grid.length; row++) {
      for (let col = 0; col < state.grid[row].length; col++) {
        if (state.grid[row][col]) continue;
        const { x, z } = AG.World3D.cellToWorldCenter(row, col);
        const i = row * state.grid[row].length + col;
        const plant = { ...plants[i % plants.length], id: state.nextId++, row, col, wx: x, wz: z, bobPhase: i / 3 };
        state.grid[row][col] = plant;
        state.plants.push(plant);
      }
    }
    for (const plant of state.plants) {
      if (AG.PLANT_DEFS[plant.type].fuseTime) plant.fuseTimer = 30;
    }
    state.dialogPaused = false;
    for (let i = 0; i < 30; i++) await proof.raf();
    proof.frame = [];
    while (proof.frame.length < 180) await proof.raf();
    const frame = proof.frame;
    proof.frame = null;
    return { frame, count: state.plants.length, rigCount: state.plants.filter(plant => AG.RIGS[plant.type]).length };
  });
  assert.equal(count, 40);
  const samples = frame.slice(0, 180).sort((a, b) => a - b);
  const mean = samples.reduce((sum, ms) => sum + ms, 0) / samples.length;
  const p95 = samples[Math.ceil(samples.length * 0.95) - 1];
  const median = (samples[89] + samples[90]) / 2;
  const max = samples.at(-1);
  console.log("Desktop " + count + " plants (" + rigCount + " rigged), 180 frames: mean " + mean.toFixed(2) +
    " ms, median " + median.toFixed(2) + " ms, p95 " + p95.toFixed(2) + " ms, max " + max.toFixed(2) + " ms");
  return max;
}

async function comparePhoneShots(approved, current) {
  const data = await evaluate(async (approved, current) => {
    const canvas = document.createElement("canvas");
    canvas.width = 844 * 2;
    canvas.height = 390;
    const ctx = canvas.getContext("2d");
    for (const [i, png] of [approved, current].entries()) {
      const image = new Image();
      image.src = "data:image/png;base64," + png;
      await image.decode();
      ctx.drawImage(image, 844 * i, 0);
    }
    return canvas.toDataURL().split(",")[1];
  }, approved, current);
  const path = join(output, "phone-comparison-approved-left.png");
  writeFileSync(path, Buffer.from(data, "base64"));
  console.log("Saved " + path + " (" + APPROVED_TAG + " on the left)");
}

let approved;
try {
  const portFile = join(profile, "DevToolsActivePort");
  const port = await until(() => existsSync(portFile) && readFileSync(portFile, "utf8").split(/\r?\n/)[0],
    "Browser did not open its local debug port");
  const targets = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
  ws = new WebSocket(targets.find(target => target.type === "page").webSocketDebuggerUrl);
  await once(ws, "open");
  ws.onmessage = event => {
    const { id, error, result } = JSON.parse(event.data);
    if (!pending.has(id)) return;
    const request = pending.get(id);
    pending.delete(id);
    clearTimeout(request.timeout);
    if (error) request.reject(Error(error.message));
    else request.resolve(result);
  };
  await send("Page.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: "(" + (() => {
      const raf = window.requestAnimationFrame.bind(window);
      const proof = window.__rigProof = { errors: [], raf: () => new Promise(resolve => raf(resolve)) };
      window.addEventListener("error", event => proof.errors.push(event.message));
      window.requestAnimationFrame = callback => raf(timestamp => {
        const start = performance.now();
        callback(timestamp);
        if (proof.frame) proof.frame.push(performance.now() - start);
      });
    }) + ")();"
  });

  await openBoard(current, 1280, 720, false);
  await checkRigs();
  await checkPortraitsAndMotion();
  await plantRoster(false);
  await capture("board-1280x720.png");
  const maxFrame = await benchmark();
  assert.deepEqual(await evaluate(() => window.__rigProof.errors), []);

  await openBoard(current, 844, 390, true);
  await plantRoster(true);
  const phone = await capture("board-844x390.png");
  assert.deepEqual(await evaluate(() => window.__rigProof.errors), []);

  approved = await serveApprovedBoard(root);
  await openBoard(approved.url, 844, 390, true);
  await plantRoster(true);
  const tagged = await capture("approved-844x390.png");
  assert.deepEqual(await evaluate(() => window.__rigProof.errors), []);
  await comparePhoneShots(tagged, phone);

  assert(maxFrame < 8, "All sampled desktop frame callbacks must be under 8 ms");
  console.log("ALL PASS");
} finally {
  approved?.close();
  ws?.close();
  if (chrome.exitCode === null) {
    const exited = once(chrome, "exit");
    chrome.kill();
    await exited;
  }
  await wait(300);
  if (resolve(profile).startsWith(resolve(output) + sep)) {
    rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 150 });
  }
}
