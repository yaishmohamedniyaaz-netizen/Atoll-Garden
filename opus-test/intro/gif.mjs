// Records the level intro into a GIF at real speed: node opus-test/intro/gif.mjs <out.gif> [w] [h]
process.env.KEEP_INTRO = "1";
import { launch, sleep } from "../cdp.mjs";
import { writeFileSync } from "fs";
import { createRequire } from "module";
const req = createRequire(process.env.GIFDIR + "/package.json");
const { GIFEncoder, quantize, applyPalette } = req("gifenc");
const canvasReq = createRequire(process.cwd() + "/tools/paint2rig/package.json");
const { loadImage, createCanvas } = canvasReq("@napi-rs/canvas");
const [out = "opus-test/intro/intro.gif", w = "874", h = "402"] = process.argv.slice(2);
const SLOW = 4;
const b = await launch(9406);
try {
  /* slow the game clock and every CSS animation/transition by SLOW so capture keeps up */
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `(function(){const raf=window.requestAnimationFrame.bind(window),pn=performance.now.bind(performance);let base=null;
    const map=function(ts){if(base===null)base=ts;return base+(ts-base)/${SLOW}};
    window.requestAnimationFrame=function(cb){return raf(function(ts){try{document.getAnimations().forEach(function(a){if(a.playbackRate!==1/${SLOW})a.playbackRate=1/${SLOW}})}catch(e){}cb(map(ts))})};
    performance.now=function(){return map(pn())};})()` });
  await b.open(+w, +h);
  const scale = 440 / +w;
  const clip = { x: 0, y: 0, width: +w, height: +h, scale };
  const frames = [];
  const t0 = Date.now();
  while (Date.now() - t0 < 10.2 * 1000 * SLOW) {
    const r = await b.send("Page.captureScreenshot", { format: "png", clip });
    frames.push({ at: Date.now(), png: Buffer.from(r.data, "base64") });
  }
  const gif = GIFEncoder();
  for (let i = 0; i < frames.length; i += 2) {
    const img = await loadImage(frames[i].png);
    const c = createCanvas(img.width, img.height); const g = c.getContext("2d"); g.drawImage(img, 0, 0);
    const { data, width, height } = g.getImageData(0, 0, img.width, img.height);
    const pal = quantize(data, 256); const idx = applyPalette(data, pal);
    const delay = Math.max(20, Math.round((i + 2 < frames.length ? frames[i + 2].at - frames[i].at : 1600) / SLOW / 10) * 10);
    gif.writeFrame(idx, width, height, { palette: pal, delay });
  }
  gif.finish(); writeFileSync(out, gif.bytes());
  console.log(frames.length, "frames,", (gif.bytes().length / 1e6).toFixed(1), "MB");
} finally { await b.close(); }
