// ?lab uses the game's real rigs and timing. No duplicated roster or gameplay loop.
(() => {
  const plants = Object.keys(AG.RIGS), spirits = Object.keys(AG.SPIRIT_RIGS);
  const panel = document.createElement('section');
  panel.innerHTML = `<style>
    body{max-width:850px;margin:3vh auto;padding:0 16px;background:#1e2826}
    h1{font-size:22px;margin:0 auto 0 0}header,nav{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:16px 0}
    select,button{font:inherit;font-weight:600;background:#364843;color:#fff5dc;padding:8px 12px;border:1px solid #527268;border-radius:8px}
    input{accent-color:#ffc064}input[type=range]{flex:1;min-width:120px}output{font-variant-numeric:tabular-nums}
    #play{background:#ffbf59;color:#271d15;min-width:72px}canvas{width:100%;border-radius:14px}
  </style>
  <header><h1>Atoll Garden · Motion</h1><select aria-label="Character" id="actor"></select>
  <label><input type="checkbox" id="quiet"> Reduced motion</label></header>
  <nav><button id="play">Pause</button><button id="prev" aria-label="Back one frame">−1f</button>
  <input type="range" aria-label="Time" id="time" min="0" max="3200" step="1" value="0">
  <button id="next" aria-label="Forward one frame">+1f</button><output id="ms"></output></nav>
  <nav id="beats"></nav>`;
  c.before(panel);
  const el = id => panel.querySelector('#' + id);
  for (const id of [...plants, ...spirits]) {
    const rig = AG.RIGS[id] || AG.SPIRIT_RIGS[id];
    el('actor').add(new Option(rig.name || id, id));
  }
  const actor = el('actor'), time = el('time'), quiet = el('quiet');
  quiet.checked = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ([...plants, ...spirits].includes(q.get('lab'))) actor.value = q.get('lab');
  c.width = 840; c.height = 394;
  let playing = !quiet.checked, last, t = 0;
  function draw() {
    const id = actor.value, plant = AG.RIGS[id], rig = plant || AG.SPIRIT_RIGS[id];
    const def = AG.PLANT_DEFS[id] || AG.SPIRIT_DEFS[id], m = AG.Motion;
    const age = t - 1, stop = Math.min(t, 0.76);
    const pose = plant ? (rig.loop?.(t) || {}) : {
      wx: 4, wz: 2, walkDist: stop * def.speed, speed: def.speed,
      gaitSpeed: def.speed * (1 - m.smooth((t - 0.67) / 0.09)),
      contactIn: Math.max(0, -age), attackAnim: age >= 0 ? Math.max(0, m.release - age) : 0,
      armor: def.armor || 0, maxArmor: def.armor || 0
    };
    if (id === "kaashi" && t >= 1) Object.assign(pose, { maxHp: 100, hp: t < 1.6 ? 60 : 25 });
    if (plant && m.profile(id).prepare && t < 1) pose.cooldown = 1 - t;
    if (plant && m.profile(id).cue === "flick" && t >= 1) pose.lastShotAt = 1;
    if (!plant && t >= 2.25) pose.dying = m.clamp((t - 2.25) / m.profile(id).fall);
    const hit = plant ? 2.55 : 1.6;
    if (t >= hit && t < hit + 0.16) pose.hitFlash = hit + 0.16 - t;
    yard(840,394);
    if (pose.blastDone) {
      const list = [];
      const state = { fires: [{ age: pose.blastAge, wx: 2.5, wz: 1 }] };
      AG.MirusFX.queue(list, g, state, x => ({ x: 24 + x * 99, y: 315 }), quiet.checked);
      list[0].draw();
      const target = AG.SPIRIT_RIGS.kuda_fureytha;
      const ghost = AG.Motion.ghost({ type: "kuda_fureytha", wx: 5, wz: 1 }, true);
      ghost.dying = pose.blastAge / ghost.duration;
      AG.MirusFX.ash(g, 519, 315, 2.6, ghost, target, t, quiet.checked);
      list[1].draw();
    }
    const preview = plant ? AG.drawRigPreview : AG.drawSpiritPreview;
    for (const [x, size] of [[258, Math.min(5.8, 263 / rig.height)], [667, 1]]) {
      if (pose.blastDone) continue;
      shadow(x,329,Math.min(94,size * 15));
      preview(g,id,x,329,size,pose,t,quiet.checked);
    }
    g.fillStyle = "#ffefc9"; g.font = "bold 15px system-ui";
    if (pose.blastDone) g.fillText("Lane effect",28,32);
    else { g.fillText("Detail",28,32); g.fillText("1× logical size",611,32); }
    time.value = Math.round(t * 1000); el('ms').value = (t.toFixed(3)) + " s";
    el('play').textContent = playing ? "Pause" : "Play";
  }
  function seek(s) { playing = false; t = Math.min(3.2,Math.max(0,s)); draw(); }
  function select() {
    const id = actor.value;
    const beats = id === "mirus" ? [["Idle",0.3],["Brace",1.88],["Ignite",2.25],["Ash",2.8]]
      : id === "kaashi" ? [["Idle",0.3],["Cracks",1.1],["Shell",1.8],["Hit",2.55]]
      : id === "ruh" ? [["Idle",0.3],["Wind-up",1.32],["Release",1.2+AG.PLANT_DEFS.ruh.windupTime],["Hit",2.55]]
      : AG.RIGS[id] ? [["Idle",0.3],["Action",1.15],["Follow-through",1.55],["Hit",2.55]]
      : [["Walk",0.35],["Prepare",1-AG.Motion.profile(id).lead*0.45],["Contact",1],["Recoil",1.6],["Fall",2.25+AG.Motion.profile(id).fall*0.55]];
    el("beats").replaceChildren();
    for (const [label,s] of beats) {
      const button = document.createElement("button");
      button.textContent = label; button.onclick = () => seek(s); el("beats").append(button);
    }
    t = 0; draw();
  }
  actor.onchange = select;
  time.oninput = () => seek(Number(time.value) / 1000);
  el("prev").onclick = () => seek(t - 1/60);
  el("next").onclick = () => seek(t + 1/60);
  el("play").onclick = () => { playing = !playing; draw(); };
  quiet.onchange = draw;
  function tick(now) {
    if (playing) { t = (t + (now - (last ?? now))/1000) % 3.2; draw(); }
    last = now; requestAnimationFrame(tick);
  }
  select(); window.addEventListener("load",draw); requestAnimationFrame(tick);
})();
