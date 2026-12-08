// Drag & drop + screen-lock check: drags seed packets onto cells with touch and mouse,
// checks the page never scrolls or zooms, and saves a mid-drag shot.
import { launch, sleep, CELL_JS } from "./cdp.mjs";

const b = await launch(9391);
const results = [];
const ok = (name, pass, info = "") => { results.push(pass); console.log(`${pass ? "PASS" : "FAIL"}  ${name} ${info}`); };
const center = sel => b.evaluate(`(function(){const e=document.querySelector(${JSON.stringify(sel)});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
const cell = (r, c) => b.evaluate(`(function(){${CELL_JS};return cellClient(${r},${c})})()`);
const plantAt = (r, c) => b.evaluate(`(function(){const s=AtollGarden.__state||window.__agState;return null})()`);

async function touchDrag(from, to, lift, shot) {
  await b.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: from.x, y: from.y }] });
  const steps = 12;
  for (let i = 1; i <= steps; i++) {
    const x = from.x + (to.x - from.x) * i / steps, y = from.y + (to.y + lift - from.y) * i / steps;
    await b.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
    await sleep(16);
  }
  if (shot) await b.shot(shot);
  await b.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await sleep(250);
}
async function mouseDrag(from, to) {
  await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: from.x, y: from.y });
  await b.send("Input.dispatchMouseEvent", { type: "mousePressed", x: from.x, y: from.y, button: "left", clickCount: 1 });
  for (let i = 1; i <= 12; i++) {
    await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: from.x + (to.x - from.x) * i / 12, y: from.y + (to.y - from.y) * i / 12, button: "left", buttons: 1 });
    await sleep(16);
  }
  await b.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: to.x, y: to.y, button: "left", clickCount: 1 });
  await sleep(250);
}
const plantCount = () => b.evaluate(`document.querySelectorAll('#game-canvas').length && (window.__dragPlants ? window.__dragPlants() : null)`);

try {
  await b.open(874, 402);
  await b.evaluate(`window.__dragPlants=function(){return AtollGarden.__debugState?AtollGarden.__debugState().plants.length:-1}`);
  const iru0 = await b.evaluate(`Number(document.getElementById('hud-iru').textContent.replace(/\D/g,''))`);
  // touch: drag Mirihi to row 1 col 1 (finger lifted 30px above drop point is where the plant lands)
  const src = await center('.seed-card[data-tool="mirihi"]');
  const dst = await cell(1, 1);
  await touchDrag(src, dst, 30, "opus-test/browser-feel/mid-drag-874x402.png");
  const iru1 = await b.evaluate(`Number(document.getElementById('hud-iru').textContent.replace(/\D/g,''))`);
  ok("touch drag Mirihi onto board spends Iru", iru1 === iru0 - 50, `${iru0} -> ${iru1}`);
  // mouse: drag Kashikeyo (50) to row 3 col 2
  const src2 = await center('.seed-card[data-tool="kashikeyo"]');
  const dst2 = await cell(3, 2);
  await mouseDrag(src2, dst2);
  const iru2 = await b.evaluate(`Number(document.getElementById('hud-iru').textContent.replace(/\D/g,''))`);
  ok("mouse drag Kashikeyo onto board spends Iru", iru2 === iru1 - 50, `${iru1} -> ${iru2}`);
  ok("no drag ghost left behind", (await b.evaluate(`document.querySelectorAll('.drag-ghost').length`)) === 0);
  // drag off the board: nothing spent
  const src3 = await center('.seed-card[data-tool="mirihi"]');
  await touchDrag(src3, { x: src3.x + 10, y: src3.y - 60 }, 0);
  const iru3 = await b.evaluate(`Number(document.getElementById('hud-iru').textContent.replace(/\D/g,''))`);
  ok("dropping off the board spends nothing", iru3 === iru2, `${iru2} -> ${iru3}`);
  // screen lock: try to scroll the page with a swipe
  const c = await cell(2, 4);
  await touchDrag(c, { x: c.x, y: c.y - 150 }, 0);
  const scroll = await b.evaluate(`[scrollX, scrollY, document.documentElement.scrollTop, document.body.scrollTop, visualViewport.scale]`);
  ok("page does not scroll or zoom", scroll[0] === 0 && scroll[1] === 0 && scroll[2] === 0 && scroll[3] === 0 && scroll[4] === 1, JSON.stringify(scroll));
  const errs = await b.evaluate(`window.__opusErrors`);
  ok("no page errors", errs.length === 0, JSON.stringify(errs));
  await b.shot("opus-test/browser-feel/after-drag-874x402.png");
} finally {
  await b.close();
}
console.log(results.every(Boolean) ? "\nALL PASS" : "\nSOME FAILED");
process.exit(results.every(Boolean) ? 0 : 1);
