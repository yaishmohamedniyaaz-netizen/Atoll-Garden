// Saves the game canvas at its full internal resolution: node opus-test/layout/canvas-grab.mjs <out.png>
import { launch, sleep } from "../cdp.mjs";
import { writeFileSync } from "fs";
const [out = "opus-test/layout/canvas.png"] = process.argv.slice(2);
const b = await launch(9413);
try {
  await b.open(844, 390);
  await b.evaluate(`(function(){const W=AtollGarden.World3D,orig=W.render;W.render=function(ctx,s){window.__s=s;return orig.apply(this,arguments)};})()`);
  await sleep(300);
  await b.evaluate(`window.__s.iru=5000`);
  for (const [t, r, c] of [["mirihi",0,1],["ruh",1,2],["kashikeyo",2,4],["bilamagu",3,1],["mirus",4,5],["mirihi",2,0],["banbukeyo",1,6]]) {
    const p = await b.evaluate(`(function(){const AG=AtollGarden;document.querySelector('.seed-card[data-tool="${t}"]').click();const w=AG.World3D.cellToWorldCenter(${r},${c});const g=AG.World3D.project(w.x,0,w.z);const R=document.getElementById('game-canvas').getBoundingClientRect();return {x:R.left+g.x/AG.CONFIG.PIXEL_W*R.width,y:R.top+g.y/AG.CONFIG.PIXEL_H*R.height}})()`);
    await b.tap(p.x, p.y);
  }
  await sleep(1500);
  await b.send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
  await sleep(800);
  const r = await b.send("Page.captureScreenshot", { format: "png", clip: { x: 150, y: 150, width: 560, height: 240, scale: 1 } });
  writeFileSync(out, Buffer.from(r.data, "base64"));
} finally { await b.close(); }
