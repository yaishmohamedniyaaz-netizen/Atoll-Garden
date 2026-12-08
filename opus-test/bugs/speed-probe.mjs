// Speed button: fits on phones, cycles, and really speeds the board
import { launch, sleep } from "../cdp.mjs";
const b = await launch(9408);
try {
  for (const [w, h, tag] of [[844, 390, "l"], [390, 844, "p"], [667, 375, "s"]]) {
    await b.open(w, h);
    await b.evaluate(`localStorage.removeItem('ag-speed')`);
    await b.evaluate(`(function(){const W=AtollGarden.World3D,orig=W.render;W.render=function(ctx,s){window.__s=s;return orig.apply(this,arguments)};})()`); await sleep(300);
    const rate = async () => { const a = await b.evaluate(`window.__s.prepRemaining`); await sleep(1000); return +(a - await b.evaluate(`window.__s.prepRemaining`)).toFixed(2); };
    const r1 = await rate();
    await b.tapEl("#btn-speed"); const r2 = await rate();
    await b.tapEl("#btn-speed"); const r3 = await rate();
    const box = await b.evaluate(`JSON.stringify([...document.querySelectorAll('.hud-menu-btn,#btn-speed')].map(e=>{const r=e.getBoundingClientRect();return [e.id,Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]}).concat([[ 'vw', innerWidth ]]))`);
    console.log(tag, "prep secs per real sec:", r1, r2, r3, "label", await b.evaluate(`document.getElementById('btn-speed-label').textContent`), box);
    await b.shot(`opus-test/bugs/speed-${tag}.png`);
    await b.tapEl("#btn-speed");
  }
} finally { await b.close(); }
