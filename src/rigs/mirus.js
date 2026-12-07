/* Githeyo Mirus: Maldivian scotch bonnet, "Twin Embers". Keeps Yaish's approved
   shape: wide uneven brim, crumpled shoulders, three folded lobes underneath,
   a bent stem, dot eyes and a scowl, no mouth. It puffs up when a burst starts
   and recoils on each of its two shots, with a spark at the brim. */
(function (global) {
  "use strict";
  const AG = global.AtollGarden;
  const { PAL, clamp01, tint, smoothPoly, ellipse, beadEyes, stroke, blink } = AG.RigKit;

  const C = {
    pepper: "#e2622b", pepperLight: "#f6a04c", pepperShade: "#a9361d", fold: "#8a2a17",
    stem: "#5e9230", stemLight: "#8cc24f", ember: "#ffcf5a", emberHot: "#ff8a2a"
  };

  // body outline, clockwise from the top-left shoulder (ground at y = 0)
  const BODY = [
    { x: -9.5, y: -23.5 }, { x: -3.2, y: -25.8 }, { x: 2.8, y: -25.2 }, { x: 9.5, y: -23.6 },
    { x: 14.2, y: -20.6 }, { x: 16.2, y: -16.6 }, { x: 14.6, y: -12.6 },
    { x: 11.6, y: -7.6 }, { x: 7.6, y: -4.6 }, { x: 4.2, y: -7.8 },
    { x: 0.6, y: -3.6 }, { x: -3.6, y: -7.2 },
    { x: -7.6, y: -4.4 }, { x: -11.8, y: -8.0 }, { x: -15.2, y: -12.4 },
    { x: -16.4, y: -17.2 }, { x: -13.8, y: -21.4 }
  ];

  function pose(pl, t) {
    const ph = t * 1.7 + (pl.bobPhase || 0) * 2.3;
    const P = { lean: 0.03 * Math.sin(ph), stem: -0.12 * Math.sin(ph - 0.9), sx: 1 + 0.02 * Math.sin(ph * 2), sy: 1 - 0.02 * Math.sin(ph * 2), brow: 0, eye: blink(t, pl, 4.3), spark: 0 };
    if (pl.burstLeft > 0 && !(pl.animTimer > 0)) { P.sx += 0.06; P.sy += 0.05; P.brow = 0.8; }
    if (pl.animTimer > 0) {
      const u = 1 - clamp01(pl.animTimer / 0.22);          // 0 -> 1 over one shot
      const kick = Math.exp(-5 * u) * Math.cos(u * 8);    // recoil, then spring back
      P.sx += 0.13 * kick; P.sy -= 0.11 * kick; P.lean -= 0.14 * kick; P.stem += 0.35 * kick;
      P.brow = 1; P.eye = Math.min(P.eye, 0.55); P.spark = u < 0.4 ? 1 - u / 0.4 : 0;
    }
    if (pl.hitFlash > 0) { P.sx += 0.05; P.sy -= 0.06; }
    return P;
  }

  function draw(ctx, x, y, scale, pl, t, k) {
    const P = pose(pl, t);
    ctx.save();
    ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.lineCap = "round"; ctx.lineJoin = "round";

    // a flat calyx leaf under the pepper, like a saucer (no feet)
    ctx.beginPath(); ctx.moveTo(-12.5, -1.2); ctx.quadraticCurveTo(-6, -4.2, 0, -3.4); ctx.quadraticCurveTo(7, -4.2, 13.5, -1.4);
    ctx.quadraticCurveTo(6, 0.9, 0, 0.6); ctx.quadraticCurveTo(-6, 0.9, -12.5, -1.2); ctx.closePath();
    ctx.fillStyle = tint("#3f7d2e", k); ctx.fill(); ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 0.9; ctx.stroke();

    ctx.rotate(P.lean);
    ctx.scale(P.sx, P.sy);

    // pepper body: shade, base shifted up-left, light patch, then the ink outline
    const shape = (dx, dy) => smoothPoly(ctx, BODY.map(p => ({ x: p.x + dx, y: p.y + dy })));
    shape(0, 0); ctx.fillStyle = tint(C.pepperShade, k); ctx.fill();
    ctx.save(); shape(0, 0); ctx.clip();
    shape(-1.6, -1.9); ctx.fillStyle = tint(C.pepper, k); ctx.fill();
    ellipse(ctx, -7, -20.6, 6.2, 2.6, -0.25); ctx.fillStyle = tint(C.pepperLight, k); ctx.fill();
    ellipse(ctx, 6.5, -22.4, 3.2, 1.3, 0.2); ctx.fillStyle = tint(C.pepperLight, k); ctx.fill();
    ctx.restore();
    // folds between the three lobes and the crumpled shoulder
    ctx.strokeStyle = tint(C.fold, k); ctx.lineWidth = 0.75;
    [[{ x: 4.2, y: -7.8 }, { x: 5.6, y: -11.5 }, { x: 4.6, y: -14.8 }],
     [{ x: -3.6, y: -7.2 }, { x: -4.4, y: -11 }, { x: -3.2, y: -14.2 }],
     [{ x: -3.2, y: -25.6 }, { x: -2.2, y: -22.8 }]].forEach(l => {
      ctx.beginPath(); ctx.moveTo(l[0].x, l[0].y);
      if (l.length === 3) ctx.quadraticCurveTo(l[1].x, l[1].y, l[2].x, l[2].y); else ctx.lineTo(l[1].x, l[1].y);
      ctx.stroke();
    });
    shape(0, 0); ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 1.2; ctx.stroke();

    // bent stem with a small calyx, swinging a little behind the body
    ctx.save(); ctx.translate(-0.6, -25.2); ctx.rotate(P.stem);
    ctx.beginPath(); ctx.moveTo(-0.9, 0.4); ctx.quadraticCurveTo(-1.6, -4.6, 1.8, -6.4); ctx.quadraticCurveTo(3.4, -7.2, 4.1, -6.0);
    ctx.lineTo(3.0, -5.0); ctx.quadraticCurveTo(0.8, -4.4, 1.2, 0.4); ctx.closePath();
    ctx.fillStyle = tint(C.stem, k); ctx.fill();
    ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 1.0; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.6, -1); ctx.quadraticCurveTo(-0.9, -4, 1.4, -5.4); ctx.strokeStyle = tint(C.stemLight, k); ctx.lineWidth = 0.6; ctx.stroke();
    ctx.restore();
    ellipse(ctx, 0, -25.2, 3.2, 1.3); ctx.fillStyle = tint(C.stem, k); ctx.fill(); ctx.strokeStyle = tint(PAL.line, k); ctx.lineWidth = 0.9; ctx.stroke();

    // face: dot eyes to the right, scowling brows
    const b = P.brow;
    beadEyes(ctx, [{ x: 9.2, y: -16.4, rx: 1.3, ry: 1.75 }, { x: 4.3, y: -16.2, rx: 1.15, ry: 1.6 }], P.eye, k);
    stroke(ctx, [{ x: 7.6, y: -19.2 + b * 0.5 }, { x: 10.9, y: -20.6 + b * 0.1 }], 1.3, k);
    stroke(ctx, [{ x: 5.8, y: -19.0 + b * 0.5 }, { x: 2.8, y: -20.2 + b * 0.1 }], 1.3, k);

    // ember spark at the brim tip on each shot
    if (P.spark > 0) {
      const s = P.spark;
      ctx.save(); ctx.translate(17, -16.6); ctx.scale(0.6 + 0.6 * s, 0.6 + 0.6 * s);
      ctx.beginPath(); ctx.moveTo(0, -3.4); ctx.quadraticCurveTo(4.2, -0.6, 5.6, 0); ctx.quadraticCurveTo(4.2, 0.6, 0, 3.4); ctx.quadraticCurveTo(1.4, 0, 0, -3.4);
      ctx.fillStyle = C.emberHot; ctx.fill();
      ellipse(ctx, 1.6, 0, 1.6, 1.2); ctx.fillStyle = C.ember; ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  AG.RigKit.register("mirus", {
    name: "Githeyo Mirus",
    height: 31.5,
    box: { w: 44, h: 40, ax: 21, ay: 37 },
    draw: function (ctx, x, y, scale, pl, t) { draw(ctx, x, y, scale, pl, t, pl.hitFlash > 0 ? 0.55 : 0); },
    demo: [
      { label: "idle", pose: {}, t: 0.6 },
      { label: "burst starts (puff up)", pose: { burstLeft: 2 }, t: 0.6 },
      { label: "shot (recoil + spark)", pose: { burstLeft: 1, animTimer: 0.19 }, t: 0.6 },
      { label: "hit", pose: { hitFlash: 0.1 }, t: 0.6 }
    ],
    loop: function (L) {
      if (L >= 1.0 && L < 1.25) return { burstLeft: 2 };
      if (L >= 1.25 && L < 1.47) return { burstLeft: 1, animTimer: 0.22 - (L - 1.25) };
      if (L >= 1.47 && L < 1.6) return { burstLeft: 1 };
      if (L >= 1.6 && L < 1.82) return { burstLeft: 0, animTimer: 0.22 - (L - 1.6) };
      return {};
    }
  });
})(window);
