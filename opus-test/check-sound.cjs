/* Run from repo root. Optionally pass a standalone export as the first argument. */
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const room = pathToFileURL(process.argv[2] || 'tools/sound-room.html').href;
(async()=>{
  const b = await chromium.launch({executablePath:process.env.ATOLL_CHROME || undefined});
  try {
    const p = await b.newPage({viewport:{width:1180,height:820},hasTouch:true});
    const errors = [];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('requestfailed',r=>errors.push(r.url()));
    p.on('dialog',d=>d.accept());
    await p.goto(room);
    const stats=await p.evaluate(async()=>{
      const AG=AtollGarden, ctx=new OfflineAudioContext(1,1,48000);
      const missing=Object.keys(AG.Audio).filter(k=>k.startsWith('play')&&!AtollBank.rows.some(r=>'play'+r.method===k));
      const bad=[];
      for(const r of AtollBank.rows) {
        for(const side of ['A','B']) {
          const take=await AG.take(ctx,r.id,side);
          let peak=0;
          for(const sample of take.getChannelData(0))peak=Math.max(peak,Math.abs(sample));
          if(!(peak>.001 && peak<1 && take.duration>.02))bad.push([r.id,side,peak]);
        }
      }
      return {missing,bad,count:AG.Sounds.rows.size};
    });
    assert.deepEqual(stats.missing,[]);
    assert.deepEqual(stats.bad,[]);
    assert.equal(await p.locator('.entry').count(),stats.count);
    console.log('PASS',stats.count,'pairs rendered and every play method covered');
    await p.tap('#pair');
    await p.waitForSelector('#trackB.active',{timeout:5000});
    await p.tap('#stop');
    await p.tap('#keepA');
    await p.tap('#fix');
    await p.fill('#note','check cap');
    await p.tap('#next');
    await p.tap('#keepB');
    await p.reload();
    assert.equal(await p.inputValue('#note'),'check cap');
    assert.equal(await p.getAttribute('#keepA','aria-pressed'),'true');
    assert.equal(await p.getAttribute('#fix','aria-pressed'),'true');
    await p.selectOption('#filter','fix');
    assert.equal(await p.locator('.entry').count(),1);
    await p.tap('#review');
    assert.match(await p.inputValue('#report'),/check cap/);
    const pending=p.waitForEvent('download');
    await p.click('#export');
    const download=await pending;
    await p.click('#reset');
    assert.match(await p.innerText('#summary'),/^0 original/);
    await p.setInputFiles('#file',await download.path());
    await p.waitForFunction(()=>document.querySelector('#message').textContent==='Review loaded.');
    assert.match(await p.innerText('#summary'),/^1 original · 1 new/);
    await p.click('#close');
    for(const width of [390,768,844,1180]){
      await p.setViewportSize({width,height:820});
      assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
    }
    console.log('PASS pair playback, saved picks, flags, notes, filters, export, import, four viewport widths');
    for(let cue=0;cue<await p.locator('#scene option').count();cue++) {
      await p.selectOption('#scene',String(cue));
      for(const s of ['A','B','Mix']){
        await p.click('#scene'+s);
        await p.waitForFunction(()=>/ s · /.test(document.querySelector('#sceneStatus').textContent),null,{timeout:6000});
        await p.click('#stop');
      }
    }
    console.log('PASS all scene and mix combinations start and stop');
    if (!process.argv[2]) {
      const href=await p.getAttribute('#game','href');
      assert.match(href,/previous=ReefPop$/);
      await p.goto(new URL(href,room).href);
      const game=await p.evaluate(async()=>{
        const e=AtollGarden.Audio;
        e.unlock();
        const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
        const called=[];
        const can=e.canPlay.bind(e);
        e.canPlay=(key,gap)=>{called.push(key);return can(key,gap);};
        const loops=[];
        const start=AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start=function(...args){
          if(this.loop)loops.push(this.buffer.duration);
          return start.apply(this,args);
        };
        // Hold the transport in wave mode so title-screen frames don't turn it off.
        const transport=e.setGroove.bind(e);
        e.setGroove=()=>{};
        e.playReefPop();e.playChiliBlast();e.playCoconutHit(true);
        e.startAmbience();transport(true,.2);e.tickGroove();
        await wait(700);
        transport(true,1);e.tickGroove();
        await wait(600);
        e.toggle();
        await wait(160);
        const muted=e.master.gain.value;
        e.toggle(); e.tickGroove();
        await wait(200);
        transport(false,0); e.tickGroove();
        return {called,loops,muted,restored:e.master.gain.value};
      });
      assert.ok(game.called.includes('reefPop') && game.called.includes('new-ChiliBlast') && !game.called.includes('dhunburi'),JSON.stringify(game));
      assert.ok(game.loops.filter(s=>s===16).length>=3 && game.loops.filter(s=>s===12).length>=2,JSON.stringify(game));
      assert.ok(game.muted<.001 && game.restored>.9,JSON.stringify(game));
      await p.goto(pathToFileURL('index.html').href+'?sound=original');
      assert.deepEqual(await p.evaluate(()=>{
        const e=AtollGarden.Audio;
        e.unlock();
        const calls=[];
        e.canPlay=key=>{calls.push(key);return false;};
        e.playChiliBlast();return calls;
      }),['chili','dhunburi']);
      console.log('PASS custom game mix, original Mirus stack, groove changes, mute and restore');
    }
    assert.deepEqual(errors,[]);
    console.log('ALL PASS');
  } finally {await b.close();}
})();
