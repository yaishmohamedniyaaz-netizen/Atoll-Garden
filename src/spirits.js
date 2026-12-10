/* Painted spirit motion. Spirits are drawn from AG.SPIRIT_RIGS (traced by paint2rig) and driven by the
   game's own spirit state: walking, attackAnim, hitFlash, vault/dash/tether/summon timers and armor.
   Each driver returns { body, parts, alpha, phase, swayGain } for the shared painted runtime.
   Body values are changes from rest in game px or radians. Spirits face left, so a negative angle leans forward. */
(function (global) {
  "use strict";
  const AG = global.AtollGarden || (global.AtollGarden = {});
  const PI = Math.PI;
  const ATTACK = 0.28;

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
      if (quiet || e.paintRest) { m.swayGain = 0; return m; }
      const stunned = e.stunTimer > 0;
      /* Gait. In the game the step phase comes from distance walked (e.walkDist, in tiles), so feet keep
         pace with the ground and stop when the spirit stops. Previews without game state step on a clock. */
      const inGame = e.walkDist !== undefined;
      const base = Math.max(0.05, e.speed || 0.4);
      const speed = inGame ? (e.gaitSpeed || 0) : base;
      const walk = stunned ? 0 : Math.min(1, speed / (base * 0.45));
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
        a: e.attackAnim > 0 ? Math.sin(PI * (1 - Math.min(1, e.attackAnim / ATTACK))) : 0,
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
        const punch = h * h;
        m.body.sx += 0.09 * punch;
        m.body.sy -= 0.11 * punch;
        m.body.x += 4.2 * h;
        m.body.y -= 1.4 * Math.sin(h * Math.PI);
        m.body.angle += 0.14 * h;
      }
      if (extra) extra(e, t, m, ctx);
      if (ctx.dying) {
        // Defeat: tip back, sink and fade. The game has already removed the spirit; world3d draws this ghost.
        const d = ctx.dying;
        m.alpha = Math.max(0, 1 - d * d);
        m.body.angle += 0.5 * d; m.body.y += 3.5 * d; m.body.sy -= 0.25 * d; m.body.x += 4 * d;
      }
      return m;
    };
  }

  const part = (m, id, v) => { m.parts[id] = mix(m.parts[id] || {}, v); };

  const DRIVERS = {};
  const demoBase = [
    { label: "Attack", pose: { attackAnim: 0.14 }, t: 1 },
    { label: "Hit", pose: { hitFlash: 0.1 }, t: 1.1 },
    { label: "Chilled", pose: { slowTimer: 1 }, t: 1.3 },
    { label: "Defeat", pose: { dying: 0.55 }, t: 1.1 }
  ];
  function def(id, spec, extra, demo = []) {
    DRIVERS[id] = { pose: makePose(spec, extra), demo: [...demoBase.slice(0, 1), ...demo, ...demoBase.slice(1)] };
  }

  /* Kuda walks on its painted legs. Each leg is cut from the same painting into thigh, shin and foot.
     A foot on the ground stays where it landed while the body moves over it; then it lifts, swings forward
     and lands again. The steps are measured in ground covered, so the feet never slide: one full cycle
     (both feet) covers KUDA_GAIT.cycle tiles. A two-bone solve (law of cosines) bends each knee so the
     ankle reaches its foot target; the knees keep the bend the painting gives them (front knee forward,
     back knee back). The body surges a little: it moves faster while the back foot is in the air, so the
     short back leg never has to reach further than the painting allows. */
  const KUDA_GAIT = AG.KUDA_GAIT = {
    cycle: 0.21,      /* tiles per full cycle (two steps) */
    duty: 0.62,       /* share of the cycle a foot spends on the ground */
    lift: 1.25,       /* how high a swinging foot rises, rig px */
    surge: 0.55,      /* body speed swing: 0 = steady, 0.55 = from 0.45x to 1.55x */
    surgeAt: 0.31,    /* cycle point of the fastest body motion (mid swing of the back foot) */
    bob: 0.45,        /* body dip after each footfall, rig px */
    roll: 0.02,       /* body rock, radians */
    front: { phase: 0, at: 0.0 },     /* at: where the stance sits, in cycles behind the painted ankle */
    back: { phase: 0.5, at: 0.36 },
    toe: 0.22         /* toe down on lift off, toe up before the heel lands, radians */
  };
  const frac = v => v - Math.floor(v);
  const wrapAngle = a => a - 2 * PI * Math.round(a / (2 * PI));
  const ease = u => u * u * (3 - 2 * u);
  let kudaLegs = null;
  function kudaLegRig() {
    if (kudaLegs) return kudaLegs;
    const rig = AG.SPIRIT_RIGS && AG.SPIRIT_RIGS.kuda_fureytha;
    if (!rig) return null;
    const L = id => rig.layers.find(l => l.id === id);
    const legs = {};
    for (const side of ["front", "back"]) {
      const hip = L("thigh-" + side), knee = L("shin-" + side), ankle = L("foot-" + side);
      if (!hip || !knee || !ankle) return null;
      const H = [hip.px, hip.py], K = [knee.px, knee.py], A = [ankle.px, ankle.py];
      const l1 = Math.hypot(K[0] - H[0], K[1] - H[1]), l2 = Math.hypot(A[0] - K[0], A[1] - K[1]);
      /* which side of the hip-ankle line the painted knee sits on */
      const bend = Math.sign((A[0] - H[0]) * (K[1] - H[1]) - (A[1] - H[1]) * (K[0] - H[0])) || 1;
      legs[side] = { H, K, A, l1, l2, bend, thigh0: Math.atan2(K[1] - H[1], K[0] - H[0]), shin0: Math.atan2(A[1] - K[1], A[0] - K[0]) };
    }
    return (kudaLegs = legs);
  }
  /* Body ground track: share of the cycle's ground the body has covered at cycle point f (0..1). */
  const surgeTrack = (f, g) => f + g.surge / (2 * PI) * (Math.sin(2 * PI * (f - g.surgeAt)) + Math.sin(2 * PI * g.surgeAt));
  /* Rig px per tile for Kuda (same sizing world3d uses to draw it). */
  function kudaTile() {
    const def = AG.SPIRIT_DEFS && AG.SPIRIT_DEFS.kuda_fureytha;
    const ref = (AG.World3D && AG.World3D.CAM && AG.World3D.CAM.refScale) || 57.07;
    return ref / (((def && def.scale) || 0.96) * 1.10 * (AG.unitSize ? AG.unitSize("kuda_fureytha") : 1));
  }
  function kudaWalk(e, t, m, c) {
    const legs = kudaLegRig();
    if (!legs) return;
    const g = KUDA_GAIT;
    /* ground covered, in tiles. walkDist lags the drawn position by this frame's step, so add it back. */
    const inGame = e.walkDist !== undefined;
    const dist = inGame
      ? e.walkDist + Math.max(0, Math.min(1, (e.gaitLastWx ?? e.wx) - e.wx))
      : t * Math.max(0.05, e.speed || 0.4) * (e.slowTimer > 0 ? 0.5 : 1);
    const tile = kudaTile();
    const cyc = g.cycle * tile;                     /* rig px of ground per cycle */
    const u = dist / g.cycle + (e.animSeed || 0) * 0.5;
    const f = frac(u);
    const w = c.walk;

    /* Body: surge (moves on the ground track, not the clock), dip after footfalls, small rock. */
    const track = surgeTrack(f, g) - f;             /* periodic, mean -surge/2pi*sin(2pi*surgeAt) */
    const trackMean = g.surge / (2 * PI) * Math.sin(2 * PI * g.surgeAt);
    const surgeX = -cyc * (track - trackMean);      /* body ahead (-x) of the game position when > 0 track */
    const dip = 0.5 + 0.5 * Math.cos(4 * PI * (f - 0.08));
    m.body.x = (m.body.x || 0) + surgeX;
    m.body.y = (m.body.y || 0) + g.bob * w * dip;
    m.body.angle = (m.body.angle || 0) + g.roll * w * Math.sin(2 * PI * f);
    m.ownBody = true;

    const bx = m.body.x || 0, by = m.body.y || 0, ba = m.body.angle || 0;
    const bsx = 1 + (m.body.sx || 0), bsy = 1 + (m.body.sy || 0);
    const cosA = Math.cos(ba), sinA = Math.sin(ba);
    for (const side of ["front", "back"]) {
      const leg = legs[side], cfg = g[side];
      const p = frac(u - cfg.phase);               /* this foot's own cycle point: 0 = heel strike */
      const swing = p >= g.duty ? (p - g.duty) / (1 - g.duty) : -1;
      const ahead = swing >= 0 ? ease(swing) : 0;   /* how far through its forward swing */
      /* foot target, in rig px from the game position: planted feet move back exactly as fast as
         the ground does; a swinging foot travels forward one cycle of ground */
      const fx = leg.A[0] + cyc * (p - ahead - cfg.at);
      const lift = swing >= 0 ? g.lift * w * Math.sin(PI * Math.pow(swing, 0.8)) : 0;
      const fy = leg.A[1] - lift;
      const pitch = swing >= 0 ? w * g.toe * (swing < 0.45 ? -Math.sin(PI * swing / 0.45) : 0.7 * Math.sin(PI * (swing - 0.45) / 0.55)) : 0;
      /* into the body's own frame (undo translate, rotate, scale) */
      const ox = fx - bx, oy = fy - by;
      const qx = (cosA * ox + sinA * oy) / bsx, qy = (-sinA * ox + cosA * oy) / bsy;
      /* two-bone solve */
      const dx = qx - leg.H[0], dy = qy - leg.H[1];
      const d = Math.min(leg.l1 + leg.l2 - 1e-3, Math.max(Math.abs(leg.l1 - leg.l2) + 1e-3, Math.hypot(dx, dy)));
      const cosHip = Math.max(-1, Math.min(1, (leg.l1 * leg.l1 + d * d - leg.l2 * leg.l2) / (2 * leg.l1 * d)));
      const thighDir = Math.atan2(dy, dx) + leg.bend * Math.acos(cosHip);
      const kx = leg.H[0] + leg.l1 * Math.cos(thighDir), ky = leg.H[1] + leg.l1 * Math.sin(thighDir);
      const shinDir = Math.atan2(qy - ky, qx - kx);
      const a1 = wrapAngle(thighDir - leg.thigh0);
      const a2 = wrapAngle(shinDir - leg.shin0 - a1);
      part(m, "thigh-" + side, { angle: a1 });
      part(m, "shin-" + side, { angle: a2 });
      part(m, "foot-" + side, { angle: wrapAngle(pitch - ba - a1 - a2) });
    }

    /* Arms swing against the legs; the hands trail. Hair flicks on each step. */
    const ph = 2 * PI * u;
    const armSwing = w * Math.sin(ph - 0.9);
    part(m, "arm-front", { angle: -0.08 * armSwing });
    part(m, "arm-back", { angle: 0.06 * armSwing });
    part(m, "hair-tuft", { angle: 0.05 * Math.sin(ph * 2 - 1) * w + 0.04 * Math.sin(t * 1.7) });
    m.phase = ph;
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

  /* Santhi's cutout walk: 8 keys from the near foot's heel strike. Contact, down (weight), passing, up
     (push off), then the same for the far leg. Hanging limbs: a positive angle swings them forward. */
  /* Legs are keyed as goals, not turns: thigh = where the thigh points (0 straight down, + forward),
     bend = how far the knee folds, pitch = the foot's tilt (+ toe up). legPose turns those goals into
     part rotations from the painted rest pose, then keeps the standing foot on the ground. */
  const SANTHI_LEG = {
    thigh: [0.36, 0.2, 0.0, -0.18, -0.34, -0.16, 0.12, 0.32],
    bend: [0.06, 0.24, 0.1, 0.06, 0.16, 0.72, 0.58, 0.16],
    pitch: [0.24, 0, 0, -0.06, -0.34, -0.2, 0.06, 0.2]
  };
  const dirOf = (a, b) => Math.atan2(-(b.px - a.px), b.py - a.py);
  const turn = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  function legPose(m, rig, ph, k, sides) {
    const L = id => rig.layers.find(l => l.id === id);
    let restLow = -Infinity, low = -Infinity;
    for (const [side, offset] of sides) {
      const hip = L("thigh-" + side), knee = L("shin-" + side), ankle = L("foot-" + side);
      if (!hip || !knee || !ankle) return;
      const p = ph + offset;
      const thighGoal = keyed(p, SANTHI_LEG.thigh), bend = keyed(p, SANTHI_LEG.bend), pitch = keyed(p, SANTHI_LEG.pitch);
      const thighRest = dirOf(hip, knee), shinRest = dirOf(knee, ankle);
      const dThigh = k * (thighGoal - thighRest);
      const dShinWorld = k * (thighGoal - bend - shinRest);
      part(m, "thigh-" + side, { angle: dThigh });
      part(m, "shin-" + side, { angle: dShinWorld - dThigh });
      part(m, "foot-" + side, { angle: k * pitch - dShinWorld });
      /* where the ankle lands after the turns */
      const [, ky] = turn(knee.px - hip.px, knee.py - hip.py, dThigh);
      const [, ay] = turn(ankle.px - knee.px, ankle.py - knee.py, dShinWorld);
      low = Math.max(low, hip.py + ky + ay);
      restLow = Math.max(restLow, ankle.py);
    }
    /* plant: lift or drop the body so the lower ankle stays where the standing pose had it */
    m.body.y += restLow - low;
  }
  const SANTHI_WALK = {
    /* torso rocks over the planted foot; head nods a beat late, twice a stride */
    torso: { angle: [0.03, 0.045, 0.02, -0.01, 0.03, 0.045, 0.02, -0.01] },
    head: { angle: [-0.05, 0.02, 0.07, 0.03, -0.05, 0.02, 0.07, 0.03] },
    /* the claw arm swings against the near leg, the forearm and hand trail it */
    "upper-arm": { angle: [-0.14, -0.08, 0.02, 0.1, 0.14, 0.08, -0.02, -0.1] },
    forearm: { angle: [-0.04, -0.1, -0.08, -0.02, 0.04, 0.1, 0.08, 0.02] },
    hand: { angle: [0.06, 0, -0.08, -0.12, -0.06, 0, 0.08, 0.12] },
    /* the sack lags the body: it drops after each footfall and swings back */
    "arm-far": { angle: [0.02, 0.04, 0.02, -0.01, 0.02, 0.04, 0.02, -0.01] },
    sack: { angle: [-0.03, 0.03, 0.06, 0.02, -0.03, 0.03, 0.06, 0.02] }
  };

  /* Santhi Mariyambu limps under her dirty sack. The near leg is the bad one: it swings short and stiff,
     barely lifts, and scuffs forward. Weight drops hard onto it (a hitch down and a lean), then she hurries
     the good far leg through. The step timing is uneven, so the rhythm reads as a limp, not a walk. */
  def("santhi_mariyambu", { stepLen: 0.2, bob: 0.5, tilt: 0.02, sway: 1.6, lean: 0.15, lunge: 1.8,
    atk: { arm: { angle: -0.3 }, hair: { angle: -0.1, x: -0.6 }, sack: { angle: -0.06 },
      /* parts rig: the claw lunges forward and up, the fingers snap shut, the head juts in */
      "upper-arm": { angle: 0.75 }, forearm: { angle: -0.35 }, hand: { angle: 0.45 }, head: { angle: -0.12, x: -1 },
      torso: { angle: -0.08 } } },
  (e, t, m, c) => {
    if (AG.SPIRIT_RIGS?.santhi_mariyambu?.parts) {
      if (c.walk) {
        const ph = c.ph + 0.35 * Math.sin(c.ph);   /* a hitch in the rhythm: she lingers on the good leg */
        keyPose(m, ph, SANTHI_WALK, c.walk);
        m.body.y += 0.5 * c.step;                  /* the planted foot drives the bob, not the generic one */
        legPose(m, AG.SPIRIT_RIGS.santhi_mariyambu, ph, c.walk, [["near", 0], ["far", PI]]);
      }
      else {
        /* standing: slow breath in the torso, the claw fingers twitch, the head bobs */
        part(m, "head", { angle: 0.04 * Math.sin(t * 1.3 + (e.animSeed || 0)) });
        part(m, "hand", { angle: 0.05 * Math.sin(t * 2.1) });
        part(m, "torso", { angle: 0.015 * Math.sin(t * 1.1) });
      }
      if (c.dying) {
        /* defeat: the limbs go slack and the sack slides off */
        part(m, "upper-arm", { angle: -0.5 * c.dying }); part(m, "head", { angle: 0.4 * c.dying });
        part(m, "sack", { angle: 0.6 * c.dying, y: 6 * c.dying });
      }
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
  def("foolhu_dhigu_handi", { stepLen: 0.26, bob: 1.1, tilt: 0.05, sway: 1.6, lean: 0.1, lunge: 1.6, runLean: 0.2,
    atk: { reach: { angle: 0.12 } } },
  (e, t, m, c) => {
    const seed = e.animSeed || 0;
    const mode = e.paceMode;
    const freeze = mode === "freeze" ? Math.sin(Math.min(1, (e.paceK || 0) * 1.25) * PI * 0.5) : 0;
    const rush = c.run;

    /* Legs: long dragging steps; the knee folds hard in the rush. */
    leg(m, c, "leg-far", "shin-far", 0, { swing: 0.26, knee: 0.55, lift: 1.3, runSwing: 1.1, runKnee: 1.1 });
    leg(m, c, "leg-near", "shin-near", 1, { swing: 0.26, knee: 0.55, lift: 1.3, runSwing: 1.1, runKnee: 1.1 });

    /* Hunch: the torso dips onto each footfall with a slight lag, like each step costs him. */
    const fall = c.walk * Math.pow(Math.abs(Math.sin(c.ph - 0.35)), 3);
    m.body.y += 0.9 * fall;
    m.body.angle -= 0.035 * fall;

    /* Swing the forearm from the shoulder and let the held slack lag behind it. */
    part(m, "reach", { angle: 0.025 * c.walk * Math.sin(c.ph + 0.6) - 0.065 * rush * c.walk });
    part(m, "cord-tail", { angle: 0.025 * c.walk * Math.sin(c.ph - 0.8), sy: -0.1 * rush * c.walk });
    /* Wet hair lags behind the head: swings after each step and streams back when he runs. */
    part(m, "hair", { angle: 0.1 * c.walk * Math.sin(c.ph - 1.1) + 0.06 * Math.sin(t * 0.9 + seed) * (1 - c.walk) + 0.26 * rush * c.walk });

    /* Freeze: stops dead, leans in to stare at the defenders, with small nervous twitches. */
    if (freeze) {
      m.body.angle -= 0.09 * freeze;
      m.body.x -= 0.8 * freeze;
      const tw = twitch(t, seed) * freeze;
      m.body.angle += 0.05 * tw;
      m.body.x += 0.6 * tw;
      part(m, "hair", { angle: -0.07 * tw });
      part(m, "reach", { angle: 0.05 * tw });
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
  }, [{ label: "Tether lash", pose: { tetherTimer: 0.27 }, t: 1 }, { label: "Chili panic", pose: { panicTimer: 0.4 }, t: 1 },
      { label: "Freeze", pose: { paceMode: "freeze", paceK: 0.6, walkDist: 0, gaitSpeed: 0, speed: 0.4 }, t: 1 },
      { label: "Rush", pose: { walkDist: 0.13, gaitSpeed: 1.04, speed: 0.4 }, t: 1 }]);
  const foolhuPose = DRIVERS.foolhu_dhigu_handi.pose;
  // Cord curves use the Foolhu painting's source coordinates.
  const foolhuScale = 0.0567;
  const foolhuX = x => (x - 806) * foolhuScale;
  const foolhuY = y => (y - 1215) * foolhuScale;
  const foolhuSlack = [
    [257, 698, 245, 756, 249, 813],
    [253, 932, 295, 1057, 395, 1138],
    [448, 1180, 422, 1208, 338, 1217],
    [264, 1225, 183, 1210, 204, 1180],
    [225, 1150, 315, 1147, 347, 1171],
    [369, 1188, 342, 1198, 310, 1191]
  ];
  function drawFoolhuCord(ctx, path, width, e) {
    const hit = e.hitFlash > 0;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const [fraction, dark, light] of [[1, "#151419", "#919095"], [0.72, "#292830", "#a5a3aa"], [0.34, "#484650", "#bcb9c1"]]) {
      ctx.strokeStyle = hit ? light : dark;
      ctx.lineWidth = width * foolhuScale * fraction;
      ctx.stroke(path);
    }
  }
  DRIVERS.foolhu_dhigu_handi.pose = (e, t, quiet) => {
    const m = foolhuPose(e, t, quiet);
    if (e.paintRest) return m;
    const progress = e.tetherTimer > 0 ? 1 - Math.min(1, e.tetherTimer / 0.55) : 0;
    const pullback = Math.sin(PI * Math.min(1, progress / 0.33));
    const throwPhase = Math.max(0, (progress - 0.16) / 0.84);
    const swing = Math.sin(PI * throwPhase) ** 1.3;
    const loopPhase = Math.max(0, (progress - 0.23) / 0.77);
    const lift = Math.sin(PI * loopPhase) ** 1.15;
    part(m, "reach", { angle: (0.53 * swing - 0.24 * pullback) * (quiet ? 0.46 : 1) });
    if (!quiet) m.body.angle -= 0.09 * swing;

    // The painted section from the navel stays on the body. The loose span
    // follows the far side of the fist and is painted behind the knuckles.
    const angle = m.parts.reach.angle;
    const gripDx = 389 - 578;
    const gripDy = 621 - 451;
    const gripX = 578 + gripDx * Math.cos(angle) - gripDy * Math.sin(angle);
    const gripY = 451 + gripDx * Math.sin(angle) + gripDy * Math.cos(angle);
    m.parts["cord-belly"] = { sx: -1, sy: -1 };
    m.afterPart = {
      ...m.afterPart,
      // The board's reach callback adds the old orange extension.
      reach: undefined,
      body(ctx, hit) {
        e.paintAfterPart?.body?.(ctx, hit);
        const belly = new Path2D();
        belly.moveTo(foolhuX(704), foolhuY(652));
        belly.bezierCurveTo(foolhuX(602), foolhuY(739), foolhuX(gripX + 83), foolhuY(gripY + 110),
          foolhuX(gripX), foolhuY(gripY));
        drawFoolhuCord(ctx, belly, 28, e);
      }
    };
    if (lift <= 0.005) return m;

    // The fist leads; the hanging loop comes up a beat later and falls back
    // to its painted resting curve during the follow-through.
    const tail = m.parts["cord-tail"] || {};
    m.parts["cord-tail"] = { sx: -1, sy: -1 };
    let tipX = -24;
    let tipY = 730;
    const world = AG.World3D;
    if (world && Number.isFinite(e.tetherTargetX)) {
      const origin = world.project(e.wx, 0, e.wz);
      const target = world.project(e.tetherTargetX, 0.42, e.wz);
      const size = origin.scale / world.CAM.refScale * AG.SPIRIT_DEFS.foolhu_dhigu_handi.scale * 1.10 * (AG.unitSize ? AG.unitSize("foolhu_dhigu_handi") : 1);
      tipX = Math.max(-110, Math.min(170, 806 + (target.x - origin.x) / (size * foolhuScale)));
      tipY = 1215 + (target.y - origin.y) / (size * foolhuScale);
    }
    const thrown = [
      [267, 677, 218, 704, 163, 706],
      [100, 704, tipX + 72, tipY - 49, tipX + 20, tipY - 37],
      [tipX - 42, tipY - 18, tipX - 38, tipY + 43, tipX + 27, tipY + 56],
      [tipX + 90, tipY + 66, 183, 802, 187, 764],
      [189, 723, 141, 733, 95, 753],
      [63, 770, tipX + 29, tipY + 39, tipX, tipY + 15]
    ];
    m.afterPart.reach = ctx => {
      ctx.translate(foolhuX(279), foolhuY(655));
      ctx.rotate(tail.angle || 0);
      ctx.scale(1, 1 + (tail.sy || 0));
      ctx.translate(-foolhuX(279), -foolhuY(655));
      const slack = new Path2D();
      slack.moveTo(foolhuX(279), foolhuY(655));
      const extend = lift * (quiet ? 0.72 : 1);
      for (let i = 0; i < foolhuSlack.length; i++) {
        const curve = foolhuSlack[i].map((v, j) => (j % 2 ? foolhuY : foolhuX)(v + (thrown[i][j] - v) * extend));
        slack.bezierCurveTo(...curve);
      }
      drawFoolhuCord(ctx, slack, 34, e);
    };
    return m;
  };

  /* Safaru Kaiydha: the ankles step under the sweeping dress, and the hair follows a beat behind. */
  def("safaru_kaiydha", { stepLen: 0.44, bob: 0.55, tilt: 0.022, sway: 0, lean: 0.10, lunge: 1.6,
    atk: { "arm-raised": { angle: -0.26 }, "hand-raised": { angle: 0.18 }, hair: { angle: -0.03 } } },
  (e, t, m, c) => {
    const lift = c.walk * Math.cos(c.ph);
    part(m, "skirt", { angle: 0.055 * c.walk * Math.sin(c.ph - 0.4) });
    part(m, "leg-near", { x: -0.85 * c.s, y: -1.25 * Math.max(0, lift), angle: 0.12 * lift });
    part(m, "leg-far", { x: 0.85 * c.s, y: -1.25 * Math.max(0, -lift), angle: -0.12 * lift });
    part(m, "hair", { angle: 0.034 * c.walk * Math.sin(c.ph - 1) + 0.016 * Math.sin(t * 1.6 + (e.animSeed || 0)) });
    part(m, "arm-raised", { angle: -0.045 * c.s });
    if (e.summonAnim > 0) {
      const k = Math.sin(Math.min(1, e.summonAnim / 0.7) * PI);
      m.body.y -= 2.6 * k;
      m.body.angle += 0.055 * k;
      part(m, "arm-raised", { angle: 0.84 * k });
      part(m, "hand-raised", { angle: -0.22 * k, sx: 0.09 * k, sy: 0.22 * k });
      part(m, "hair", { angle: -0.05 * k });
    }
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
