import { launch, sleep } from "../cdp.mjs";
const b = await launch(9395);
const BTNS = ["#btn-pause","#btn-mute","#btn-almanac","#btn-broom","#btn-udhali",".seed-card","#btn-send-wave","#btn-collect-iru","#btn-gaadiyaa-info","#btn-gaadiyaa-portrait"];
const hit = () => b.evaluate(`(function(){return ${JSON.stringify(BTNS)}.map(function(s){const e=document.querySelector(s);if(!e)return s+": none";const r=e.getBoundingClientRect();if(!r.width)return s+": hidden";const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);const ok=t&&(t===e||e.contains(t));return s+": "+(ok?"ok":"BLOCKED by "+(t?(t.id||t.className||t.tagName):"null"))+" @"+Math.round(r.left)+","+Math.round(r.top)})})()`);
const st = () => b.evaluate(`(function(){const p=document.getElementById('btn-pause');const o=document.querySelector('#overlay-pause, .overlay:not([hidden])');return {pressed:p&&p.getAttribute('aria-pressed'),overlays:[...document.querySelectorAll('.overlay,[role=dialog]')].filter(e=>!e.hidden&&getComputedStyle(e).display!=='none').map(e=>e.id),err:window.__opusErrors, body:document.body.className, w:innerWidth,h:innerHeight, sx:scrollX, sy:scrollY}})()`);
async function rotate(w,h,land){ await b.send("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:true,screenOrientation:{type:land?"landscapePrimary":"portraitPrimary",angle:land?90:0}}); await sleep(900); }
try {
  await b.open(874,402);
  console.log("LANDSCAPE start", await st()); console.log((await hit()).join("\n"));
  await b.tapEl("#btn-pause"); await sleep(400); console.log("after tap pause", await st());
  await b.shot("opus-test/bugs/l-paused.png");
  await b.tapEl("#btn-resume-game"); await sleep(400); console.log("after resume", await st());
  await rotate(402,874,false);
  console.log("PORTRAIT", await st()); console.log((await hit()).join("\n"));
  await b.shot("opus-test/bugs/p-live.png");
  await b.tapEl("#btn-pause"); await sleep(400); console.log("portrait after pause", await st());
  await b.shot("opus-test/bugs/p-paused.png");
  await b.tapEl("#btn-resume-game"); await sleep(400);
  await rotate(874,402,true);
  console.log("BACK LANDSCAPE", await st()); console.log((await hit()).join("\n"));
  await b.tapEl("#btn-pause"); await sleep(400); console.log("land2 after pause", await st());
  await b.shot("opus-test/bugs/l2-paused.png");
  // keyboard
  await b.tapEl("#btn-resume-game"); await sleep(300);
  await b.send("Input.dispatchKeyEvent",{type:"keyDown",key:"p",code:"KeyP",text:"p"}); await b.send("Input.dispatchKeyEvent",{type:"keyUp",key:"p",code:"KeyP"}); await sleep(300);
  console.log("after key p", await st());
  await b.send("Input.dispatchKeyEvent",{type:"keyDown",key:"Escape",code:"Escape"}); await b.send("Input.dispatchKeyEvent",{type:"keyUp",key:"Escape",code:"Escape"}); await sleep(300);
  console.log("after esc", await st());
} finally { await b.close(); }
