// Cold-start probe: serves the repo over local HTTP (uncompressed), throttles to 12 Mbps / 40 ms,
// counts bytes and times how long until a Start click actually starts the game.
//   node opus-test/overnight/measure-load.mjs
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { launch, root, sleep } from "../cdp.mjs";
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".ttf": "font/ttf", ".webmanifest": "application/json" };
const srv = http.createServer((q, r) => {
  const p = join(root, decodeURIComponent(q.url.split("?")[0]).replace(/^\/$/, "/index.html"));
  if (!existsSync(p) || !statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": types[extname(p)] || "application/octet-stream", "cache-control": "no-store" }); r.end(readFileSync(p));
}).listen(8765);
const c = await launch(9391);
try {
  let bytes = 0, n = 0;
  const { send, evaluate } = c;
  await send("Network.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Network.emulateNetworkConditions", { offline: false, latency: 40, downloadThroughput: 12e6 / 8, uploadThroughput: 12e6 / 8 });
  await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
  const t0 = Date.now();
  await send("Page.navigate", { url: "http://localhost:8765/index.html?t=" + t0 });
  let started = null;
  while (Date.now() - t0 < 60000) {
    await sleep(100);
    try {
      started = await evaluate(`(function(){const b=document.getElementById('btn-start-game');if(!b)return false;b.click();return !document.querySelector('.app-shell').classList.contains('is-title-phase')})()`);
    } catch { started = false; }
    if (started) break;
  }
  const ms = Date.now() - t0;
  const res = await evaluate(`performance.getEntriesByType('resource').reduce((a,e)=>{a.bytes+=e.encodedBodySize;a.n++;return a},{bytes:0,n:0})`);
  console.log(JSON.stringify({ startWorksAfterMs: started ? ms : null, requests: res.n, MiB: +(res.bytes / 1048576).toFixed(2) }));
} finally { srv.close(); await c.close(); process.exit(0); }
