const {chromium} = require("playwright");
const {pathToFileURL} = require("node:url");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({executablePath:process.env.ATOLL_CHROME || undefined});
  try {
    const p = await b.newPage({viewport:{width:1160,height:780}, reducedMotion:"reduce",hasTouch:true});
    const errors = [];
    p.on("pageerror", e => errors.push(e.message));
    p.on("requestfailed", r => errors.push(r.url()));
    await p.goto(pathToFileURL("tools/plant-studies.html").href);
    await p.evaluate(()=>document.fonts.ready);
    assert.deepEqual(errors,[]);
    if(process.env.PROOF) await p.screenshot({path:process.env.PROOF+".png",clip:{x:0,y:0,width:1160,height:650}});
    await p.click("summary");
    for (const preset of ["Kattala","Dhiggaa","New character"]) {
      await p.selectOption("#preset", {label:preset});
      assert.ok((await p.inputValue("#out")).includes(preset==="New character"?"[Name and role]":preset));
    }
    await p.setViewportSize({width:844,height:390});
    await p.addInitScript(()=>{
      let queue=[],clock=1000;
      window.requestAnimationFrame=f=>queue.push(f);
      window.step=()=>{clock+=1000/30;const q=queue;queue=[];q.forEach(f=>f(clock))};
    });
    for(const mode of ["none","dhiggaa","kattala","both"]) {
      await p.goto(pathToFileURL("index.html")+"?tuner&study="+mode);
      const test = await p.evaluate(()=>{
        step();
        const ag=AtollGarden, d=ag.PLANT_DEFS.mirihi;
        return [d.name,ag.PLANT_ORDER.length,d.cost,d.cooldown,d.iruValue];
      });
      assert.deepEqual(test,[["both","dhiggaa"].includes(mode)?"Dhiggaa":"Mirihi",["both","kattala"].includes(mode)?9:8,50,16,25]);
    }
    await p.evaluate(()=>{
      const t=__agTuner,s=t.state;
      if(!AtollGarden.PLANT_DEFS.kattala.reefCap)throw Error("default signal");
      t.stage([["kattala",2,4],["mirihi",1,0]],[["kuda_fureytha",2,4.6],["kuda_fureytha",3,4.6]]);
      s.spirits.forEach(e=>e.speed=0);
      s.skyIruTimer=99;
      const armFrames = AtollGarden.PLANT_DEFS.kattala.initialCooldown * 30;
      if(armFrames!==360)throw Error("Kattala should arm at 12 seconds");
      for(let i=0;i<armFrames-1;i++)step();
      if(!s.grid[2][4] || s.spirits.length!==2 || !s.irus.length)throw Error("early pop or no Iru");
      const remaining=s.grid[2][4].cooldown;
      s.paused=true;step();s.paused=false;
      if(s.grid[2][4].cooldown!==remaining)throw Error("pause changed arming");
      for(let i=0;i<3;i++)step();
      if(s.grid[2][4] || s.spirits.length!==1 || s.spirits[0].row!==3 || s.stats.defeated!==1)throw Error("local damage or cleanup");
      if(s.capPops.length!==1)throw Error("missing cap");
      const age=s.capPops[0].age;
      s.paused=true;step();s.paused=false;
      if(s.capPops[0].age!==age)throw Error("pop advanced while paused");
      for(let i=0;i<40;i++)step();
      if(s.capPops.length || s.stats.defeated!==1)throw Error("pop cleanup");
      t.stage([["kattala",2,4]],[["kuda_fureytha",2,4.5]]);
      s.grid[2][4].cooldown=0;
      step();
      if(!s.capPops.length)throw Error("instant encounter");
      t.stage([],[]);
      if(s.capPops.length)throw Error("restart left cap");
    });
    assert.deepEqual(errors,[]);
    console.log("PASS prompt presets, opt-in modes, Iru production, arming, pause, one-shot and adjacent lane");
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
