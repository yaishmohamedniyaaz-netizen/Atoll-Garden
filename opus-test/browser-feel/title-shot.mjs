import { launch, sleep } from "../cdp.mjs";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { root } from "../cdp.mjs";
const b = await launch(9392);
for (const [w, h, f] of [[874, 402, "title-874x402.png"], [390, 844, "title-portrait.png"], [1280, 720, "title-1280.png"]]) {
  await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 1000, screenOrientation: { type: w > h ? "landscapePrimary" : "portraitPrimary", angle: w > h ? 90 : 0 } });
  await b.send("Page.navigate", { url: pathToFileURL(join(root, "index.html")).href + "?t=" + Date.now() });
  await sleep(2500);
  await b.shot("opus-test/browser-feel/" + f);
}
await b.close();
