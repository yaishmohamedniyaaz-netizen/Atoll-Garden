/* Dhivehi Ruh: coconut palm, "Coconut Striker". The head is a big green coconut;
   it leans back (wind-up) and whips forward to throw. Reference rig for the roster. */
(function (global) {
  "use strict";
  const AG = global.AtollGarden;
  const { PAL, clamp01, easeOut, tint, cubic, cubicD, poly, prepareFrond, blade, ellipse, nutBall, blink } = AG.RigKit;

  /* ---------------- Dhivehi Ruh (coconut palm, "coconut striker") ---------------- */
  const RUH = {
    trunk: { p0: { x: 0, y: 0 }, p1: { x: -4.5, y: -16 }, p2: { x: 8.5, y: -28 }, p3: { x: 4.5, y: -41 }, w0: 5.0, w1: 3.3 },
    head: { x: 0.8, y: -8.4, rx: 9.6, ry: 8.8 },
    frondsBack: [
      { dir: 128, len: 23, droop: 8, width: 5.8, teeth: 5 },
      { dir: 52, len: 23, droop: 8, width: 5.8, teeth: 5 }
    ],
    frondsFront: [
      { dir: 172, len: 27, droop: 16, width: 6.6, teeth: 5 },
      { dir: 9, len: 27, droop: 16, width: 6.6, teeth: 5 }
    ],
    spear: { dir: 94, len: 9, droop: 0, width: 1.6, bend: 1.2 },
    sprouts: [
      { dir: 150, len: 7, droop: -1, width: 1.5, bend: 1.5 },
      { dir: 38, len: 6, droop: -1, width: 1.4, bend: -1.4 }
    ]
  };

  function prepareTrunk(T) {
    const left = [], right = [], mids = [];
    const segments = 16;
    for (let i = 0; i <= segments; i++) {
      const s = i / segments;
      const p = cubic(T.p0, T.p1, T.p2, T.p3, s), d = cubicD(T.p0, T.p1, T.p2, T.p3, s);
      const l = Math.hypot(d.x, d.y) || 1, nx = d.y / l, ny = -d.x / l;
      const w = T.w0 + (T.w1 - T.w0) * s;
      mids.push({ p, nx, ny, w, tx: d.x / l, ty: d.y / l });
      left.push({ x: p.x + nx * w, y: p.y + ny * w });
      right.push({ x: p.x - nx * w, y: p.y - ny * w });
    }
    right.reverse();
    return {
      outline: left.concat(right),
      shade: mids.map(m => ({ x: m.p.x - m.nx * m.w * 0.12, y: m.p.y - m.ny * m.w * 0.12 })).concat(right),
      light: mids.map(m => ({ x: m.p.x + m.nx * m.w * 0.8, y: m.p.y + m.ny * m.w * 0.8 }))
        .concat(mids.slice().reverse().map(m => ({ x: m.p.x + m.nx * m.w * 0.42, y: m.p.y + m.ny * m.w * 0.42 }))),
      rings: [0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 0.82].map(s => {
        const m = mids[Math.round(s * segments)];
        return {
          a: { x: m.p.x - m.nx * m.w * 0.92, y: m.p.y - m.ny * m.w * 0.92 },
          b: { x: m.p.x + m.nx * m.w * 0.92, y: m.p.y + m.ny * m.w * 0.92 },
          c: { x: m.p.x - m.tx * 1.3, y: m.p.y - m.ty * 1.3 }
        };
      })
    };
  }

  const trunk = prepareTrunk(RUH.trunk);
  const backFronds = RUH.frondsBack.map(prepareFrond);
  const frontFronds = RUH.frondsFront.map(prepareFrond);

  function ruhPose(pl, t, quiet) {
    const ph = t * 1.5 + (pl.bobPhase || 0) * 2.3;
    const idle = quiet ? 0 : 1;
    const action = quiet ? 0.5 : 1;
    const pose = {
      a1: idle * 0.05 * Math.sin(ph),
      a2: idle * -0.042 * Math.sin(ph - 0.8),
      frond: i => idle * 0.085 * Math.sin(ph * 1.3 + i * 1.1),
      sweep: idle * -0.04 * Math.cos(ph - 0.5),
      sq: 1 + idle * 0.022 * Math.sin(ph * 2),
      eye: 1, brow: 0
    };
    if (pl.animState === "windup") {
      const w = action * easeOut(1 - clamp01((pl.windupTimer || 0) / 0.18));
      pose.a1 -= 0.16 * w; pose.a2 -= 0.13 * w; pose.sq -= 0.07 * w; pose.sweep += 0.2 * w; pose.brow = 1.0 * w;
    } else if (pl.animState === "throw") {
      const u = 1 - clamp01((pl.animTimer || 0) / 0.24);
      const swing = action * -Math.cos(Math.min(1, u * 1.15) * Math.PI * 1.55) * Math.exp(-1.25 * u);
      pose.a1 += 0.22 * swing; pose.a2 += 0.2 * swing;
      pose.sweep -= 0.5 * swing; pose.sq += 0.05 * Math.max(0, swing);
      pose.eye = 1 - 0.5 * action; pose.brow = 0.8 * (1 - u) * action;
    }
    pose.eye = Math.min(pose.eye, blink(t, pl, 3.9, quiet));
    return pose;
  }

  function drawRuh(ctx, x, y, scale, pl, t, quiet, k) {
    const P = ruhPose(pl, t, quiet);
    const T = RUH.trunk;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale * (1 + (1 - P.sq) * 0.5), scale * P.sq);
    ctx.lineCap = "round"; ctx.lineJoin = "round";

    // base: a small sand mound with two sprouts
    ellipse(ctx, 0.5, -0.6, 7.4, 2.6); ctx.fillStyle = tint("#b48a63", k); ctx.fill();
    ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 0.9; ctx.stroke();
    RUH.sprouts.forEach((f, i) => {
      ctx.save(); ctx.translate(i ? 3.2 : -3.0, -1.2); ctx.rotate(quiet ? 0 : 0.05 * Math.sin(t * 1.9 + i)); blade(ctx, f, k); ctx.restore();
    });

    // trunk (rotates at the base)
    ctx.save();
    ctx.rotate(P.a1);
    poly(ctx, trunk.outline); ctx.fillStyle = tint(PAL.trunk, k); ctx.fill();
    poly(ctx, trunk.shade); ctx.fillStyle = tint(PAL.trunkShade, k); ctx.fill();
    poly(ctx, trunk.light); ctx.fillStyle = tint(PAL.trunkLight, k); ctx.fill();
    ctx.strokeStyle = tint(PAL.ring, k); ctx.lineWidth = 0.7;
    for (const { a, b, c } of trunk.rings) {
      ctx.beginPath(); ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(c.x, c.y, b.x, b.y); ctx.stroke();
    }
    poly(ctx, trunk.outline); ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 1.2; ctx.stroke();

    // head (rotates at the trunk top)
    ctx.translate(T.p3.x, T.p3.y);
    ctx.rotate(P.a2);
    const H = RUH.head;
    const crown = { x: H.x - 0.6, y: H.y - H.ry - 0.6 };

    // back fronds
    backFronds.forEach((draw, i) => {
      ctx.save(); ctx.translate(crown.x, crown.y); ctx.rotate(P.frond(i) + P.sweep * 0.8);
      draw(ctx, k, true); ctx.restore();
    });
    // coconut cluster under the crown (the ammo)
    nutBall(ctx, H.x - 7.6, H.y + 4.6, 3.3, k, PAL.nutBack, PAL.nutShade, null);
    nutBall(ctx, H.x - 4.6, H.y + 7.0, 3.1, k, PAL.nutBack, PAL.nutShade, null);
    // the head: one big green coconut
    nutBall(ctx, H.x, H.y, H.rx, k, PAL.nut, PAL.nutShade, PAL.nutLight);

    // face: bead eyes looking right, determined brows
    const eyes = [
      { x: H.x + 3.7, y: H.y + 0.7, rx: 1.45, ry: 2.05, inner: -1, bx0: 1.9, bx1: 5.0 },
      { x: H.x - 1.7, y: H.y + 0.9, rx: 1.25, ry: 1.85, inner: 1, bx0: -0.6, bx1: -3.3 }
    ];
    eyes.forEach(e => {
      ellipse(ctx, e.x, e.y, e.rx, e.ry * P.eye); ctx.fillStyle = tint(PAL.eye, k); ctx.fill();
      if (P.eye > 0.4) { ellipse(ctx, e.x - 0.42, e.y - 0.62 * P.eye, 0.42, 0.42); ctx.fillStyle = PAL.glint; ctx.fill(); }
    });
    ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 1.35;
    const by = H.y - 2.6, drop = P.brow;
    ctx.beginPath(); ctx.moveTo(H.x + 1.9, by + 0.5 + drop * 0.7); ctx.lineTo(H.x + 5.0, by - 0.9 + drop * 0.2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(H.x - 0.5, by + 0.6 + drop * 0.7); ctx.lineTo(H.x - 3.2, by - 0.5 + drop * 0.2); ctx.stroke();

    // front fronds and the young spear leaf
    ctx.save(); ctx.translate(crown.x + 0.4, crown.y + 0.4); ctx.rotate(P.frond(5) * 0.6 + P.sweep * 0.5);
    blade(ctx, RUH.spear, k); ctx.restore();
    frontFronds.forEach((draw, i) => {
      ctx.save(); ctx.translate(crown.x, crown.y); ctx.rotate(P.frond(i + 2) + P.sweep);
      draw(ctx, k, false); ctx.restore();
    });

    ctx.restore(); // trunk frame
    ctx.restore();
  }

  AG.RigKit.register("ruh", {
    name: "Dhivehi Ruh",
    height: 75.6,
    box: { w: 72, h: 90, ax: 36, ay: 86 },
    draw: drawRuh,
    demo: [
      { label: "idle", pose: {}, t: 0.4 },
      { label: "wind-up", pose: { animState: "windup", windupTimer: 0 }, t: 0.4 },
      { label: "throw", pose: { animState: "throw", animTimer: 0.15 }, t: 0.4 },
      { label: "hit", pose: { hitFlash: 0.1 }, t: 0.4 }
    ],
    // drive a looping demo action: returns pose fields for time L inside a 3.2 s loop
    loop: function (L) {
      if (L >= 1.2 && L < 1.38) return { animState: "windup", windupTimer: 0.18 - (L - 1.2) };
      if (L >= 1.38 && L < 1.62) return { animState: "throw", animTimer: 0.24 - (L - 1.38) };
      return {};
    }
  });
})(window);
