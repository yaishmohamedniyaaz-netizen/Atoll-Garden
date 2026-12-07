/* Dhivehi Ruh leans back to pluck a coconut and whips its crown forward to lob it. */
(function (global) {
  "use strict";
  const AG = global.AtollGarden;
  const { PAL, clamp01, easeOut, tint, cubic, cubicD, poly, prepareFrond, blade, ellipse, nutBall, blink } = AG.RigKit;
  const def = AG.PLANT_DEFS.ruh;
  const top = { x: 19.5, y: -2.0, size: 1.41, angle: 0.17 };
  const stack = [
    { x: 13.8, y: 30.8, size: 1.27, angle: -0.08 },
    { x: 7.7, y: 18.7, size: 1.25, angle: -0.35 },
    { x: 22.2, y: 20.4, size: 1.33, angle: 0.27 },
    { x: 15.8, y: 10.2, size: 1.39, angle: -0.14 }
  ];
  const husk = new Path2D();
  husk.moveTo(-4.2, -2.2);
  husk.bezierCurveTo(-3.4, -4.2, -1.1, -4.5, -0.2, -5.6);
  husk.bezierCurveTo(0.8, -4.5, 3.5, -4.1, 4.5, -2.0);
  husk.bezierCurveTo(6.3, 1.6, 3.5, 5.1, 0.7, 5.4);
  husk.bezierCurveTo(-2.5, 5.5, -6.0, 1.5, -4.2, -2.2);
  husk.closePath();

  function drawCoconut(ctx, x, y, scale, angle, heavy, k = 0) {
    const [base, shade, light] = heavy ? ["#ad7046", "#77482d", "#d6a574"] : ["#80aa48", "#4a7933", "#bfd47e"];
    const inkScale = Math.max(1, scale);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.fillStyle = tint(shade, k);
    ctx.fill(husk);
    ctx.save();
    ctx.clip(husk);
    ellipse(ctx, -1.0, -1.6, 4.9, 5.3, -0.3);
    ctx.fillStyle = tint(base, k);
    ctx.fill();
    ellipse(ctx, -2.0, -2.0, 1.45, 2.5, 0.47);
    ctx.fillStyle = tint(light, k);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = tint(PAL.line, k);
    ctx.lineWidth = 1.2 / inkScale;
    ctx.stroke(husk);
    // The tan calyx marks the stem end and makes the spin visible.
    ctx.beginPath();
    ctx.moveTo(-2.65, -4.25);
    ctx.quadraticCurveTo(-1.3, -5.05, -0.29, -5.77);
    ctx.quadraticCurveTo(0.95, -5.27, 2.65, -4.33);
    ctx.quadraticCurveTo(0.04, -3.35, -2.65, -4.25);
    ctx.closePath();
    ctx.fillStyle = tint(PAL.trunkLight, k);
    ctx.fill();
    ctx.lineWidth = 0.75 / inkScale;
    ctx.stroke();
    ctx.restore();
  }

  const RUH = {
    trunk: { p0: { x: 0, y: 0 }, p1: { x: -4.5, y: -18 }, p2: { x: 8.5, y: -32 }, p3: { x: 4.5, y: -45.4 }, w0: 5.0, w1: 3.3 },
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
    const pose = {
      a1: idle * 0.05 * Math.sin(ph),
      a2: idle * -0.042 * Math.sin(ph - 0.8),
      frond: i => idle * 0.085 * Math.sin(ph * 1.3 + i * 1.1),
      sweep: idle * -0.04 * Math.cos(ph - 0.5),
      sq: 1 + idle * 0.022 * Math.sin(ph * 2),
      eye: 1, brow: 0, grab: 0, follow: 0
    };
    const motion = quiet ? 0.65 : 1;
    if (pl.animState === "windup") {
      const progress = 1 - clamp01((pl.windupTimer || 0) / def.windupTime);
      pose.grab = easeOut(clamp01((progress - 0.12) / 0.88));
      const w = easeOut(progress) * motion;
      pose.a1 -= 0.29 * w; pose.a2 -= 0.17 * w; pose.sq -= 0.045 * w; pose.sweep += 0.28 * w; pose.brow = w;
    } else if (pl.animState === "throw") {
      const u = 1 - clamp01((pl.animTimer || 0) / def.throwTime);
      const swing = Math.cos(u * Math.PI * 1.2) * (1 - u) ** 2 * motion;
      pose.follow = (1 - u) ** 2;
      pose.a1 += 0.22 * swing; pose.a2 += 0.2 * swing;
      pose.sweep -= 0.5 * swing; pose.sq += 0.05 * Math.max(0, swing);
      pose.eye = 0.65 + 0.35 * u; pose.brow = 0.8 * (1 - u);
    }
    pose.eye = Math.min(pose.eye, blink(t, pl, 3.9, quiet));
    return pose;
  }

  function drawKurumbaStack(ctx, H, P, pl, k) {
    const count = pl.kurumbaCount ?? def.kurumbaCapacity;

    ctx.beginPath();
    ctx.moveTo(H.x + 6, H.y - 10);
    ctx.bezierCurveTo(H.x + 18, H.y - 3, H.x + 21, H.y + 17, H.x + 13, H.y + 27);
    ctx.strokeStyle = tint(PAL.trunkShade, k);
    ctx.lineWidth = 2.2;
    ctx.stroke();

    const growth = easeOut(clamp01((def.regrowStart - (pl.cooldown ?? def.cooldown)) / (def.regrowStart - def.regrowEnd)));
    const heavy = pl.animState === "windup" && ((pl.shotCount || 0) + 1) % def.kaashiEvery === 0;
    stack.forEach((fruit, i) => {
      const fullness = i < count ? 1 : i === count ? growth : 0;
      if (fullness > 0) {
        drawCoconut(ctx, H.x + fruit.x, H.y + fruit.y - (1 - fullness) * 5,
          fruit.size * fullness, fruit.angle, false, k);
      }
    });
    const topFullness = count > stack.length ? 1 : count === stack.length ? growth : 0;
    if (topFullness <= 0) return null;
    return {
      x: H.x + top.x + 7 * P.grab,
      y: H.y + top.y - 9 * P.grab - (1 - topFullness) * 5,
      size: top.size * topFullness,
      angle: top.angle + 0.58 * P.grab,
      heavy
    };
  }

  function drawGrippingFrond(ctx, crown, x, y, reach, k) {
    const rootX = crown.x + 7;
    const rootY = crown.y - 1;
    const upperY = y - 7 * reach;
    const curlX = x + 11 * reach;
    const tipX = x + 3 * reach;
    const tipY = y + 7 * reach;
    ctx.beginPath();
    ctx.moveTo(rootX, rootY);
    ctx.bezierCurveTo(x - 10, upperY - 7, curlX + 2, upperY - 3, curlX, y + 0.5);
    ctx.quadraticCurveTo(curlX - 1, y + 8 * reach, tipX, tipY);
    ctx.quadraticCurveTo(x + 9 * reach, y + 2, x + 5 * reach, upperY + 3);
    ctx.quadraticCurveTo(x - 2, upperY - 1, rootX, rootY + 3 * reach);
    ctx.closePath();
    ctx.fillStyle = tint(PAL.leaf, k); ctx.fill();
    ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 1.1; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rootX + 2, rootY);
    ctx.quadraticCurveTo(x + 6, upperY - 4, curlX - 1.5, y - 0.5);
    ctx.strokeStyle = tint(PAL.leafLight, k); ctx.lineWidth = 0.8; ctx.stroke();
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
    const topNut = drawKurumbaStack(ctx, H, P, pl, k);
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
    if (topNut) drawCoconut(ctx, topNut.x, topNut.y, topNut.size, topNut.angle, topNut.heavy, k);
    if (topNut && P.grab > 0) {
      drawGrippingFrond(ctx, crown, topNut.x, topNut.y, P.grab, k);
    } else if (P.follow > 0.14) {
      drawGrippingFrond(ctx, crown, H.x + top.x + 5 * P.follow, H.y + top.y - 8 * P.follow, P.follow, k);
    }

    ctx.restore(); // trunk frame
    ctx.restore();
  }

  AG.RigKit.register("ruh", {
    name: "Dhivehi Ruh",
    height: 75.6,
    box: { w: 88, h: 90, ax: 36, ay: 86 },
    draw: drawRuh,
    drawCoconut,
    demo: [
      { label: "idle", pose: {}, t: 0.4 },
      { label: "wind-up", pose: { animState: "windup", windupTimer: 0 }, t: 0.4 },
      { label: "throw", pose: { animState: "throw", animTimer: def.throwTime, kurumbaCount: def.kurumbaCapacity - 1 }, t: 0.4 },
      { label: "hit", pose: { hitFlash: 0.1 }, t: 0.4 }
    ],
    // drive a looping demo action: returns pose fields for time L inside a 3.2 s loop
    loop: function (L) {
      const elapsed = L - 1.2;
      if (elapsed >= 0 && elapsed < def.windupTime) return { animState: "windup", windupTimer: def.windupTime - elapsed };
      const afterThrow = elapsed - def.windupTime;
      if (afterThrow >= 0 && afterThrow < def.cooldown - def.regrowEnd) {
        return {
          animState: afterThrow < def.throwTime ? "throw" : "idle",
          animTimer: Math.max(0, def.throwTime - afterThrow),
          kurumbaCount: def.kurumbaCapacity - 1,
          cooldown: def.cooldown - afterThrow
        };
      }
      return {};
    }
  });
})(window);
