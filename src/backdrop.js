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

  /* Alignment: exact 1.15x affine zoom + (-76, -34) shift paired with World3D.CAM
     so the checkered courtyard dominates the screen while preserving sunrise sky,
     palm crowns, porch eave, and 100% locked alignment across all 6 paintings. */
  const FIT = { s: 0.483, ox: -94.4, oy: -47.8, panShift: 0 }; /* pan is a 2D scroll in world3d.js now */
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
    const dw = IMG_W * FIT.s, dh = IMG_H * FIT.s, x0 = FIT.ox + shiftX;
    ctx.drawImage(rec.img, x0, FIT.oy, dw, dh);
    /* the intro pans right past the painting: continue it with a mirrored copy
       so sand, wall and sea carry on seamlessly instead of ending in a void */
    {
      ctx.save();
      ctx.translate(x0 + 2 * dw, FIT.oy);
      ctx.scale(-1, 1);
      ctx.drawImage(rec.img, 0, 0, dw, dh);
      ctx.restore();
    }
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


  /* Fire Land courtyard: faint lava cracks and smoulder patches on the lane
     seams (never under a cell centre), a slow warm pulse, and a few embers
     drifting low over the sand. The static cracks are cached on an offscreen
     canvas and rebuilt only when the camera pan changes. */
  const ground = { cvs: null, pan: null };
  function hash(n) { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }

  function buildCracks(W, H, project) {
    if (!ground.cvs) { ground.cvs = global.document.createElement("canvas"); ground.cvs.width = W; ground.cvs.height = H; }
    const g = ground.cvs.getContext("2d");
    g.clearRect(0, 0, W, H);
    const cfg = AG.CONFIG, cx = cfg.CELL_X, cz = cfg.CELL_Z;
    g.lineCap = "round"; g.lineJoin = "round";
    let seed = 1;
    for (let r = 1; r < cfg.ROWS; r++) {
      /* a few crack runs per lane seam, wandering at most 0.2 of a lane off it */
      for (let k = 0; k < 3; k++) {
        let x = (k * 2.7 + hash(seed++) * 1.6 + 0.3) * cx;
        const pts = [];
        const len = 3 + Math.floor(hash(seed++) * 3);
        for (let i = 0; i < len; i++) {
          pts.push(project(x, 0, r * cz + (hash(seed++) - 0.5) * 0.4));
          x += (0.35 + hash(seed++) * 0.4) * cx;
        }
        if (pts.some(function (p) { return !p.visible; })) continue;
        [[4, "rgba(255,90,25,0.12)"], [1.5, "rgba(255,160,60,0.42)"]].forEach(function (st) {
          g.lineWidth = st[0]; g.strokeStyle = st[1]; g.beginPath();
          pts.forEach(function (p, i) { if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); });
          g.stroke();
        });
      }
      /* smoulder patches where a seam crosses a column edge */
      for (let c = 1; c < cfg.COLS; c++) {
        if (hash(seed++) < 0.55) continue;
        const p = project(c * cx, 0, r * cz);
        if (!p.visible) continue;
        const rad = 9 * p.scale / 40 + 5;
        const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad * 1.6);
        gr.addColorStop(0, "rgba(255,120,40,0.45)"); gr.addColorStop(1, "rgba(255,80,20,0)");
        g.save(); g.translate(p.x, p.y); g.scale(1.7, 0.7); g.translate(-p.x, -p.y);
        g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, rad * 1.6, 0, 6.2832); g.fill(); g.restore();
      }
    }
  }

  function fireWeight() {
    const ease = fade.t * fade.t * (3 - 2 * fade.t);
    const fireNow = fade.cur === "fireland" ? (fade.t < 1 ? ease : 1) : 0;
    const firePrev = fade.prev === "fireland" && fade.t < 1 ? 1 - ease : 0;
    return Math.max(fireNow, firePrev);
  }

  function drawGround(ctx, state, project) {
    const w = fireWeight();
    if (w <= 0.01) return;
    const cfg = AG.CONFIG, W = cfg.PIXEL_W, H = cfg.PIXEL_H;
    const pan = Math.round(((state && state.cameraPan) || 0) * 20);
    if (!ground.cvs || ground.pan !== pan) { ground.pan = pan; buildCracks(W, H, project); }
    const t = (state && state.time) || global.performance.now() / 1000;
    const pulse = 0.65 + 0.35 * Math.sin(t * 1.6) + 0.08 * Math.sin(t * 5.3);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(1, 0.55 + 0.45 * pulse) * w;
    ctx.drawImage(ground.cvs, 0, 0, W, H);
    ctx.globalAlpha = 1;
    /* embers rising low over the sand */
    for (let i = 0; i < 14; i++) {
      const life = (t * (0.06 + (i % 4) * 0.015) + hash(i * 3.1)) % 1;
      const x = hash(i * 7.7) * (cfg.COLS + 0.5) + Math.sin(t * 0.7 + i) * 0.12 + life * 0.5;
      const z = hash(i * 5.3 + 2) * cfg.ROWS * cfg.CELL_Z;
      const p = project(x, 0.05 + life * 0.55, z);
      if (!p.visible) continue;
      ctx.fillStyle = "rgba(255," + (140 + (i % 4) * 25) + ",55," + (Math.sin(life * Math.PI) * 0.5 * w).toFixed(3) + ")";
      ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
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
    hendhunu:   { r: 255, g: 255, b: 255, a: 0,    rim: 0 },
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

  /* Per-phase light for ground shadows, read off each painting: where the light sits and how
     hard it is. dx/dz = the way a shadow falls on the ground (world x = toward the reef side,
     world z = toward the viewer); len = shadow length per unit of height; a = how dark the cast
     shadow is; contact = how dark the small blob right under the feet is; rgb = shadow colour;
     pool = rgb of the warm light an Iru orb throws on the sand; flicker = firelight wobble.
     Sunrise, sunset and the moon all sit low at the back, a little right of the yard, so their
     shadows run toward the viewer and slightly left. Noon is short. The storm is overcast, so
     only the contact blob is left. */
  const LIGHTS = {
    hendhunu:   { dx: -0.34, dz: 0.94, len: 0.50, a: 0.40, contact: 0.30, r: 92, g: 44, b: 66, pool: [255, 222, 140], flicker: 0 },
    mendhuru:   { dx: -0.30, dz: 0.95, len: 0.27, a: 0.38, contact: 0.32, r: 78, g: 52, b: 50, pool: [255, 236, 170], flicker: 0 },
    hulhangu:   { dx: -0.20, dz: 0.98, len: 0.12, a: 0.24, contact: 0.32, r: 24, g: 30, b: 40, pool: [255, 226, 150], flicker: 0 },
    maghrib:    { dx: -0.36, dz: 0.93, len: 0.56, a: 0.42, contact: 0.30, r: 64, g: 18, b: 54, pool: [255, 206, 130], flicker: 0 },
    handhuvaru: { dx: -0.46, dz: 0.89, len: 0.46, a: 0.44, contact: 0.32, r: 10, g: 14, b: 54, pool: [255, 228, 160], flicker: 0 },
    fireland:   { dx: -0.30, dz: 0.95, len: 0.50, a: 0.40, contact: 0.32, r: 30, g: 6, b: 10, pool: [255, 190, 110], flicker: 1 }
  };
  const lightOut = { dx: 0, dz: 1, len: 0.5, a: 0.3, contact: 0.28, r: 60, g: 40, b: 40, pool: [255, 222, 140], flicker: 0 };
  function light() {
    const cur = LIGHTS[fade.cur] || LIGHTS.hendhunu;
    const prev = fade.prev && fade.t < 1 ? LIGHTS[fade.prev] : null;
    const k = prev ? fade.t * fade.t * (3 - 2 * fade.t) : 1;
    const from = prev || cur;
    const mix = function (a, b) { return a + (b - a) * k; };
    lightOut.dx = mix(from.dx, cur.dx);
    lightOut.dz = mix(from.dz, cur.dz);
    lightOut.len = mix(from.len, cur.len);
    lightOut.a = mix(from.a, cur.a);
    lightOut.contact = mix(from.contact, cur.contact);
    lightOut.r = mix(from.r, cur.r);
    lightOut.g = mix(from.g, cur.g);
    lightOut.b = mix(from.b, cur.b);
    lightOut.pool = [mix(from.pool[0], cur.pool[0]), mix(from.pool[1], cur.pool[1]), mix(from.pool[2], cur.pool[2])];
    lightOut.flicker = mix(from.flicker, cur.flicker);
    return lightOut;
  }

  AG.Backdrop = { draw: draw, drawGround: drawGround, grade: grade, light: light, LIGHTS: LIGHTS, ready: firstReady, preloadRest: preloadRest, FIT: FIT, FILES: FILES, current: function () { return fade.cur; } };
})(window);
