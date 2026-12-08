// Records spirits walking on the real board into a GIF: node opus-test/walk/gif.mjs <type> <out.gif> [seconds]
import { launch, sleep } from "../cdp.mjs";
import { writeFileSync } from "fs";
import { createRequire } from "module";
const req = createRequire(process.env.GIFDIR + "/package.json");
const { GIFEncoder, quantize, applyPalette } = req("gifenc");
const canvasReq = createRequire(process.cwd() + "/tools/paint2rig/package.json");
const { loadImage, createCanvas } = canvasReq("@napi-rs/canvas");
const [type = "foolhu_dhigu_handi", out = "opus-test/walk/foolhu.gif", secs = "4.4", startWx = "7.2"] = process.argv.slice(2);
const b = await launch(9401);
try {
  await b.open(874, 402);
  await b.evaluate(`(function(){const W=AtollGarden.World3D,orig=W.render;W.render=function(ctx,s){window.__s=s;return orig.apply(this,arguments)};})()`);
  await sleep(300);
  // start the wave and wait for the first spirit, then turn the lane into our subject
  await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "g", code: "KeyG" });
  await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "g", code: "KeyG" });
  for (let i = 0; i < 80 && !(await b.evaluate("(window.__s&&window.__s.spirits.length)||0")); i++) await sleep(100);
  await b.evaluate(`(function(){const s=window.__s,k=s.spirits[0],D=AtollGarden.SPIRIT_DEFS[${JSON.stringify(type)}],Z=AtollGarden.CONFIG.CELL_Z;
    s.spirits.length=0;s.waveSpawns&&(s.waveSpawns.length=0);s.spawnCursor=1e9;
    [[1,${startWx},1.3],[3,${startWx}-0.6,4.1]].forEach(function(r){s.spirits.push(Object.assign({},k,{type:${JSON.stringify(type)},row:r[0],wz:(r[0]+0.5)*Z,wx:r[1],speed:D.speed,hp:D.hp,maxHp:D.hp,armor:D.armor||0,maxArmor:D.armor||0,animSeed:r[2],gaitLastWx:undefined,walkDist:0,gaitSpeed:0,paceT:undefined}))});})()`);
  await sleep(400);
  const SLOW = 4;
  await b.evaluate(`(function(){const raf=window.requestAnimationFrame.bind(window),pn=performance.now.bind(performance);let base=null;
    const map=function(ts){if(base===null)base=ts;return base+(ts-base)/${SLOW}};
    window.requestAnimationFrame=function(cb){return raf(function(ts){cb(map(ts))})};
    performance.now=function(){return map(pn())};})()`);
  const clip = { x: 300, y: 40, width: 574, height: 300, scale: 1.2 };
  const frames = [];
  const t0 = Date.now();
  while (Date.now() - t0 < Number(secs) * 1000 * SLOW) {
    const r = await b.send("Page.captureScreenshot", { format: "png", clip });
    frames.push({ at: Date.now(), png: Buffer.from(r.data, "base64") });
  }
  const gif = GIFEncoder();
  for (let i = 0; i < frames.length; i++) {
    const img = await loadImage(frames[i].png);
    const c = createCanvas(img.width, img.height); const g = c.getContext("2d"); g.drawImage(img, 0, 0);
    const { data, width, height } = g.getImageData(0, 0, img.width, img.height);
    const pal = quantize(data, 256); const idx = applyPalette(data, pal);
    const delay = Math.max(20, Math.round((i + 1 < frames.length ? frames[i + 1].at - frames[i].at : 160) / SLOW / 10) * 10);
    gif.writeFrame(idx, width, height, { palette: pal, delay });
  }
  /* contact sheet of every 4th frame for review */
  const pick = frames.filter((_, i) => i % 4 === 0).slice(0, 16);
  const first = await loadImage(pick[0].png);
  const cw = Math.round(first.width / 2), ch = Math.round(first.height / 2);
  const sheet = createCanvas(cw * 4, ch * Math.ceil(pick.length / 4)); const sg = sheet.getContext("2d");
  for (let i = 0; i < pick.length; i++) sg.drawImage(await loadImage(pick[i].png), (i % 4) * cw, Math.floor(i / 4) * ch, cw, ch);
  writeFileSync(out.replace(/.gif$/, "-sheet.png"), sheet.toBuffer("image/png"));
  gif.finish(); writeFileSync(out, gif.bytes());
  console.log(frames.length, "frames,", (gif.bytes().length / 1e6).toFixed(1), "MB");
} finally { await b.close(); }
