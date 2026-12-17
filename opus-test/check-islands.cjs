// Run from the repository root. Use the shipped tuner and real touch input.
// Skip combat only for the state-transition checks. check-waves covers the campaign.
const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");
const home = pathToFileURL("index.html").href;
const sizes = [[844,390],[667,375],[568,320],[390,844],[1024,768],[1280,720]];

async function tapPlot(page, row, col) {
  const [x,y] = await page.evaluate(([r,c]) => {
    const {World3D,VIEW,CONFIG} = AtollGarden;
    const cell = World3D.cellToWorldCenter(r,c);
    const p = World3D.project(cell.x,0,cell.z);
    const rect = document.querySelector("#game-canvas").getBoundingClientRect();
    return [rect.x + rect.width * (p.x + VIEW.padL)/(CONFIG.PIXEL_W+VIEW.padL+VIEW.padR),
      rect.y + rect.height * p.y/CONFIG.PIXEL_H];
  },[row,col]);
  await page.touchscreen.tap(x,y);
}

async function layout(browser) {
  const p = await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  const errors = [];
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto(home + "?tuner");
  await p.evaluate(()=>document.fonts.ready.then(()=>true));
  for (const [width,height] of sizes) {
    await p.setViewportSize({width,height});
    await p.waitForTimeout(340);
    const ok = await p.evaluate(() => {
      const bounds = document.querySelector("#overlay-title").getBoundingClientRect();
      const heading = document.querySelector(".title-line").getBoundingClientRect();
      const links = [...document.querySelectorAll(".island-routes a")];
      return heading.right <= bounds.right && links.length === 3 && links.every(link=>{
        const r=link.getBoundingClientRect();
        return r.height>=44 && r.bottom<=bounds.bottom && r.bottom<=innerHeight &&
          link.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      });
    });
    assert.ok(ok,"title fit " + width);
  }
  await p.evaluate(()=>__agTuner.stage([],[]));
  for (const [width,height] of sizes) {
    await p.setViewportSize({width,height});
    await p.waitForTimeout(320);
    const result = await p.evaluate(()=>{
      const board = document.querySelector("#game-canvas").getBoundingClientRect();
      const field = document.querySelector(".field-viewport").getBoundingClientRect();
      const cards = Array.from(document.querySelectorAll("#shelf-plants .seed-card"),e=>e.getBoundingClientRect());
      const min = Math.floor(Math.min(...cards.map(r=>Math.min(r.width,r.height))));
      return [cards.length,min,Math.round(field.width-board.width)];
    });
    assert.ok(result[0]===7 && result[1]>=40 && result[2]<=1, width+" "+JSON.stringify(result));
    console.log("PASS layout",width,height,"minimum packet dimension",result[1]);
  }
  assert.deepEqual(errors,[]);
  await p.close();
}

