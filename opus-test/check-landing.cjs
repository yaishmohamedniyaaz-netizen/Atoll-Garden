// Run from the game root with Playwright. Uses ordinary taps and key presses.
// Set PROOF to a path prefix to keep layout screenshots for visual review.
const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");
const home = pathToFileURL("index.html").href;
const modes = ["garden","dawn","reef","moon"];
const sizes = [[844,390],[390,844],[568,320],[320,568],[667,375],[1280,720],
  [1024,768],[768,1024],[1180,820],[1366,1024],[926,428],[932,430],[720,720]];
const open = (page,mode="garden") => page.goto(home+"?tuner&island="+mode);

async function inspect(page) {
  await open(page);
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(150);
    const issues = await page.evaluate(()=>{
      const problems=[];
      for (const node of document.querySelectorAll(".island-name,.title-line,.plank,.beach-tools button")) {
        const b=node.getBoundingClientRect();
        const interactive=node.matches("button,a");
        if (b.top<0 || b.left<0 || b.right>innerWidth || b.bottom>innerHeight)
          problems.push([node.textContent,"off screen",b.toJSON()]);
        if (!interactive) continue;
        if (node.scrollWidth>node.clientWidth+1 || Math.min(b.height,b.width)<40)
          problems.push([node.textContent,"fit",b.toJSON()]);
        for (const fraction of [.25,.5,.75]) {
          const at=document.elementFromPoint(b.left+b.width*fraction,b.top+b.height/2);
          if (!node.contains(at)) problems.push([node.textContent,"covered",at?.className]);
        }
      }
      if (!document.fonts.check('900 42px "Noto Sans Thaana"')) problems.push("missing Thaana");
      return problems;
    });
    assert.deepEqual(issues,[],width+"×"+height+" "+JSON.stringify(issues));
    if (process.env.PROOF) await page.screenshot({path:process.env.PROOF+"-"+width+"x"+height+".png"});
  }
  console.log("PASS both scripts and six controls across",sizes.length,"viewports");
  for (const [width,height] of [[390,844],[844,390]]) {
    await page.setViewportSize({width,height});
    for (const id of ["almanac","help"]) {
      await page.tap("#btn-title-"+id);
      assert.ok(await page.isVisible("#modal-"+id));
      await page.tap("#modal-"+id+" .modal-close");
      assert.equal(await page.evaluate(()=>document.activeElement.id),"btn-title-"+id);
    }
  }
  await page.focus("#btn-start-game");
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(()=>__agTuner.state.phase),"choose");
  console.log("PASS guide, help, return focus and Enter");
}

async function launchMatrix(page) {
  // A direct route is a complete reference for selecting it from a different
  // bookmark, including the starting Iru, terrain and first group of attackers.
  const expected = {};
  await page.setViewportSize({width:844,height:390});
  for (const from of modes) {
    for (const to of modes) {
      await open(page,from);
      await page.evaluate(()=>{window.originalState=__agTuner.state});
      assert.equal(await page.getAttribute("#btn-start-game","data-island"),from);
      await page.tap('[data-island="'+to+'"]');
      const got = await page.evaluate(()=>{
        const a=AtollGarden,s=__agTuner.state;
        return {island:a.island,same:s===window.originalState,phase:s.phase,iru:s.iru,
          sky:s.currentWave.palette,pools:s.pools,bank:a.fixedBank,ground:a.reefSand,
          waves:a.WAVES.map(w=>w.spawns.map(sp=>sp.type)),cast:a.SPIRIT_ORDER,
          guide:[...document.querySelectorAll(".foth-card-spirit canvas")].map(c=>c.dataset.spiritId)};
      });
      assert.equal(got.island,to);
      assert.equal(got.same,true);
      assert.equal(got.phase,to==="dawn"?"prep":"choose");
      assert.equal(new Set(got.cast).size,got.cast.length);
      assert.deepEqual(got.guide,got.cast);
      if (!expected[to]) expected[to]=got;
      assert.deepEqual(got,expected[to],from+" to "+to);
    }
  }
  await page.goto(home+"?reef&tuner");
  assert.equal(await page.getAttribute("#btn-start-game","data-island"),"reef");
  await page.focus('[data-island="dawn"]');
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(()=>__agTuner.state.phase),"prep");
  await page.tap("#btn-pause");
  await page.tap("#overlay-pause .island-back");
  await page.waitForSelector(".dhoni");
  assert.equal(await page.getAttribute("#btn-start-game","data-island"),"garden");
  console.log("PASS all 16 menu routes, legacy reef link, keyboard route and pause return");
}

async function acting(page) {
  await page.emulateMedia({reducedMotion:"no-preference"});
  await open(page);
  await page.evaluate(()=>{
    const a=AtollGarden,driver=a.SPIRIT_DRIVERS.kuda_fureytha;
    const pose=driver.pose;
    window.take={hit:0,lean:0,invalid:false};
    a.Audio.playCoconutHit=()=>take.hit++;
    driver.pose=function(...args) {
      const m=pose.apply(this,args);
      if(!Number.isFinite(m.body.angle) || m.feetAt?.flat().some(n=>!Number.isFinite(n))) take.invalid=true;
      take.lean=Math.min(take.lean,m.body.angle);
      return m;
    };
  });
  await page.tap(".beach-cast");
  await page.waitForFunction(()=>take.hit>0);
  await page.waitForTimeout(700);
  const result=await page.evaluate(()=>[take.hit,take.lean<-.05,take.invalid,__agTuner.state.phase]);
  assert.deepEqual(result,[1,true,false,"title"]);
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.waitForFunction(()=>document.querySelector(".beach-cast").disabled);
  const still=()=>page.evaluate(()=>document.querySelector("#landing-cast").toDataURL());
  await page.waitForTimeout(160);
  const first=await still();
  await page.waitForTimeout(250);
  assert.ok(first===await still(),"reduced motion freezes the cast");
  console.log("PASS single impact, stable feet, title stays live and reduced motion");
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.ATOLL_CHROME||undefined});
  try {
    const page=await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:"reduce"});
    page.setDefaultTimeout(9000);
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("requestfailed",r=>{if(r.failure()?.errorText!=="net::ERR_ABORTED")errors.push(r.url())});
    await inspect(page);
    await launchMatrix(page);
    await acting(page);
    assert.deepEqual(errors,[]);
    console.log("ALL PASS");
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1});
