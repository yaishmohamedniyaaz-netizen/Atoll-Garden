// Backdrop screenshot helper: node opus-test/overnight/shoot.mjs [out-prefix] [phase ...]
// Launches headless Chrome at 844x390, starts the game, plants all seven roster plants,
// forces the time-of-day palette per shot and saves PNGs.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const prefix = process.argv[2] || "opus-test/overnight/backdrop-";
const phases = process.argv.slice(3).length ? process.argv.slice(3) : ["hendhunu", "mendhuru", "hulhangu", "maghrib", "handhuvaru", "fireland"];
const PORT = 9377;
const profile = join(here, ".profile");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", "--disable-gpu", "--no-first-run", "--mute-audio", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--window-size=1400,900", "about:blank"], { stdio: "ignore" });
let ws, id = 0; const pend = new Map();
const send = (method, params = {}) => { const i = ++id; ws.send(JSON.stringify({ id: i, method, params })); return new Promise((res, rej) => pend.set(i, { res, rej })); };
const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; };
async function shot(f) { const r = await send("Page.captureScreenshot", { format: "png" }); mkdirSync(dirname(join(root, f)), { recursive: true }); writeFileSync(join(root, f), Buffer.from(r.data, "base64")); }
async function tap(x, y) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 }); await sleep(30); await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 }); await sleep(120); }
async function tapEl(sel) { const c = await ev(`(function(){const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`); await tap(c.x, c.y); }
const CELL = `function cellClient(row,col){const W=AtollGarden.World3D,cv=document.getElementById('game-canvas');const r=cv.getBoundingClientRect();const p=W.project(col+0.5,0,(row+0.5)*AtollGarden.CONFIG.CELL_Z);return {x:r.left+p.x/640*r.width,y:r.top+p.y/360*r.height};}`;
const roster = [["mirihi", 1, 1], ["ruh", 2, 3], ["kashikeyo", 2, 5], ["bilamagu", 4, 4], ["mirus", 1, 4], ["banbukeyo", 3, 1], ["dhunburi", 3, 6]];
(async () => {
  try {
    let page; for (let i = 0; i < 60 && !page; i++) { try { page = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === "page"); } catch { await sleep(250); } }
    ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const b = pend.get(m.id); pend.delete(m.id); m.error ? b.rej(Error(m.error.message)) : b.res(m.result); } };
    await send("Page.enable"); await send("Runtime.enable");
    await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__opusErrors=[];addEventListener('error',e=>window.__opusErrors.push(String(e.message)));" });
    await send("Emulation.setDeviceMetricsOverride", { width: +(process.env.VW||844), height: +(process.env.VH||390), deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: pathToFileURL(join(root, "index.html")).href + "?t=" + Date.now() }); await sleep(1500);
    if (process.env.TITLE) await shot(prefix + "title.png");
    await tapEl("#btn-start-game"); await sleep(2800);
    await ev(`(()=>{const W=AtollGarden.World3D,o=W.render;window.__force=null;W.render=function(c,s){if(!window.__fund&&s.phase==='prep'){s.iru=2000;window.__fund=true;} if(window.__force)s.currentWave.palette=window.__force; return o.apply(this,arguments)}})()`);
    await sleep(200);
    for (const [idn, r, c] of roster) { await tapEl(`[data-tool="${idn}"]`); const p = await ev(`(function(){${CELL};return cellClient(${r},${c})})()`); await tap(p.x, p.y); }
    await ev("document.activeElement.blur()");
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 500, y: 90 });
    for (const ph of phases) { await ev(`window.__force=${JSON.stringify(ph)}`); await sleep(2000); await shot(`${prefix}${ph}.png`); console.log("shot", ph); }
    console.log("errors", JSON.stringify(await ev("window.__opusErrors")));
  } catch (e) { console.error(e); process.exitCode = 1; } finally { chrome.kill(); }
})();
