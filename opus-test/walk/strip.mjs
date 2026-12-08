// Draws walk / run frame strips for a spirit: node opus-test/walk/strip.mjs <id> <out.png> [stepLen]
import { launch, sleep } from "../cdp.mjs";
import { writeFileSync } from "fs";
const [id = "foolhu_dhigu_handi", out = "opus-test/walk/strip.png", stepLen = "0.26"] = process.argv.slice(2);
const b = await launch(9398);
try {
  await b.open(874, 402);
  const data = await b.evaluate(`(function(){
    const id=${JSON.stringify(id)}, L=${stepLen}, N=8, S=3.2, W=150, H=230;
    const rows=[["walk",0.4],["rush",1.04],["freeze",0]];
    const cv=document.createElement('canvas'); cv.width=W*N+90; cv.height=H*rows.length; const c=cv.getContext('2d');
    c.fillStyle='#f3e3c4'; c.fillRect(0,0,cv.width,cv.height);
    rows.forEach(function(r,ri){
      c.fillStyle='#5a3b22'; c.font='16px sans-serif'; c.fillText(r[0],6,ri*H+24);
      c.strokeStyle='#c9ab80'; c.beginPath(); c.moveTo(0,ri*H+H-24); c.lineTo(cv.width,ri*H+H-24); c.stroke();
      for(let i=0;i<N;i++){
        const pose={speed:0.4, gaitSpeed:r[1], walkDist: r[1]? (2*L)*i/N : 0, animSeed:0};
        if(r[0]==='freeze'){pose.paceMode='freeze';pose.paceK=0.3+i*0.09;}
        AtollGarden.drawSpiritPreview(c,id,90+W*i+W/2,ri*H+H-24,S,pose,1+i*0.11,false);
      }
    });
    return cv.toDataURL('image/png').split(',')[1];
  })()`);
  writeFileSync(out, Buffer.from(data, "base64"));
} finally { await b.close(); }
