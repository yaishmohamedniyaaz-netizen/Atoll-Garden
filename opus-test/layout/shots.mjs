// Screenshots the shipped layout at phone and desktop sizes, with Iloshi selected
import { launch, sleep } from "../cdp.mjs";
const b = await launch(9411);
try {
  for (const [w, h] of [[844, 390], [667, 375], [390, 844], [1280, 720]]) {
    await b.open(w, h);
    await sleep(500);
    await b.tapEl("#btn-broom"); await sleep(300);
    const over = await b.evaluate(`JSON.stringify([...document.querySelectorAll('.seed-dock > *, .shelf-plants > *, .hud-tools > *, .hud-menu > *')].map(e=>e.getBoundingClientRect()).filter(r=>r.width&&(r.right>innerWidth+0.5||r.bottom>innerHeight+0.5)).length)`);
    console.log(w + "x" + h, "offscreen:", over, "tool:", await b.evaluate(`document.querySelector('#btn-broom').getAttribute('aria-pressed')`));
    await b.shot(`opus-test/layout/B-${w}x${h}.png`);
  }
} finally { await b.close(); }
