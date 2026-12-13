// Tiny headless-Chrome CDP driver shared by the board screenshot scripts.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync, mkdtempSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
export const root = resolve(here, "..");
const CHROME = process.env.ATOLL_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
export const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function launch(port = 9377) {
  const tempProfiles = join(here, "rig-output");
  mkdirSync(tempProfiles, { recursive: true });
  const profile = mkdtempSync(join(tempProfiles, "chrome-"));
  const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--mute-audio", "--allow-file-access-from-files",
    `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--window-size=1400,900", "about:blank"], { stdio: "ignore" });
  async function getJSON(path) {
    for (let i = 0; i < 60; i++) {
      try { return await (await fetch(`http://127.0.0.1:${port}${path}`)).json(); } catch { await sleep(250); }
    }
    throw new Error("chrome not reachable");
  }
  const page = (await getJSON("/json/list")).find(t => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const b = pending.get(m.id); pending.delete(m.id); m.error ? b.rej(Error(m.error.message)) : b.res(m.result); }
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async expr => {
    const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error("eval failed: " + JSON.stringify(r.exceptionDetails).slice(0, 600));
    return r.result.value;
  };
  await send("Page.enable"); await send("Runtime.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__opusErrors=[];addEventListener('error',e=>window.__opusErrors.push(String(e.message)));" });
  const shot = async file => {
    const r = await send("Page.captureScreenshot", { format: "png" });
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), Buffer.from(r.data, "base64"));
    return file;
  };
  const tap = async (x, y) => {
    await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await sleep(40);
    await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await sleep(120);
  };
  const tapEl = async sel => {
    const c = await evaluate(`(function(){const e=document.querySelector(${JSON.stringify(sel)});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
    await tap(c.x, c.y);
  };
  const SKIP_INTRO = "new Promise(function(res){var n=0;(function w(){var b=document.getElementById(\"btn-send-wave\");if((b&&!b.hidden)||n++>900)return res(n);if(n%20===1&&document.querySelector(\".app-shell.is-intro\"))document.dispatchEvent(new KeyboardEvent(\"keydown\",{key:\"Enter\",bubbles:true}));if(window.__tick)window.__tick(4);setTimeout(w,16)})()})";
  async function open(width = 844, height = 390, url = pathToFileURL(join(root, "index.html")).href) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: Number(process.env.DSF || 1), mobile: true, screenOrientation: { type: "landscapePrimary", angle: 90 } });
    await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    await send("Page.navigate", { url: url + "?" + (process.env.STUDY ? "study=" + encodeURIComponent(process.env.STUDY) + "&" : "") + (process.env.BACKDROP ? "backdrop=" + process.env.BACKDROP + "&" : "") + (process.env.STYLE ? "style=" + process.env.STYLE + "&" : "") + (process.env.SLOTS ? "slots=" + process.env.SLOTS + "&" : "") + "t=" + Date.now() });
    await sleep(1500);
    await tapEl("#btn-start-game");
    if (process.env.KEEP_INTRO) { await sleep(400); return; }
    await sleep(300);
    await evaluate(SKIP_INTRO); /* tap past the level intro to plant time */
    await sleep(300);
  }
  const close = async () => { try { ws.close(); } catch {} chrome.kill(); await sleep(800); try { rmSync(profile, { recursive: true, force: true }); } catch {} };
  return { send, evaluate, shot, tap, tapEl, open, close };
}

export const CELL_JS = `function cellClient(row,col){const W=AtollGarden.World3D,cv=document.getElementById('game-canvas');const r=cv.getBoundingClientRect();const p=W.project(col+0.5,0,(row+0.5)*AtollGarden.CONFIG.CELL_Z);return {x:r.left+(p.x+(AtollGarden.VIEW||{padL:0,padR:0}).padL)/(640+(AtollGarden.VIEW||{padL:0,padR:0}).padL+(AtollGarden.VIEW||{padL:0,padR:0}).padR)*r.width,y:r.top+p.y/360*r.height,lx:p.x,ly:p.y};}`;
