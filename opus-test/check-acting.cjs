const fs=require("node:fs"), vm=require("node:vm"), assert=require("node:assert/strict");
const src=fs.readFileSync("src/world3d.js","utf8").replace("AG.World3D = {","AG.World3D = { plantActing, drawActingPlant,");
function api(quiet){const w={matchMedia:()=>({matches:quiet}),AtollGarden:{PLANT_DEFS:{dhunburi:{fuseTime:.95}}}};vm.runInNewContext(src,{window:w,URLSearchParams});return w.AtollGarden.World3D;}
const a=api(false), q=api(true);
const spans={mirihi:.65,ruh:.24,kashikeyo:.28,bilamagu:.25,mirus:.22,banbukeyo:.35,dhunburi:0};
const result={};
for(const [type,span] of Object.entries(spans)){
 const plant={type,animTimer:span,animState:type==="ruh"?"throw":"idle",windupTimer:0,hp:100,maxHp:100,fuseTimer:.19,bobPhase:.15,burstLeft:0};
 const all=Array.from({length:80},(_,i)=>a.plantActing({...plant,animTimer:span*(1-i/80)},i/30));
 for(const m of all){assert(Number.isFinite(m.sx+m.sy+m.shear)); assert(m.sx>.81&&m.sx<1.2&&m.sy>.81&&m.sy<1.2&&Math.abs(m.shear)<.31);}
 const m=a.plantActing(plant,0);
 const moves=[];
 a.drawActingPlant({save(){},restore(){},translate(...v){moves.push(v);},transform(...v){moves.push(v);},drawImage(){}},{width:50,height:60},25,55,210,170,.95,m);
 assert.deepEqual(moves[0],[210,170]);assert.deepEqual(moves[1].slice(-2),[0,0]);
 assert.equal(JSON.stringify(q.plantActing(plant,0)),'{"sx":1,"sy":1,"shear":0}');
 result[type]=m;
}
assert(a.plantActing({type:"ruh",animState:"windup",windupTimer:.02},0).shear>.13);
assert(result.ruh.shear<-.18 && result.kashikeyo.sy<.92 && result.mirihi.sy>1.05 && result.mirus.sx>1.08);
console.log("Seven motion profiles, 560 samples, stationary pivots and reduced motion verified.");
fs.writeFileSync("opus-test/acting-matrix-report.json",JSON.stringify(result,null,2));