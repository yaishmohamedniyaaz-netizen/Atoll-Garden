// Touch regressions against the seven-packet game. Use PROOF=/path/prefix for review shots.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
async function run(browser,width,height,reduce){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:reduce?'reduce':'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(8000);
  const shot=async name=>{
    if(process.env.PROOF) await page.screenshot({path:process.env.PROOF+'-'+width+'-'+name+'.png'});
  };
  const snap=()=>page.evaluate(()=>{
    const s=__agTuner.state;
    return {bank:s.loadout,phase:s.phase,iru:s.iru,plants:s.plants.map(p=>p.id),cd:s.cardCooldowns.ruh,left:s.prepRemaining};
  });
  await page.goto(pathToFileURL('index.html')+'?study=both&tuner');
  await page.evaluate(()=>__agTuner.stage([['ruh',2,2],['mirihi',1,0]],[]));
  await page.waitForFunction(()=>__agTuner.state.phase==='prep');
  await page.evaluate(()=>{
    const s=__agTuner.state;
    s.waveIndex=4;s.currentWave=AtollGarden.WAVES[4];s.prepRemaining=13;s.cardCooldowns.ruh=5;
    s.iru=150;s.skyIruTimer=100;
  });
  await page.waitForTimeout(450);
  await shot('prep');
  const before=await snap();
  await page.tap('#btn-change-seeds');
  const frozen=await snap();
  assert.equal(frozen.phase,'choose');
  await page.waitForTimeout(480);
  await shot('edit');
  assert.deepEqual(await snap(),frozen);
  await page.tap('[data-pick="ruh"]');
  await page.tap('#btn-cancel-seeds');
  assert.deepEqual((await snap()).bank,before.bank);
  await page.tap('#btn-change-seeds');
  await page.tap('[data-pick="ruh"]');
  await page.tap('[data-pick="dhunburi"]');
  await page.tap('#btn-chooser-go');
  const after=await snap();
  assert.equal(after.phase,'prep');
  assert.equal(after.bank.length,7);
  assert.ok(after.bank.includes('dhunburi') && !after.bank.includes('ruh'));
  assert.deepEqual(after.plants,before.plants);
  assert.equal(after.iru,before.iru);
  assert.ok(after.cd>0 && after.left<=frozen.left);
  await page.waitForTimeout(350);
  await page.evaluate(()=>{
    const s=__agTuner.state;
    s.plants.find(p=>p.type==='mirihi').cooldown=60;
    s.irus=[];
    for (const x of [2.5,4.5,6.5]) s.irus.push({id:s.nextId++,wx:x,wz:3.125,wy:.25,targetWx:x,targetWz:3.125,vy:0,landed:true,value:25,life:8,bounceTimer:0,phase:0,collecting:false});
  });
  await page.waitForTimeout(200);
  await shot('swipe');
  const [a,b]=await page.evaluate(()=>{
    const v=AtollGarden.VIEW,r=document.querySelector('#game-canvas').getBoundingClientRect();
    return [0,2].map(i=>{const orb=__agTuner.state.irus[i];return {x:r.left+(orb.lastSx+v.padL)*r.width/(640+v.padL+v.padR),y:r.top+orb.lastSy*r.height/360}});
  });
  const cdp=await page.context().newCDPSession(page);
  const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  await send('touchStart',a);await send('touchMove',b);await send('touchMove',a);await send('touchEnd');
  const end=await snap();
  assert.equal(end.iru,225);
  assert.deepEqual(end.plants,before.plants);
  await page.tap('#btn-send-wave');
  await page.waitForTimeout(530);
  assert.equal((await snap()).phase,'wave');
  assert.equal(await page.isVisible('#btn-change-seeds'),false);
  await shot('forecast');
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'swap, cancel, resources, cooldown, swipe, send');
  await page.close();
}
(async()=>{const b=await chromium.launch({executablePath:process.env.ATOLL_CHROME||undefined});
try{for(const [w,h,r] of [[844,390,false],[390,844,true],[1280,720,false]])await run(b,w,h,r);}
finally{await b.close()}})();
