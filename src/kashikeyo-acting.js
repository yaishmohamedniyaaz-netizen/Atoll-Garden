/* Kashikeyo's spit, for the painted rig in src/rigs/kashikeyo.js.
   It swells and leans back, then lurches forward: the mouth pops open and a kashi shoots out (game.js
   spitKashi makes the flying kashi at the moment the mouth is widest). The kashi itself is drawn here too,
   so the one in the mouth and the one in the air are the same drawing (world3d.js draws the flying one).
   Shapes are written in painting px (art/paintings/kashikeyo-1.png) and turned into rig px with the
   numbers paint2rig used for the rig: ground at (635, 1141), 630 / 1254 trace scale x 0.066252. */
(function (global) {
  "use strict";
  const AG = global.AtollGarden;
  const rig = AG.RIGS && AG.RIGS.kashikeyo;
  if (!rig) return;
  const { clamp01, tint } = AG.RigKit;
  const def = AG.PLANT_DEFS.kashikeyo;
  const K = 0.0332843;
  const X = x => (x - 635) * K, Y = y => (y - 1141) * K;
  const ease = u => u * u * (3 - 2 * u);
  const easeOut = u => 1 - (1 - u) * (1 - u) * (1 - u);

  /* ---- the kashi: one key of the fruit, orange with a woody tan cap, flying cap first (+x) ---- */
  const KASHI = {
    outline: "#3c1400", light: "#fe8312", mid: "#fd5b04", dark: "#d93402", shade: "#b52a00",
    gloss: "#ffd08a", glint: "#fff6e6", fibre: "#f7c76f",
    capLight: "#f9a537", capMid: "#f38511", capDark: "#bd4103", capLine: "#7b1c01"
  };
  const kashiBody = new Path2D();
  kashiBody.moveTo(-4.3, -2.5);
  kashiBody.quadraticCurveTo(-1.5, -3.3, 1.2, -3.15);
  kashiBody.lineTo(5.4, -0.15);
  kashiBody.lineTo(1.2, 3.05);
  kashiBody.quadraticCurveTo(-1.5, 3.25, -4.3, 2.6);
  kashiBody.quadraticCurveTo(-5.7, 0.1, -4.3, -2.5);
  kashiBody.closePath();
  const kashiGloss = new Path2D("M-3.5 -1.9 Q-1.2 -2.65 0.6 -2.35 Q-1.3 -1.55 -3.5 -1.9 Z");
  const kashiShade = new Path2D("M-4.2 2.0 Q-1.5 2.75 1.1 2.45 L1.1 3.0 Q-1.5 3.25 -4.3 2.6 Z");
  const kashiFibre = new Path2D("M-4.85 -1.45 Q-5.5 0.1 -4.8 1.65 L-4.25 1.35 Q-4.65 0.1 -4.25 -1.25 Z");
  const capTop = new Path2D("M1.2 -3.15 L5.4 -0.15 L1.0 0.1 Q0.6 -1.6 1.2 -3.15 Z");
  const capLow = new Path2D("M1.0 0.1 L5.4 -0.15 L1.2 3.05 Q0.6 1.6 1.0 0.1 Z");
  const capBase = new Path2D("M1.2 -3.15 Q0.45 0 1.2 3.05");

  /* In rig px around (0, 0); hit = the white hit tint (0 or AG.RigKit.HIT_TINT). */
  function paintKashi(ctx, hit) {
    const c = col => tint(col, hit);
    const body = ctx.createLinearGradient(0, -3.2, 0, 3.2);
    body.addColorStop(0, c(KASHI.light));
    body.addColorStop(0.5, c(KASHI.mid));
    body.addColorStop(1, c(KASHI.dark));
    ctx.fillStyle = body;
    ctx.fill(kashiBody);
    ctx.fillStyle = c(KASHI.shade);
    ctx.globalAlpha *= 0.5;
    ctx.fill(kashiShade);
    ctx.globalAlpha /= 0.5;
    ctx.fillStyle = c(KASHI.fibre);
    ctx.fill(kashiFibre);
    ctx.fillStyle = c(KASHI.capLight);
    ctx.fill(capTop);
    const low = ctx.createLinearGradient(0, 0, 0, 3.1);
    low.addColorStop(0, c(KASHI.capMid));
    low.addColorStop(1, c(KASHI.capDark));
    ctx.fillStyle = low;
    ctx.fill(capLow);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = c(KASHI.capLine);
    ctx.lineWidth = 0.42;
    ctx.stroke(capBase);
    ctx.fillStyle = c(KASHI.gloss);
    ctx.fill(kashiGloss);
    ctx.fillStyle = c(KASHI.glint);
    ctx.beginPath();
    ctx.arc(-2.6, -2.05, 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = c(KASHI.outline);
    ctx.lineWidth = 0.62;
    ctx.stroke(kashiBody);
  }

  /* Size of the kashi as it leaves the mouth, and in flight (1 = the shape as drawn below). It grows
     from one to the other over its first half tile, so it fits the mouth but reads on a phone. */
  const KASHI_LEAVE = rig.kashiLeave = 0.72;
  rig.kashiSize = 1.3;

  /* The flying kashi, centred on (x, y): scale = screen px per rig px, angle in radians. */
  rig.drawKashi = function (ctx, x, y, scale, angle, hit = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle || 0);
    ctx.scale(scale, scale);
    paintKashi(ctx, hit);
    ctx.restore();
  };

  /* ---- the mouth ---- */
  /* The painted shut mouth: the outer edge of its dark band, top from left to right and bottom from left
     to right (measured on the painting). Opening, the bottom half drops by DROP painting px and bows down
     a little in the middle; the band, a dark inside, the tongue and two rows of the painted teeth are drawn
     over the painted mouth, so nothing behind the plant can show through. */
  const TOP = [[786, 886], [789, 870], [795, 856], [803, 843], [814, 830], [826, 822], [846, 817], [860, 816],
    [991, 812], [1042, 812], [1060, 815], [1073, 821], [1088, 835], [1095, 846], [1103, 863], [1109, 884]];
  const BOTTOM = [[786, 895], [788, 903], [792, 910], [804, 919], [818, 922], [857, 922], [1002, 909], [1055, 908],
    [1091, 910], [1103, 904], [1109, 892]];
  const DROP = 150, BAND = 22;
  /* the four painted teeth: x from, x to, top, where the upper and lower teeth meet, bottom, and the round
     outer corners of the end teeth ([rx, ry], painting px) */
  const TEETH = [
    { x0: 816, x1: 874, top: 837, split: 865, bottom: 894, tl: [28, 26], bl: [8, 10] },
    { x0: 882, x1: 940, top: 834, split: 863, bottom: 892 },
    { x0: 949, x1: 1009, top: 832, split: 860, bottom: 887 },
    { x0: 1013, x1: 1079, top: 832, split: 858, bottom: 885, tr: [26, 24], br: [8, 10] }
  ];
  const MOUTH = {
    band: "#3c1400", deep: "#1d0702", low: "#5a1506", tongue: "#a3301a", tongueLight: "#c4492b",
    tooth: "#fce9b8", toothShade: "#e8cc94", toothLight: "#fff6dc"
  };

  /* how far the jaw has dropped at painting x: DROP at the corners, a little more in the middle */
  const drop = (d, x) => d * (1 + 0.3 * Math.sin(Math.PI * clamp01((x - 786) / 323)));

  function mouthPath(d) {
    const p = new Path2D();
    TOP.forEach(([x, y], i) => i ? p.lineTo(X(x), Y(y)) : p.moveTo(X(x), Y(y)));
    for (let i = BOTTOM.length - 1; i >= 0; i--) {
      const [x, y] = BOTTOM[i];
      p.lineTo(X(x), Y(y + drop(d, x)));
    }
    p.closePath();
    return p;
  }

  /* An upright box with rounded corners, corners given as [rx, ry] in painting px. */
  function box(x0, y0, x1, y1, tl = [4, 4], tr = [4, 4], br = [4, 4], bl = [4, 4]) {
    const p = new Path2D();
    p.moveTo(X(x0 + tl[0]), Y(y0));
    p.lineTo(X(x1 - tr[0]), Y(y0));
    p.quadraticCurveTo(X(x1), Y(y0), X(x1), Y(y0 + tr[1]));
    p.lineTo(X(x1), Y(y1 - br[1]));
    p.quadraticCurveTo(X(x1), Y(y1), X(x1 - br[0]), Y(y1));
    p.lineTo(X(x0 + bl[0]), Y(y1));
    p.quadraticCurveTo(X(x0), Y(y1), X(x0), Y(y1 - bl[1]));
    p.lineTo(X(x0), Y(y0 + tl[1]));
    p.quadraticCurveTo(X(x0), Y(y0), X(x0 + tl[0]), Y(y0));
    p.closePath();
    return p;
  }

  function drawMouth(ctx, open, kashi, hit) {
    const c = col => tint(col, hit);
    const d = DROP * open;
    const outer = mouthPath(d);
    ctx.save();
    ctx.clip(outer);
    const inside = ctx.createLinearGradient(0, Y(818), 0, Y(908 + d));
    inside.addColorStop(0, c(MOUTH.deep));
    inside.addColorStop(1, c(MOUTH.low));
    ctx.fillStyle = inside;
    ctx.fill(outer);
    if (d > 6) {
      /* tongue: a hump low in the mouth, its top showing above the bottom teeth */
      const base = 862 + drop(d, 950);
      ctx.fillStyle = c(MOUTH.tongue);
      ctx.beginPath();
      ctx.ellipse(X(950), Y(base + 18), 118 * K, (12 + d * 0.3) * K, -0.03, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c(MOUTH.tongueLight);
      ctx.beginPath();
      ctx.ellipse(X(925), Y(base + 18 - (6 + d * 0.2)), 50 * K, (3 + d * 0.05) * K, -0.05, 0, Math.PI * 2);
      ctx.fill();
    }
    if (kashi > 0) {
      /* the kashi coming up out of the throat, cap first */
      const k = KASHI_LEAVE * kashi;
      ctx.save();
      ctx.translate(X(944 + 30 * kashi), Y(862 + d * 0.5));
      ctx.scale(k, k);
      paintKashi(ctx, hit);
      ctx.restore();
    }
    for (const t of TEETH) {
      /* upper teeth stay; lower teeth drop with the jaw */
      ctx.fillStyle = c(MOUTH.tooth);
      ctx.fill(box(t.x0, t.top, t.x1, t.split, t.tl, t.tr, [3, 3], [3, 3]));
      ctx.fillStyle = c(MOUTH.toothShade);
      ctx.fill(box(t.x0 + 1, t.split - 6, t.x1 - 1, t.split, [2, 2], [2, 2], [3, 3], [3, 3]));
      const dt = drop(d, (t.x0 + t.x1) / 2);
      const lower = box(t.x0, t.split + dt, t.x1, t.bottom + dt, [3, 3], [3, 3], t.br, t.bl);
      ctx.fillStyle = c(MOUTH.tooth);
      ctx.fill(lower);
      if (d > 2) {
        ctx.fillStyle = c(MOUTH.toothLight);
        ctx.fill(box(t.x0 + 2, t.split + dt, t.x1 - 2, t.split + dt + 5, [3, 3], [3, 3], [2, 2], [2, 2]));
      }
    }
    /* the dark band, inside the outer edge only */
    ctx.strokeStyle = c(MOUTH.band);
    ctx.lineWidth = 2 * BAND * K;
    ctx.lineJoin = "round";
    ctx.stroke(outer);
    ctx.restore();
  }

  /* ---- the move ---- */
  const wedgeAt = (rig.parts.find(p => p.id === "right-wedge") || {}).hideBelow || 0;
  /* e = seconds into the spit. Wind-up until windEnd, the lurch over `lurch` s (the kashi leaves at
     def.spitAt, near its end), then the body rocks back to rest and the mouth closes. */
  function spitPose(e) {
    const windEnd = def.spitAt - 0.05, lurch = 0.07, settleFrom = windEnd + lurch;
    const p = { lean: 0, x: 0, sx: 0, sy: 0, crown: 0, mouth: 0, kashi: 0, squint: 0 };
    if (e < windEnd) {
      const w = ease(clamp01(e / windEnd));
      Object.assign(p, { lean: -0.1 * w, x: -1.0 * w, sx: 0.06 * w, sy: 0.05 * w, crown: 0.07 * w });
    } else if (e < settleFrom) {
      const v = easeOut((e - windEnd) / lurch);
      Object.assign(p, { lean: -0.1 + 0.18 * v, x: -1.0 + 2.8 * v, sx: 0.06 + 0.03 * v, sy: 0.05 - 0.14 * v, crown: 0.07 - 0.21 * v });
    } else {
      const s = clamp01((e - settleFrom) / Math.max(0.05, def.spitTime - settleFrom));
      const fade = (1 - s) * (1 - s);
      const rock = Math.cos(s * Math.PI * 2.5) * fade;
      const squash = Math.cos(s * Math.PI * 3) * fade;
      Object.assign(p, { lean: 0.08 * rock, x: 1.8 * rock, sx: 0.09 * squash, sy: -0.09 * squash,
        crown: -0.14 * Math.cos(s * Math.PI * 2.5 - 0.6) * fade });
    }
    /* the mouth pops open just before the kashi leaves, stays open a moment, then shuts */
    const closeAt = def.spitAt + 0.08;
    p.mouth = e < closeAt ? easeOut(clamp01((e - (windEnd - 0.01)) / 0.05)) : 1 - ease(clamp01((e - closeAt) / 0.12));
    /* the kashi rises in the mouth until it leaves */
    p.kashi = e >= windEnd && e < def.spitAt ? 0.7 + 0.3 * (e - windEnd) / (def.spitAt - windEnd) : 0;
    /* the eyes squeeze with the effort */
    p.squint = e < windEnd - 0.04 ? 0 : e < closeAt ? ease(clamp01((e - windEnd + 0.04) / 0.06)) : 1 - ease(clamp01((e - closeAt) / 0.1));
    return p;
  }

  rig.action = function (plant, t, quiet) {
    if (!(plant.animTimer > 0)) return null;   /* resting: keep the one-picture idle */
    const e = def.spitTime - plant.animTimer;
    const p = spitPose(e);
    const hp = plant.maxHp > 0 ? plant.hp / plant.maxHp : 1;
    const mouth = (ctx, hit) => { if (p.mouth > 0.01) drawMouth(ctx, p.mouth, p.kashi, hit); };
    return {
      amount: 1,
      quietGain: 0.5,
      open: 1 - 0.42 * p.squint,
      body: { angle: p.lean, x: p.x, sx: p.sx, sy: p.sy },
      parts: {
        crown: { angle: p.crown },
        "left-wedge": {},
        "right-wedge": {}
      },
      /* The right wedge is painted over the right end of the mouth, so the open mouth goes on top of it
         (or on the body once that wedge has broken off). */
      afterPart: hp < wedgeAt ? { body: mouth } : { "right-wedge": mouth }
    };
  };

  /* Rig gallery: idle, wind-up, the spit, hit, and the damage stages paint2rig listed. */
  rig.demo = [
    { label: "idle", pose: {}, t: 0.6 },
    { label: "wind-up", pose: { animTimer: def.spitTime - 0.14 }, t: 0.6 },
    { label: "spit", pose: { animTimer: def.spitTime - def.spitAt + 0.01 }, t: 0.6 },
    { label: "hit", pose: { hitFlash: 0.1 }, t: 0.6 },
    ...(rig.demo || []).filter(d => /^Damage/.test(d.label))
  ];
  rig.loop = function (t) {
    if (t >= 1 && t < 1 + def.spitTime) return { animTimer: 1 + def.spitTime - t };
    if (t > 2.4 && t < 2.55) return { hitFlash: 0.1 };
    return {};
  };
})(window);
