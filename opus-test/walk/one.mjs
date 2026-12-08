import { launch } from "../cdp.mjs";
import { writeFileSync } from "fs";
const [id, out, wd, gs, scale = "9"] = process.argv.slice(2);
const b = await launch(9399);
try {
  await b.open(874, 402);
  const data = await b.evaluate(`(function(){const S=${scale};const cv=document.createElement('canvas');cv.width=80*S;cv.height=80*S;const c=cv.getContext('2d');c.fillStyle='#f3e3c4';c.fillRect(0,0,cv.width,cv.height);
  AtollGarden.drawSpiritPreview(c,${JSON.stringify(id)},cv.width*0.55,cv.height-6*S,S,{speed:0.4,gaitSpeed:${gs},walkDist:${wd},animSeed:0},1,false);return cv.toDataURL('image/png').split(',')[1]})()`);
  writeFileSync(out, Buffer.from(data, "base64"));
} finally { await b.close(); }
