import { launch, sleep } from "../cdp.mjs";
const b = await launch(9402);
try {
  await b.open(874, 402);
  await b.tapEl("#btn-almanac"); await sleep(500);
  await b.evaluate(`(function(){const t=[...document.querySelectorAll('.foth-tab')].find(x=>/spirit|handi|fureytha/i.test(x.textContent)||x.dataset.tab&&/spirit/i.test(x.dataset.tab));t&&t.click();})()`);
  await sleep(500);
  await b.shot("opus-test/walk/almanac-874x402.png");
  console.log(await b.evaluate("JSON.stringify(window.__opusErrors)"));
} finally { await b.close(); }
