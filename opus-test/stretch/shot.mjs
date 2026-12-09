import { launch, sleep } from "../cdp.mjs";
const sizes = [[844,390],[932,430],[915,412],[740,360],[1000,450]];
const b = await launch(9413);
try {
  for (const [w,h] of sizes) {
    await b.open(w, h);
    await sleep(600);
    const r = await b.evaluate(`(function(){const c=document.getElementById('game-canvas');const R=c.getBoundingClientRect();const cs=getComputedStyle(c);return {w:R.width,h:R.height,ratio:(R.width/R.height).toFixed(3),cw:c.width,ch:c.height,fit:cs.objectFit}})()`);
    console.log(w,h,JSON.stringify(r));
    await b.shot(`opus-test/stretch/l-${w}x${h}.png`);
  }
} finally { await b.close(); }
