/* Dhunburi: "Ember Ward". A folded leaf packet tied with coir string, with a
   short fuse on top. It goes off about 1 s after planting: the fuse burns down,
   the eyes widen, and it swells and shakes harder until it bursts. */
(function (global) {
  "use strict";
  const AG = global.AtollGarden;
  const { PAL, clamp01, tint, smoothPoly, ellipse, beadEyes, stroke, blink } = AG.RigKit;

  const C = {
    leaf: "#4f9a3b", leafLight: "#86c653", leafShade: "#2e6a2b", vein: "#2b5f27",
    coir: "#9a6a3c", coirLight: "#c49560", coirShade: "#6b4526",
    fuse: "#7a5a3a", burnt: "#3a2c20", ember: "#ffcf5a", emberHot: "#ff7a2a"
  };

  function fusePct(pl) {
    if (typeof pl.fuseTimer === "number") return clamp01(1 - pl.fuseTimer / 0.95);
    return 0.15; // gallery / seed card
  }

  function panel(ctx, pts, base, light, k, lightPts) {
    smoothPoly(ctx, pts); ctx.fillStyle = tint(base, k); ctx.fill();
    if (lightPts) { ctx.save(); smoothPoly(ctx, pts); ctx.clip(); smoothPoly(ctx, lightPts); ctx.fillStyle = tint(light, k); ctx.fill(); ctx.restore(); }
    smoothPoly(ctx, pts); ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 1.1; ctx.stroke();
  }

  function draw(ctx, x, y, scale, pl, t, k) {
    const f = fusePct(pl), f2 = f * f;
    const shake = f2 * 1.3 * Math.sin(t * 61) + 0.4 * f * Math.sin(t * 37);
    const swell = 1 + 0.1 * f2;
    const ph = t * 2.1 + (pl.bobPhase || 0) * 2.3;
    ctx.save();
    ctx.translate(x + shake, y); ctx.scale(scale, scale);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.rotate(0.025 * Math.sin(ph) + 0.05 * f2 * Math.sin(t * 23));
    ctx.scale(swell * (1 + 0.015 * Math.sin(ph * 2)), swell * (1 - 0.015 * Math.sin(ph * 2)));

    // back leaf, then the two side folds, then the front fold
    panel(ctx, [{ x: -10, y: -2 }, { x: -12.5, y: -12 }, { x: -6, y: -22 }, { x: 0, y: -24.5 }, { x: 6, y: -22 }, { x: 12.5, y: -12 }, { x: 10, y: -2 }, { x: 0, y: 0.5 }],
      C.leafShade, C.leaf, k, null);
    panel(ctx, [{ x: -11, y: -1.5 }, { x: -13.2, y: -10 }, { x: -8.5, y: -19.5 }, { x: -1.5, y: -23.5 }, { x: -2.5, y: -12 }, { x: -3.5, y: -1 }],
      C.leaf, C.leafLight, k, [{ x: -12, y: -9 }, { x: -9, y: -18 }, { x: -4, y: -21 }, { x: -7.5, y: -11 }]);
    panel(ctx, [{ x: 11, y: -1.5 }, { x: 13.2, y: -10 }, { x: 8.5, y: -19.5 }, { x: 1.5, y: -23.5 }, { x: 2.5, y: -12 }, { x: 3.5, y: -1 }],
      C.leafShade, C.leaf, k, [{ x: 9, y: -17 }, { x: 4, y: -21 }, { x: 5, y: -14 }]);
    panel(ctx, [{ x: -8, y: -1 }, { x: -9, y: -9 }, { x: -3, y: -16.5 }, { x: 3.5, y: -17 }, { x: 9, y: -9 }, { x: 8, y: -1 }, { x: 0, y: 0.8 }],
      C.leaf, C.leafLight, k, [{ x: -8, y: -8 }, { x: -3, y: -15 }, { x: 1, y: -15.5 }, { x: -4, y: -8 }]);
    // leaf veins
    ctx.strokeStyle = tint(C.vein, k); ctx.lineWidth = 0.6;
    [[-7.5, -3, -8.5, -14], [7.5, -3, 8.5, -14]].forEach(v => { ctx.beginPath(); ctx.moveTo(v[0], v[1]); ctx.quadraticCurveTo(v[0] * 1.25, (v[1] + v[3]) / 2, v[2], v[3]); ctx.stroke(); });

    // coir string around the waist with a knot on the left
    ctx.beginPath(); ctx.moveTo(-11.6, -9.6); ctx.quadraticCurveTo(0, -6.4, 11.6, -9.6); ctx.lineTo(11.4, -7.4); ctx.quadraticCurveTo(0, -4.2, -11.4, -7.4); ctx.closePath();
    ctx.fillStyle = tint(C.coir, k); ctx.fill(); ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 0.9; ctx.stroke();
    ctx.strokeStyle = tint(C.coirShade, k); ctx.lineWidth = 0.5;
    for (let i = -9; i <= 9; i += 2.2) { ctx.beginPath(); ctx.moveTo(i, -8.5 + Math.abs(i) * 0.12); ctx.lineTo(i + 0.9, -6.9 + Math.abs(i) * 0.12); ctx.stroke(); }
    ellipse(ctx, -7.6, -6.4, 1.9, 1.5); ctx.fillStyle = tint(C.coirLight, k); ctx.fill(); ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 0.9; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8.4, -5.2); ctx.quadraticCurveTo(-10.4, -2.4, -9.2, -0.6); ctx.moveTo(-7, -5.1); ctx.quadraticCurveTo(-6.6, -2.8, -5.2, -1.4);
    ctx.strokeStyle = tint(C.coir, k); ctx.lineWidth = 1.1; ctx.stroke();

    // twisted leaf tip on top and the fuse; the burnt part darkens as it runs down
    smoothPoly(ctx, [{ x: -2.6, y: -23 }, { x: -1.2, y: -27 }, { x: 1.6, y: -27.4 }, { x: 2.8, y: -23 }]);
    ctx.fillStyle = tint(C.leaf, k); ctx.fill(); ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 1; ctx.stroke();
    const fuseLen = 8.5 * (1 - 0.85 * f);
    const tip = { x: 0.6 + Math.sin(fuseLen * 0.25) * 1.6, y: -27 - fuseLen };
    ctx.beginPath(); ctx.moveTo(0.4, -27); ctx.quadraticCurveTo(2.6, -27 - fuseLen * 0.55, tip.x, tip.y);
    ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 2.2; ctx.stroke();
    ctx.strokeStyle = tint(f > 0.5 ? C.burnt : C.fuse, k); ctx.lineWidth = 1.2; ctx.stroke();
    // the ember
    const glow = 0.8 + 0.2 * Math.sin(t * 30);
    ellipse(ctx, tip.x, tip.y, 2.4 * glow, 2.4 * glow); ctx.fillStyle = C.emberHot; ctx.fill();
    ellipse(ctx, tip.x - 0.3, tip.y - 0.3, 1.3, 1.3); ctx.fillStyle = C.ember; ctx.fill();
    ctx.strokeStyle = C.ember; ctx.lineWidth = 0.7;
    for (let i = 0; i < 4; i++) {
      const a = t * 9 + i * 1.57, r1 = 3, r2 = 4.6 + 1.2 * Math.sin(t * 17 + i);
      ctx.beginPath(); ctx.moveTo(tip.x + Math.cos(a) * r1, tip.y + Math.sin(a) * r1); ctx.lineTo(tip.x + Math.cos(a) * r2, tip.y + Math.sin(a) * r2); ctx.stroke();
    }

    // face: nervous, getting wider-eyed as the fuse runs down
    const open = Math.min(blink(t, pl, 3.4), 1) * (1 + 0.35 * f);
    beadEyes(ctx, [{ x: 4.6, y: -12.6, rx: 1.25 + 0.25 * f, ry: 1.7 + 0.2 * f }, { x: 0.2, y: -12.4, rx: 1.1 + 0.2 * f, ry: 1.55 + 0.2 * f }], Math.min(open, 1.25), k);
    const rise = 0.6 + 1.6 * f;
    stroke(ctx, [{ x: 3.4, y: -15.2 - rise }, { x: 6.4, y: -15.9 - rise * 0.6 }], 1.15, k);
    stroke(ctx, [{ x: 1.4, y: -15.1 - rise }, { x: -1.4, y: -15.7 - rise * 0.6 }], 1.15, k);
    ctx.restore();
  }

  AG.RigKit.register("dhunburi", {
    name: "Dhunburi",
    height: 33.6,
    box: { w: 38, h: 42, ax: 18, ay: 39 },
    draw: function (ctx, x, y, scale, pl, t) { draw(ctx, x, y, scale, pl, t, pl.hitFlash > 0 ? 0.55 : 0); },
    demo: [
      { label: "just planted", pose: { fuseTimer: 0.93 }, t: 0.5 },
      { label: "fuse half way", pose: { fuseTimer: 0.5 }, t: 0.5 },
      { label: "about to burst", pose: { fuseTimer: 0.08 }, t: 0.5 },
      { label: "hit", pose: { fuseTimer: 0.7, hitFlash: 0.1 }, t: 0.5 }
    ],
    loop: function (L) { return { fuseTimer: Math.max(0.01, 0.95 - (L % 1.6) / 1.6 * 0.95) }; }
  });
})(window);
