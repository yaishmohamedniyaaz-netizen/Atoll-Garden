/* Dhivehi Ruh leans back to pluck a coconut and whips its crown forward to lob it. */
(function (global) {
  "use strict";
  const AG = global.AtollGarden;
  const { PAL, clamp01, easeOut, tint, cubic, cubicD, poly, frond, blade, ellipse, nutBall } = AG.RigKit;
  const def = AG.PLANT_DEFS.ruh;
  const stack = [
    { x: 7.8, y: 17.4, angle: -0.20 },
    { x: 13.0, y: 10.5, angle: 0.24 },
    { x: 12.3, y: 2.8, angle: -0.20 }
  ];
  const husk = new Path2D();
  husk.moveTo(-4.2, -2.2);
  husk.bezierCurveTo(-3.4, -4.2, -1.1, -4.5, -0.2, -5.6);
  husk.bezierCurveTo(0.8, -4.5, 3.5, -4.1, 4.5, -2.0);
  husk.bezierCurveTo(6.3, 1.6, 3.5, 5.1, 0.7, 5.4);
  husk.bezierCurveTo(-2.5, 5.5, -6.0, 1.5, -4.2, -2.2);
  husk.closePath();

  function drawCoconut(ctx, x, y, scale, angle, heavy, k = 0) {
    const [base, shade, light] = heavy ? ["#ad7046", "#77482d", "#d6a574"] : ["#76aa47", "#477933", "#bed985"];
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
    ellipse(ctx, -2.0, -2.6, 1.35, 0.85, -0.6);
    ctx.fillStyle = tint(light, k);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = tint(PAL.line, k);
    ctx.lineWidth = 1.1;
    ctx.stroke(husk);
    ctx.restore();
  }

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

  function ruhPose(pl, t, quiet) {
    const ph = t * 1.5 + (pl.bobPhase || 0) * 2.3;
    const pose = {
      a1: quiet ? 0 : 0.05 * Math.sin(ph),
      a2: quiet ? 0 : -0.042 * Math.sin(ph - 0.8),
      frond: i => quiet ? 0 : 0.085 * Math.sin(ph * 1.3 + i * 1.1),
      sweep: quiet ? 0 : -0.04 * Math.cos(ph - 0.5),
      sq: quiet ? 1 : 1 + 0.022 * Math.sin(ph * 2),
      eye: 1, brow: 0, grab: 0, follow: 0
    };
    const motion = quiet ? 0.65 : 1;
    if (pl.animState === "windup") {
      const progress = 1 - clamp01((pl.windupTimer || 0) / def.windupTime);
      pose.grab = easeOut(clamp01((progress - 0.2) / 0.8));
      const w = easeOut(progress) * motion;
      pose.a1 -= 0.16 * w; pose.a2 -= 0.13 * w; pose.sq -= 0.07 * w; pose.sweep += 0.2 * w; pose.brow = 1.0 * w;
    } else if (pl.animState === "throw") {
      const u = 1 - clamp01((pl.animTimer || 0) / def.throwTime);
      const swing = Math.cos(u * Math.PI * 1.2) * (1 - u) ** 2 * motion;
      pose.follow = (1 - u) ** 2;
      pose.a1 += 0.22 * swing; pose.a2 += 0.2 * swing;
      pose.sweep -= 0.5 * swing; pose.sq += 0.05 * Math.max(0, swing);
      pose.eye = 0.65 + 0.35 * u; pose.brow = 0.8 * (1 - u);
    }
    const blink = ((t + (pl.bobPhase || 0) * 5.3) % 3.9);
    if (!quiet && blink < 0.11) pose.eye = Math.min(pose.eye, 0.12);
    return pose;
  }

  function drawKurumbaStack(ctx, H, P, pl, k) {
    const count = pl.kurumbaCount ?? def.kurumbaCapacity;
    const top = stack[stack.length - 1];
    const reach = Math.max(P.grab, P.follow);
    const tipX = H.x + top.x + 7.0 * reach;
    const tipY = H.y + top.y - 8.0 * reach;
    const stemX = H.x + 6;
    const stemY = H.y - 5;

    ctx.beginPath();
    ctx.moveTo(stemX, stemY);
    ctx.quadraticCurveTo(H.x + 15, H.y + 2, H.x + stack[0].x, H.y + stack[0].y);
    ctx.strokeStyle = tint(PAL.trunkShade, k);
    ctx.lineWidth = 1.25;
    ctx.stroke();

    if (reach > 0) {
      ctx.beginPath();
      ctx.moveTo(stemX, stemY);
      ctx.quadraticCurveTo(tipX - 5, tipY - 6, tipX + 3, tipY + 2.5);
      ctx.quadraticCurveTo(tipX + 4, tipY + 7, tipX - 1, tipY + 5.5);
      ctx.quadraticCurveTo(tipX - 7, tipY - 1, stemX, stemY);
      ctx.closePath();
      ctx.fillStyle = tint(PAL.leaf, k); ctx.fill();
      ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 1.0; ctx.stroke();
    }

    const growth = clamp01((def.regrowStart - pl.cooldown) / (def.regrowStart - def.regrowEnd));
    const heavy = pl.animState === "windup" && ((pl.shotCount || 0) + 1) % def.kaashiEvery === 0;
    stack.forEach((fruit, i) => {
      const size = i < count ? 1 : i === count ? growth : 0;
      if (size > 0 && (fruit !== top || P.grab === 0)) {
        drawCoconut(ctx, H.x + fruit.x, H.y + fruit.y, size, fruit.angle, fruit === top && heavy, k);
      }
    });
    if (P.grab > 0 && count === stack.length) return { x: tipX, y: tipY, angle: top.angle + 0.65 * P.grab, heavy };
  }

  function drawRuh(ctx, x, y, scale, pl, t, k, quiet) {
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
      ctx.save(); ctx.translate(i ? 3.2 : -3.0, -1.2); ctx.rotate(0.05 * Math.sin(t * 1.9 + i)); blade(ctx, f, k); ctx.restore();
    });

    // trunk (rotates at the base)
    ctx.save();
    ctx.rotate(P.a1);
    const sl = [], sr = [], mids = [];
    const S = 16;
    for (let i = 0; i <= S; i++) {
      const s = i / S;
      const p = cubic(T.p0, T.p1, T.p2, T.p3, s), d = cubicD(T.p0, T.p1, T.p2, T.p3, s);
      const l = Math.hypot(d.x, d.y) || 1, nx = d.y / l, ny = -d.x / l; // travel is up, so n points to screen-left
      const w = T.w0 + (T.w1 - T.w0) * s;
      mids.push({ p, nx, ny, w, tx: d.x / l, ty: d.y / l });
      sl.push({ x: p.x + nx * w, y: p.y + ny * w });
      sr.push({ x: p.x - nx * w, y: p.y - ny * w });
    }
    const trunkPts = sl.concat(sr.slice().reverse());
    poly(ctx, trunkPts); ctx.fillStyle = tint(PAL.trunk, k); ctx.fill();
    // shade on the screen-right side (light comes from the upper left)
    poly(ctx, mids.map(m => ({ x: m.p.x - m.nx * m.w * 0.12, y: m.p.y - m.ny * m.w * 0.12 })).concat(sr.slice().reverse()));
    ctx.fillStyle = tint(PAL.trunkShade, k); ctx.fill();
    // light stripe on the screen-left side
    poly(ctx, mids.map(m => ({ x: m.p.x + m.nx * m.w * 0.8, y: m.p.y + m.ny * m.w * 0.8 }))
      .concat(mids.slice().reverse().map(m => ({ x: m.p.x + m.nx * m.w * 0.42, y: m.p.y + m.ny * m.w * 0.42 }))));
    ctx.fillStyle = tint(PAL.trunkLight, k); ctx.fill();
    // leaf-scar rings
    ctx.strokeStyle = tint(PAL.ring, k); ctx.lineWidth = 0.7;
    [0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 0.82].forEach(s => {
      const m = mids[Math.round(s * S)];
      const a = { x: m.p.x - m.nx * m.w * 0.92, y: m.p.y - m.ny * m.w * 0.92 };
      const b = { x: m.p.x + m.nx * m.w * 0.92, y: m.p.y + m.ny * m.w * 0.92 };
      ctx.beginPath(); ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(m.p.x - m.tx * 1.3, m.p.y - m.ty * 1.3, b.x, b.y); ctx.stroke();
    });
    poly(ctx, trunkPts); ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 1.2; ctx.stroke();

    // head (rotates at the trunk top)
    ctx.translate(T.p3.x, T.p3.y);
    ctx.rotate(P.a2);
    const H = RUH.head;
    const crown = { x: H.x - 0.6, y: H.y - H.ry - 0.6 };

    // back fronds
    RUH.frondsBack.forEach((f, i) => {
      ctx.save(); ctx.translate(crown.x, crown.y); ctx.rotate(P.frond(i) + P.sweep * 0.8);
      frond(ctx, f, k, true); ctx.restore();
    });
    const held = drawKurumbaStack(ctx, H, P, pl, k);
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
    RUH.frondsFront.forEach((f, i) => {
      ctx.save(); ctx.translate(crown.x, crown.y); ctx.rotate(P.frond(i + 2) + P.sweep);
      frond(ctx, f, k, false); ctx.restore();
    });
    if (held) drawCoconut(ctx, held.x, held.y, 1, held.angle, held.heavy, k);

    ctx.restore(); // trunk frame
    ctx.restore();
  }

  AG.RigKit.register("ruh", {
    name: "Dhivehi Ruh",
    height: 75.6,
    box: { w: 72, h: 90, ax: 36, ay: 86 },
    draw: function (ctx, x, y, scale, pl, t, quiet) { drawRuh(ctx, x, y, scale, pl, t, pl.hitFlash > 0 ? 0.55 : 0, quiet); },
    drawCoconut,
    demo: [
      { label: "idle", pose: {}, t: 0.4 },
      { label: "wind-up", pose: { animState: "windup", windupTimer: 0 }, t: 0.4 },
      { label: "throw", pose: { animState: "throw", animTimer: def.throwTime, kurumbaCount: 2 }, t: 0.4 },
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
