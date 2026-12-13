// Atoll Garden — Opus art-pass live check harness (no dependencies).
// Drives local Chrome headless over CDP: renders the real game, plants via real
// pointer/touch input at projected cell centres, verifies hit targets for all
// 40 cells, Iru debit, and pause/resume. Usage:
//   node opus-test/check.mjs [outPrefix] [--shots-only] [--reef]
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const outPrefix = process.argv[2] || "opus-test/out";
const CHROME = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
];
const PORT = 9347;
const profile = join(here, ".profile");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(process.env.ATOLL_CHROME || CHROME[0], [
  "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
  "--mute-audio", "--autoplay-policy=no-user-gesture-required",
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  "--window-size=1400,900", "about:blank"
], { stdio: "ignore" });

async function getJSON(path) {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}${path}`); return await r.json(); } catch { await sleep(250); }
  }
  throw new Error("chrome not reachable");
}

let ws, msgId = 0;
const pending = new Map();
function send(method, params = {}) {
  const id = ++msgId;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej, method }));
}
async function evaluate(expr) {
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error("eval failed: " + JSON.stringify(r.exceptionDetails).slice(0, 400));
  return r.result.value;
}
async function shot(file) {
  const r = await send("Page.captureScreenshot", { format: "png" });
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), Buffer.from(r.data, "base64"));
  return file;
}
async function tap(x, y, touch) {
  if (touch) {
    await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await sleep(40);
    await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } else {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await sleep(30);
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  }
  await sleep(120);
}
async function tapEl(sel, touch) {
  const c = await evaluate(`(function(){const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height,top:document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===e||e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}})()`);
  if (!c) throw new Error("missing " + sel);
  await tap(c.x, c.y, touch);
  return c;
}
const iru = () => evaluate(`parseInt(document.getElementById('hud-iru').textContent,10)`);

const CELL_JS = `function cellClient(row,col){const W=AtollGarden.World3D,cv=document.getElementById('game-canvas');const r=cv.getBoundingClientRect();const p=W.project(col+0.5,0,(row+0.5)*AtollGarden.CONFIG.CELL_Z);return {x:r.left+(p.x+(AtollGarden.VIEW||{padL:0,padR:0}).padL)/(640+(AtollGarden.VIEW||{padL:0,padR:0}).padL+(AtollGarden.VIEW||{padL:0,padR:0}).padR)*r.width,y:r.top+p.y/360*r.height,lx:p.x,ly:p.y};}`;

async function runViewport(name, width, height, touch, shotsOnly) {
  const report = { name, width, height, touch, checks: [] };
  const ok = (label, pass, detail) => { report.checks.push({ label, pass: !!pass, detail }); };
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: touch, screenOrientation: { type: width > height ? "landscapePrimary" : "portraitPrimary", angle: width > height ? 90 : 0 } });
  await send("Emulation.setTouchEmulationEnabled", { enabled: touch, maxTouchPoints: touch ? 5 : 1 });
  const url = pathToFileURL(join(root, "index.html"));
  url.searchParams.set("iru", "150");
  if (process.argv.includes("--reef")) url.searchParams.set("reef", "1");
  url.searchParams.set("t", Date.now());
  await send("Page.navigate", { url: url.href });
  await sleep(1500);
  await shot(`${outPrefix}-${name}-title.png`);
  const start = await tapEl("#btn-start-game", touch);
  ok("start button reachable", start.top);
  await sleep(300); await evaluate("new Promise(function(res){var n=0;(function w(){var b=document.getElementById(\"btn-send-wave\");if((b&&!b.hidden)||n++>900)return res(n);if(n%20===1&&document.querySelector(\".app-shell.is-intro\"))document.dispatchEvent(new KeyboardEvent(\"keydown\",{key:\"Enter\",bubbles:true}));if(window.__tick)window.__tick(4);setTimeout(w,16)})()})"); await sleep(300); // skip the level intro
  const layout = await evaluate(`(function(){const cv=document.getElementById('game-canvas').getBoundingClientRect();const dock=document.querySelector('.seed-dock').getBoundingClientRect();return {canvas:[cv.left,cv.top,cv.width,cv.height].map(Math.round),dock:[dock.left,dock.top,dock.width,dock.height].map(Math.round),scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight}})()`);
  report.layout = layout;
  ok("no page overflow", layout.scrollW <= width && layout.scrollH <= height, `${layout.scrollW}x${layout.scrollH}`);
  if (shotsOnly) { await shot(`${outPrefix}-${name}-live.png`); return report; }

  // Hit-target alignment for all 40 cells: topmost element is the canvas and
  // screenToCell maps the projected centre back to the same cell.
  const align = await evaluate(`(function(){${CELL_JS};const W=AtollGarden.World3D,cv=document.getElementById('game-canvas');const bad=[];for(let r=0;r<5;r++)for(let c=0;c<8;c++){const p=cellClient(r,c);const top=document.elementFromPoint(p.x,p.y);const back=W.screenToCell(p.lx,p.ly);if(top!==cv||!back||back.row!==r||back.col!==c)bad.push({r,c,top:top&&(top.id||top.className),back});}return bad;})()`);
  ok("40/40 cell centres hit canvas & round-trip", align.length === 0, align.slice(0, 6));

  // Plant Mirihi (default selection, 50) at row 2 col 1 via real input.
  const before = await iru();
  const c1 = await evaluate(`(function(){${CELL_JS};return cellClient(2,1)})()`);
  await tap(c1.x, c1.y, touch);
  await sleep(150);
  const after1 = await iru();
  ok("plant Mirihi r2c1 debits 50 Iru", before - after1 === 50, `${before} -> ${after1}`);

  // Select Kashikeyo (cost 50) from the seed rail and plant at the far-right, near
  // lane (row 4, col 7) — the cell closest to the wave plaque.
  const card = await tapEl('.seed-card[data-tool="kashikeyo"]', touch);
  ok("seed card reachable", card.top, `${Math.round(card.w)}x${Math.round(card.h)}`);
  const sel = await evaluate(`document.querySelector('.seed-card[data-tool="kashikeyo"]').classList.contains('is-selected')`);
  ok("seed card selects", sel);
  const c2 = await evaluate(`(function(){${CELL_JS};return cellClient(4,7)})()`);
  await tap(c2.x, c2.y, touch);
  await sleep(150);
  const after2 = await iru();
  ok("plant Kashikeyo r4c7 debits 50 Iru", after1 - after2 === 50, `${after1} -> ${after2}`);

  // Tapping an occupied cell must not debit.
  await tap(c2.x, c2.y, touch);
  await sleep(150);
  ok("occupied cell does not debit", (await iru()) === after2);

  // Secondary controls reachable & sized.
  const sizes = await evaluate(`['#btn-broom','#btn-udhali','#btn-almanac','#btn-mute','#btn-pause'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();const e=document.querySelector(s);const el=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {s,w:Math.round(r.width),h:Math.round(r.height),top:e===el||e.contains(el),name:(e.getAttribute('aria-label')||e.textContent).replace(/\\s+/g,' ').trim()}})`);
  ok("secondary controls reachable (>=30px, named)", sizes.every((s) => s.top && s.w >= 30 && s.h >= 30 && s.name), sizes);

  await sleep(400);
  await shot(`${outPrefix}-${name}-live.png`);

  // Pause / resume.
  await tapEl("#btn-pause", touch);
  await sleep(200);
  const paused = await evaluate(`({overlay:!document.getElementById('overlay-pause').hidden,pressed:document.getElementById('btn-pause').getAttribute('aria-pressed')})`);
  ok("pause opens menu", paused.overlay && paused.pressed === "true", paused);
  const iruP = await iru();
  await shot(`${outPrefix}-${name}-paused.png`);
  await sleep(600);
  ok("paused: Iru stable", (await iru()) === iruP);
  await tapEl("#btn-resume-game", touch);
  await sleep(250);
  const resumed = await evaluate(`({overlay:!document.getElementById('overlay-pause').hidden,pressed:document.getElementById('btn-pause').getAttribute('aria-pressed')})`);
  ok("resume closes menu", !resumed.overlay && resumed.pressed === "false", resumed);
  // Keyboard pause (Space) round-trip.
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: " ", code: "Space", windowsVirtualKeyCode: 32 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: " ", code: "Space", windowsVirtualKeyCode: 32 });
  await sleep(200);
  const kp = await evaluate(`!document.getElementById('overlay-pause').hidden`);
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: " ", code: "Space", windowsVirtualKeyCode: 32 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: " ", code: "Space", windowsVirtualKeyCode: 32 });
  await sleep(200);
  const kr = await evaluate(`document.getElementById('overlay-pause').hidden`);
  ok("Space pauses and resumes", kp && kr);
  const errs = await evaluate(`window.__opusErrors||[]`);
  ok("no page errors", errs.length === 0, errs);
  return report;
}

(async () => {
  const shotsOnly = process.argv.includes("--shots-only");
  try {
    const list = await getJSON("/json/list");
    const page = list.find((t) => t.type === "page");
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) {
        const p = pending.get(m.id); pending.delete(m.id);
        m.error ? p.rej(new Error(p.method + ": " + m.error.message)) : p.res(m.result);
      }
    };
    await send("Page.enable");
    await send("Runtime.enable");
    await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__opusErrors=[];addEventListener('error',e=>window.__opusErrors.push(String(e.message)));" });
    const vps = [["1280x720", 1280, 720, false], ["844x390", 844, 390, true], ["390x844", 390, 844, true]];
    const reports = [];
    for (const v of vps) reports.push(await runViewport(v[0], v[1], v[2], v[3], shotsOnly || v[0] === "390x844"));
    let fails = 0;
    for (const r of reports) {
      console.log(`\n== ${r.name} (${r.touch ? "touch" : "mouse"}) canvas=${JSON.stringify(r.layout.canvas)} dock=${JSON.stringify(r.layout.dock)}`);
      for (const c of r.checks) { if (!c.pass) fails++; console.log(`${c.pass ? "PASS" : "FAIL"}  ${c.label}${c.detail !== undefined && (!c.pass || typeof c.detail === "string") ? "  " + JSON.stringify(c.detail) : ""}`); }
    }
    console.log(`\n${fails ? fails + " FAILED" : "ALL PASS"}`);
    writeFileSync(join(root, `${outPrefix}-report.json`), JSON.stringify(reports, null, 2));
  } catch (e) {
    console.error(e);
  } finally {
    try { ws && ws.close(); } catch {}
    chrome.kill();
    await sleep(800);
    try { rmSync(profile, { recursive: true, force: true }); } catch {}
    process.exit(0);
  }
})();
