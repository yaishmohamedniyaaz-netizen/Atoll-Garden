// Controls check: pause by tap and keys, every HUD button reachable, in portrait and landscape,
// across rotations (also while paused and mid-modal), thumb-jitter taps still select, and a tap
// on Pause right after a drag still works.
import { launch, sleep, CELL_JS } from "./cdp.mjs";
const b = await launch(9396);
const res = []; const ok = (n, p, i = "") => { res.push(p); console.log(`${p ? "PASS" : "FAIL"}  ${n} ${i}`); };
const BTNS = ["#btn-pause", "#btn-mute", "#btn-almanac", "#btn-broom", "#btn-udhali", ".seed-card"];
const blocked = () => b.evaluate(`(function(){return ${JSON.stringify(BTNS)}.filter(function(s){const e=document.querySelector(s);const r=e.getBoundingClientRect();if(!r.width)return true;if(r.right>innerWidth+1||r.bottom>innerHeight+1||r.left<-1||r.top<-1)return true;const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !(t&&(t===e||e.contains(t)))})})()`);
const paused = () => b.evaluate(`document.getElementById('btn-pause').getAttribute('aria-pressed')==='true'`);
const sel = () => b.evaluate(`(document.querySelector('.seed-card.is-selected, .seed-card[aria-pressed=true]')||{}).dataset?.tool||null`);
const key = async (k, code) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code }); await sleep(250); };
async function rotate(w, h) { const land = w > h; await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: true, screenOrientation: { type: land ? "landscapePrimary" : "portraitPrimary", angle: land ? 90 : 0 } }); await sleep(700); }
async function jitterTap(s, dx) {
  const c = await b.evaluate(`(function(){const r=document.querySelectorAll('.seed-card')[${s}].getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
  await b.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c.x, y: c.y }] });
  await b.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: c.x + dx, y: c.y + dx / 2 }] });
  await sleep(40);
  await b.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(200);
}
try {
  await b.open(874, 402);
  for (const [w, h] of [[874, 402], [402, 874], [874, 402], [390, 844], [1280, 720], [402, 874]]) {
    await rotate(w, h);
    ok(`${w}x${h} all HUD buttons reachable`, (await blocked()).length === 0, JSON.stringify(await blocked()));
    await b.tapEl("#btn-pause"); await sleep(300);
    ok(`${w}x${h} tap pause`, await paused());
    await b.tapEl("#btn-resume-game"); await sleep(300);
    ok(`${w}x${h} tap resume`, !(await paused()));
  }
  // rotate while paused, resume in new orientation
  await b.tapEl("#btn-pause"); await sleep(300); await rotate(874, 402);
  await b.tapEl("#btn-resume-game"); await sleep(300);
  ok("rotate while paused then resume", !(await paused()));
  // rotate with the almanac open, close it, buttons back
  await b.tapEl("#btn-almanac"); await sleep(400); await rotate(402, 874);
  await b.tapEl("#modal-almanac .modal-close"); await sleep(400);
  ok("rotate with almanac open then close", (await b.evaluate(`document.getElementById('modal-almanac').hidden`)) && (await blocked()).length === 0);
  await b.tapEl("#btn-pause"); await sleep(300); ok("pause works after modal+rotate", await paused());
  await b.tapEl("#btn-resume-game"); await sleep(300);
  // keys
  await rotate(874, 402);
  await key("p", "KeyP"); ok("P pauses", await paused());
  await key("p", "KeyP"); ok("P resumes", !(await paused()));
  await key("Escape", "Escape"); ok("Esc pauses", await paused());
  await key(" ", "Space"); ok("Space resumes", !(await paused()));
  // jittery thumb tap selects the packet
  await jitterTap(2, 12);
  ok("12px-wobble thumb tap selects packet", (await sel()) !== null && (await sel()) === (await b.evaluate(`document.querySelectorAll('.seed-card')[2].dataset.tool`)), String(await sel()));
  // drag then immediately tap pause
  const from = await b.evaluate(`(function(){const r=document.querySelectorAll('.seed-card')[0].getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
  const to = await b.evaluate(`(function(){${CELL_JS};return cellClient(2,2)})()`);
  await b.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
  for (let i = 1; i <= 10; i++) { await b.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: from.x + (to.x - from.x) * i / 10, y: from.y + (to.y + 30 - from.y) * i / 10 }] }); await sleep(16); }
  await b.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(60);
  await b.tapEl("#btn-pause"); await sleep(300);
  ok("tap Pause right after a drag", await paused());
  ok("no JS errors", (await b.evaluate("window.__opusErrors")).length === 0, JSON.stringify(await b.evaluate("window.__opusErrors")));
} finally { await b.close(); }
const pass = res.every(Boolean); console.log(pass ? "ALL PASS" : "SOME FAIL"); process.exit(pass ? 0 : 1);
