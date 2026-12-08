// Calls every AudioFX sound once in a real page and reports any that throw
import { launch, sleep } from "../cdp.mjs";
const b = await launch(9410);
try {
  await b.open(844, 390);
  const r = await b.evaluate(`(async function(){const A=AtollGarden.Audio;A.unlock();const bad=[];const names=Object.keys(A).filter(k=>/^play/.test(k)&&typeof A[k]==='function');
    for(const n of names){try{A.lastPlayed={};A[n](n==='playSpiritMoan'?'foolhu_dhigu_handi':undefined)}catch(e){bad.push(n+': '+e.message)}}
    for(const t of ['kuda_fureytha','santhi_mariyambu','kashi_handi','vigani','foolhu_dhigu_handi','bodu_fureytha']){A.lastPlayed={};try{A.playSpiritMoan(t)}catch(e){bad.push(t+': '+e.message)}}
    return JSON.stringify({count:names.length,bad:bad,pv:A.pv,errors:window.__opusErrors})})()`);
  console.log(r);
} finally { await b.close(); }
