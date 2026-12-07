// Every feedback line (wave tips, spawn announces, plant hints) must fit the toast in 2 lines at both phone sizes.
import { launch, sleep } from "../cdp.mjs";
const c = await launch(9392);
let bad = 0;
try {
  for (const [w, h] of [[844, 390], [390, 844]]) {
    await c.open(w, h);
    const res = await c.evaluate(`(function(){
      const AG=AtollGarden,el=document.getElementById('feedback-bar');
      const texts=[];
      (AG.WAVES||[]).forEach(wv=>{if(wv.tip)texts.push('Wave '+wv.number+' ('+wv.stage+'): '+wv.tip);(wv.spawns||[]).forEach(s=>{if(s.announce)texts.push(s.announce)})});
      Object.values(AG.PLANT_DEFS).forEach(p=>{if(p.hint)texts.push(p.hint)});
      el.style.webkitLineClamp='unset';el.style.display='block';
      const lh=parseFloat(getComputedStyle(el).lineHeight);
      const pad=parseFloat(getComputedStyle(el).paddingTop)+parseFloat(getComputedStyle(el).paddingBottom);
      const over=[];
      texts.forEach(t=>{el.textContent=t;const lines=Math.round((el.scrollHeight-pad)/lh);if(lines>2)over.push(lines+': '+t)});
      return {n:texts.length,over,w:el.clientWidth};
    })()`);
    console.log(w + "x" + h, "strings", res.n, "toast width", res.w, "over 2 lines:", res.over.length);
    res.over.forEach(o => console.log("  " + o));
    bad += res.over.length;
  }
} finally { await c.close(); }
process.exit(bad ? 1 : 0);