async function crossing(browser,mode) {
  const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.setDefaultTimeout(7000);
  await p.addInitScript(()=>{
    let ms=100;
    window.requestAnimationFrame=fn=>window.loop=fn;
    window.step=(n=1)=>{while(n-->0) window.loop(ms+=50)};
    localStorage.setItem("ag-muted","1");
  });
  await p.goto(home+"?tuner");
  await p.evaluate(()=>{window.beforeLaunch = __agTuner.state});
  await p.tap('.island-routes a[href="?island='+mode+'"]');
  assert.deepEqual(await p.evaluate(()=>[AtollGarden.island,window.beforeLaunch===__agTuner.state,
    __agTuner.state.phase,document.getElementById("overlay-title").hidden]),
    [mode,true,mode==="dawn"?"prep":"choose",true],"one tap starts a crossing without a reload");
  // Check the bookmarked route independently as well.
  await p.goto(home+"?island="+mode+"&tuner");
  await p.evaluate(()=>{localStorage.setItem("ag-loadout","[]");step()});
  await p.tap("#btn-start-game");
  const snapshot=()=>p.evaluate(()=>{
    const s=__agTuner.state;
    return [s.phase,s.iru,s.plants.length,s.selectedTool,s.pools.length];
  });
  if(mode==="dawn") {
    assert.deepEqual(await snapshot(),["prep",150,0,"mirihi",0]);
    await tapPlot(p,1,0);
    assert.deepEqual(await snapshot(),["prep",150,0,"mirihi",0]);
    await tapPlot(p,2,0);
    assert.deepEqual(await snapshot(),["prep",100,1,"ruh",0]);
    await tapPlot(p,2,2);
    assert.deepEqual(await snapshot(),["prep",0,2,"ruh",0]);
  } else {
    await p.tap("#btn-chooser-fill");
    await p.tap("#btn-chooser-go");
    assert.equal(await p.evaluate(()=>localStorage.getItem("ag-loadout")),"[]");
    assert.equal((await snapshot())[1],100);
    assert.ok(await p.evaluate(()=>AtollGarden.SPIRIT_ORDER.includes("fihunu_kuda") &&
      AtollGarden.SPIRIT_ORDER.includes("masveri_fureytha")));
    if (mode==="moon") {
      assert.deepEqual(await snapshot(),["prep",100,0,"mirihi",3]);
      await tapPlot(p,2,4);
      assert.deepEqual(await snapshot(),["prep",100,0,"mirihi",3]);
      // The next tide prefers this cell. A planted palm must survive.
      await p.tap('.seed-card[data-tool="ruh"]');
      await tapPlot(p,0,4);
      assert.deepEqual(await snapshot(),["prep",0,1,"ruh",3]);
    }
  }
  const result=await p.evaluate(()=>{
    const s=__agTuner.state,A=AtollGarden;
    const render=A.World3D.render;
    A.World3D.render=()=>{};
    const history=[];
    for (const w of A.WAVES) {
      if(A.island==="reef" && !["fihunu_kuda","masveri_fureytha"].every(id=>w.spawns.some(e=>e.type===id))) {
        throw Error("missing reef actor in wave " + w.number);
      }
      if (s.phase!=="prep" || s.currentWave!==w) throw Error("unexpected stage "+s.phase);
      history.push([s.pools.length,w.openRadius]);
      if(s.pools.some(([r,c])=>s.grid[r][c])) throw Error("submerged defender");
      if(w.spawns.some((e,i)=>!A.SPIRIT_DEFS[e.type] || Math.abs(e.row-2)>(w.openRadius??2) ||
        (i>0 && e.t<w.spawns[i-1].t))) throw Error("invalid spawn");
      if(s.pools.length || w.openRadius!=null) {
        for(const pool of (s.pools.length?s.pools:[null])) {
          s.skyIruTimer=.01;
          step();
          const orb=s.irus[s.irus.length-1];
          if(!orb || orb.value!==25) throw Error("missing Iru");
          if(pool) {
            const pos=A.World3D.cellToWorldCenter(...pool);
            if(orb.fromSky||orb.swayBaseWx!==pos.x||Math.abs(orb.wz-pos.z)>.13) throw Error("pool out of sequence");
          } else if(Math.abs(Math.floor(orb.wz/A.CONFIG.CELL_Z)-2)>w.openRadius) throw Error("closed drop");
        }
      }
      s.phase="wave"; s.spawnCursor=w.spawns.length; s.spirits=[]; step();
    }
    A.World3D.render=render;
    return {history,phase:s.phase,best:localStorage.getItem("ag-crossing-1-"+A.island),
      survived:!!s.grid[0][4]};
  });
  assert.equal(result.phase,"win");
  assert.equal(result.best,"5");
  assert.equal(await p.evaluate(()=>localStorage.getItem("ag-waves")),null);
  if(mode==="moon") {
    assert.equal(result.survived,true);
    assert.deepEqual(result.history.map(a=>a[0]),[3,5,5]);
  }
  if(mode==="dawn") assert.deepEqual(result.history.map(a=>a[1]),[0,1,2]);
  assert.equal(await p.isVisible("#btn-win-endless"),mode==="reef");
  await p.tap("#btn-win-restart");
  assert.equal((await snapshot())[2],0);
  await p.goto(home);
  const saved = p.locator('.island-routes a[href="?island='+mode+'"]');
  assert.equal(await saved.getAttribute("data-best"),"5/5");
  assert.match(await saved.getAttribute("aria-label"), /best 5 of 5 carts/);
  assert.match(await saved.evaluate(el => getComputedStyle(el,"::after").content), /5\/5/);
  assert.deepEqual(errors,[]);
  await p.close();
  console.log("PASS",mode,"navigation, planting, resources, schedules, victory, record and restart");
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.ATOLL_CHROME||undefined});
  try {
    await layout(browser);
    for (const mode of ["dawn","moon","reef"]) await crossing(browser,mode);
    console.log("ALL PASS");
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1});
