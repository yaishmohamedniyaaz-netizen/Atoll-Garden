/* Painted spirit motion. Spirits are drawn from AG.SPIRIT_RIGS (traced by paint2rig) and driven by the
   game's own spirit state: walking, attackAnim, hitFlash, vault/dash/tether/summon timers and armor.
   Each driver returns { body, parts, alpha, phase, swayGain } for the shared painted runtime.
   Body values are changes from rest in game px or radians. Spirits face left, so a negative angle leans forward. */
(function (global) {
  "use strict";
  const AG = global.AtollGarden || (global.AtollGarden = {});
  const PI = Math.PI;
  const Motion = AG.Motion;

  const mix = (a, b) => {
    const out = { ...a };
    for (const k of Object.keys(b || {})) out[k] = (out[k] || 0) + b[k];
    return out;
  };
  const scaleBy = (o, k) => Object.fromEntries(Object.entries(o || {}).map(([key, v]) => [key, v * k]));

  /* spec: { bob, tilt, sway, lean, lunge, atk: {part: {angle,x,y,sx,sy}} (full strength at the strike), idleParts }
     extra(e, t, m, ctx) may adjust the pose for the spirit's special states. */
  function makePose(spec, extra) {
    return function pose(e, t, quiet) {
      const m = { body: {}, parts: {}, alpha: 1, swayGain: spec.sway ?? 2.2, afterPart: e.paintAfterPart };
      if (quiet || e.paintRest) { m.swayGain = 0; Motion.defeat(m, e, true); return m; }
      const feel = Motion.profile(e.type);
      const stunned = e.stunTimer > 0;
      /* Gait. In the game the step phase comes from distance walked (e.walkDist, in tiles), so feet keep
         pace with the ground and stop when the spirit stops. Previews without game state step on a clock. */
      const inGame = e.walkDist !== undefined;
      const base = Math.max(0.05, e.speed || 0.4);
      const speed = inGame ? (e.gaitSpeed || 0) : base;
      const walk = stunned ? 0 : Math.min(1, speed / (base * 0.45)) * (1 - Motion.smooth((e.dying || 0) * 4));
      const run = stunned ? 0 : Math.max(spec.runner ? 0.55 : 0, Math.min(1, (speed / base - 1.35) / 0.9));
      const stepLen = spec.stepLen ?? 0.3;
      const ph = inGame
        ? (e.walkDist / stepLen + (e.animSeed || 0)) * PI
        : (t * base / stepLen * (e.slowTimer > 0 ? 0.5 : 1) + (e.animSeed || 0)) * PI;
      m.phase = ph;
      const step = walk * Math.abs(Math.sin(ph));
      const ctx = {
        ph, step, walk, run,
        /* s: signed stride, -1..1, already zero when standing or stunned. */
        s: walk * Math.sin(ph),
        a: Motion.contact(e, feel),
        dying: e.dying || 0
      };
      const bob = (spec.bob ?? 1.4) * (1 + 0.9 * run);
      const walkBody = spec.walkBody === false ? 0 : 1;   /* 0: the driver moves the body for walking itself */
      m.body = {
        y: -bob * step,
        angle: (spec.tilt ?? 0.04) * ctx.s - (spec.lean ?? 0.14) * ctx.a - (spec.runLean ?? 0.12) * run * walk,
        x: -(spec.lunge ?? 2) * ctx.a,
        sx: 0.025 * Math.cos(ph * 2) * walk * walkBody,
        sy: -0.03 * Math.cos(ph * 2) * walk * walkBody
      };
      m.swayGain = (spec.sway ?? 2.2) * (0.35 + 0.65 * walk);
      if (ctx.a) for (const [id, k] of Object.entries(spec.atk || {})) m.parts[id] = mix(m.parts[id] || {}, scaleBy(k, ctx.a));
      if (stunned) m.body.angle += 0.05 * Math.sin(t * 26);
      if (e.hitFlash > 0) {
        const h = Math.min(1, e.hitFlash / 0.16);
        const force = (e.hitPower || 1) / feel.weight;
        const punch = h * h * force;
        m.body.sx += 0.09 * punch;
        m.body.sy -= 0.11 * punch;
        m.body.x += 4.2 * h * force;
        m.body.y -= 1.4 * Math.sin(h * Math.PI);
        m.body.angle += 0.14 * h * force;
      }
      if (extra) extra(e, t, m, ctx);
      Motion.defeat(m, e, false);
      return m;
    };
  }

  const part = (m, id, v) => { m.parts[id] = mix(m.parts[id] || {}, v); };

  const DRIVERS = {};
  const demoBase = [
    { label: "Attack", pose: { attackAnim: Motion.release }, t: 1 },
    { label: "Hit", pose: { hitFlash: 0.1 }, t: 1.1 },
    { label: "Chilled", pose: { slowTimer: 1 }, t: 1.3 },
    { label: "Defeat", pose: { dying: 0.55 }, t: 1.1 }
  ];
  function def(id, spec, extra, demo = []) {
    DRIVERS[id] = { pose: makePose(spec, extra), demo: [...demoBase.slice(0, 1), ...demo, ...demoBase.slice(1)] };
  }

  /* Planted walk, for spirits whose legs are cut from their painting into thigh, shin and foot
     (layers thigh-<side>, shin-<side>, foot-<side>). A foot on the ground stays where it landed while the
     body moves over it; then it lifts, swings forward and lands again. Steps are measured in ground
     covered, so the feet never slide: one full cycle (every foot steps once) covers gait.cycle tiles.
     A two-bone solve (law of cosines) bends each knee so the ankle reaches its foot target; the knee keeps
     the side the painting bends it to. The body can surge (move faster while one foot is in the air),
     dips after each footfall and rocks a little.
     Gait numbers, per spirit:
       cycle   tiles per full cycle        duty    share of the cycle a foot is on the ground
       cycleRig  instead of cycle: rig px of ground per cycle. The stride then keeps to the painted legs
               when the spirit is drawn bigger or smaller (a bigger spirit takes longer, slower steps).
       lift    swing height, rig px        surge   body speed swing (0 steady, 0.55 = 0.45x..1.55x)
       surgeAt cycle point of fastest      surgeHz body speed pulses per cycle (1, or 2 = a lurch every step)
       bob     body dip after footfalls, rig px
       roll    body rock, radians          toe     toe down at lift off, toe up before landing
       drop    how far the painted soles float above the ground point, rig px: body and feet move down by it
       sink    body lowered while walking, rig px (gives a straight painted leg room to bend)
       hitch   [{ at, width, y, x, angle }]: extra body moves around cycle point `at` (a limp's drop)
       reach   share of a leg's length its foot may be from the hip. The body sinks just as much as it
               must for both feet to reach their spots, so the knees bend more in a long stride.
       runLift extra swing height when the spirit runs (1 = twice as high at a full run)
       legs    { side: { phase, at | center, lift?, duty?, hip? } }: phase = when this foot lands (0..1);
               at = where its stance sits, in cycles behind the painted ankle; or center = the middle
               of its stance in rig px from the ground point (negative is in front); hip = [x, y] rig px
               to move the thigh's top under the clothes, so both hips sit under the body and the feet
               can pass each other (a painting in mid-stride has its hips far apart); parts = layer names
               { thigh, shin, foot } when they are not thigh-<side>...; thigh: null when the thigh is hidden
               under clothes and only shin and foot are cut: the shin then tilts tilt (0..1, default 0.5)
               of the way toward its foot and its knee slides out of sight for the rest. */
  const GAITS = AG.GAITS = {
    kuda_fureytha: { cycle: 0.21, duty: 0.62, lift: 1.25, surge: 0.55, surgeAt: 0.31, bob: 0.45, roll: 0.02, toe: 0.22,
      legs: { front: { phase: 0, at: 0.0 }, back: { phase: 0.5, at: 0.36 } } },
    /* Santhi: slow, heavy steps with a steady beat, legs taking turns (no limp). Each foot lifts clearly
       and lands past the other one; the body lurches forward after every footfall and sinks into the bent
       knees. The painting is in mid-stride, so its hips are far apart: hip moves the thigh tops closer
       under the dress, and the far one up (that leg is painted longer), so the feet pass each other; the
       stances sit under the middle of the dress so the steps reach both its front and its torn back.
       Both hips sit near the middle, so the feet step as far back as forward. cycleRig 21 is about 0.57
       tiles at size 1.35, so a step takes about 0.8 s at her speed. Her near leg is painted short and
       straight: a longer stride makes the body sink a lot to let that foot reach behind her. */
    santhi_mariyambu: { cycleRig: 21, duty: 0.6, lift: 2.2, surge: 0.4, surgeAt: 0.12, surgeHz: 2, bob: 0.7, roll: 0, toe: 0.28,
      sink: 0.4, drop: 0.88, reach: 0.96,
      legs: { near: { phase: 0, center: -1.5, stand: -5.5, hip: [6.4, 2.2] },
              far: { phase: 0.5, center: -1.5, stand: 2.5, lift: 1.9, hip: [-2.9, -1.5] } } },
    /* Safaru Kaiydha: tall and slow under a long robe, so only her feet show. They take turns: the back
       foot lifts under the hem and comes down in front. The body lurches forward over each new foot and
       drops onto it (the waist bend is in her driver). */
    safaru_kaiydha: { cycleRig: 36, duty: 0.62, lift: 2.0, surge: 0.4, surgeAt: 0.1, surgeHz: 2, bob: 1.1, roll: 0, toe: 0.22,
      feet: { near: "leg-near", far: "leg-far" },
      legs: { near: { phase: 0, center: 0 }, far: { phase: 0.5, center: 0 } } },
    /* Foolhu Dhigu Handi (Dec 11 painting): tall and black, face hidden in his hair. Stiff monster steps:
       the legs stay straight while planted (a knee only bends to lift the foot), and the whole body
       tilts hard to the side of the planted foot at every step. His pace changes (walk, freeze, rush, stagger) only change how fast the steps
       come (a rush also lifts them higher), so the feet never slide. */
    foolhu_dhigu_handi: { cycleRig: 30, duty: 0.6, lift: 3.0, surge: 0.3, surgeAt: 0.1, surgeHz: 2, bob: 0.6, roll: 0.1, toe: 0.22,
      stiff: 0.985, runLift: 0.8,
      legs: { near: { phase: 0, center: 4, stand: 8, hip: [-1.5, 0], parts: { thigh: "leg-near", shin: "shin-near", foot: "foot-near" } },
        far: { phase: 0.5, center: -4, stand: -9, hip: [1.5, 0], parts: { thigh: "leg-far", shin: "shin-far", foot: "foot-far" } } } }
  };
  AG.KUDA_GAIT = GAITS.kuda_fureytha;   /* old name, used by the walk harness */
  const frac = v => v - Math.floor(v);
  const wrapAngle = a => a - 2 * PI * Math.round(a / (2 * PI));
  const ease = u => u * u * (3 - 2 * u);
  const legRigs = {};
  function legRig(id) {
    const rig = AG.SPIRIT_RIGS && AG.SPIRIT_RIGS[id], g = GAITS[id];
    if (!rig || !g) return null;
    if (legRigs[id] && legRigs[id].rig === rig) return legRigs[id];
    const index = sid => rig.layers.findIndex(l => l.id === sid);
    const legs = {};
    for (const side of Object.keys(g.legs)) {
      const cfg = g.legs[side], names = cfg.parts || {};
      /* parts: { thigh, shin, foot } layer names (default thigh-<side>...). thigh: null = the thigh is not
         painted (it is under the clothes): the shin is tilted part of the way and its knee slides */
      const ids = { thigh: names.thigh === undefined ? "thigh-" + side : names.thigh,
        shin: names.shin || "shin-" + side, foot: names.foot || "foot-" + side };
      const hi = ids.thigh ? index(ids.thigh) : -1, ki = index(ids.shin), ai = index(ids.foot);
      if ((ids.thigh && hi < 0) || ki < 0 || ai < 0) return null;
      const knee = rig.layers[ki], ankle = rig.layers[ai], hip = ids.thigh ? rig.layers[hi] : null;
      const K = [knee.px, knee.py], A = [ankle.px, ankle.py];
      const H = hip ? [hip.px, hip.py] : K;
      const l1 = Math.hypot(K[0] - H[0], K[1] - H[1]), l2 = Math.hypot(A[0] - K[0], A[1] - K[1]);
      /* which side of the hip-ankle line the painted knee sits on */
      const bend = Math.sign((A[0] - H[0]) * (K[1] - H[1]) - (A[1] - H[1]) * (K[0] - H[0])) || 1;
      /* the layers above the thigh (a torso, say), root first: the solve runs in the thigh's parent space */
      const chain = [];
      for (let i = (hip || knee).parent; i >= 0; i = rig.layers[i].parent) chain.unshift(rig.layers[i]);
      legs[side] = { H, K, A, l1, l2, bend, chain, ids, thigh0: Math.atan2(K[1] - H[1], K[0] - H[0]), shin0: Math.atan2(A[1] - K[1], A[0] - K[0]) };
    }
    return (legRigs[id] = { rig, legs });
  }
  /* Body ground track: share of the cycle's ground the body has covered at cycle point f (0..1). */
  const surgeTrack = (f, g, hz = g.surgeHz || 1) =>
    f + g.surge / (2 * PI * hz) * (Math.sin(2 * PI * hz * (f - g.surgeAt)) + Math.sin(2 * PI * hz * g.surgeAt));
  /* Rig px per tile for a spirit (the sizing world3d uses to draw it). */
  function rigTile(id) {
    const def = AG.SPIRIT_DEFS && AG.SPIRIT_DEFS[id];
    const ref = (AG.World3D && AG.World3D.CAM && AG.World3D.CAM.refScale) || 57.07;
    return ref / (((def && def.scale) || 1) * 1.10 * (AG.unitSize ? AG.unitSize(id) : 1));
  }
  /* Where a layer's pivot sits in rig px (a waist, a hip), or null. */
  function layerPivot(id, layerId) {
    const rig = AG.SPIRIT_RIGS && AG.SPIRIT_RIGS[id];
    const layer = rig && rig.layers.find(l => l.id === layerId);
    return layer ? [layer.px, layer.py] : null;
  }
  /* Bend the whole body by angle a about a layer's pivot (the waist) instead of about the feet:
     paint-rig turns the body about the ground point, so the body also moves to keep that pivot still.
     Negative a tips the top forward (spirits face left). The layer itself should take -a to keep hanging. */
  function bendAt(m, id, layerId, a) {
    const P = layerPivot(id, layerId);
    if (!P || !a) return;
    const b = m.body.angle || 0, ca = Math.cos(a), sa = Math.sin(a);
    const dx = P[0] - (ca * P[0] - sa * P[1]), dy = P[1] - (sa * P[0] + ca * P[1]);
    m.body.x = (m.body.x || 0) + Math.cos(b) * dx - Math.sin(b) * dy;
    m.body.y = (m.body.y || 0) + Math.sin(b) * dx + Math.cos(b) * dy;
    m.body.angle = b + a;
  }
  /* Carry layer `childId` along with layer `parentId` when the rig has no bone between them. (A piece whose
     paint must reach under another piece is listed before it in the part file, and a part can only hang
     from an earlier one: the hair is listed before the head, the forearm before the sleeve.) The child gets
     its parent's turn and the move of its own pivot, on top of the angle the driver gave it.
     Call it once, after both are posed. The parent's scale is not passed on. */
  function ride(m, id, childId, parentId) {
    const P = layerPivot(id, childId), H = layerPivot(id, parentId);
    if (!P || !H) return;
    const k = m.parts[parentId] || {}, own = m.parts[childId] || {};
    const a = k.angle || 0, ca = Math.cos(a), sa = Math.sin(a);
    const ox = P[0] + (own.x || 0) - H[0], oy = P[1] + (own.y || 0) - H[1];
    m.parts[childId] = { ...own, angle: (own.angle || 0) + a,
      x: H[0] + (k.x || 0) + ca * ox - sa * oy - P[0], y: H[1] + (k.y || 0) + sa * ox + ca * oy - P[1] };
  }
  /* Undo one layer's part transform (as paint-rig applies it) on a point. */
  function undoPart(m, layer, x, y) {
    const k = m.parts[layer.id];
    const sway = layer.sway ? (m.swayGain ?? 1) * layer.sway * Math.sin((m.phase || 0) - layer.depth * 0.53) : 0;
    const a = sway + ((k && k.angle) || 0);
    const dx = (k && k.x) || 0, dy = (k && k.y) || 0, sx = 1 + ((k && k.sx) || 0), sy = 1 + ((k && k.sy) || 0);
    const ox = x - layer.px - dx, oy = y - layer.py - dy, cs = Math.cos(a), sn = Math.sin(a);
    return [layer.px + (cs * ox + sn * oy) / sx, layer.py + (-sn * ox + cs * oy) / sy];
  }
  /* Poses the legs of spirit `id` for this frame and returns the cycle position u (cycles), or null when
     the spirit has no planted legs. Call it after every other part that a thigh hangs from is posed. */
  /* Where spirit e is in its gait cycle, in cycles (ground covered / cycle length). */
  function gaitU(id, e, t) {
    const g = GAITS[id];
    /* ground covered, in tiles. walkDist lags the drawn position by this frame's step, so add it back. */
    const inGame = e.walkDist !== undefined;
    const dist = inGame
      ? e.walkDist + Math.max(0, Math.min(1, (e.gaitLastWx ?? e.wx) - e.wx))
      : t * Math.max(0.05, e.speed || 0.4) * (e.slowTimer > 0 ? 0.5 : 1);
    return dist / (g.cycleRig ? g.cycleRig / rigTile(id) : g.cycle) + (e.animSeed || 0) * 0.5;
  }
  /* The body's part of a planted gait: surge (moves on the ground track, not the clock), dip after
     footfalls, small rock, sink. Returns the cycle position and stride for the feet. */
  function gaitBody(id, g, e, t, m, c) {
    const cyc = g.cycleRig || g.cycle * rigTile(id);   /* rig px of ground per cycle */
    const u = gaitU(id, e, t);
    const f = frac(u);
    const w = c.walk;
    m.phase = 2 * PI * u;
    const surge = g.surge || 0, hz = g.surgeHz || 1;
    const trackMean = surge / (2 * PI * hz) * Math.sin(2 * PI * hz * (g.surgeAt || 0));
    const surgeX = surge ? -cyc * (surgeTrack(f, g) - f - trackMean) : 0;
    const dip = 0.5 + 0.5 * Math.cos(4 * PI * (f - 0.08));
    m.body.x = (m.body.x || 0) + surgeX;
    m.body.y = (m.body.y || 0) + (g.bob || 0) * w * dip;
    m.body.angle = (m.body.angle || 0) + (g.roll || 0) * w * Math.sin(2 * PI * f);
    if (g.sink) m.body.y += g.sink;
    if (g.drop) m.body.y += g.drop;
    for (const h of g.hitch || []) {
      const x = frac(f - h.at + 0.5) - 0.5;          /* -0.5..0.5 cycles from the hitch */
      const k = Math.abs(x) < h.width / 2 ? w * Math.cos(PI * x / h.width) ** 2 : 0;
      m.body.y += (h.y || 0) * k; m.body.x += (h.x || 0) * k; m.body.angle += (h.angle || 0) * k;
    }
    m.ownBody = true;
    return { u, w, cyc };
  }
  /* Where a foot goes, in rig px from the game position: a planted foot moves back exactly as fast as
     the ground does; a swinging foot lifts and travels forward one cycle of ground. A = the painted ankle. */
  function footTarget(g, cfg, A, u, w, cyc, liftK = 1) {
    const duty = cfg.duty ?? g.duty;
    const at = cfg.center !== undefined ? duty / 2 - (cfg.center - A[0]) / cyc : cfg.at;
    const p = frac(u - cfg.phase);               /* this foot's own cycle point: 0 = heel strike */
    const swing = p >= duty ? (p - duty) / (1 - duty) : -1;
    const ahead = swing >= 0 ? ease(swing) : 0;   /* how far through its forward swing */
    let fx = A[0] + cyc * (p - ahead - at);
    /* stand: where this foot plants when the spirit stops (to eat or fight), so it stands on both feet */
    if (cfg.stand !== undefined) fx = cfg.stand + (fx - cfg.stand) * Math.min(1, Math.max(0, w));
    const lift = swing >= 0 ? (cfg.lift ?? g.lift) * liftK * w * Math.sin(PI * Math.pow(swing, 0.8)) : 0;
    const fy = A[1] + (g.drop || 0) - lift;
    const toe = g.toe || 0;
    const pitch = swing >= 0 ? w * toe * (swing < 0.45 ? -Math.sin(PI * swing / 0.45) : 0.7 * Math.sin(PI * (swing - 0.45) / 0.55)) : 0;
    return { fx, fy, pitch, p, swing };
  }
  /* A point of the game-position space in the space of the last layer of `chain` (root first): undo the
     body (translate, rotate, scale), then each layer. up = the angle those layers add, which a foot takes
     off to stay level. */
  function intoChain(m, chain, fx, fy) {
    const b = m.body, ba = b.angle || 0, cosA = Math.cos(ba), sinA = Math.sin(ba);
    const ox = fx - (b.x || 0), oy = fy - (b.y || 0);
    let qx = (cosA * ox + sinA * oy) / (1 + (b.sx || 0)), qy = (-sinA * ox + cosA * oy) / (1 + (b.sy || 0));
    let up = 0;
    for (const layer of chain) {
      [qx, qy] = undoPart(m, layer, qx, qy);
      const k = m.parts[layer.id];
      up += ((k && k.angle) || 0) + (layer.sway ? (m.swayGain ?? 1) * layer.sway * Math.sin(m.phase - layer.depth * 0.53) : 0);
    }
    return [qx, qy, up];
  }
  function plantedWalk(id, e, t, m, c) {
    const rigLegs = legRig(id);
    if (!rigLegs) return null;
    const g = GAITS[id];
    const { u, w, cyc } = gaitBody(id, g, e, t, m, c);
    const feet = [];
    for (const [side, leg] of Object.entries(rigLegs.legs)) {
      const cfg = g.legs[side];
      const { fx, fy, pitch } = footTarget(g, cfg, leg.A, u, w, cyc, 1 + (g.runLift || 0) * (c.run || 0));
      const hip = cfg.hip ? [leg.H[0] + cfg.hip[0], leg.H[1] + cfg.hip[1]] : leg.H;
      feet.push({ side, leg, cfg, fx, fy, pitch, hip, shift: cfg.hip || null });
    }
    m.feetAt = feet.map(ft => [ft.fx, ft.fy, ft.leg.A[1]]);   /* foot spots (rig px, before the body moves), for contact shadows */
    if (g.stiff) {
      /* Stiff legs: the body rides up and down so each planted leg stays straight (at g.stiff of its
         full length); it vaults over the planted foot like a stilt walker. Feet in the air don't count. */
      const soft = 0.35;
      const low = Math.max(...feet.map(ft => ft.fy));
      let sum = 0;
      for (const ft of feet) {
        if (!ft.leg.ids.thigh || ft.fy < low - 0.25) continue;
        const [qx, qy] = intoChain(m, ft.leg.chain, ft.fx, ft.fy);
        const L = g.stiff * (ft.leg.l1 + ft.leg.l2), dx = qx - ft.hip[0];
        const need = (qy - ft.hip[1]) - Math.sqrt(Math.max(0, L * L - dx * dx));
        sum += Math.exp(Math.max(-40, Math.min(40, need / soft)));
      }
      if (sum > 0) m.body.y += (g.legs.near.stand === undefined ? w : 1) * soft * Math.log(sum);
    } else if (g.reach) {
      /* Sink the body until every foot is within reach of its hip (a smooth maximum, so the body
         glides instead of jerking when the leg that needs it most changes). */
      const soft = 0.35;
      let sum = 1;
      for (const ft of feet) {
        if (!ft.leg.ids.thigh) continue;
        const [qx, qy] = intoChain(m, ft.leg.chain, ft.fx, ft.fy);
        const L = g.reach * (ft.leg.l1 + ft.leg.l2), dx = qx - ft.hip[0];
        const need = (qy - ft.hip[1]) - Math.sqrt(Math.max(0, L * L - dx * dx));
        sum += Math.exp(Math.min(40, need / soft));
      }
      m.body.y += soft * Math.log(sum);
    }
    const ba = m.body.angle || 0;
    for (const { leg, cfg, fx, fy, pitch, hip, shift } of feet) {
      const [qx, qy, up] = intoChain(m, leg.chain, fx, fy);
      const ids = leg.ids;
      if (!ids.thigh) {
        /* Thigh under the clothes: tilt the shin part of the way (cfg.tilt) toward its foot and slide the
           knee, out of sight, for the rest, so the ankle lands exactly on its spot. */
        const aFull = wrapAngle(Math.atan2(qy - leg.K[1], qx - leg.K[0]) - leg.shin0);
        const as = (cfg.tilt ?? 0.5) * aFull, dir = leg.shin0 + as;
        const kx = qx - leg.l2 * Math.cos(dir), ky = qy - leg.l2 * Math.sin(dir);
        m.parts[ids.shin] = { angle: as, x: kx - leg.K[0], y: ky - leg.K[1] };
        m.parts[ids.foot] = { angle: wrapAngle(pitch - ba - up - as) };
        continue;
      }
      const H = hip;
      /* two-bone solve */
      const dx = qx - H[0], dy = qy - H[1];
      const d = Math.min(leg.l1 + leg.l2 - 1e-3, Math.max(Math.abs(leg.l1 - leg.l2) + 1e-3, Math.hypot(dx, dy)));
      const cosHip = Math.max(-1, Math.min(1, (leg.l1 * leg.l1 + d * d - leg.l2 * leg.l2) / (2 * leg.l1 * d)));
      const thighDir = Math.atan2(dy, dx) + leg.bend * Math.acos(cosHip);
      const kx = H[0] + leg.l1 * Math.cos(thighDir), ky = H[1] + leg.l1 * Math.sin(thighDir);
      const shinDir = Math.atan2(qy - ky, qx - kx);
      const a1 = wrapAngle(thighDir - leg.thigh0);
      const a2 = wrapAngle(shinDir - leg.shin0 - a1);
      m.parts[ids.thigh] = shift ? { angle: a1, x: shift[0], y: shift[1] } : { angle: a1 };
      m.parts[ids.shin] = { angle: a2 };
      /* the foot keeps level with the ground (plus its toe roll) whatever the body and leg do */
      m.parts[ids.foot] = { angle: wrapAngle(pitch - ba - up - a1 - a2) };
    }
    return u;
  }
  /* Planted feet for a spirit whose legs hide under a long dress: only the feet are cut (g.feet maps
     side -> layer). Each foot is moved straight to its spot on the ground, no knee to solve. */
  const feetRigs = {};
  function feetRig(id) {
    const rig = AG.SPIRIT_RIGS && AG.SPIRIT_RIGS[id], g = GAITS[id];
    if (!rig || !g || !g.feet) return null;
    if (feetRigs[id] && feetRigs[id].rig === rig) return feetRigs[id];
    const feet = {};
    for (const [side, layerId] of Object.entries(g.feet)) {
      const layer = rig.layers.find(l => l.id === layerId);
      if (!layer) return null;
      const chain = [];
      for (let i = layer.parent; i >= 0; i = rig.layers[i].parent) chain.unshift(rig.layers[i]);
      feet[side] = { layer, A: [layer.px, layer.py], chain };
    }
    return (feetRigs[id] = { rig, feet });
  }
  function plantedFeet(id, e, t, m, c) {
    const fr = feetRig(id);
    if (!fr) return null;
    const g = GAITS[id];
    const { u, w, cyc } = gaitBody(id, g, e, t, m, c);
    const ba = m.body.angle || 0;
    for (const [side, foot] of Object.entries(fr.feet)) {
      const { fx, fy, pitch } = footTarget(g, g.legs[side], foot.A, u, w, cyc);
      const [qx, qy, up] = intoChain(m, foot.chain, fx, fy);
      m.parts[foot.layer.id] = { x: qx - foot.layer.px, y: qy - foot.layer.py, angle: wrapAngle(pitch - ba - up) };
    }
    return u;
  }

  /* Kuda Fureytha: a small hunched imp that creeps on bent legs; the arms swing against the steps. */
  function kudaWalk(e, t, m, c) {
    const u = plantedWalk("kuda_fureytha", e, t, m, c);
    if (u === null) return;
    const w = c.walk;
    /* Arms swing against the legs; the hands trail. Hair flicks on each step. */
    const ph = 2 * PI * u;
    const armSwing = w * Math.sin(ph - 0.9);
    part(m, "arm-front", { angle: -0.08 * armSwing });
    part(m, "arm-back", { angle: 0.06 * armSwing });
    part(m, "hair-tuft", { angle: 0.05 * Math.sin(ph * 2 - 1) * w + 0.04 * Math.sin(t * 1.7) });
  }
  def("kuda_fureytha", { bob: 0, tilt: 0, lean: 0.12, lunge: 1.6, walkBody: false,
    atk: { "arm-front": { angle: 0.31, sx: 0.09 }, "arm-back": { angle: 0.12 } } },
  kudaWalk, [{ label: "Walk", pose: {}, t: 0.37 }]);

  /* Alternate two feet: one lifts while the other plants. */
  function stride(e, m, c, left, right, lift) {
    if (!c.walk) return;
    part(m, left, { y: -lift * c.walk * Math.max(0, Math.sin(c.ph)), angle: 0.12 * c.s });
    part(m, right, { y: -lift * c.walk * Math.max(0, -Math.sin(c.ph)), angle: -0.12 * c.s });
  }

  /* A two-bone leg: thigh swings from the hip, the shin folds at the knee while the foot is in the air
     and locks straight while it carries weight. side 0/1 puts the legs half a cycle apart.
     Spirits face left, so a positive angle swings the foot forward. */
  function leg(m, c, thigh, shin, side, o) {
    if (!c.walk) return;
    const p = c.ph + side * PI;
    const reach = (o.swing ?? 0.3) * (1 + (o.runSwing ?? 0.8) * c.run) * c.walk;
    const swingPhase = Math.max(0, Math.cos(p));           /* >0 while this foot travels forward */
    const flex = (o.knee ?? 0.45) * (1 + (o.runKnee ?? 0.9) * c.run) * c.walk * Math.pow(swingPhase, 1.4);
    part(m, thigh, { angle: reach * Math.sin(p) + 0.12 * flex, y: -(o.lift ?? 1.2) * (1 + c.run) * c.walk * swingPhase });
    if (shin) part(m, shin, { angle: -flex });
  }

  /* Hand-keyed cycles for cutout (parts) rigs, PvZ style. keys are evenly spaced poses over one full
     stride (ph 0..2π); the value between keys follows a looping Catmull-Rom curve so motion eases. */
  function keyed(ph, keys) {
    const n = keys.length;
    const f = ((ph / (2 * PI)) % 1 + 1) % 1 * n;
    const i = Math.floor(f), u = f - i;
    const p0 = keys[(i - 1 + n) % n], p1 = keys[i], p2 = keys[(i + 1) % n], p3 = keys[(i + 2) % n];
    return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
  }
  /* table: { partId: { angle: [keys], x: [keys], y: [keys] } }, applied at strength k. */
  function keyPose(m, ph, table, k = 1) {
    for (const [id, chans] of Object.entries(table)) {
      const v = {};
      for (const [ch, keys] of Object.entries(chans)) v[ch] = k * keyed(ph, keys);
      part(m, id, v);
    }
  }

  /* Santhi walks slow and heavy with a steady beat (gait above). Her free arm swings against the near leg
     and the claw hand trails it, flopping a beat late. The torso leans into each lurch and settles back as
     the next foot lands. Positive angles swing hanging limbs forward and tip the torso back. */
  def("santhi_mariyambu", { stepLen: 0.2, bob: 0, tilt: 0, walkBody: false, sway: 1.6, lean: 0.15, lunge: 1.8,
    atk: { arm: { angle: -0.3 }, hair: { angle: -0.1, x: -0.6 }, sack: { angle: -0.06 },
      /* parts rig: the claw lunges forward and up, the fingers snap shut, the head juts in */
      "upper-arm": { angle: 0.75 }, forearm: { angle: -0.35 }, hand: { angle: 0.45 }, head: { angle: -0.12, x: -1 },
      torso: { angle: -0.08 } } },
  (e, t, m, c) => {
    if (AG.SPIRIT_RIGS?.santhi_mariyambu?.parts) {
      const w = c.walk;
      const ph = 2 * PI * gaitU("santhi_mariyambu", e, t);   /* 0 = the near foot lands */
      const seed = e.animSeed || 0;
      /* upper body: a hunched zombie rock about the hips. It pitches forward after each footfall and
         rises back as the other leg passes (twice a cycle), with a slower rock across the cycle so the
         two steps differ. rock(d) is that motion d radians of step phase late (negative = forward). */
      const rock = d => -0.07 * Math.cos(2 * ph - 0.45 - d) + 0.025 * Math.sin(ph - 0.8 - d / 2);
      // A heavy heel strike, then a small shoulder rebound. The claw
      // trails the weight shift even after Santhi stops at a plant.
      const breath = Math.sin(2.35 * t + seed);
      const weight = w * Math.sin(ph - 0.32);
      const jolt = w * Math.pow(0.5 + 0.5 * Math.cos(2 * ph - 0.62), 3);
      const pitch = w * (1.14 * rock(0) - 0.02) + 0.026 * weight - 0.024 * jolt + 0.013 * breath;
      part(m, "torso", { x: 0.55 * weight, sy: 0.013 * breath - 0.028 * jolt });
      part(m, "lining", { angle: 0.044 * w * Math.sin(ph - 1.9) });
      part(m, "locks", { angle: 0.08 * w * Math.sin(ph - 2.1) + 0.11 * c.a - 0.025 * breath });
      part(m, "torso", { angle: pitch });
      /* lower dress: hangs from the waist (takes the rock back off), lags behind each lurch, then swings
         forward as the next leg comes through under it */
      part(m, "dress", { angle: -pitch + w * (-0.06 * Math.cos(2 * ph - 1.35) + 0.018 * Math.sin(ph - 1.6)) });
      /* hair locks: hang from the chin and follow the head's swing late */
      part(m, "locks", { angle: w * (0.7 * rock(1.2) - rock(0)) + 0.02 * Math.sin(t * 1.5 + seed) });
      /* arm: back when the near foot lands, forward when the far foot lands, a little after the legs;
         it hangs, so it gives back half of the torso's rock */
      const arm = -Math.cos(ph - 0.35);
      const hand = -Math.cos(ph - 1.25);                       /* the claw trails the arm */
      part(m, "upper-arm", { angle: w * 0.415 * arm - 0.5 * pitch });
      part(m, "hand", { angle: w * (0.42 * hand - 0.36 * arm) + w * 0.075 * Math.cos(2 * ph - 1.0) + 0.045 * Math.sin(t * 3.5 + seed) });
      if (w < 1) {
        /* standing: slow breath in the torso, the claw fingers twitch, the locks drift */
        const k = 1 - w;
        part(m, "hand", { angle: k * 0.115 * Math.sin(t * 2.1 + seed) });
        part(m, "upper-arm", { angle: k * 0.065 * Math.sin(t * 1.3 + seed) });
        part(m, "torso", { angle: k * 0.015 * Math.sin(t * 1.1) });
        part(m, "dress", { angle: -k * 0.012 * Math.sin(t * 1.1 - 0.5) });
      }
      if (c.dying) {
        /* defeat: the limbs go slack */
        part(m, "upper-arm", { angle: -0.5 * c.dying }); part(m, "hand", { angle: 0.3 * c.dying });
      }
      /* legs last: the thighs hang from the torso, so the torso must be posed first */
      plantedWalk("santhi_mariyambu", e, t, m, c);
      return;
    }
    if (!c.walk) {
      part(m, "hair", { angle: 0.03 * Math.sin(t * 0.8 + (e.animSeed || 0)) });
      return;
    }
    const w = c.ph + 0.5 * Math.sin(c.ph);          /* uneven cadence: long on the good leg, quick off the bad one */
    const lc = { ...c, ph: w };
    leg(m, lc, "leg-far", null, 0, { swing: 0.17, lift: 1.1, runSwing: 0.6 });
    /* bad leg: short stiff swing, no knee, foot scuffs along the ground */
    part(m, "leg-near", { angle: 0.07 * c.walk * Math.sin(w + PI), x: -0.35 * c.walk * Math.max(0, Math.cos(w + PI)) });
    /* weight onto the bad leg: hitch down and tip toward it */
    const onBad = Math.pow(Math.max(0, Math.sin(w)), 2) * c.walk;
    m.body.y += 1.5 * onBad;
    m.body.angle -= 0.06 * onBad;
    m.body.x -= 0.4 * onBad;
    /* the sack and hair swing a beat after the hitch; the free arm hangs and sways */
    const drag = c.walk * Math.sin(w - 1.0);
    part(m, "sack", { angle: 0.07 * drag + 0.03 * onBad });
    part(m, "sack-hand", { angle: 0.03 * drag });
    part(m, "hair", { angle: 0.08 * drag });
    const armSwing = c.walk * Math.sin(w - 0.55);
    part(m, "arm", { angle: 0.075 * armSwing + 0.025 * onBad });
  }, [{ label: "Sack burst", pose: { maxArmor: 95, armor: 0 }, t: 1 }]);

  /* Kashi-Handi: a runner. Legs scissor, the scarf streams, and the vault tucks her into a leap. */
  def("kashi_handi", { runner: true, stepLen: 0.34, bob: 1.2, tilt: 0.035, sway: 2.4, lean: 0.1, lunge: 2,
    atk: { "arm-front": { angle: -0.4 }, "arm-back": { angle: 0.3 }, "leg-front": { angle: 0.1 } } },
  (e, t, m, c) => {
    const s = c.s * (1 + 0.6 * c.run);
    part(m, "leg-front", { angle: 0.2 * s });
    part(m, "leg-back", { angle: -0.2 * s });
    part(m, "arm-front", { angle: 0.14 * s });
    part(m, "arm-back", { angle: -0.14 * s });
    part(m, "cape", { angle: 0.05 * Math.sin(c.ph * 0.5), sy: 0.06 * Math.sin(c.ph * 1.5) });
    if (e.vaultTimer > 0) {
      // Mid-air vault: nose up, legs tucked, scarf streaming flat.
      const v = Math.sin(Math.min(1, e.vaultTimer / 0.52) * PI);
      m.body.angle += 0.16 * v;
      part(m, "leg-front", { angle: 0.5 * v });
      part(m, "leg-back", { angle: -0.4 * v });
      part(m, "cape", { angle: 0.12 * v, sx: 0.1 * v });
    }
  }, [{ label: "Vault", pose: { vaultTimer: 0.26 }, t: 1 }]);

  /* Vigani: a straight-line phantom. Its flame streams backward and the whole body dives forward on a dash. */
  def("vigani", { stepLen: 0.3, bob: 1.0, tilt: 0.03, sway: 2.6, lean: 0.12, lunge: 2.4,
    atk: { arm: { angle: -0.5 }, flame: { angle: 0.1 } } },
  (e, t, m, c) => {
    const s = c.s * (1 + 0.6 * c.run);
    part(m, "leg-front", { angle: 0.16 * s });
    part(m, "leg-back", { angle: -0.16 * s });
    part(m, "arm", { angle: 0.1 * s });
    part(m, "flame", { sy: 0.07 * Math.sin(c.ph * 1.5), sx: 0.03 * Math.sin(c.ph * 2.3) });
    if (e.dashTimer > 0) {
      m.body.angle -= 0.16;
      m.body.x -= 1.2;
      part(m, "flame", { angle: 0.3, sx: 0.18, x: 1.5 });
      part(m, "leg-front", { angle: -0.22 });
      part(m, "leg-back", { angle: 0.22 });
    }
  }, [{ label: "Dash", pose: { dashTimer: 0.3 }, t: 1 }]);

  /* Foolhu Dhigu Handi: a gaunt stalker. He walks hunched with heavy, dragging steps, stops dead to stare,
     twitches, then rushes forward at a sprint before staggering back into his walk (pace set in game.js).
     Thigh and shin are separate cut-outs so the knees really bend. Rope and hair trail behind the motion. */
  const twitch = (t, seed) => {
    const k = ((t * 1.9 + seed) % 1.3);
    return k < 0.09 ? Math.sin(k / 0.09 * PI) : 0;
  };
  def("foolhu_dhigu_handi", { stepLen: 0.26, bob: 0, tilt: 0, sway: 1.6, lean: 0.1, lunge: 1.6, runLean: 0.2, walkBody: false,
    atk: { reach: { angle: 0.12 } } },
  (e, t, m, c) => {
    const seed = e.animSeed || 0;
    const mode = e.paceMode;
    const freeze = mode === "freeze" ? Math.sin(Math.min(1, (e.paceK || 0) * 1.25) * PI * 0.5) : 0;
    const rush = c.run;

    /* Legs: planted feet (GAITS above). Everything else swings to the same step beat. */
    // Solve the legs after the lean so the planted soles stay level.
    if (e.tetherAim || e.tetherTimer > 0) {
      const { brace, drive, follow, rebound } = lashTiming(e);
      m.body.angle += 0.092 * brace - 0.21 * drive + 0.045 * rebound;
      m.body.sy += -0.047 * brace - 0.042 * follow + 0.016 * rebound;
    }
    const u = plantedWalk("foolhu_dhigu_handi", e, t, m, c);
    let ph = c.ph;
    if (u === null) {   /* a rig without cut feet: the old swinging legs */
      leg(m, c, "leg-far", "shin-far", 0, { swing: 0.26, knee: 0.55, lift: 1.3, runSwing: 1.1, runKnee: 1.1 });
      leg(m, c, "leg-near", "shin-near", 1, { swing: 0.26, knee: 0.55, lift: 1.3, runSwing: 1.1, runKnee: 1.1 });
    } else ph = 2 * PI * u;

    /* Hunch: the torso pitches forward onto each footfall with a slight lag, like each step costs him. */
    const fall = c.walk * Math.pow(Math.abs(Math.sin(ph - 0.35)), 3);
    if (u === null) m.body.y += 0.9 * fall;
    m.body.angle -= 0.06 * fall;
    /* Raised claw: sways a beat behind the steps, fingers flex at each footfall; reaches up in a rush. */
    /* Upper body sways from side to side with the steps (on top of the gait's roll), and shifts its weight. */
    m.body.angle += 0.04 * c.walk * Math.sin(ph + 0.5);
    m.body.x += 0.6 * c.walk * Math.sin(ph + 0.3);
    /* Arms swing against the legs: the claw arm and the cord arm move in turn, each a beat behind the body.
       Each arm is one cut-out from the shoulder, so no joint can open. */
    /* Raised claw: swings back and forth against the steps with a hitch at each footfall (two beats per
       step), and creeps up and down slowly when he stands. */
    part(m, "arm-raised", { angle: c.walk * (0.22 * Math.sin(ph - 1.0) + 0.065 * Math.sin(2 * ph - 0.4))
      + (1 - c.walk) * (0.095 * Math.sin(t * 1.3 + seed) + 0.035 * Math.sin(t * 3.1 + seed * 2)) - 0.12 * rush * c.walk,
      y: -0.6 * c.walk * Math.max(0, Math.sin(2 * ph - 0.4)) });
    part(m, "reach", { angle: 0.08 * c.walk * Math.sin(ph + 0.6 + PI) - 0.065 * rush * c.walk });

    /* Hair swings after the body: it lags each sway and flies back in a rush. */
    part(m, "hair", { angle: 0.085 * c.walk * Math.sin(ph - 1.3) + 0.045 * Math.sin(t * 0.9 + seed) * (1 - c.walk) + 0.06 * rush * c.walk });
    /* Mouth: shut nearly all the time. About once every 9 s the lower jaw drops for under a second
       (and it hangs open in a rush). */
    const k = (t * 0.11 + seed * 3.7) % 1;
    e.foolhuMouth = Math.max(k < 0.075 ? Math.min(1, 1.6 * Math.sin(k / 0.075 * PI)) : 0, 0.8 * rush * c.walk);

    /* Freeze: stops dead, leans in to stare at the defenders, with small nervous twitches. */
    if (freeze) {
      m.body.angle -= 0.09 * freeze;
      m.body.x -= 0.8 * freeze;
      const tw = twitch(t, seed) * freeze;
      m.body.angle += 0.05 * tw;
      m.body.x += 0.6 * tw;
      part(m, "hair", { angle: -0.07 * tw });
      part(m, "reach", { angle: 0.05 * tw });
      part(m, "arm-raised", { angle: -0.08 * tw });
      m.swayGain *= 0.3;
    }

    if (e.panicTimer > 0) {
      const k = Math.min(1, e.panicTimer / 0.65);
      m.body.angle += 0.2 * k + 0.07 * Math.sin(t * 40) * k;
      m.body.x += 2 * k;
      part(m, "reach", { angle: 0.15 * Math.sin(t * 30) * k });
      part(m, "hair", { angle: -0.2 * k });
      /* scrambling feet */
      part(m, "leg-far", { angle: 0.25 * Math.sin(t * 34) * k });
      part(m, "leg-near", { angle: -0.25 * Math.sin(t * 34) * k });
    }
  }, [{ label: "Tether lash", pose: { tetherTimer: 0.55 }, t: 1 }, { label: "Chili panic", pose: { panicTimer: 0.4 }, t: 1 },
      { label: "Freeze", pose: { paceMode: "freeze", paceK: 0.6, walkDist: 0, gaitSpeed: 0, speed: 0.4 }, t: 1 },
      { label: "Rush", pose: { walkDist: 0.13, gaitSpeed: 1.04, speed: 0.4 }, t: 1 }]);
  const foolhuPose = DRIVERS.foolhu_dhigu_handi.pose;
  // Cord curves use the Foolhu painting's source coordinates.
  /* painting px -> rig px: paint2rig scale (src/spirit-rigs/foolhu_dhigu_handi.js) x trace size / painting size (0.1125 x 0.5742) */
  const foolhuScale = 0.0646;
  const FOOLHU_GROUND = [715, 1212];
  const foolhuX = x => (x - FOOLHU_GROUND[0]) * foolhuScale;
  const foolhuY = y => (y - FOOLHU_GROUND[1]) * foolhuScale;
  /* painting points: shoulder pivot of the cord arm, where the cord leaves the fist on each side, the navel */
  /* open-mouth patch (painted over the shut mouth from time to time), and where it sits in the painting */
  const foolhuImg = name => typeof Image === "function" ? Object.assign(new Image(), { src: `art/paintings/foolhu-dhigu-handi-${name}.png` }) : {};
  /* open mouth (opus-test/fable/foolhu-mouth.py): the lower jaw with its bottom teeth drops over a solid dark
     mouth, and the top fangs are drawn again on top, so nothing behind the head can show through */
  const foolhuJaw = foolhuImg("jaw"), foolhuFangs = foolhuImg("fangs");
  const FOOLHU_MOUTH = [522, 268], FOOLHU_MOUTH_SIZE = [62, 56], FOOLHU_JAW_DROP = 14;
  const imgReady = img => img.complete && img.naturalWidth;
  function drawFoolhuMouth(ctx, open) {
    const X = foolhuX, Y = foolhuY, drop = FOOLHU_JAW_DROP * open;
    const inside = new Path2D();
    inside.moveTo(X(528), Y(282));
    inside.quadraticCurveTo(X(553), Y(276), X(578), Y(281));
    inside.quadraticCurveTo(X(553), Y(291 + 2 * drop), X(528), Y(282));
    const grd = ctx.createLinearGradient(0, Y(279), 0, Y(287 + drop));
    grd.addColorStop(0, "#160202");
    grd.addColorStop(1, "#4e0c0b");
    ctx.fillStyle = grd;
    ctx.fill(inside);
    ctx.fillStyle = "#6e1d1a";                      /* tongue, mostly hidden behind the lower lip */
    ctx.beginPath();
    ctx.ellipse(X(553), Y(284 + drop), 12 * foolhuScale, 4 * foolhuScale, 0, 0, 2 * PI);
    ctx.fill();
    const [x, y] = FOOLHU_MOUTH, [w, h] = FOOLHU_MOUTH_SIZE;
    ctx.drawImage(foolhuJaw, X(x), Y(y + drop), w * foolhuScale, h * foolhuScale);
    ctx.drawImage(foolhuFangs, X(x), Y(y), w * foolhuScale, h * foolhuScale);
  }
  const FOOLHU_SHOULDER = [540, 505], FOOLHU_GRIP = [425, 615], FOOLHU_SLACK0 = [345, 600];
  /* where the painted belly cord leaves the loin cloth: cord-belly's pivot in foolhu-dhigu-handi.json */
  const FOOLHU_CORD_END = [578, 684];
  // The open end drags on the sand. A bend runs from the hand to
  // the tip, straightens at impact, then travels back underneath it.
  // Coordinates are rig pixels from the moving fist, axes aligned to the board.
  function drawLash(ctx, e, tx, ty, ground, phase, sway, quiet) {
    const ease = Motion.smooth;
    const load = quiet ? 0 : ease((phase + 0.19) / 0.11) * (1 - ease((phase + 0.08) / 0.08));
    // Accelerate all the way into the hit. Easing out here makes the
    // end appear to touch the plant before damage actually happens.
    // Reserve the last stretch for the simulation's hit tick, including
    // when floating-point cooldown is barely above zero on the prior frame.
    const strike = phase < 0 ? 0.74 * Motion.clamp(1 + phase / 0.105) ** 1.6
      : 1 - ease((phase - 0.018) / 0.158);
    const recoil = quiet ? 0 : ease((phase - 0.03) / 0.105) * (1 - ease((phase - 0.135) / 0.19));
    const arc = quiet ? 0 : Math.sin(PI * strike) * (phase < 0 ? -1 : 1);
    const drag = 1 - strike;
    const x = (tx ?? -51) * strike + (10 + 2 * sway - 5 * load - 5 * recoil) * drag;
    const y = (ty ?? 17) * strike + (ground - 1.5 - 6 * load - 1.8 * recoil) * drag + 8 * arc;
    const path = new Path2D();
    path.moveTo(0, 0);
    path.bezierCurveTo(0.35 * x - (9 + sway + 13 * load) * drag,
      0.38 * y - 18 * load + 8 * arc + 5 * recoil,
      0.72 * x - (7 + 7 * recoil) * drag, y * (1 - 0.28 * strike) + 11 * arc,
      x, y);
    drawFoolhuCord(ctx, path, 36, e);

    // Directional flecks on the same frame as the plant hit flash.
    if (!quiet && phase >= 0 && phase < 0.095) {
      const u = phase / 0.095;
      ctx.save();
      ctx.translate(tx ?? -51, ty ?? 17);
      ctx.globalAlpha *= 1 - u * u;
      for (const [angle, length] of [[-2.7, 11], [2.6, 15], [1.8, 9], [-1.4, 9]]) {
        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(2 + 9 * u, -1.7 * (1 - u));
        ctx.lineTo(length + 6 * u, 0);
        ctx.lineTo(2 + 9 * u, 1.7 * (1 - u));
        ctx.fillStyle = "#fff3d4";
        ctx.strokeStyle = "#492040";
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  }
  function drawFoolhuCord(ctx, path, width, e) {
    const hit = e.hitFlash > 0;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const [fraction, dark, light] of [[1, "#151419", "#919095"], [0.72, "#292830", "#a5a3aa"], [0.3, "#3c3a42", "#bcb9c1"]]) {
      ctx.strokeStyle = hit ? light : dark;
      ctx.lineWidth = width * foolhuScale * fraction;
      ctx.stroke(path);
    }
  }
  function lashTiming(e) {
    // Zero is the exact damage and sound cue. Negative time is anticipation.
    const phase = e.tetherTimer > 0 ? 0.55 - e.tetherTimer : -(e.tetherAim?.remaining ?? 1);
    const pulse = (a, b, c, d) => Motion.smooth((phase - a) / (b - a)) * (1 - Motion.smooth((phase - c) / (d - c)));
    // Shoulder leads, hand cuts down before contact, hair catches up last.
    const brace = pulse(-0.21, -0.114, -0.103, -0.043);
    const lift = pulse(-0.18, -0.087, -0.073, 0.006);
    const drive = pulse(-0.11, -0.009, 0.022, 0.17);
    const follow = pulse(-0.074, 0.022, 0.052, 0.205);
    const rebound = pulse(0.057, 0.158, 0.17, 0.345);
    return { phase, brace, lift, drive, follow, rebound };
  }
  DRIVERS.foolhu_dhigu_handi.pose = (e, t, quiet) => {
    const m = foolhuPose(e, t, quiet);
    if (e.paintRest) return m;
    const { phase, brace, lift, drive, follow, rebound } = lashTiming(e);
    const sway = quiet ? 0 : Math.sin(t * 2.6 + (e.animSeed || 0)) * 0.65 + 0.35 * Math.sin(m.phase - 0.7);
    part(m, "reach", { angle: quiet ? 0 : 0.85 * lift + 0.27 * drive - 0.18 * rebound + 0.045 * sway });
    if (!quiet) {
      part(m, "arm-raised", { angle: 0.27 * brace - 0.51 * follow + 0.16 * rebound });
      part(m, "hair", { angle: 0.19 * drive - 0.25 * follow + 0.074 * rebound });
    }

    // The painted section from the navel stays on the body. The loose span
    // follows the far side of the fist and is painted behind the knuckles.
    const angle = m.parts.reach.angle;
    const gripDx = FOOLHU_GRIP[0] - FOOLHU_SHOULDER[0];
    const gripDy = FOOLHU_GRIP[1] - FOOLHU_SHOULDER[1];
    const gripX = FOOLHU_SHOULDER[0] + gripDx * Math.cos(angle) - gripDy * Math.sin(angle);
    const gripY = FOOLHU_SHOULDER[1] + gripDx * Math.sin(angle) + gripDy * Math.cos(angle);
    /* At rest the painted belly cord stays (it matches the painting exactly); only while the arm throws
       is it swapped for a drawn cord that follows the fist. */
    /* Contact shadows: a dark soft spot under each foot, strongest while it is planted, so the soles
       read as pressing on the ground. Drawn on the body layer (under the legs) in ground space. */
    const feetAt = m.feetAt, body0 = { ...m.body };
    const contact = feetAt ? (ctx => {
      ctx.save();
      ctx.rotate(-(body0.angle || 0));
      ctx.translate(-(body0.x || 0), -(body0.y || 0));
      for (const [fx, fy, ay] of feetAt) {
        const up = Math.max(0, ay - fy);            /* how high the ankle is off its planted height */
        const k = Math.max(0, 1 - up / 1.8);
        if (k <= 0.02) continue;
        const cx = fx - 1.5, rx = 6.5 * (0.75 + 0.25 * k), ry = 1.5;
        const grd = ctx.createRadialGradient(cx, 0, 0, cx, 0, rx);
        grd.addColorStop(0, `rgba(20,8,4,${0.55 * k})`);
        grd.addColorStop(0.6, `rgba(20,8,4,${0.3 * k})`);
        grd.addColorStop(1, "rgba(20,8,4,0)");
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.ellipse(cx, 0.2, rx, ry, 0, 0, 2 * PI);
        ctx.fill();
      }
      ctx.restore();
    }) : null;
    if (contact) m.afterPart = { ...m.afterPart, body(ctx, hit) { e.paintAfterPart?.body?.(ctx, hit); if (!hit) contact(ctx); } };
    const mouth = quiet ? 0 : Math.max(e.foolhuMouth || 0, follow);
    if (mouth > 0.02 && imgReady(foolhuJaw) && imgReady(foolhuFangs)) {
      const open = mouth * mouth * (3 - 2 * mouth);
      m.afterPart = { ...m.afterPart, hair(ctx, hit) { if (!hit) drawFoolhuMouth(ctx, open); } };
    }
    /* Belly cord. The painted cord from the navel to the edge of the loin cloth (cord-navel) never moves, so
       the body is never uncovered there. The loose span from there to the fist (cord-belly) turns and
       stretches about that end so its other end stays in the fist as the arm swings. While he throws, that
       span is swapped for a drawn cord from the same end to the fist. */
    const throwing = Math.abs(angle) > 0.12;
    if (!throwing) {
      const v0x = FOOLHU_GRIP[0] - FOOLHU_CORD_END[0], v0y = FOOLHU_GRIP[1] - FOOLHU_CORD_END[1];
      const v1x = gripX - FOOLHU_CORD_END[0], v1y = gripY - FOOLHU_CORD_END[1];
      const k = Math.hypot(v1x, v1y) / Math.hypot(v0x, v0y) - 1;
      m.parts["cord-belly"] = { angle: Math.atan2(v1y, v1x) - Math.atan2(v0y, v0x), sx: k, sy: k };
    } else m.parts["cord-belly"] = { sx: -1, sy: -1 };
    m.afterPart = {
      ...m.afterPart,
      "cord-navel": throwing ? (ctx => {
        const [jx, jy] = FOOLHU_CORD_END;
        const ca = Math.cos(angle), sa = Math.sin(angle);
        const span = new Path2D();
        span.moveTo(foolhuX(jx + 14), foolhuY(jy - 4));
        span.bezierCurveTo(foolhuX(jx - 60), foolhuY(jy + 22),
          foolhuX(gripX + 60 * ca - 40 * sa), foolhuY(gripY + 60 * sa + 40 * ca), foolhuX(gripX), foolhuY(gripY));
        drawFoolhuCord(ctx, span, 34, e);
      }) : undefined
    };
    m.parts["cord-tail"] = { sx: -1, sy: -1 };
    m.afterPart.reach = ctx => {
      const grip = { x: foolhuX(FOOLHU_SLACK0[0]), y: foolhuY(FOOLHU_SLACK0[1]) };
      const render = (c, x, y, ground) => drawLash(c, e, x, y, ground, phase, sway, quiet);
      if (e.drawTether) return e.drawTether(ctx, grip, render);
      ctx.save();
      ctx.translate(grip.x, grip.y);
      render(ctx, null, null, -grip.y);
      ctx.restore();
    };
    return m;
  };

  /* Safaru Kaiydha: a tall sea-mist matriarch under a long robe, moved like a heavy puppet, not a plank.
     Her spine has three bends that follow one another: the belly tips forward over each new foot, the chest
     follows a beat later and the head lolls after that. Both arms work against each other (the hanging one
     swings like a pendulum with a loose forearm, the raised claw reaches and pulls back), the shoulders
     twist a little with every step, and the hair is thrown behind each lurch in three pieces.
     The hair hangs from the head and the forearm from the sleeve, but the rig has no bone there (those
     pieces are listed first in the part file so their paint reaches under the head and the cuff): ride()
     carries them. Her eyes glow (a light drawn over each eye, which closes with the blink). */
  const safaruEyes = ["eye-far", "eye-near"];
  function safaruGlow(k, t, seed) {
    const hooks = {};
    for (const [i, eye] of safaruEyes.entries()) {
      const P = layerPivot("safaru_kaiydha", eye);
      if (!P) continue;
      const r = (i ? 2.1 : 1.6) * (1 + 0.08 * Math.sin(t * 5.3 + seed + i));
      hooks[eye] = (ctx, hit) => {
        if (hit) return;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const halo = ctx.createRadialGradient(P[0], P[1], 0, P[0], P[1], r);
        halo.addColorStop(0, "rgba(255,70,40," + 0.62 * k + ")");
        halo.addColorStop(0.35, "rgba(255,40,24," + 0.3 * k + ")");
        halo.addColorStop(1, "rgba(255,30,16,0)");
        ctx.fillStyle = halo;
        ctx.fillRect(P[0] - r, P[1] - r, 2 * r, 2 * r);
        const core = ctx.createRadialGradient(P[0], P[1], 0, P[0], P[1], r * 0.3);
        core.addColorStop(0, "rgba(255,225,190," + 0.75 * k + ")");
        core.addColorStop(1, "rgba(255,120,70,0)");
        ctx.fillStyle = core;
        ctx.fillRect(P[0] - r, P[1] - r, 2 * r, 2 * r);
        ctx.restore();
      };
    }
    return hooks;
  }
  def("safaru_kaiydha", { stepLen: 0.44, bob: 0, tilt: 0, sway: 0, lean: 0.06, lunge: 1.4, walkBody: false,
    atk: { "arm-raised": { angle: -0.26 }, "hand-raised": { angle: 0.18 } } },
  (e, t, m, c) => {
    const id = "safaru_kaiydha", w = c.walk, still = 1 - w;
    const ph = 2 * PI * gaitU(id, e, t);    /* 0 = the near foot lands, PI = the far foot lands */
    const seed = e.animSeed || 0;
    /* step(d): forward (negative) just after each footfall, d radians of step phase late.
       side(d): once per cycle, so the two steps of a cycle differ (the shoulders roll). */
    const step = d => -Math.cos(2 * ph - 0.45 - d);
    const side = d => Math.sin(ph - 0.8 - d);
    const breath = Math.sin(t * 1.7 + seed), drift = Math.sin(t * 0.63 + seed * 2.1);
    /* a quick jerk of the head about every 3 s, one way then the other */
    const tk = (t * 0.31 + seed * 1.7) % 2, snap = (tk % 1) < 0.075 ? Math.sin((tk % 1) / 0.075 * PI) * (tk < 1 ? 1 : -1) : 0;
    const a = c.a;                                             /* 0..1 at the strike */
    // Safaru leads the summons with her wrist. The robe and ends of
    // the hair keep moving as the arm settles back against her body.
    const elapsed = 0.7 - (e.summonAnim || 0);
    const wave = lag => Motion.smooth((elapsed - lag) / 0.19) * (1 - Motion.smooth((elapsed - 0.28 - lag) / (0.42 - lag)));
    const sum = wave(0), echo = wave(0.16);
    const swell = lag => 0.6 * Math.sin(1.97 * t + seed - lag) + 0.4 * Math.sin(3.12 * t + seed * 2 - lag);
    const roll = w * side(0.15) + still * swell(0);
    part(m, "skirt", { angle: 0.039 * w * side(1.6) + 0.023 * swell(1.1) - 0.055 * echo });
    part(m, "arm-hang", { angle: 0.075 * roll, y: 0.38 * swell(0.5) });
    part(m, "fore-hang", { angle: 0.078 * swell(1.2) + 0.1 * (sum - echo) });
    part(m, "arm-raised", { angle: -0.079 * roll - 0.055 * swell(0.7) });
    part(m, "hand-raised", { angle: 0.11 * swell(1.4) + 0.26 * (sum - echo) });
    part(m, "hair", { angle: 0.044 * swell(0.35) });
    part(m, "hair-mid", { angle: 0.073 * swell(1.05) - 0.09 * echo });
    part(m, "hair-tips", { angle: 0.11 * swell(1.85) + 0.13 * (sum - echo) });
    const hit = e.hitFlash > 0 ? Math.min(1, e.hitFlash / 0.16) : 0;

    /* spine: belly about the waist, chest about the ribs (on top of the belly), head about the neck */
    const belly = w * (0.05 * step(0) + 0.035 * side(0) - 0.02) + 0.015 * breath * still;
    const chest = w * (0.055 * step(0.75) + 0.046 * side(0.6) - 0.012) + 0.021 * breath - 0.05 * a + 0.05 * sum;
    const head = -0.42 * (belly + chest) + w * (0.07 * step(1.7) + 0.085 * side(1.5))
      + 0.04 * drift + 0.025 * Math.sin(t * 1.9 + seed * 1.3) * still + 0.085 * snap - 0.1 * a + 0.16 * sum + 0.1 * hit;
    bendAt(m, id, "skirt", belly);
    bendAt(m, id, "belly", chest);
    part(m, "belly", { angle: -chest });
    /* robe: hangs from the waist (takes the bends back off), lags behind each lurch, then swings forward
       as the next leg comes through under it */
    part(m, "skirt", { angle: -belly + w * (-0.05 * Math.cos(2 * ph - 1.35) + 0.018 * Math.sin(ph - 1.6)) });
    /* shoulders twist with the step: one arm comes forward as the other goes back */
    const twist = w * side(0.3);
    part(m, "head", { angle: head, x: 0.35 * twist - 0.5 * a, y: 0.25 * w * step(1.2), sx: -0.022 * twist });

    /* hanging arm: a pendulum. It hangs down whatever the chest does, swings once per cycle and is jolted
       by every footfall; the forearm follows the sleeve late. */
    const hang = -0.5 * (belly + chest) + w * (0.2 * side(0.9) + 0.045 * step(1.3)) + 0.02 * Math.sin(t * 1.1 + seed)
      + 0.28 * a - 0.34 * sum - 0.18 * hit;
    part(m, "arm-hang", { angle: hang, x: -0.8 * twist });
    part(m, "fore-hang", { angle: 0.05 + w * (0.17 * side(1.7) + 0.05 * step(2.1)) + 0.03 * Math.sin(t * 1.4 + seed + 0.7)
      + 0.2 * a - 0.24 * sum - 0.12 * hit });
    /* raised claw: reaches forward and up as the other arm swings back, then pulls in; the hand whips after */
    part(m, "arm-raised", { angle: w * (-0.13 * side(0.7) + 0.04 * step(1.0)) + still * 0.03 * Math.sin(t * 1.3 + seed) + 0.5 * sum,
      x: 1.0 * twist + 0.35 * w * step(0.9) - 1.3 * sum, y: -0.3 * w * step(0.6) - 0.6 * sum });
    part(m, "hand-raised", { angle: w * (-0.17 * side(1.5) + 0.06 * step(1.9)) + 0.03 * Math.sin(t * 2.3 + seed) - 0.32 * sum,
      sx: 0.09 * sum, sy: 0.22 * sum });

    /* hair: three pieces, each thrown later and further than the one before, with a slow drift of its own */
    part(m, "hair", { angle: -0.62 * head + w * (0.045 * step(2.0) + 0.03 * side(1.9)) + 0.018 * Math.sin(t * 1.6 + seed)
      + 0.05 * a - 0.06 * sum - 0.05 * hit });
    part(m, "hair-mid", { angle: w * (0.085 * step(2.8) + 0.055 * side(2.6)) + 0.022 * Math.sin(t * 1.4 + seed + 1.1) - 0.06 * sum });
    part(m, "hair-tips", { angle: w * (0.085 * step(3.6) + 0.05 * side(3.3)) + 0.03 * Math.sin(t * 1.2 + seed + 2.3) - 0.04 * sum });

    if (sum) { m.body.y -= 2.6 * sum; m.body.angle += 0.03 * sum; }
    ride(m, id, "hair", "head");
    ride(m, id, "fore-hang", "arm-hang");
    m.afterPart = Object.assign({}, m.afterPart, safaruGlow(Math.min(1.6, 0.8 + 0.16 * Math.sin(t * 2.7 + seed) + 0.5 * a + 0.7 * sum), t, seed));
    /* feet last: they hang from the robe, so the robe must be posed first */
    plantedFeet(id, e, t, m, c);
  }, [{ label: "Summon", pose: { summonAnim: 0.35 }, t: 1 }]);

  /* Bodu Fureytha: the reef giant. The dhoni beam swings with his attacks. */
  def("bodu_fureytha", { bob: 1.0, tilt: 0.02, sway: 1.8, lean: 0.1, lunge: 2.2,
    atk: { club: { angle: 0.2, x: -1.2, y: 0.8 }, "arm-right": { angle: -0.14 } } },
  (e, t, m, c) => {
    const s = c.s * (1 + 0.6 * c.run);
    part(m, "leg-front", { angle: 0.07 * s });
    part(m, "leg-back", { angle: -0.07 * s });
    part(m, "club", { angle: -0.03 * s });
    part(m, "arm-right", { angle: 0.05 * s });
  }, [{ label: "Half armor", pose: { maxArmor: 220, armor: 100 }, t: 1 }, { label: "No armor", pose: { maxArmor: 220, armor: 0 }, t: 1 }]);

  const armorParts = {
    santhi_mariyambu: [{ part: "sack", threshold: 0, drift: -26, spin: -1.15 }],
    bodu_fureytha: [
      { part: "armor-shoulder", threshold: 0.5, drift: 34, spin: 1.35 },
      { part: "armor-front", threshold: 0, drift: -22, spin: -1.3 },
      { part: "armor-side", threshold: 0, drift: 19, spin: 1.75 }
    ]
  };
  const hasFallen = (piece, armor, maxArmor) => armor <= 0 || armor / maxArmor < piece.threshold;

  AG.SPIRIT_ARMOR_FALL_TIME = 0.68;
  AG.hiddenSpiritArmor = function (id, e) {
    if (!armorParts[id] || !(e.maxArmor > 0) || e.paintRest) return null;
    const hidden = {};
    for (const piece of armorParts[id]) {
      if (hasFallen(piece, e.armor, e.maxArmor)) hidden[piece.part] = true;
    }
    return hidden;
  };
  AG.recordSpiritArmorLoss = function (drops, e, previousArmor, time) {
    if (!armorParts[e.type] || !(e.maxArmor > 0) || e.armor >= previousArmor) return;
    for (const piece of armorParts[e.type]) {
      if (hasFallen(piece, e.armor, e.maxArmor) && !hasFallen(piece, previousArmor, e.maxArmor)) {
        drops.push({ ...piece, type: e.type, wx: e.wx, wz: e.wz, at: time });
      }
    }
  };

  AG.SPIRIT_DRIVERS = DRIVERS;
  AG.defaultSpiritDriver = { pose: makePose({}), demo: demoBase };
  AG.registerSpiritDriver = def;
  AG.SPIRIT_POSE_TOOLS = { bendAt, ride, layerPivot };   /* for the pose test page */

  const DEFAULTS = {
    type: "x", hp: 100, maxHp: 100, armor: 0, maxArmor: 0, hitFlash: 0, attackAnim: 0, slowTimer: 0, burnTimer: 0,
    stunTimer: 0, panicTimer: 0, vaultTimer: 0, dashTimer: 0, tetherTimer: 0, summonAnim: 0, animSeed: 0, dying: 0
  };
  /* Preview helper for the paint2rig proof sheets and the rig gallery. */
  AG.drawSpiritPreview = function (ctx, id, x, y, scale, pose, t = 0.5, quiet = false) {
    const e = Object.assign({}, DEFAULTS, { type: id }, pose);
    AG.SPIRIT_RIGS[id].draw(ctx, x, y, scale, e, t, quiet);
  };
})(window);
