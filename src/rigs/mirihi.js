/* Mirihi: beach-daisy shrub, "Sun Gatherer". Deliberately not a sunflower:
   the face sits on a low mound of thick leaves, and three small yellow daisies
   on stems sprout from the top. When it makes Iru, the daisies stretch up and
   open wide, the mound bounces, and little sparkles pop. */
(function (global) {
  "use strict";
  const AG = global.AtollGarden;
  const { PAL, clamp01, tint, smoothPoly, ellipse, beadEyes, stroke, blink } = AG.RigKit;

  const C = {
    leaf: "#4f9a3b", leafLight: "#86c653", leafShade: "#2e6a2b", vein: "#2b5f27",
    stem: "#5e9230", petal: "#f4c531", petalLight: "#ffe27a", petalShade: "#cf961c", eye: "#8a5a2b", eyeDark: "#5e3a1a",
    spark: "#fff1a8"
  };

  // the leafy mound: a dome edged with pointed leaf tips, so it reads as a bush
  function mound(ctx, dx, dy) {
    const cx = 0.3 + dx, cy = -8.6 + dy, rx = 14.4, ry = 11.6, n = 7;
    const a0 = Math.PI * 1.04, a1 = -Math.PI * 0.04;
    const at = (a, r) => ({ x: cx + Math.cos(a) * rx * r, y: cy - Math.sin(a) * ry * r });
    ctx.beginPath();
    ctx.moveTo(-13 + dx, -0.6 + dy);
    let prev = at(a0, 0.96); ctx.lineTo(prev.x, prev.y);
    for (let i = 0; i < n; i++) {
      const aN0 = a0 + (a1 - a0) * (i / n), aN1 = a0 + (a1 - a0) * ((i + 1) / n), aT = (aN0 + aN1) / 2 + (a1 - a0) / n * 0.12;
      const tip = at(aT, 1.13), c1 = at(aN0 + (aT - aN0) * 0.45, 1.1), c2 = at(aT + (aN1 - aT) * 0.6, 1.02), nx = at(aN1, 0.95);
      ctx.quadraticCurveTo(c1.x, c1.y, tip.x, tip.y);
      ctx.quadraticCurveTo(c2.x, c2.y, nx.x, nx.y);
    }
    ctx.lineTo(13.6 + dx, -0.8 + dy);
    ctx.quadraticCurveTo(0 + dx, 1.4 + dy, -13 + dx, -0.6 + dy);
    ctx.closePath();
  }
  const FLOWERS = [ // stem base on the mound, direction (deg, 90 = up), stem length, head radius
    { bx: -6.5, by: -17.5, dir: 118, len: 12.5, r: 3.6 },
    { bx: 0.5, by: -20, dir: 88, len: 15.5, r: 4.0 },
    { bx: 6.5, by: -18, dir: 62, len: 11.5, r: 3.4 }
  ];

  function daisy(ctx, r, open, k) {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + 0.2;
      ctx.save(); ctx.rotate(a);
      ctx.beginPath(); ctx.ellipse(r * 0.95 * open, 0, r * 0.62 * open, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fillStyle = tint(i % 2 ? C.petal : C.petalLight, k); ctx.fill();
      ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 0.75; ctx.stroke();
      ctx.restore();
    }
    ellipse(ctx, 0, 0, r * 0.52, r * 0.52); ctx.fillStyle = tint(C.eye, k); ctx.fill();
    ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 0.8; ctx.stroke();
    ellipse(ctx, -r * 0.15, -r * 0.15, r * 0.2, r * 0.2); ctx.fillStyle = tint(C.petalLight, k); ctx.fill();
  }

  function draw(ctx, x, y, scale, pl, t, k) {
    const ph = t * 1.6 + (pl.bobPhase || 0) * 2.3;
    const bloom = pl.animTimer > 0 ? Math.sin(clamp01(1 - pl.animTimer / 0.65) * Math.PI) : 0;
    const sq = 1 + 0.025 * Math.sin(ph * 2) + 0.07 * bloom;
    ctx.save();
    ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.rotate(0.025 * Math.sin(ph));
    ctx.scale(1 + (1 - sq) * 0.6, sq);

    // daisies behind the mound top (stems start inside it)
    FLOWERS.forEach((f, i) => {
      const sway = 0.12 * Math.sin(ph * 1.25 - 0.8 - i * 0.9);
      const a = (f.dir * Math.PI / 180) - sway - bloom * (f.dir - 90) * 0.004;
      const len = f.len * (1 + 0.22 * bloom);
      const ex = f.bx + Math.cos(a) * len, ey = f.by - Math.sin(a) * len;
      ctx.beginPath(); ctx.moveTo(f.bx, f.by); ctx.quadraticCurveTo(f.bx + Math.cos(a) * len * 0.5 - 1.2, f.by - Math.sin(a) * len * 0.5, ex, ey);
      ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 2.3; ctx.stroke();
      ctx.strokeStyle = tint(C.stem, k); ctx.lineWidth = 1.2; ctx.stroke();
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(-sway * 1.5 + i * 0.3);
      ctx.scale(1, 0.85 + 0.15 * bloom);            // daisies face up and a little toward us
      daisy(ctx, f.r * (1 + 0.18 * bloom), 0.85 + 0.25 * bloom, k);
      ctx.restore();
      if (bloom > 0.15) {                             // sparkles while it makes Iru
        ctx.strokeStyle = C.spark; ctx.lineWidth = 0.8;
        for (let s = 0; s < 3; s++) {
          const aa = s * 2.1 + i, rr = f.r * 1.9 + 2.5 * bloom;
          const sx = ex + Math.cos(aa) * rr, sy = ey + Math.sin(aa) * rr * 0.8;
          ctx.beginPath(); ctx.moveTo(sx - 1.2 * bloom, sy); ctx.lineTo(sx + 1.2 * bloom, sy); ctx.moveTo(sx, sy - 1.2 * bloom); ctx.lineTo(sx, sy + 1.2 * bloom); ctx.stroke();
        }
      }
    });

    // the mound: shade, base shifted up-left, a lit band, leaf seams, ink outline
    mound(ctx, 0, 0); ctx.fillStyle = tint(C.leafShade, k); ctx.fill();
    ctx.save(); mound(ctx, 0, 0); ctx.clip();
    mound(ctx, -1.8, -2); ctx.fillStyle = tint(C.leaf, k); ctx.fill();
    ellipse(ctx, -6.5, -15.5, 7, 2.8, -0.35); ctx.fillStyle = tint(C.leafLight, k); ctx.fill();
    ctx.strokeStyle = tint(C.vein, k); ctx.lineWidth = 0.65;
    [[-11.6, -15.2, -8.6, -9.5], [-5.6, -19.4, -4.4, -13.6], [1.6, -20.6, 1.4, -15.6], [8.2, -18.6, 6.8, -14.2], [13.2, -13.4, 10.6, -8.2]].forEach(v => {
      ctx.beginPath(); ctx.moveTo(v[0], v[1]); ctx.quadraticCurveTo((v[0] + v[2]) / 2 + 1, (v[1] + v[3]) / 2, v[2], v[3]); ctx.stroke();
    });
    ctx.restore();
    mound(ctx, 0, 0); ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 1.2; ctx.stroke();

    // face: friendly, eyes right of centre; brows lift when it makes Iru
    beadEyes(ctx, [{ x: 6.2, y: -9.6, rx: 1.35, ry: 1.85 }, { x: 1.2, y: -9.3, rx: 1.2, ry: 1.7 }], Math.min(blink(t, pl, 4.1), bloom > 0.3 ? 0.55 : 1), k);
    const lift = 0.6 + 1.2 * bloom;
    ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 1.15; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(4.8, -12.4 - lift * 0.4); ctx.quadraticCurveTo(6.3, -13.6 - lift, 7.9, -12.6 - lift * 0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.3, -12.1 - lift * 0.4); ctx.quadraticCurveTo(1.2, -13.2 - lift, 2.6, -12.4 - lift * 0.5); ctx.stroke();
    ctx.restore();
  }

  AG.RigKit.register("mirihi", {
    name: "Mirihi",
    height: 42,
    box: { w: 40, h: 48, ax: 19, ay: 45 },
    draw: function (ctx, x, y, scale, pl, t) { draw(ctx, x, y, scale, pl, t, pl.hitFlash > 0 ? 0.55 : 0); },
    demo: [
      { label: "idle", pose: {}, t: 0.6 },
      { label: "making Iru", pose: { animTimer: 0.33 }, t: 0.6 },
      { label: "idle (blink)", pose: {}, t: 3.92 },
      { label: "hit", pose: { hitFlash: 0.1 }, t: 0.6 }
    ],
    loop: function (L) { return (L >= 1.0 && L < 1.65) ? { animTimer: 0.65 - (L - 1.0) } : {}; }
  });
})(window);
