// 844x390 board screenshots: all seven plants planted, plus painted spirits posed or walking in.
//   node opus-test/board-shots.mjs [plants|spirits|wave|throw] outfile.png
import { launch, sleep, CELL_JS, root } from "./cdp.mjs";
import { serveApprovedBoard } from "./approved-board.mjs";

const mode = process.argv[2] || "plants";
const out = process.argv[3] || `opus-test/overnight/board-${mode}.png`;
const roster = [["mirihi", 1, 1], ["ruh", 2, 3], ["kashikeyo", 2, 5], ["bilamagu", 4, 4], ["mirus", 1, 4], ["banbukeyo", 3, 1], ["dhunburi", 3, 6]];
// type, row, wx, extra state for a pose
const poses = [
  ["kuda_fureytha", 0, 6.2, {}], ["santhi_mariyambu", 1, 7.4, { maxArmor: 95, armor: 95 }], ["kashi_handi", 2, 6.0, { attackAnim: 0.14 }],
  ["vigani", 3, 7.6, { dashTimer: 0.3 }], ["foolhu_dhigu_handi", 4, 6.4, {}], ["safaru_kaiydha", 0, 8.1, { summonAnim: 0.3 }],
  ["bodu_fureytha", 3, 8.6, { maxArmor: 220, armor: 120 }], ["kuda_fureytha", 2, 8.0, { slowTimer: 5 }], ["santhi_mariyambu", 4, 8.4, { maxArmor: 95, armor: 0 }]
];

const c = await launch();
let approved;
try {
  if (process.env.APPROVED_BOARD) approved = await serveApprovedBoard(root);
  await c.open(844, 390, approved?.url);
  if (process.env.GEOMETRY_BACKDROP) await c.evaluate("if (AtollGarden.Backdrop) AtollGarden.Backdrop.draw = () => false");
  await c.evaluate(`(function(){const W=AtollGarden.World3D,orig=W.render;window.__s=null;W.render=function(ctx,s,sp){window.__s=s;if(window.__pin)window.__pin(s);return orig.apply(this,arguments)};})()`);
  await sleep(200);
  // Hold the one-use fuses open so Mirus and Dhunburi stay on the board for the shot.
  await c.evaluate(`window.__hold=s=>s.plants.forEach(p=>{if(AtollGarden.PLANT_DEFS[p.type].fuseTime)p.fuseTimer=30});window.__pin=window.__hold`);
  await c.evaluate(`window.__s.iru=5000`);
  for (const [id, r, col] of roster) {
    await c.tapEl(`[data-tool="${id}"]`);
    const p = await c.evaluate(`(function(){${CELL_JS};return cellClient(${r},${col})})()`);
    await c.tap(p.x, p.y);
  }
  if (mode === "spirits") {
    await c.evaluate(`(function(){const s=window.__s;const CFG=AtollGarden.CONFIG;const defs=AtollGarden.SPIRIT_DEFS;
      const P=${JSON.stringify(poses)};
      s.spirits=P.map(([type,row,wx,extra],i)=>Object.assign({id:900+i,type,row,wx,wz:(row+0.5)*CFG.CELL_Z,hp:9999,maxHp:9999,armor:0,maxArmor:0,speed:0,attackTimer:99,attackAnim:0,hitFlash:0,slowTimer:0,burnTimer:0,burnDps:0,stunTimer:0,panicTimer:0,hasVaulted:true,vaultTimer:0,dashCooldown:99,dashTimer:0,tetherCooldown:99,tetherTimer:0,tetherTargetX:null,summonCooldown:99,summonsLeft:0,summonAnim:0,animSeed:i*1.7},extra));
      window.__pin=function(s){window.__hold(s);s.spirits.forEach((e,i)=>{e.wx=P[i][2];e.hp=${process.env.DAMAGE ? 6000 : 9999};e.attackAnim=P[i][3].attackAnim||0;});};})()`);
    await sleep(500);
  } else if (mode === "throw") {
    // A stationary target in Ruh's lane; capture the frame where Ruh is mid-throw.
    await c.evaluate(`(function(){const s=window.__s;const CFG=AtollGarden.CONFIG;
      s.spirits=[["kuda_fureytha",2,6.6],["santhi_mariyambu",1,7.6],["kashi_handi",3,7.2],["vigani",4,8.0]].map(([type,row,wx],i)=>({id:900+i,type,row,wx,wz:(row+0.5)*CFG.CELL_Z,hp:9999,maxHp:9999,armor:0,maxArmor:0,speed:0,attackTimer:99,attackAnim:0,hitFlash:0,slowTimer:0,burnTimer:0,burnDps:0,stunTimer:0,panicTimer:0,hasVaulted:true,vaultTimer:0,dashCooldown:99,dashTimer:0,tetherCooldown:99,tetherTimer:0,tetherTargetX:null,summonCooldown:99,summonsLeft:0,summonAnim:0,animSeed:i*1.7}));
      window.__pin=function(s){
        window.__hold(s);
        s.plants.forEach(p=>{if(p.type!=='ruh')p.cooldown=30;});
        s.spirits.forEach(e=>{e.hp=9999;e.speed=0;});
        const throwInFlight = s.plants.some(p=>p.type==='ruh'&&p.animState==='throw'&&p.animTimer>0.13&&p.animTimer<0.24)
          && s.projectiles.some(p=>p.kind==='kurumba');
        if (throwInFlight) s.dialogPaused = true;
      };})()`);
    let hit = false;
    for (let i = 0; i < 400 && !hit; i++) { await sleep(25); hit = await c.evaluate("window.__s.dialogPaused"); }
    if (!hit) throw new Error("Ruh did not reach the mid-throw pose with a kurumba in flight");
  } else if (mode === "wave") {
    await c.tapEl("#btn-send-wave");
    await sleep(Number(process.argv[4] || 9000));
    await c.evaluate(`window.__pin=function(s){window.__hold(s);s.plants.forEach(p=>{p.hp=p.maxHp;});}`);
  }
  if (process.env.BANNER) {
    // Review aid: hold a spawn banner and a counter tip on screen.
    await c.evaluate(`(function(){const prev=window.__pin;window.__pin=function(s){prev&&prev(s);s.banner={text:${JSON.stringify(process.env.BANNER)},urgent:false,timer:99};};
      const fb=document.getElementById('feedback-bar');fb.textContent=${JSON.stringify(process.env.FEEDBACK || "")};})()`);
    await sleep(300);
  }
  await c.evaluate(`document.activeElement&&document.activeElement.blur()`);
  await sleep(300);
  await c.shot(out);
  console.log("saved", out, JSON.stringify(await c.evaluate("window.__opusErrors")));
} finally { approved?.close(); await c.close(); }
