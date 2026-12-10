// Renders the size-tuner artifact images: the empty board (phone + PC) and each unit drawn by its real rig.
// Needs a static server on :8765 at the repo root (python3 -m http.server 8765). Output: tmp/tuner-art/.
import { launch, sleep, CELL_JS } from "./cdp.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
const OUT = "/home/user/atoll-garden/tmp/tuner-art"; mkdirSync(OUT, { recursive: true });
const c = await launch(9400+Math.floor(Math.random()*400));
const data = { views: {} };
try {
  for (const [view, w, h, mobile] of [["phone", 874, 402, true], ["pc", 1280, 720, false]]) {
    await c.send("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:2,mobile});
    await c.send("Emulation.setTouchEmulationEnabled",{enabled:mobile,maxTouchPoints:5});
    await c.send("Page.navigate",{url:"http://127.0.0.1:8765/index.html?tuner&t="+Date.now()});
    await sleep(2500);
    await c.evaluate(`__agTuner.stage([],[]); setInterval(__agTuner.hold,50); 1`);
    await sleep(4500);
    await c.evaluate(`document.getElementById('feedback-bar').textContent='';1`);await sleep(200);
    await c.evaluate(`document.activeElement&&document.activeElement.blur()`);
    const r = await c.send("Page.captureScreenshot",{format:"jpeg",quality:86});
    writeFileSync(`${OUT}/board-${view}.jpg`, Buffer.from(r.data,"base64"));
    data.views[view] = await c.evaluate(`(()=>{const W=AtollGarden.World3D,CFG=AtollGarden.CONFIG,cv=document.getElementById('game-canvas'),R=cv.getBoundingClientRect();
      const k=R.width/640, rows=[];
      for(let row=0;row<CFG.ROWS;row++){const pts=[];for(let i=0;i<=40;i++){const wx=i*0.25;const p=W.project(wx,0,(row+0.5)*CFG.CELL_Z);pts.push([+(R.left+p.x*k).toFixed(2),+(R.top+p.y/360*R.height).toFixed(2),+((p.scale/W.CAM.refScale)*k).toFixed(4)]);}rows.push(pts);}
      return {w:${w},h:${h},rows};})()`);
  }
  // sprites, drawn by the real rigs
  data.units = await c.evaluate(`(()=>{const AG=AtollGarden,T=__agTuner,S=4,out={};
    T.stage([],AG.SPIRIT_ORDER.map((id,i)=>[id,i%5,6]));
    const sp={};T.state.spirits.forEach(e=>{sp[e.type]=e;});
    function grab(id,fn,k){const cv=document.createElement('canvas');cv.width=1800;cv.height=1800;const x=cv.getContext('2d');fn(x,900,1350);
      const d=x.getImageData(0,0,1800,1800).data;let x0=1800,y0=1800,x1=0,y1=0;for(let y=0;y<1800;y+=1)for(let xx=0;xx<1800;xx+=1){if(d[(y*1800+xx)*4+3]>8){if(xx<x0)x0=xx;if(xx>x1)x1=xx;if(y<y0)y0=y;if(y>y1)y1=y;}}
      const o=document.createElement('canvas');o.width=x1-x0+1;o.height=y1-y0+1;o.getContext('2d').drawImage(cv,-x0,-y0);
      out[id]={png:o.toDataURL('image/png'),ax:900-x0,ay:1350-y0,drawScale:S,k:k};}
    AG.PLANT_ORDER.forEach(id=>grab(id,(x,px,py)=>AG.drawRigPreview(x,id,px,py,S,null,1.3,true),1.12));
    AG.SPIRIT_ORDER.forEach(id=>{const e=Object.assign({},sp[id],{hitFlash:0,attackAnim:0});grab(id,(x,px,py)=>AG.SPIRIT_RIGS[id].draw(x,px,py,S,e,1.3,true),AG.SPIRIT_DEFS[id].scale*1.10);});
    return out;})()`);
  for (const [id,u] of Object.entries(data.units)) { writeFileSync(`${OUT}/${id}.png`, Buffer.from(u.png.split(",")[1],"base64")); u.png = `units/${id}.png`; }
  writeFileSync(`${OUT}/layout.json`, JSON.stringify(data));
  console.log(Object.entries(data.units).map(([k,u])=>k+":"+u.ax+","+u.ay).join(" "), JSON.stringify(await c.evaluate("window.__opusErrors")));
} finally { await c.close(); }
