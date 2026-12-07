/* Atoll Garden: part-based ("cut-out") plant rigs, PvZ-style.
   A plant is a small tree of vector parts (base, trunk, head, fronds, face)
   that move separately: idle sway with follow-through, blinks, a wind-up and
   a whip-forward throw. Units are game logical px at the reference row
   (Mirihi is 42 tall). Light comes from the upper left, plants face right. */
(function (global) {
  "use strict";
  const AG = global.AtollGarden || (global.AtollGarden = {});

  const PAL = {
    line: "#2a2117",
    trunk: "#a8937b", trunkShade: "#7e6a56", trunkLight: "#c9b598", ring: "#66543f",
    nut: "#9cbf3c", nutShade: "#6f9226", nutLight: "#d3ea7c", nutBack: "#7a9a2c",
    leaf: "#3f8c36", leafLight: "#74bd4c", leafShade: "#285f29", leafBack: "#347530", rib: "#d8c36a",
    eye: "#17110b", glint: "#fffaf0"
  };

  const clamp01 = v => Math.max(0, Math.min(1, v));
  const easeOut = v => 1 - Math.pow(1 - v, 3);
  function rgb(h) { h = h.replace("#", ""); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
  function tint(h, k) {
    if (!k) return h;
    const c = rgb(h).map(v => Math.round(v + (255 - v) * k));
    return "rgb(" + c.join(",") + ")";
  }

  /* ---- geometry helpers ---- */
  function cubic(p0, p1, p2, p3, s) {
    const u = 1 - s;
    return {
      x: u * u * u * p0.x + 3 * u * u * s * p1.x + 3 * u * s * s * p2.x + s * s * s * p3.x,
      y: u * u * u * p0.y + 3 * u * u * s * p1.y + 3 * u * s * s * p2.y + s * s * s * p3.y
    };
  }
  function cubicD(p0, p1, p2, p3, s) {
    const u = 1 - s;
    return {
      x: 3 * u * u * (p1.x - p0.x) + 6 * u * s * (p2.x - p1.x) + 3 * s * s * (p3.x - p2.x),
      y: 3 * u * u * (p1.y - p0.y) + 6 * u * s * (p2.y - p1.y) + 3 * s * s * (p3.y - p2.y)
    };
  }
  function poly(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
  }
  function smoothPoly(ctx, pts) {
    // closed Catmull-Rom style smoothing through points (quadratic midpoints)
    const n = pts.length;
    ctx.beginPath();
    const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    let m0 = mid(pts[n - 1], pts[0]);
    ctx.moveTo(m0.x, m0.y);
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n], m = mid(p, q);
      ctx.quadraticCurveTo(p.x, p.y, m.x, m.y);
    }
    ctx.closePath();
  }

  /* A palm frond: an arching midrib with a fringe of leaflets hanging below it.
     Upper side is lit, the hanging fringe is darker, ink outline around all. */
  function frond(ctx, f, k, back) {
    const th = f.dir * Math.PI / 180;
    const dx = Math.cos(th), dy = -Math.sin(th);
    const L = f.len;
    const A = { x: 0, y: 0 };
    const C = { x: dx * L * 0.5, y: dy * L * 0.5 - L * (f.arch || 0.22) };
    const E = { x: dx * L, y: dy * L + f.droop };
    const side = dx >= 0 ? 1 : -1;
    const N = Math.max(2, f.teeth * 2);
    const up = [], fr = [], mid = [];
    for (let i = 0; i <= N; i++) {
      const s = i / N, u = 1 - s;
      const x = u * u * A.x + 2 * u * s * C.x + s * s * E.x;
      const y = u * u * A.y + 2 * u * s * C.y + s * s * E.y;
      const tx = 2 * u * (C.x - A.x) + 2 * s * (E.x - C.x);
      const ty = 2 * u * (C.y - A.y) + 2 * s * (E.y - C.y);
      const tl = Math.hypot(tx, ty) || 1;
      const nx = side * ty / tl, ny = -side * tx / tl;          // "upper" side of the frond
      const w = f.width * Math.pow(Math.sin(Math.PI * (0.02 + 0.96 * s)), 0.9) * (1 - 0.22 * s);
      const tooth = f.teeth ? (i % 2 === 1 ? 1 : 0.22) : 1;
      const back = f.teeth ? (i % 2 === 1 ? -1.1 * side * (tx / tl) : 0) : 0;
      mid.push({ x, y });
      up.push({ x: x + nx * w * 0.3, y: y + ny * w * 0.3 });
      // fringe hangs below the rib and a little toward the base
      fr.push({ x: x - nx * w * tooth + back * w * 0.35, y: y - ny * w * tooth + w * tooth * 0.55 });
    }
    const outline = up.concat(fr.slice().reverse());
    poly(ctx, outline);
    ctx.fillStyle = tint(back ? PAL.leafShade : PAL.leaf, k); ctx.fill();
    // lit band along the top of the frond
    poly(ctx, up.concat(mid.map((m, i) => ({ x: m.x - (up[i].x - m.x) * 0.9, y: m.y - (up[i].y - m.y) * 0.9 })).reverse()));
    ctx.fillStyle = tint(back ? PAL.leafBack : PAL.leafLight, k); ctx.fill();
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.quadraticCurveTo(C.x, C.y, E.x, E.y);
    ctx.strokeStyle = tint(back ? PAL.leafShade : PAL.rib, k); ctx.lineWidth = 0.6; ctx.stroke();
    poly(ctx, outline);
    ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 1.0; ctx.lineJoin = "round"; ctx.stroke();
  }

  /* a simple curved leaf blade (for sprouts and the spear leaf) */
  function blade(ctx, f, k) {
    const th = f.dir * Math.PI / 180, dx = Math.cos(th), dy = -Math.sin(th), L = f.len;
    const E = { x: dx * L, y: dy * L + f.droop }, C = { x: dx * L * 0.5 - dy * f.bend, y: dy * L * 0.5 + dx * f.bend };
    const nX = -dy, nY = dx, w = f.width;
    ctx.beginPath(); ctx.moveTo(-nX * w * 0.5, -nY * w * 0.5);
    ctx.quadraticCurveTo(C.x - nX * w, C.y - nY * w, E.x, E.y);
    ctx.quadraticCurveTo(C.x + nX * w, C.y + nY * w, nX * w * 0.5, nY * w * 0.5);
    ctx.closePath();
    ctx.fillStyle = tint(PAL.leaf, k); ctx.fill();
    ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 0.95; ctx.stroke();
  }

  function ellipse(ctx, x, y, rx, ry, rot) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, Math.PI * 2);
  }
  function nutBall(ctx, x, y, r, k, colBase, colShade, colLight) {
    ctx.save();
    ellipse(ctx, x, y, r, r * 0.94); ctx.fillStyle = tint(colShade, k); ctx.fill();
    ctx.clip();
    ellipse(ctx, x - r * 0.2, y - r * 0.22, r * 0.92, r * 0.86); ctx.fillStyle = tint(colBase, k); ctx.fill();
    if (colLight) { ellipse(ctx, x - r * 0.42, y - r * 0.5, r * 0.34, r * 0.18, -0.55); ctx.fillStyle = tint(colLight, k); ctx.fill(); }
    ctx.restore();
    ellipse(ctx, x, y, r, r * 0.94); ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 1.1; ctx.stroke();
  }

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

  function ruhPose(pl, t) {
    const ph = t * 1.5 + (pl.bobPhase || 0) * 2.3;
    const pose = {
      a1: 0.05 * Math.sin(ph),
      a2: -0.042 * Math.sin(ph - 0.8),
      frond: i => 0.085 * Math.sin(ph * 1.3 + i * 1.1),
      sweep: -0.04 * Math.cos(ph - 0.5),
      sq: 1 + 0.022 * Math.sin(ph * 2),
      eye: 1, brow: 0
    };
    if (pl.animState === "windup") {
      const w = easeOut(1 - clamp01((pl.windupTimer || 0) / 0.18));
      pose.a1 -= 0.16 * w; pose.a2 -= 0.13 * w; pose.sq -= 0.07 * w; pose.sweep += 0.2 * w; pose.brow = 1.0 * w;
    } else if (pl.animState === "throw") {
      const u = 1 - clamp01((pl.animTimer || 0) / 0.24);
      const swing = -Math.cos(Math.min(1, u * 1.15) * Math.PI * 1.55) * Math.exp(-1.25 * u);
      pose.a1 += 0.22 * swing; pose.a2 += 0.2 * swing;
      pose.sweep -= 0.5 * swing; pose.sq += 0.05 * Math.max(0, swing);
      pose.eye = 0.5; pose.brow = 0.8 * (1 - u);
    }
    const blink = ((t + (pl.bobPhase || 0) * 5.3) % 3.9);
    if (blink < 0.11) pose.eye = Math.min(pose.eye, 0.12);
    return pose;
  }

  function drawRuh(ctx, x, y, scale, pl, t, k) {
    const P = ruhPose(pl, t);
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
    RUH.frondsFront.forEach((f, i) => {
      ctx.save(); ctx.translate(crown.x, crown.y); ctx.rotate(P.frond(i + 2) + P.sweep);
      frond(ctx, f, k, false); ctx.restore();
    });

    ctx.restore(); // trunk frame
    ctx.restore();
  }

  function staticFrame(drawFn, w, h, ax, ay) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    drawFn(g, ax, ay, 1, { animState: "idle", bobPhase: 0 }, 0.4, 0);
    return { canvas: c, w, h, ax, ay, flash: c, surface: null };
  }

  AG.RIGS = AG.RIGS || {};
  AG.RIGS.ruh = {
    draw: function (ctx, x, y, scale, pl, t) {
      drawRuh(ctx, x, y, scale, pl, t, pl.hitFlash > 0 ? 0.55 : 0);
    },
    frame: () => staticFrame(drawRuh, 72, 90, 36, 86)
  };

  // Swap the rigged plants' atlas frames (seed cards, placement ghost) for a rig still.
  const origBuild = AG.buildSprites;
  if (typeof origBuild === "function") {
    AG.buildSprites = function () {
      const atlas = origBuild.apply(this, arguments);
      Object.keys(AG.RIGS).forEach(id => {
        const f = AG.RIGS[id].frame();
        atlas.plants[id] = atlas.plants[id].map(() => f);
      });
      return atlas;
    };
  }
  AG.drawRigPreview = function (ctx, id, x, y, scale, pose, t) {
    const pl = Object.assign({ animState: "idle", bobPhase: 0, hitFlash: 0 }, pose || {});
    AG.RIGS[id].draw(ctx, x, y, scale, pl, t || 0);
  };
})(window);
