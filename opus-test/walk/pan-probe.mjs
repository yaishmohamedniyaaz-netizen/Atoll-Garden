import { launch, sleep } from "../cdp.mjs";
const b = await launch(9403);
try {
  await b.open(874, 402);
  await b.evaluate(`(function(){const W=AtollGarden.World3D,orig=W.render;W.render=function(ctx,s){window.__s=s;if(window.__pan!==undefined){s.cameraPan=window.__pan;s.cameraTargetPan=window.__pan;}return orig.apply(this,arguments)};})()`);
  for (const p of [0, 1.5, 3, 4.5]) {
    await b.evaluate(`window.__pan=${p}`); await sleep(500);
    await b.shot(`opus-test/walk/pan-${p}.png`);
  }
} finally { await b.close(); }
