/* ==========================================================================
   Atoll Garden — painted time-of-day backdrops.
   One 1600x900 painting per phase (goathi + porch left, coral wall, sea and
   palms behind, empty sand in front). Drawn first, behind the lane grid,
   plants and spirits, in the same 640x360 logical space as World3D.
   Phase changes crossfade. If a painting has not loaded yet draw() returns
   false and World3D falls back to its code-drawn scenery.
   Review override: index.html?backdrop=<hendhunu|mendhuru|hulhangu|maghrib|handhuvaru|fireland>
   ========================================================================== */
(function (global) {
  "use strict";
  const AG = (global.AtollGarden = global.AtollGarden || {});

  const FILES = {
    hendhunu: "art/backdrops/web/hendhunu.jpg",
    mendhuru: "art/backdrops/web/mendhuru.jpg",
    hulhangu: "art/backdrops/web/hulhangu.jpg",
    maghrib: "art/backdrops/web/maghrib.jpg",
    handhuvaru: "art/backdrops/web/handhuvaru.jpg",
    fireland: "art/backdrops/web/fire-land.jpg"
  };
  const IMG_W = 1600;
  const IMG_H = 900;

  /* Alignment: painted sand starts at painting y~350 and the porch step foot runs
     (362,350) -> (215,890). World3D's lane grid projects its back edge to y=134.6
     and the step foot from (128,135) to (85,334). Scale 0.42 with this offset puts
     the painted wall foot on the back of lane 1 and the step diagonal beside the
     Gaadiyaa apron. The extra margin lets the title-screen camera pan shift it. */
  const FIT = { s: 0.42, ox: -16, oy: -12, panShift: 20 };
  const FADE_SECONDS = 1.6;

  let override = null;
  try { override = new URLSearchParams(global.location.search).get("backdrop"); } catch (_) { override = null; }
  if (override && !FILES[override]) override = null;

  const images = {};
  function load(key) {
    if (images[key]) return images[key];
    const rec = { img: new Image(), ok: false };
    rec.done = new Promise(function (resolve) {
      rec.img.onload = function () { rec.ok = true; resolve(true); };
      rec.img.onerror = function () { resolve(false); };
    });
    rec.img.src = FILES[key];
    images[key] = rec;
    return rec;
  }
  /* Only the opening backdrop is fetched up front; the other five start loading after Start
     (preloadRest) or the first time a phase asks for them. */
  const firstKey = override || "hendhunu";
  const firstReady = load(firstKey).done;
  function preloadRest() {
    Object.keys(FILES).forEach(function (key, i) {
      global.setTimeout(function () { load(key); }, 400 * i);
    });
  }

  const fade = { cur: null, prev: null, t: 1, last: 0 };

  function px(x) { return FIT.ox + x * FIT.s; }
  function py(y) { return FIT.oy + y * FIT.s; }

  function paint(ctx, key, alpha, shiftX) {
    const rec = images[key];
    if (!rec || !rec.ok) return false;
    ctx.globalAlpha = alpha;
    ctx.drawImage(rec.img, FIT.ox + shiftX, FIT.oy, IMG_W * FIT.s, IMG_H * FIT.s);
    ctx.globalAlpha = 1;
    return true;
  }

  function glow(ctx, x, y, r, rgb, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(" + rgb + "," + a + ")");
    g.addColorStop(1, "rgba(" + rgb + ",0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /* Fire Land: a slow ember pulse on the burning boat, the lantern and the
     horizon, plus a few drifting sparks. Kept in the sky/sea/wall band and
     faint over the sand so it never hides a lane. */
  function drawEmbers(ctx, t, shiftX, weight) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const pulse = 0.82 + 0.18 * Math.sin(t * 2.3) + 0.06 * Math.sin(t * 7.1);
    const bx = px(1110) + shiftX, by = py(190);
    glow(ctx, bx, by, 52, "255,120,40", 0.30 * pulse * weight);
    glow(ctx, bx, py(235), 70, "255,90,30", 0.16 * pulse * weight);
    glow(ctx, px(225) + shiftX, py(235), 20, "255,170,70", 0.28 * (0.9 + 0.1 * Math.sin(t * 3.7)) * weight);
    glow(ctx, 320, py(160), 220, "255,70,20", 0.07 * weight);
    /* lava cracks in the sand breathe very softly */
    const crack = 0.5 + 0.5 * Math.sin(t * 1.4);
    glow(ctx, px(500) + shiftX, py(362), 38, "255,110,30", 0.09 * crack * weight);
    glow(ctx, px(1500) + shiftX, py(362), 38, "255,110,30", 0.09 * (1 - crack) * weight);
    for (let i = 0; i < 16; i++) {
      const seed = i * 12.9898;
      const life = ((t * (0.045 + (i % 5) * 0.012)) + (Math.sin(seed) * 43758.5453 % 1 + 1) % 1) % 1;
      const baseX = (((Math.sin(seed * 1.7) * 43758.5453) % 1 + 1) % 1) * 640;
      const x = baseX + Math.sin(t * 0.8 + i) * 8 + life * 22;
      const y = 175 - life * 175 * (i % 2 ? 1 : 0.75);
      const a = Math.sin(life * Math.PI) * 0.55 * weight;
      ctx.fillStyle = "rgba(255," + (150 + (i % 4) * 25) + ",60," + a.toFixed(3) + ")";
      ctx.fillRect(x, y, 1.4, 1.4);
    }
    ctx.restore();
  }

  function draw(ctx, state) {
    const wave = state && state.currentWave;
    const want = override || (wave && FILES[wave.palette] ? wave.palette : "hendhunu");
    load(want);
    const now = global.performance.now() / 1000;
    const dt = fade.last ? Math.min(0.1, now - fade.last) : 0;
    fade.last = now;
    if (!fade.cur) { fade.cur = want; fade.t = 1; }
    if (want !== fade.cur) {
      /* only start a crossfade once the new painting is ready */
      if (images[want].ok) { fade.prev = fade.cur; fade.cur = want; fade.t = 0; }
    }
    fade.t = Math.min(1, fade.t + dt / FADE_SECONDS);
    const ease = fade.t * fade.t * (3 - 2 * fade.t);
    const shiftX = -(state.cameraPan || 0) * FIT.panShift;

    const curRec = images[fade.cur];
    if (!curRec || !curRec.ok) return false;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (fade.t < 1 && fade.prev && images[fade.prev].ok) {
      paint(ctx, fade.prev, 1, shiftX);
      paint(ctx, fade.cur, ease, shiftX);
    } else {
      paint(ctx, fade.cur, 1, shiftX);
    }
    const t = state.time || now;
    const fireNow = fade.cur === "fireland" ? (fade.t < 1 ? ease : 1) : 0;
    const firePrev = fade.prev === "fireland" && fade.t < 1 ? 1 - ease : 0;
    const w = Math.max(fireNow, firePrev);
    if (w > 0.01) drawEmbers(ctx, t, shiftX, w);
    ctx.restore();
    return true;
  }

  /* Per-phase colour grade for world entities (plants, carts, spirits): a gentle wash toward the
     scene's light so they stop carrying noon highlights into dusk and night. rgb + alpha are
     blended with source-atop so only the entity's own pixels change. rim = warm ember edge light. */
  const GRADES = {
    hendhunu:   { r: 255, g: 150, b: 90,  a: 0.07, rim: 0 },
    mendhuru:   { r: 255, g: 255, b: 255, a: 0,    rim: 0 },
    hulhangu:   { r: 58,  g: 78,  b: 98,  a: 0.15, rim: 0 },
    maghrib:    { r: 128, g: 42,  b: 70,  a: 0.19, rim: 0 },
    handhuvaru: { r: 22,  g: 32,  b: 78,  a: 0.30, rim: 0 },
    fireland:   { r: 70,  g: 24,  b: 22,  a: 0.20, rim: 1 }
  };
  function grade() {
    if (!fade.cur || !images[fade.cur] || !images[fade.cur].ok) return null;
    const cur = GRADES[fade.cur];
    const prev = fade.prev && fade.t < 1 ? GRADES[fade.prev] : null;
    let g = cur;
    if (prev) {
      const k = fade.t * fade.t * (3 - 2 * fade.t);
      const mix = function (a, b) { return a + (b - a) * k; };
      g = { r: mix(prev.r, cur.r), g: mix(prev.g, cur.g), b: mix(prev.b, cur.b), a: mix(prev.a, cur.a), rim: mix(prev.rim, cur.rim) };
    }
    return g.a < 0.01 && g.rim < 0.01 ? null : g;
  }

  AG.Backdrop = { draw: draw, grade: grade, ready: firstReady, preloadRest: preloadRest, FIT: FIT, FILES: FILES, current: function () { return fade.cur; } };
})(window);
