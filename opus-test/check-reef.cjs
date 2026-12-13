// Exercise real damage and vault decisions on the staged board in the reef study.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.ATOLL_CHROME||undefined});
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let time=100;
      window.requestAnimationFrame=f=>window.loop=f;
      window.step=(n=1)=>{while(n-->0) window.loop(time+=1000/24)};
      localStorage.setItem('ag-muted','1');
    });
    await page.goto(pathToFileURL('index.html')+'?study=both&reef&tuner');
    const sheets=await page.evaluate(async()=>{
      const AG=AtollGarden;
      const sizes=await Promise.all(['fihunu_kuda','masveri_fureytha'].map(async id=>{
        const {image}=AG.SPIRIT_RIGS[id];
        await image.decode();
        return [image.naturalWidth,image.naturalHeight];
      }));
      return {sizes,sand:AG.reefSand};
    });
    assert.deepEqual(sheets,{sizes:[[1254,1254],[1536,1024]],sand:'art/ground/kashiveli.webp'});
    const result=await page.evaluate(()=>{
      const a=__agTuner,s=a.state;
      a.stage([['ruh',1,1],['ruh',1,2],['kashikeyo',1,3],['kaashi',3,3],['ruh',4,2]],[]);
      step(112);
      for(const pl of s.plants)pl.cooldown=.6;
      const [fish,runner]=[2,4].map(i=>s.currentWave.spawns[i].type);
      s.currentWave={...s.currentWave,spawns:[{type:fish,row:1,t:0},{type:runner,row:3,t:0},
        {type:runner,row:4,t:0},{type:fish,row:2,t:35}]};
      s.phase='wave';s.spawnCursor=0;step();
      const [f,j,b]=s.spirits;
      f.wx=6.85;j.wx=6.7;b.wx=7.8;
      const armor=f.armor;
      let air=false,blocked=false,cracked=false,landing=false;
      for(let i=0;i<204;i++){
        step();
        air ||= j.vaultTimer>0;
        landing ||= j.landingTime>0 && !j.vaultTimer;
        blocked ||= b.hasVaulted && b.stunTimer>0;
        cracked ||= f.armor>0 && f.armor<=armor/2;
      }
      return {fish,runner,cracked,broken:f.armor===0,air,landing,landed:j.hasVaulted&&j.wx<3&&j.vaultTimer===0,
        blocked:blocked&&b.wx>2.5};
    });
    assert.deepEqual(errors,[]);
    assert.deepEqual(result,{fish:'fihunu_kuda',runner:'masveri_fureytha',cracked:true,broken:true,air:true,landing:true,landed:true,blocked:true});
    console.log('PASS',result);
  }finally{await browser.close()}
})();
