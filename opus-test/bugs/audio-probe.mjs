import { launch, sleep } from "../cdp.mjs";
const b = await launch(9397);
try {
  await b.open(874, 402);
  console.log(await b.evaluate(`(function(){const A=AtollGarden.Audio;return {has:!!A, keys:A?Object.keys(A).length:0, en:A&&A.enabled, un:A&&A.unlocked, st:A&&A.ctx&&A.ctx.state, bus:!!(A&&A.bus), err:window.__opusErrors}})()`));
  console.log(await b.evaluate(`(function(){const A=AtollGarden.Audio;const out=[];['playSelect','playPlant','playIruCollect','playUiClick','playPause','playChomp','playSpiritSpawn','startAmbience'].forEach(function(k){try{A[k]&&A[k]();out.push(k+':ok')}catch(e){out.push(k+':'+e.message)}});return out.join(' ')})()`));
  // measure signal via analyser tapped on destination input
  console.log(await b.evaluate(`new Promise(function(res){const A=AtollGarden.Audio;const ac=A.ctx;const an=ac.createAnalyser();A.bus.connect(an);A.playPlant&&A.playPlant();setTimeout(function(){const d=new Float32Array(an.fftSize);an.getFloatTimeDomainData(d);let m=0;for(const v of d)m=Math.max(m,Math.abs(v));res({peak:m,state:ac.state,time:ac.currentTime})},120)})`));
} finally { await b.close(); }
