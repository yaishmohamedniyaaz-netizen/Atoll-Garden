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
      m.body = {
        y: -bob * step,
        angle: (spec.tilt ?? 0.04) * ctx.s - (spec.lean ?? 0.14) * ctx.a - (spec.runLean ?? 0.12) * run * walk,
        x: -(spec.lunge ?? 2) * ctx.a,
        sx: 0.025 * Math.cos(ph * 2) * walk,
        sy: -0.03 * Math.cos(ph * 2) * walk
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

  /* Kuda shuffles in short steps, with reaching hands that lag behind the footfalls. */
  def("kuda_fureytha", { bob: 0.65, tilt: 0.035, lean: 0.12, lunge: 2.2,
    atk: { "arm-front": { angle: 0.31, sx: 0.09 }, "arm-back": { angle: 0.12 } } },
  (e, t, m, c) => {
    const step = c.s * (1 + 0.6 * c.run);
    part(m, "leg-front", { angle: 0.14 * step, y: -1.15 * Math.max(0, step) });
    part(m, "leg-back", { angle: -0.12 * step, y: -1.15 * Math.max(0, -step) });
    const swing = c.walk * Math.sin(c.ph - 0.65);
    part(m, "arm-front", { angle: -0.09 * swing });
    part(m, "arm-back", { angle: 0.06 * swing });
    part(m, "hair-tuft", { angle: 0.08 * Math.sin(c.ph * 0.5 + 1) });
  });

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

  /* Santhi Mariyambu limps under her dirty sack. The near leg is the bad one: it swings short and stiff,
     barely lifts, and scuffs forward. Weight drops hard onto it (a hitch down and a lean), then she hurries
     the good far leg through. The step timing is uneven, so the rhythm reads as a limp, not a walk. */
  def("santhi_mariyambu", { stepLen: 0.2, bob: 0.5, tilt: 0.02, sway: 1.6, lean: 0.15, lunge: 1.8,
    atk: { arm: { angle: -0.3 }, hair: { angle: -0.1, x: -0.6 }, sack: { angle: -0.06 } } },
  (e, t, m, c) => {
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
    part(m, "arm", { angle: 0.06 * c.walk * Math.sin(w - 0.4) + 0.04 * onBad });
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
    atk: { reach: { angle: 0.2, sx: 0.15, sy: -0.12 } } },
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

    /* The rope arm drifts against the stride; in the rush it drags back with the speed. */
    part(m, "reach", { angle: 0.06 * c.walk * Math.sin(c.ph + PI + 0.6) - 0.18 * rush * c.walk });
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

    /* The glowing navel breathes; it flares in the freeze and on a lash. */
    const pulse = 0.07 * Math.sin(t * 4 + seed) + 0.12 * freeze * (0.6 + 0.4 * Math.sin(t * 13));
    part(m, "navel-glow", { sx: pulse, sy: pulse });

    if (e.tetherTimer > 0) {
      const k = Math.sin(Math.min(1, e.tetherTimer / 0.55) * PI);
      m.body.angle -= 0.1 * k;
      part(m, "reach", { angle: 0.48 * k, sx: 0.38 * k, sy: -0.4 * k });
      part(m, "navel-glow", { sx: 0.16 * k, sy: 0.16 * k });
    }
    if (e.panicTimer > 0) {
      const k = Math.min(1, e.panicTimer / 0.65);
      m.body.angle += 0.2 * k + 0.07 * Math.sin(t * 40) * k;
      m.body.x += 2 * k;
      part(m, "reach", { angle: 0.25 * Math.sin(t * 30) * k });
      part(m, "hair", { angle: -0.2 * k });
      /* scrambling feet */
      part(m, "leg-far", { angle: 0.25 * Math.sin(t * 34) * k });
      part(m, "leg-near", { angle: -0.25 * Math.sin(t * 34) * k });
    }
  }, [{ label: "Tether lash", pose: { tetherTimer: 0.27 }, t: 1 }, { label: "Chili panic", pose: { panicTimer: 0.4 }, t: 1 },
      { label: "Freeze", pose: { paceMode: "freeze", paceK: 0.6, walkDist: 0, gaitSpeed: 0, speed: 0.4 }, t: 1 },
      { label: "Rush", pose: { walkDist: 0.13, gaitSpeed: 1.04, speed: 0.4 }, t: 1 }]);

  /* Safaru Kaiydha: the sea-mist matriarch. The ladle dips with each step and rises high when she summons. */
  def("safaru_kaiydha", { bob: 0.8, tilt: 0.03, sway: 2.2, lean: 0.12, lunge: 1.6,
    atk: { ladle: { angle: -0.4, x: -1.6, y: 0.6 } } },
  (e, t, m, c) => {
    part(m, "ladle", { angle: 0.07 * Math.sin(c.ph + 0.6), y: 0.5 * Math.sin(c.ph * 2) });
    part(m, "swirl-left", { angle: 0.1 * Math.sin(c.ph * 0.5) });
    part(m, "swirl-right", { angle: -0.1 * Math.sin(c.ph * 0.5 + 1) });
    part(m, "knot", { angle: 0.1 * Math.sin(c.ph * 0.5 + 2) });
    if (e.summonAnim > 0) {
      const k = Math.sin(Math.min(1, e.summonAnim / 0.7) * PI);
      m.body.y -= 1.2 * k;
      m.body.sy += 0.05 * k;
      part(m, "ladle", { angle: 0.6 * k + 0.12 * Math.sin(t * 22) * k, y: -2.5 * k });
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
