// 844x390 board screenshots: all seven plants planted, plus painted spirits posed or walking in.
//   node opus-test/board-shots.mjs [plants|spirits|wave|throw] outfile.png
//   node opus-test/board-shots.mjs [foolhu|handi] outfile.png [width height]
// Set BOARD_REF to capture the same scene directly from a git ref.
import { launch, sleep, CELL_JS, root } from "./cdp.mjs";
import { serveApprovedBoard } from "./approved-board.mjs";

const mode = process.argv[2] || "plants";
const out = process.argv[3] || `opus-test/overnight/board-${mode}.png`;
const handi = mode === "handi";
const foolhu = mode === "foolhu" || handi;
const width = foolhu ? Number(process.argv[4] || 874) : 844;
const height = foolhu ? Number(process.argv[5] || 402) : 390;
const roster = [["mirihi", 1, 1], ["ruh", 2, 3], ["kashikeyo", 2, 5], ["bilamagu", 4, 4], ["mirus", 1, 4], ["banbukeyo", 3, 1], ["dhunburi", 3, 6]];
const foolhuRoster = [
  ["kashikeyo", 3, 4], ["mirihi", 1, handi ? 0 : 1], ["ruh", 0, 3], ["bilamagu", 4, 4],
  ["mirus", 1, 4], ["banbukeyo", handi ? 4 : 0, 1], ["dhunburi", 3, 6], ["kashikeyo", 2, 4]
];
// type, row, wx, extra state for a pose
const poses = [
  ["kuda_fureytha", 0, 6.2, {}], ["santhi_mariyambu", 1, 7.4, { maxArmor: 95, armor: 95 }], ["kashi_handi", 2, 6.0, { attackAnim: 0.14 }],
  ["vigani", 3, 7.6, { dashTimer: 0.3 }], ["foolhu_dhigu_handi", 4, 6.4, {}], ["safaru_kaiydha", 0, 8.1, { summonAnim: 0.3 }],
  ["bodu_fureytha", 3, 8.6, { maxArmor: 220, armor: 120 }], ["kuda_fureytha", 2, 8.0, { slowTimer: 5 }], ["santhi_mariyambu", 4, 8.4, { maxArmor: 95, armor: 0 }]
];

const c = await launch();
let approved;
try {
  if (process.env.BOARD_REF || process.env.APPROVED_BOARD) approved = await serveApprovedBoard(root, process.env.BOARD_REF);
  if (foolhu) {
    await c.send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => {
      let seed = 61, now = 1000, nextFrame;
      Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      window.requestAnimationFrame = cb => { nextFrame = cb; return 1; };
      window.__advance = () => { now += 50; nextFrame(now); };
    })()` });
  }
  await c.open(width, height, approved?.url);
  if (process.env.GEOMETRY_BACKDROP) await c.evaluate("if (AtollGarden.Backdrop) AtollGarden.Backdrop.draw = () => false");
  await c.evaluate(`(function(){const W=AtollGarden.World3D,orig=W.render;window.__s=null;W.render=function(ctx,s,sp){window.__s=s;if(window.__pin)window.__pin(s);return orig.apply(this,arguments)};})()`);
  if (foolhu) await c.evaluate("for (let i = 0; i < 70; i++) window.__advance()");
  for (let i = 0; i < 40 && !(await c.evaluate("!!window.__s")); i++) await sleep(100);
  // Hold the one-use fuses open so Mirus and Dhunburi stay on the board for the shot.
  await c.evaluate(`window.__hold=s=>s.plants.forEach(p=>{if(AtollGarden.PLANT_DEFS[p.type].fuseTime)p.fuseTimer=30});window.__pin=window.__hold`);
  await c.evaluate(`window.__s.iru=5000`);
  for (const [id, r, col] of foolhu ? foolhuRoster : roster) {
    if (foolhu && id === "kashikeyo" && r === 2) {
      // Let the second shield recharge after planting the one that catches Vigani.
      await c.evaluate("for (let i = 0; i < 44; i++) window.__advance()");
    }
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
  } else if (foolhu) {
    // Use the actual Wave 3 spawn schedule and stop on Foolhu's first real tether hit.
    await c.evaluate(`(() => {
      const s = window.__s;
      s.waveIndex = 2;
      s.currentWave = AtollGarden.WAVES[2];
      s.waveTotalSpirits = s.currentWave.spawns.length;
      const world = AtollGarden.World3D;
      const render = world.render;
      world.render = function (...args) { window.__renderFrame = () => render.apply(this, args); };
    })()`);
    await c.tapEl("#btn-send-wave");
    const strike = await c.evaluate(`(() => {
      for (let i = 0; i < 760; i++) {
        window.__advance();
        const s = window.__s;
        window.__hold(s);
        if (i % 20 === 0 && s.waveElapsed < 18) {
          document.dispatchEvent(new KeyboardEvent("keydown", { key: "c", bubbles: true }));
        }
        const e = s.spirits.find(e => e.type === "foolhu_dhigu_handi" && e.tetherTimer > 0 &&
          e.tetherTimer <= 0.29 && !e.hitFlash);
        const kuda = s.spirits.find(e => e.type === "kuda_fureytha" && e.wx > 0.8 && e.wx < 8.4 && !e.hitFlash);
        if (e && (!${handi} || kuda)) {
          window.__renderFrame();
          return { wave: s.currentWave.number, time: s.waveElapsed, row: e.row, wx: e.wx, target: e.tetherTargetX,
            kuda: kuda && { row: kuda.row, wx: kuda.wx }, plants: s.plants.map(p => [p.type, p.row, p.col]) };
        }
      }
      return null;
    })()`);
    if (!strike) throw new Error(`No Wave 3 tether frame${handi ? " with Kuda on the board" : ""}`);
    console.log(JSON.stringify(strike));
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
