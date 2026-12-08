// Screenshots the level intro at fixed intro-clock moments: node opus-test/intro/probe.mjs [w] [h] [tag]
process.env.KEEP_INTRO = "1";
import { launch, sleep } from "../cdp.mjs";
const [w = "874", h = "402", tag = "l"] = process.argv.slice(2);
const b = await launch(9405);
try {
  await b.evaluate(`1`);
  await b.open(+w, +h);
  await b.evaluate(`(function(){const W=AtollGarden.World3D,orig=W.render;W.render=function(ctx,s){window.__s=s;return orig.apply(this,arguments)};})()`);
  const marks = [0.4, 1.6, 2.8, 4.2, 5.4, 6.2, 6.7, 7.3, 7.9, 9.2];
  for (const m of marks) {
    for (let i = 0; i < 400; i++) {
      const t = await b.evaluate(`window.__s ? (window.__s.phase === 'intro' ? window.__s.introT : 99) : -1`);
      if (t >= m) break;
      await sleep(15);
    }
    const info = await b.evaluate(`(function(){var s=document.getElementById('stage-callout');return JSON.stringify({t:+(window.__s.introT||0).toFixed(2),phase:window.__s.phase,pan:+window.__s.cameraPan.toFixed(2),callout:s.hidden?'':s.querySelector('.callout-text').textContent})})()`);
    console.log(m, info);
    await b.shot(`opus-test/intro/${tag}-${String(m).replace('.', '_')}.png`);
  }
} finally { await b.close(); }
