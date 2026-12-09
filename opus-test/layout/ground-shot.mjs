// Board with a few plants for judging the ground: node opus-test/layout/ground-shot.mjs <out.png> [backdrop]
import { launch, sleep } from "../cdp.mjs";
const [out = "opus-test/layout/ground.png", pal = ""] = process.argv.slice(2);
const b = await launch(9412);
try {
  await b.open(844, 390);
  await b.evaluate(`(function(){const W=AtollGarden.World3D,orig=W.render;W.render=function(ctx,s){window.__s=s;return orig.apply(this,arguments)};})()`);
  await sleep(300);
  await b.evaluate(`(function(){const s=window.__s;s.iru=5000;if("${pal}"&&s.currentWave){s.currentWave={...s.currentWave,palette:"${pal}"};}})()`);
  for (const [t, r, c] of [["mirihi",0,1],["ruh",1,2],["kashikeyo",2,4],["bilamagu",3,1],["mirus",4,5],["mirihi",2,0],["banbukeyo",1,6]]) {
    const p = await b.evaluate(`(function(){const AG=AtollGarden;document.querySelector('.seed-card[data-tool="${t}"]').click();const w=AG.World3D.cellToWorldCenter(${r},${c});const g=AG.World3D.project(w.x,0,w.z);const R=document.getElementById('game-canvas').getBoundingClientRect();return {x:R.left+(g.x+(AtollGarden.VIEW||{padL:0,padR:0}).padL)/(640+(AtollGarden.VIEW||{padL:0,padR:0}).padL+(AtollGarden.VIEW||{padL:0,padR:0}).padR)*R.width,y:R.top+g.y/AG.CONFIG.PIXEL_H*R.height}})()`);
    await b.tap(p.x, p.y);
  }
  await sleep(1500);
  await b.shot(out);
} finally { await b.close(); }
