/* Atoll Garden rig kit: shared drawing helpers for part-based ("cut-out") plants.
   Units are game logical px at the reference row (Mirihi = 42 tall). Light comes
   from the upper left. Every plant faces right, toward the spirits.
   See STYLE.md for the rules every plant must follow. */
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
  function prepareFrond(f) {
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
    const light = up.concat(mid.map((m, i) => ({
      x: m.x - (up[i].x - m.x) * 0.9,
      y: m.y - (up[i].y - m.y) * 0.9
    })).reverse());
    return function drawFrond(ctx, k, back) {
      poly(ctx, outline);
      ctx.fillStyle = tint(back ? PAL.leafShade : PAL.leaf, k); ctx.fill();
      poly(ctx, light);
      ctx.fillStyle = tint(back ? PAL.leafBack : PAL.leafLight, k); ctx.fill();
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.quadraticCurveTo(C.x, C.y, E.x, E.y);
      ctx.strokeStyle = tint(back ? PAL.leafShade : PAL.rib, k); ctx.lineWidth = 0.6; ctx.stroke();
      poly(ctx, outline);
      ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 1.0; ctx.lineJoin = "round"; ctx.stroke();
    };
  }

  function frond(ctx, f, k, back) {
    prepareFrond(f)(ctx, k, back);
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

  /* Bead eyes: black ovals with a small warm glint, no whites, no pupils.
     eyes: [{x, y, rx, ry}], open: 0..1 (blink / squint). */
  function beadEyes(ctx, eyes, open, k) {
    eyes.forEach(e => {
      ellipse(ctx, e.x, e.y, e.rx, e.ry * open); ctx.fillStyle = tint(PAL.eye, k); ctx.fill();
      if (open > 0.4) { ellipse(ctx, e.x - e.rx * 0.3, e.y - e.ry * 0.32 * open, Math.max(0.35, e.rx * 0.3), Math.max(0.35, e.rx * 0.3)); ctx.fillStyle = PAL.glint; ctx.fill(); }
    });
  }
  /* A short ink stroke, used for brows and mouths. */
  function stroke(ctx, pts, w, k) {
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = w; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke();
  }
  /* Blink: every plant blinks on its own rhythm (bobPhase offsets it). */
  function blink(t, pl, every, quiet) {
    return !quiet && ((t + (pl.bobPhase || 0) * 5.3) % (every || 3.9)) < 0.11 ? 0.12 : 1;
  }

  const HIT_TINT = 0.55;

  function register(id, def) {
    const draw = def.draw;
    // All rigs receive the reduced-motion preference and hit tint as draw arguments.
    AG.RIGS[id] = Object.assign({}, def, {
      draw(ctx, x, y, scale, pl, t, quiet = false) {
        draw.call(this, ctx, x, y, scale, pl, t, quiet, pl.hitFlash > 0 ? HIT_TINT : 0);
      }
    });
  }

  AG.RIGS = AG.RIGS || {};
  AG.RigKit = { PAL, clamp01, easeOut, tint, cubic, cubicD, poly, smoothPoly, frond, prepareFrond, blade, ellipse, nutBall, beadEyes, stroke, blink, HIT_TINT, register };
})(window);
