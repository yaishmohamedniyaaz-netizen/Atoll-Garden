import { launch, sleep } from "../cdp.mjs";
const b = await launch(9415);
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__errs=[];addEventListener('error',e=>window.__errs.push(e.error&&e.error.stack||e.message))" });
  await b.open(844, 390);
  await sleep(500);
  console.log(await b.evaluate(`JSON.stringify(window.__errs.slice(0,2))`));
} finally { await b.close(); }
