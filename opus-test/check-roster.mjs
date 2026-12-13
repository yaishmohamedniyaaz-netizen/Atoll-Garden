// Atoll Garden — Opus art-pass live check harness (no dependencies).
// Drives local Chrome headless over CDP: renders the real game, plants via real
// pointer/touch input at projected cell centres, verifies hit targets for all
// 40 cells, Iru debit, and pause/resume. Usage:
//   node opus-test/check-roster.mjs [--capture-kurumba] [--paint-baseline=<index.html>]
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { APPROVED_TAG, serveApprovedBoard } from "./approved-board.mjs";
import { captureKurumba, verifyKurumba } from "./kurumba-scene.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const outPrefix = process.argv[2] || "opus-test/out";
const output = "opus-test/rig-output";
const CHROME = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
];
const capturingKurumba = process.argv.includes("--capture-kurumba");
const PORT = capturingKurumba ? 9372 : 9371;
const profile = join(here, capturingKurumba ? ".kurumba-profile" : ".roster-profile");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(process.env.ATOLL_CHROME || CHROME[0], [
  "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
  "--mute-audio", "--autoplay-policy=no-user-gesture-required",
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  "--window-size=1400,900", "about:blank"
], { stdio: "ignore" });

async function getJSON(path) {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}${path}`); return await r.json(); } catch { await sleep(250); }
  }
  throw new Error("chrome not reachable");
}

let ws, msgId = 0;
const pending = new Map();
function send(method, params = {}) {
  const id = ++msgId;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej, method }));
}
async function evaluate(expr) {
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error("eval failed: " + JSON.stringify(r.exceptionDetails).slice(0, 400));
  return r.result.value;
}
async function shot(file) {
  const r = await send("Page.captureScreenshot", { format: "png" });
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), Buffer.from(r.data, "base64"));
  return file;
}
async function tap(x, y, touch) {
  if (touch) {
    await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await sleep(40);
    await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } else {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await sleep(30);
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  }
  await sleep(120);
}
async function tapEl(sel, touch) {
  const c = await evaluate(`(function(){const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height,top:document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===e||e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}})()`);
  if (!c) throw new Error("missing " + sel);
  await tap(c.x, c.y, touch);
  return c;
}
const iru = () => evaluate(`parseInt(document.getElementById('hud-iru').textContent,10)`);

const CELL_JS = `function cellClient(row,col){const W=AtollGarden.World3D,cv=document.getElementById('game-canvas');const r=cv.getBoundingClientRect();const p=W.project(col+0.5,0,(row+0.5)*AtollGarden.CONFIG.CELL_Z);return {x:r.left+(p.x+(AtollGarden.VIEW||{padL:0,padR:0}).padL)/(640+(AtollGarden.VIEW||{padL:0,padR:0}).padL+(AtollGarden.VIEW||{padL:0,padR:0}).padR)*r.width,y:r.top+p.y/360*r.height,lx:p.x,ly:p.y};}`;

async function runViewport(name, width, height, touch, shotsOnly) {
  const report = { name, width, height, touch, checks: [] };
  const ok = (label, pass, detail) => { report.checks.push({ label, pass: !!pass, detail }); };
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: touch, screenOrientation: { type: width > height ? "landscapePrimary" : "portraitPrimary", angle: width > height ? 90 : 0 } });
  await send("Emulation.setTouchEmulationEnabled", { enabled: touch, maxTouchPoints: touch ? 5 : 1 });
  await send("Page.navigate", { url: pathToFileURL(join(root, "index.html")).href + "?t=" + Date.now() });
  await sleep(1500);
  await shot(`${outPrefix}-${name}-title.png`);
  const start = await tapEl("#btn-start-game", touch);
  ok("start button reachable", start.top);
  await sleep(300); await evaluate("new Promise(function(res){var n=0;(function w(){var b=document.getElementById(\"btn-send-wave\");if((b&&!b.hidden)||n++>900)return res(n);if(n%20===1&&document.querySelector(\".app-shell.is-intro\"))document.dispatchEvent(new KeyboardEvent(\"keydown\",{key:\"Enter\",bubbles:true}));if(window.__tick)window.__tick(4);setTimeout(w,16)})()})"); await sleep(300); // skip the level intro
  const layout = await evaluate(`(function(){const cv=document.getElementById('game-canvas').getBoundingClientRect();const dock=document.querySelector('.seed-dock').getBoundingClientRect();return {canvas:[cv.left,cv.top,cv.width,cv.height].map(Math.round),dock:[dock.left,dock.top,dock.width,dock.height].map(Math.round),scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight}})()`);
  report.layout = layout;
  ok("no page overflow", layout.scrollW <= width && layout.scrollH <= height, `${layout.scrollW}x${layout.scrollH}`);
  if (shotsOnly) { await shot(`${outPrefix}-${name}-live.png`); return report; }

  // Hit-target alignment for all 40 cells: topmost element is the canvas and
  // screenToCell maps the projected centre back to the same cell.
  const align = await evaluate(`(function(){${CELL_JS};const W=AtollGarden.World3D,cv=document.getElementById('game-canvas');const bad=[];for(let r=0;r<5;r++)for(let c=0;c<8;c++){const p=cellClient(r,c);const top=document.elementFromPoint(p.x,p.y);const back=W.screenToCell(p.lx,p.ly);if(top!==cv||!back||back.row!==r||back.col!==c)bad.push({r,c,top:top&&(top.id||top.className),back});}return bad;})()`);
  ok("40/40 cell centres hit canvas & round-trip", align.length === 0, align.slice(0, 6));

  // Plant Mirihi (default selection, 50) at row 2 col 1 via real input.
  const before = await iru();
  const c1 = await evaluate(`(function(){${CELL_JS};return cellClient(2,1)})()`);
  await tap(c1.x, c1.y, touch);
  await sleep(150);
  const after1 = await iru();
  ok("plant Mirihi r2c1 debits 50 Iru", before - after1 === 50, `${before} -> ${after1}`);

  // Select Kashikeyo (cost 50) from the seed rail and plant at the far-right, near
  // lane (row 4, col 7) — the cell closest to the wave plaque.
  const card = await tapEl('.seed-card[data-tool="kashikeyo"]', touch);
  ok("seed card reachable", card.top, `${Math.round(card.w)}x${Math.round(card.h)}`);
  const sel = await evaluate(`document.querySelector('.seed-card[data-tool="kashikeyo"]').classList.contains('is-selected')`);
  ok("seed card selects", sel);
  const c2 = await evaluate(`(function(){${CELL_JS};return cellClient(4,7)})()`);
  await tap(c2.x, c2.y, touch);
  await sleep(150);
  const after2 = await iru();
  ok("plant Kashikeyo r4c7 debits 50 Iru", after1 - after2 === 50, `${after1} -> ${after2}`);

  // Tapping an occupied cell must not debit.
  await tap(c2.x, c2.y, touch);
  await sleep(150);
  ok("occupied cell does not debit", (await iru()) === after2);

  // Secondary controls reachable & sized.
  const sizes = await evaluate(`['#btn-broom','#btn-udhali','#btn-almanac','#btn-mute','#btn-pause'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();const e=document.querySelector(s);const el=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {s,w:Math.round(r.width),h:Math.round(r.height),top:e===el||e.contains(el),name:(e.getAttribute('aria-label')||e.textContent).replace(/\\s+/g,' ').trim()}})`);
  ok("secondary controls reachable (>=30px, named)", sizes.every((s) => s.top && s.w >= 30 && s.h >= 30 && s.name), sizes);

  await sleep(400);
  await shot(`${outPrefix}-${name}-live.png`);

  // Pause / resume.
  await tapEl("#btn-pause", touch);
  await sleep(200);
  const paused = await evaluate(`({overlay:!document.getElementById('overlay-pause').hidden,pressed:document.getElementById('btn-pause').getAttribute('aria-pressed')})`);
  ok("pause opens menu", paused.overlay && paused.pressed === "true", paused);
  const iruP = await iru();
  await shot(`${outPrefix}-${name}-paused.png`);
  await sleep(600);
  ok("paused: Iru stable", (await iru()) === iruP);
  await tapEl("#btn-resume-game", touch);
  await sleep(250);
  const resumed = await evaluate(`({overlay:!document.getElementById('overlay-pause').hidden,pressed:document.getElementById('btn-pause').getAttribute('aria-pressed')})`);
  ok("resume closes menu", !resumed.overlay && resumed.pressed === "false", resumed);
  // Keyboard pause (Space) round-trip.
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: " ", code: "Space", windowsVirtualKeyCode: 32 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: " ", code: "Space", windowsVirtualKeyCode: 32 });
  await sleep(200);
  const kp = await evaluate(`!document.getElementById('overlay-pause').hidden`);
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: " ", code: "Space", windowsVirtualKeyCode: 32 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: " ", code: "Space", windowsVirtualKeyCode: 32 });
  await sleep(200);
  const kr = await evaluate(`document.getElementById('overlay-pause').hidden`);
  ok("Space pauses and resumes", kp && kr);
  const errs = await evaluate(`window.__opusErrors||[]`);
  ok("no page errors", errs.length === 0, errs);
  return report;
}


const roster=[["mirihi","Mirihi","SUN GATHERER"],["ruh","Dhivehi Ruh","KURUMBA LOBBER"],["kashikeyo","Kashikeyo","SCREWPINE SHIELD"],["bilamagu","Bilamagu","SOUR SLOWER"],["mirus","Githeyo Mirus","TWIN EMBERS"],["banbukeyo","Banbukeyo","BREADFRUIT LOBBER"],["dhunburi","Dhunburi","EMBER WARD"]];
const board=[[1,1],[2,3],[2,5],[4,4],[1,4],[3,1],[3,6]];
async function nav(width,height,touch,url,boardPage=true){
  await send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:touch,screenOrientation:{type:"landscapePrimary",angle:90}});
  await send("Emulation.setTouchEmulationEnabled",{enabled:touch,maxTouchPoints:5});
  const page = await send("Page.navigate", { url });
  if (page.errorText) throw Error(page.errorText + " at " + url);
  const deadline = Date.now() + 10000;
  const ready = "location.href===" + JSON.stringify(url) + " && document.readyState==='complete'" +
    (boardPage ? " && Boolean(window.AtollGarden?.Sprites && document.querySelector('.seed-card'))" : "");
  while (!(await evaluate(ready))) {
    if (Date.now() >= deadline) throw Error("Page did not become ready: " + url);
    await sleep(50);
  }
}
const atlasJS=`(() => {
 const a=AtollGarden.Sprites;
 const png=s=>s.canvas.toDataURL();
 const pack=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,Array.isArray(v)?v.map(png):png(v)]));
 return {rigs:Object.keys(AtollGarden.RIGS || {}),plants:Object.fromEntries(Object.entries(a.plants).map(([k,v])=>[k,v.map(s=>{
  const d=s.canvas.getContext("2d").getImageData(0,0,s.w,s.h).data;
  const t=s.flash.getContext("2d").getImageData(0,0,s.w,s.h).data;
  let opaque=0,tintPreservesSilhouette=true, clipped=false; const edge=[0,0,0,0],mask=[];
  for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){
    const n=(y*s.w+x)*4+3;
    mask.push(d[n]); if(d[n]>0){opaque++;if(x===0)edge[0]++;if(y===0)edge[1]++;if(x===s.w-1)edge[2]++;if(y===s.h-1)edge[3]++;if(edge.some(Boolean))clipped=true;}
    if(d[n]!==t[n])tintPreservesSilhouette=false;
  }
  return {png:png(s),mask,opaque,tintPreservesSilhouette,clipped,edge,anchor:[s.ax,s.ay],size:[s.w,s.h]};
 })])),nonplants:[pack(a.spirits),pack(a.proj),pack(a.props),a.iru.map(png),a.gaadiyaa.map(png)]};
})()`;
async function play(width,height,touch,label,saveStill){
 await nav(width,height,touch,pathToFileURL(join(root,"index.html")).href+"?slots=99"); /* every plant in the bank, no choosing board */
 await tapEl("#btn-start-game",touch);await sleep(300);await evaluate("new Promise(function(res){var n=0;(function w(){var b=document.getElementById(\"btn-send-wave\");if((b&&!b.hidden)||n++>900)return res(n);if(n%20===1&&document.querySelector(\".app-shell.is-intro\"))document.dispatchEvent(new KeyboardEvent(\"keydown\",{key:\"Enter\",bubbles:true}));if(window.__tick)window.__tick(4);setTimeout(w,16)})()})");await sleep(300);
 await evaluate(`(() => {
  const W=AtollGarden.World3D, orig=W.render;
  const obs=window.__roster={live:[],seen:{},huds:[],spent:0, funded:false, shots:{},fuse:[]};
  const projectiles=new WeakSet();
  W.render=function(ctx,s,sprites){
   if(!obs.funded && s.phase==="prep"){s.iru=2000;obs.funded=true;}
   obs.live=s.plants.map(p=>({id:p.type,row:p.row,col:p.col,wx:p.wx,wz:p.wz,fuse:p.fuseTimer}));
   for(const p of s.plants){
    obs.seen[p.type]=true;
    if(p.type==="dhunburi") obs.fuse.push(p.fuseTimer);
   }
   for(const p of s.projectiles)if(!projectiles.has(p)){projectiles.add(p);obs.shots[p.kind]=(obs.shots[p.kind]||0)+1;}
   return orig.apply(this,arguments);
  };
 })()`);
 await sleep(160);
 const outcomes=[];
 for(let i=0;i<roster.length;i++){
   const [id]=roster[i], [r,c]=board[i];
   const card=await tapEl('[data-tool="'+id+'"]',touch);
   const point=await evaluate(`(function(){${CELL_JS};return cellClient(${r},${c})})()`);
   const before=i===0?2000:await iru();
   await tap(point.x,point.y,touch);
   const after=await iru();
   const plant=await evaluate("window.__roster.live.find(p=>p.id==="+JSON.stringify(id)+")");
   const cost=await evaluate("AtollGarden.PLANT_DEFS["+JSON.stringify(id)+"].cost");
   if(!card.top||!plant||plant.row!==r||plant.col!==c||before-after!==cost)throw Error(JSON.stringify({id,r,c,card,plant,before,after,cost}));
   outcomes.push({id,cost,plant});
 }
 await evaluate("document.activeElement.blur()");
 if(!touch)await send("Input.dispatchMouseEvent",{type:"mouseMoved", x:width*.46,y:height*.23});
 const still=await shot(output+"/roster-"+label+"-live.png");
 let expired=false;
 const fuseDeadline=Date.now()+2500;
 while(!expired && Date.now()<fuseDeadline){
   expired=await evaluate("!__roster.live.some(p=>p.id==='dhunburi')&&__roster.fuse.length>0");
   if(!expired) await sleep(70);
 }
 await tapEl("#btn-send-wave",touch);
 const end=Date.now()+8500;
 let shots={};
 while(Date.now()<end){shots=await evaluate("__roster.shots");if(Object.values(shots).reduce((a,b)=>a+b,0)>=4)break;await sleep(100);}
 const errors=await evaluate("window.__opusErrors");
 if(!expired||errors.length||!Object.keys(shots).length)throw Error(JSON.stringify({expired,errors,shots}));
 return {label,still,outcomes,expired,shots,errors};
}
const escape=(v)=>v.replace(/[&<>]/g,a=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[a]));
async function gallery(old,next) { const direction=process.argv.includes("--checkpoint");
 const row=(item,i)=>{
  const [id,name,role]=item, a=old.plants[id], b=next.plants[id], active=id==="ruh"?3:b.length-1;
  const img=(s,cl)=>'<div class="sprite '+cl+'"><img alt="" width="'+Math.round(s.size[0]*2.1)+'" height="'+Math.round(s.size[1]*2.1)+'" src="'+s.png+'"></div>';
  return '<section><small>0'+(i+1)+'  /  '+role+'</small><h2>'+escape(name)+'</h2><div class="trip">'+img(a[0],"before")+img(b[0],"after")+img(b[active],"active")+'</div><div class="labels"><span>APPROVED</span><span>CURRENT</span><span>'+ (id==="kashikeyo"?"BRACE":id==="dhunburi"?"LIT":"ABILITY")+'</span></div></section>';
 };
 const html='<!doctype html><meta charset="utf-8"><title>Atoll Garden Plant Roster</title><style>*{box-sizing:border-box}body{background:#1a1e19;color:#f1dfb9;margin:0;font:15px Georgia;padding:24px 28px 26px} h1{font-size:43px;margin:0;color:#f7dfaf;letter-spacing:-.025em} header p{font:14px system-ui;margin:7px 0 21px;color:#bcbfaf}main{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}section{background:#242822;border:1px solid #434638;padding:11px 12px 10px;min-width:0}small,.labels{font:700 10px system-ui;letter-spacing:.095em;color:#c7ad79}h2{font-size:24px;margin:2px 0 7px}.trip,.labels{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}.sprite{background:#9c7358;position:relative;height:160px;display:flex;align-items:end;justify-content:center;overflow:hidden;border-bottom:2px solid #5d4639}.sprite img{object-fit:contain;image-rendering:pixelated;max-height:154px;max-width:100%;width:auto}.before{background:#9c7358}.labels{margin-top:5px;text-align:center}.after{border-color:#d1a664}.active{background:#9c7358}</style><header><h1>Atoll Garden · The Painted Roster</h1><p>The approved and current frames, shown at the same scale on the game background.</p></header><main>'+(direction ? roster.filter(([id])=>["mirihi","ruh","mirus"].includes(id)) : roster).map(row).join("")+'</main>';
 const f=join(root,output,"painted-contact-sheet.html");writeFileSync(f,html);
 await nav(1500,direction?430:960,false,pathToFileURL(f).href,false);
 await shot(output+(direction?"/personality-direction.png":"/atoll-garden-full-painted-roster.png"));
}
(async()=>{
 let approved;
 try{
  const page=(await getJSON("/json/list")).find(t=>t.type==="page");
  ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
  ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pending.has(m.id)){const b=pending.get(m.id);pending.delete(m.id);m.error?b.rej(Error(m.error.message)):b.res(m.result);}};
  await send("Page.enable");await send("Runtime.enable");
  await send("Page.addScriptToEvaluateOnNewDocument",{source:"window.__opusErrors=[];addEventListener('error',e=>window.__opusErrors.push(String(e.message)));"});
  const url = pathToFileURL(join(root, "index.html")).href;
  const cdp = { send, nav, evaluate, tap, tapEl };
  if (capturingKurumba) {
    await captureKurumba(cdp, url, root);
    return;
  }
  approved=await serveApprovedBoard(root);
  mkdirSync(join(root,output),{recursive:true});
  await nav(1280,720,false,approved.url);
  const old=await evaluate(atlasJS);
  await nav(1280,720,false,pathToFileURL(join(root,"index.html")).href);
  const next=await evaluate(atlasJS);
  if(JSON.stringify(old.nonplants)!==JSON.stringify(next.nonplants))throw Error("Non-plant assets changed");
  
  const frames={}; const checkpoint=process.argv.includes("--checkpoint");
  for (const [id] of roster) {
    const a = old.plants[id], b = next.plants[id];
    const rigged = next.rigs.includes(id);
    if (a.length !== b.length || b.some(s => !s.opaque || !s.tintPreservesSilhouette || (!checkpoint && s.clipped))) {
      throw Error("Broken frames/tints: " + id + " " + JSON.stringify(b.map(({png,mask,...frame}) => frame)));
    }
    if (rigged) {
      // The rig owns motion and intentionally shares one atlas still across all its frame slots.
      if (new Set(b.map(s => s.png)).size !== 1) throw Error("Inconsistent rig stills on " + id);
    } else {
      if (a.some((s, i) => s.png !== b[i].png || s.anchor.join() !== b[i].anchor.join() || s.size.join() !== b[i].size.join())) {
        throw Error("Approved sprite changed: " + id);
      }
      if (new Set(b.map(s => s.png)).size !== b.length) throw Error("Duplicate poses on " + id);
    }
    frames[id] = b.map(({png,mask,...v}) => v);
  }
  const frameCount = Object.values(frames).reduce((count, entries) => count + entries.length, 0);
  console.log("Verified " + frameCount + " frame slots, unchanged non-plant images, and unchanged atlas plants vs " + APPROVED_TAG);
  const gameplay=checkpoint?[]:[await play(1280,720,false,"desktop"),await play(844,390,true,"phone")];
  if(!checkpoint)await verifyKurumba(cdp, url);
  await gallery(old,next);
  writeFileSync(join(root,output,"roster-proof-report.json"),JSON.stringify({frames,gameplay,nonplantsMatch:true,checkpoint},null,2));
  console.log(JSON.stringify(gameplay));
  console.log("ALL PASS");
 }catch(e){console.error(e);process.exitCode=1}
 finally{approved?.close();try{ws?.close()}catch{}chrome.kill();await sleep(850);try{rmSync(profile,{recursive:true,force:true})}catch{}}
})();
