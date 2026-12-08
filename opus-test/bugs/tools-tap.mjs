// Touch-taps the broom and udhali buttons on phone sizes and reports what got selected
import { launch, sleep } from "../cdp.mjs";
const b = await launch(9407);
try {
  for (const [w, h] of [[844, 390], [390, 844], [667, 375]]) {
    await b.open(w, h);
    await b.evaluate(`(function(){const W=AtollGarden.World3D,orig=W.render;W.render=function(ctx,s){window.__s=s;return orig.apply(this,arguments)};})()`);
    for (const sel of ["#btn-broom", "#btn-udhali"]) {
      const r = await b.evaluate(`(function(){const e=document.querySelector('${sel}').getBoundingClientRect();const x=e.left+e.width/2,y=e.top+e.height/2;const top=document.elementFromPoint(x,y);return JSON.stringify({rect:[e.left,e.top,e.width,e.height].map(Math.round),top:top&&(top.id||top.className.baseVal||top.className)})})()`);
      await b.tapEl(sel);
      await sleep(250);
      const tool = await b.evaluate(`window.__s.selectedTool`);
      console.log(w + "x" + h, sel, r, "->", tool);
      await b.evaluate(`window.__s.selectedTool='mirihi'`);
    }
  }
} finally { await b.close(); }
