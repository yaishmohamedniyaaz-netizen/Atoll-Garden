/* ==========================================================================
   Atoll Garden — Real 3D Perspective Camera & HD Pixel-Art World Renderer
   Projects the Feydhoo Hirigaa Ge homestead, 5x8 swept kashiveli courtyard,
   coastal lagoon, dhoni, 3D parabolic projectiles, and depth-sorted sprites
   into a crisp 640x360 integer pixel buffer.
   ========================================================================== */

(function (global) {
  "use strict";

  const AG = (global.AtollGarden = global.AtollGarden || {});

  const CAM = {
    baseX: 3.85,
    panX: 0,
    y: 11.4,
    z: 18.8,
    lookY: 0.0,
    lookZ: 3.125,
    cx: 322,
    cy: 236,
    focal: 915,
    fy: 0,
    fz: 0,
    uy: 0,
    uz: 0,
    refScale: 47.2
  };

  /* Precompute orthonormal camera basis */
  (function initCameraBasis() {
    const vy = CAM.lookY - CAM.y;
    const vz = CAM.lookZ - CAM.z;
    const len = Math.hypot(vy, vz);
    CAM.fy = vy / len;
    CAM.fz = vz / len;
    CAM.uy = -CAM.fz;
    CAM.uz = CAM.fy;
    CAM.refScale = CAM.focal / len;
  })();

  function setCameraPan(panX) {
    CAM.panX = panX;
  }

  function project(wx, wy, wz) {
    const camX = CAM.baseX + CAM.panX;
    const dx = wx - camX;
    const dy = wy - CAM.y;
    const dz = wz - CAM.z;
    const depth = dy * CAM.fy + dz * CAM.fz;
    if (depth <= 0.25) {
      return { x: CAM.cx, y: CAM.cy, scale: 0, depth: 0.25, visible: false };
    }
    const up = dy * CAM.uy + dz * CAM.uz;
    const scale = CAM.focal / depth;
    return {
      x: CAM.cx + dx * scale,
      y: CAM.cy - up * scale,
      scale: scale,
      depth: depth,
      visible: true
    };
  }

  /* Exact closed-form 3D ray intersection with ground plane Y = 0 */
  function unprojectGround(sx, sy) {
    const rx = (sx - CAM.cx) / CAM.focal;
    const ry = -(sy - CAM.cy) / CAM.focal;
    const dirY = CAM.fy + ry * CAM.uy;
    if (dirY >= -0.005) return null;
    const t = -CAM.y / dirY;
    if (t <= 0) return null;
    const camX = CAM.baseX + CAM.panX;
    const dirX = rx;
    const dirZ = CAM.fz + ry * CAM.uz;
    return {
      x: camX + t * dirX,
      z: CAM.z + t * dirZ
    };
  }

  function cellToWorldCenter(row, col) {
    const cfg = AG.CONFIG;
    return {
      x: (col + 0.5) * cfg.CELL_X,
      z: (row + 0.5) * cfg.CELL_Z
    };
  }

  function screenToCell(sx, sy) {
    const g = unprojectGround(sx, sy);
    if (!g) return null;
    const cfg = AG.CONFIG;
    const col = Math.floor(g.x / cfg.CELL_X);
    const row = Math.floor(g.z / cfg.CELL_Z);
    if (col < 0 || col >= cfg.COLS || row < 0 || row >= cfg.ROWS) return null;
    return { row: row, col: col, wx: g.x, wz: g.z };
  }

  function screenToRow(sy, sx) {
    const g = unprojectGround(sx !== undefined ? sx : 320, sy);
    if (!g) return -1;
    const row = Math.floor(g.z / AG.CONFIG.CELL_Z);
    if (row < 0 || row >= AG.CONFIG.ROWS) return -1;
    return row;
  }

  /* ------------------------------------------------------------------------
     Crisp Pixel Helpers on 640x360 Main Context
     ------------------------------------------------------------------------ */
  function drawPoly(ctx, pts, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(Math.round(pts[0].x), Math.round(pts[0].y));
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(Math.round(pts[i].x), Math.round(pts[i].y));
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function drawQuad3D(ctx, p0, p1, p2, p3, fill, stroke) {
    drawPoly(
      ctx,
      [
        project(p0[0], p0[1], p0[2]),
        project(p1[0], p1[1], p1[2]),
        project(p2[0], p2[1], p2[2]),
        project(p3[0], p3[1], p3[2])
      ],
      fill,
      stroke
    );
  }

  function blitSprite(ctx, spriteCanvas, ax, ay, sx, sy, scaleMul, alpha, flipX) {
    if (!spriteCanvas) return;
    const dw = Math.max(1, Math.round((spriteCanvas.inkLogicalWidth || spriteCanvas.width) * scaleMul));
    const dh = Math.max(1, Math.round((spriteCanvas.inkLogicalHeight || spriteCanvas.height) * scaleMul));
    const dx = Math.round(sx - ax * scaleMul);
    const dy = Math.round(sy - ay * scaleMul);
    ctx.save();
    if (alpha !== undefined && alpha < 1) ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = Boolean(spriteCanvas.inkLogicalWidth);
    if (flipX) {
      ctx.translate(Math.round(sx), 0);
      ctx.scale(-1, 1);
      ctx.drawImage(spriteCanvas, Math.round(-ax * scaleMul), dy, dw, dh);
    } else {
      ctx.drawImage(spriteCanvas, dx, dy, dw, dh);
    }
    ctx.restore();
  }

  function drawGroundShadow(ctx, wx, wz, rxWorld, rzWorld, alpha) {
    const p = project(wx, 0, wz);
    if (!p.visible) return;
    const rx = Math.max(3, Math.round(rxWorld * p.scale));
    const ry = Math.max(2, Math.round(rzWorld * p.scale * 0.45));
    ctx.fillStyle = "rgba(18, 28, 38, " + alpha.toFixed(2) + ")";
    /* Crisp stepped pixel ellipse shadow */
    const cx = Math.round(p.x);
    const cy = Math.round(p.y);
    ctx.fillRect(cx - rx + 2, cy - ry, (rx - 2) * 2, ry * 2);
    ctx.fillRect(cx - rx, cy - ry + 1, rx * 2, Math.max(1, ry * 2 - 2));
  }

  /* Precomputed deterministic starfield & pebble scatter */
  const STARS = (function () {
    const rng = AG.Pixel.makeRng(90421);
    const out = [];
    for (let i = 0; i < 46; i++) {
      out.push({
        x: Math.floor(rng() * 640),
        y: Math.floor(rng() * 66),
        phase: rng() * Math.PI * 2,
        big: rng() > 0.78
      });
    }
    return out;
  })();

  const PEBBLES = (function () {
    const rng = AG.Pixel.makeRng(44117);
    const out = [];
    for (let r = 0; r < AG.CONFIG.ROWS; r++) {
      for (let c = 0; c < AG.CONFIG.COLS; c++) {
        for (let k = 0; k < 5; k++) {
          out.push({
            wx: (c + 0.1 + rng() * 0.8) * AG.CONFIG.CELL_X,
            wz: (r + 0.12 + rng() * 0.76) * AG.CONFIG.CELL_Z,
            light: rng() > 0.45
          });
        }
      }
    }
    return out;
  })();

  /* ------------------------------------------------------------------------
     1. Sky, Sun/Moon, Distant Atoll, Kandu Ocean, Falhu Lagoon & Dhoni
     ------------------------------------------------------------------------ */
  function drawSkyAndLagoon(ctx, pal, state, sprites) {
    const W = AG.CONFIG.PIXEL_W;
    const t = state.time;
    const horizonY = 76;
    const lagoonBotY = 122;

    /* Hand-stepped horizontal pixel sky bands (crisp retro-HD charm) */
    const bands = [
      { y: 0, h: 18, c: pal.skyTop },
      { y: 18, h: 10, c: pal.skyTop, mix: pal.skyMid },
      { y: 28, h: 18, c: pal.skyMid },
      { y: 46, h: 10, c: pal.skyMid, mix: pal.skyLow },
      { y: 56, h: 12, c: pal.skyLow },
      { y: 68, h: 8, c: pal.horizonGlow }
    ];
    for (let i = 0; i < bands.length; i++) {
      const b = bands[i];
      ctx.fillStyle = b.c;
      ctx.fillRect(0, b.y, W, b.h);
      if (b.mix) {
        ctx.fillStyle = b.mix;
        for (let py = b.y; py < b.y + b.h; py += 2) {
          const offset = (py & 2) ? 2 : 0;
          for (let px = offset; px < W; px += 4) {
            ctx.fillRect(px, py, 2, 1);
          }
        }
      }
    }

    /* Twinkling night stars during Maghrib / Handhuvaru */
    if (pal.stars > 0) {
      for (let i = 0; i < STARS.length; i++) {
        const st = STARS[i];
        const tw = 0.45 + 0.55 * Math.sin(t * 2.1 + st.phase);
        ctx.fillStyle = "rgba(244, 250, 255, " + (pal.stars * tw).toFixed(2) + ")";
        ctx.fillRect(st.x, st.y, st.big ? 2 : 1, st.big ? 2 : 1);
      }
    }

    /* Full Moon (Handhuvaru) or Rising/Setting Sun (Hendhunu / Maghrib) */
    const celestialX = Math.round(485 - CAM.panX * 14);
    if (pal.moon > 0.25) {
      ctx.fillStyle = "rgba(210, 238, 255, 0.22)";
      ctx.fillRect(celestialX - 13, 19, 26, 26);
      ctx.fillStyle = "#eef8ff";
      ctx.fillRect(celestialX - 9, 23, 18, 18);
      ctx.fillRect(celestialX - 10, 25, 20, 14);
      ctx.fillRect(celestialX - 7, 22, 14, 20);
      ctx.fillStyle = "#cbdce8";
      ctx.fillRect(celestialX - 4, 27, 4, 3);
      ctx.fillRect(celestialX + 2, 33, 5, 3);
    } else if (pal.name === "Hendhunu" || pal.name === "Maghrib") {
      const sy = pal.name === "Maghrib" ? 56 : 44;
      ctx.fillStyle = pal.name === "Maghrib" ? "rgba(255, 130, 68, 0.28)" : "rgba(255, 238, 175, 0.30)";
      ctx.fillRect(celestialX - 16, sy - 16, 32, 32);
      ctx.fillStyle = pal.name === "Maghrib" ? "#ff9e4a" : "#fff3b8";
      ctx.fillRect(celestialX - 10, sy - 10, 20, 20);
      ctx.fillRect(celestialX - 11, sy - 7, 22, 14);
      ctx.fillRect(celestialX - 7, sy - 11, 14, 22);
    }

    /* Crisp pixel cumulus clouds drifting slowly with parallax */
    for (let i = 0; i < state.clouds.length; i++) {
      const cl = state.clouds[i];
      const cx = Math.round(cl.x - CAM.panX * 18);
      const cy = Math.round(cl.y);
      const cw = Math.round(cl.w);
      const cloudTop = pal.stars > 0.5 ? "#2e4e73" : pal.name === "Maghrib" ? "#f4a57c" : pal.rain > 0.3 ? "#8aa3b0" : "#fffcf2";
      const cloudBot = pal.stars > 0.5 ? "#1c3352" : pal.name === "Maghrib" ? "#994c6e" : pal.rain > 0.3 ? "#5f798a" : "#d8e6ee";
      ctx.fillStyle = cloudBot;
      ctx.fillRect(cx - cw / 2, cy, cw, 6);
      ctx.fillStyle = cloudTop;
      ctx.fillRect(cx - cw * 0.42, cy - 4, cw * 0.84, 6);
      ctx.fillRect(cx - cw * 0.22, cy - 8, cw * 0.44, 5);
    }

    /* Deep Ocean Channel (Kandu) */
    ctx.fillStyle = pal.kandu;
    ctx.fillRect(0, horizonY, W, 11);

    /* Distant low-lying sister Addu coral islet on horizon */
    const isletX = Math.round(270 - CAM.panX * 22);
    ctx.fillStyle = pal.stars > 0.5 ? "#122938" : "#2e6b46";
    ctx.fillRect(isletX, horizonY - 4, 96, 4);
    ctx.fillRect(isletX + 10, horizonY - 6, 72, 2);
    ctx.fillRect(isletX + 26, horizonY - 7, 36, 2);
    ctx.fillStyle = pal.stars > 0.5 ? "#4a6678" : "#f0e8d5";
    ctx.fillRect(isletX + 2, horizonY - 1, 92, 1);

    /* Distant glowing reef lamps silhouette in Final Handhuvaru wave (respectful nod to maritime legend!) */
    if (pal.stars > 0.8) {
      const lampX = Math.round(525 - CAM.panX * 20);
      for (let k = 0; k < 5; k++) {
        const flick = 0.65 + 0.35 * Math.sin(t * 4.5 + k * 1.4);
        ctx.fillStyle = "rgba(255, 198, 92, " + flick.toFixed(2) + ")";
        ctx.fillRect(lampX + k * 5, horizonY - 2 - (k === 2 ? 2 : 0), 2, 2);
      }
    }

    /* White Barrier Reef Surf Break */
    ctx.fillStyle = pal.surf;
    for (let x = 0; x < W; x += 14) {
      const waveOff = Math.round(Math.sin(t * 2.2 + x * 0.08) * 1);
      ctx.fillRect(x, horizonY + 10 + waveOff, 10, 2);
    }

    /* Shallow Luminous Turquoise Lagoon (Falhu) */
    ctx.fillStyle = pal.falhuDeep;
    ctx.fillRect(0, horizonY + 12, W, 12);
    ctx.fillStyle = pal.falhuMid;
    ctx.fillRect(0, horizonY + 24, W, 13);
    ctx.fillStyle = pal.falhuShore;
    ctx.fillRect(0, horizonY + 37, W, lagoonBotY - (horizonY + 37));

    /* Subtle dark reef patches (thila) & pixel shimmer glints across lagoon */
    ctx.fillStyle = "rgba(12, 58, 72, 0.22)";
    ctx.fillRect(Math.round(160 - CAM.panX * 26), horizonY + 20, 62, 7);
    ctx.fillRect(Math.round(390 - CAM.panX * 26), horizonY + 26, 78, 8);
    ctx.fillRect(Math.round(510 - CAM.panX * 26), horizonY + 18, 52, 6);

    for (let i = 0; i < 24; i++) {
      const gx = ((i * 53 + Math.floor(t * 8)) % (W + 40)) - 20;
      const gy = horizonY + 15 + (i % 5) * 6;
      const blink = Math.sin(t * 3.2 + i * 1.9);
      if (blink > 0.2) {
        ctx.fillStyle = pal.moon > 0.5 ? "#cdeeff" : pal.surf;
        ctx.fillRect(gx, gy, 5, 1);
      }
    }

    /* Moonlight / Sunset Reflection Column across the lagoon */
    if (pal.moon > 0.25 || pal.name === "Maghrib") {
      ctx.fillStyle = pal.moon > 0.25 ? "rgba(218, 244, 255, 0.36)" : "rgba(255, 178, 92, 0.35)";
      for (let r = 0; r < 11; r++) {
        const ry = horizonY + 12 + r * 3;
        const rw = 16 + r * 2 + Math.round(Math.sin(t * 3 + r) * 3);
        ctx.fillRect(Math.round(celestialX - rw / 2), ry, rw, 2);
      }
    }

    /* Traditional Maldivian Dhoni sailing slowly along the Falhu lagoon */
    const dhoniX = Math.round(state.dhoniX - CAM.panX * 28);
    const dhoniY = horizonY + 24 + Math.round(Math.sin(t * 1.8) * 1);
    blitSprite(ctx, sprites.props.dhoni.canvas, sprites.props.dhoni.ax, sprites.props.dhoni.ay, dhoniX, dhoniY, 0.62, 0.96);

    /* Gliding pure-white Addu Dhon Dheeni terns in the sky */
    for (let i = 0; i < state.terns.length; i++) {
      const tn = state.terns[i];
      const fIdx = Math.sin(t * 6.5 + tn.phase) > 0 ? 0 : 1;
      const tsp = sprites.props.tern[fIdx];
      blitSprite(ctx, tsp.canvas, tsp.ax, tsp.ay, tn.x - CAM.panX * 20, tn.y, 0.85, 0.95);
    }

    /* White Coral Beach Verge (Veligandu) sloping into the goathi */
    ctx.fillStyle = pal.sandLight;
    ctx.fillRect(0, lagoonBotY, W, 38);
    /* Gentle lapping lagoon shoreline foam */
    ctx.fillStyle = pal.surf;
    for (let x = 0; x < W; x += 18) {
      const sw = Math.round(Math.sin(t * 1.9 + x * 0.05) * 1.5);
      ctx.fillRect(x, lagoonBotY + sw, 14, 2);
    }
  }

  /* ------------------------------------------------------------------------
     2. Background Coastal Palms, Shrubs, Holhuashi & 3D Faaru Coral Wall
     ------------------------------------------------------------------------ */
  function drawCoastalAndFaaru(ctx, pal, state, sprites) {
    const t = state.time;

    /* Coastal beach shrubs & trees behind the coral boundary wall */
    const floraSpots = [
      { sp: sprites.props.hirundhu, wx: 0.7, wz: -1.15, sc: 0.82 },
      { sp: sprites.props.magoo,    wx: 2.3, wz: -0.95, sc: 0.85 },
      { sp: sprites.props.magoo,    wx: 5.5, wz: -1.05, sc: 0.80 },
      { sp: sprites.props.hirundhu, wx: 7.4, wz: -1.2,  sc: 0.88 },
      { sp: sprites.props.magoo,    wx: 9.7, wz: -0.6,  sc: 0.95 }
    ];
    for (let i = 0; i < floraSpots.length; i++) {
      const f = floraSpots[i];
      const p = project(f.wx, 0, f.wz);
      const s = (p.scale / CAM.refScale) * f.sc;
      blitSprite(ctx, f.sp.canvas, f.sp.ax, f.sp.ay, p.x, p.y, s, 1);
    }

    /* Towering swaying coastal background Dhivehi Ruh palms! */
    const bgPalms = [
      { sp: sprites.props.bgPalmLeft,  wx: -0.2, wz: -1.35, sc: 0.94, phase: 0.2 },
      { sp: sprites.props.bgPalmRight, wx: 8.6,  wz: -1.4,  sc: 0.98, phase: 1.9 },
      { sp: sprites.props.bgPalmLeft,  wx: 10.1, wz: -0.4,  sc: 1.05, phase: 3.1 }
    ];
    for (let i = 0; i < bgPalms.length; i++) {
      const bp = bgPalms[i];
      const p = project(bp.wx, 0, bp.wz);
      const swayX = Math.sin(t * 1.4 + bp.phase) * (pal.rain > 0.3 ? 3.5 : 1.2);
      const s = (p.scale / CAM.refScale) * bp.sc;
      blitSprite(ctx, bp.sp.canvas, bp.sp.ax, bp.sp.ay, p.x + swayX, p.y, s, 1);
    }

    /* True 3D Whitewashed Hirigaa Coral-Stone Compound Wall (Faaru) along Z = -0.22 */
    const wzFront = -0.18;
    const wzBack = -0.45;
    const wallH = 0.72;
    /* Top sunlit coping */
    drawQuad3D(ctx, [-0.5, wallH, wzBack], [8.12, wallH, wzBack], [8.12, wallH, wzFront], [-0.5, wallH, wzFront], pal.wallLit, "#52585b");
    /* Front wall face */
    drawQuad3D(ctx, [-0.5, wallH, wzFront], [8.12, wallH, wzFront], [8.12, 0, wzFront], [-0.5, 0, wzFront], pal.wallShade, "#4a5054");
    /* Subtle interlocking hirigaa coral-stone block seams & moss plinth */
    drawQuad3D(ctx, [-0.5, 0.14, wzFront + 0.01], [8.12, 0.14, wzFront + 0.01], [8.12, 0, wzFront + 0.01], [-0.5, 0, wzFront + 0.01], "rgba(92, 114, 78, 0.34)");
    ctx.strokeStyle = "rgba(80, 86, 88, 0.35)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= 8; x += 1) {
      const top = project(x, wallH, wzFront);
      const bot = project(x, 0, wzFront);
      ctx.beginPath();
      ctx.moveTo(Math.round(top.x), Math.round(top.y));
      ctx.lineTo(Math.round(bot.x), Math.round(bot.y));
      ctx.stroke();
    }
    /* Stepped Coral-Stone Entry Gatepost at X = 8.15 */
    drawQuad3D(ctx, [8.0, 1.02, wzBack - 0.05], [8.42, 1.02, wzBack - 0.05], [8.42, 1.02, wzFront + 0.06], [8.0, 1.02, wzFront + 0.06], pal.wallLit, "#464d52");
    drawQuad3D(ctx, [8.0, 1.02, wzFront + 0.06], [8.42, 1.02, wzFront + 0.06], [8.42, 0, wzFront + 0.06], [8.0, 0, wzFront + 0.06], pal.wallLit, "#464d52");
    /* Red-ochre Maldivian lacquer accent band on gatepost */
    drawQuad3D(ctx, [8.02, 0.86, wzFront + 0.07], [8.40, 0.86, wzFront + 0.07], [8.40, 0.74, wzFront + 0.07], [8.02, 0.74, wzFront + 0.07], "#b53928");

    /* Courtyard cultural props nestled neatly beside the Faaru wall */
    /* 1. Octagonal Ahkan Valhu coral well + shimmering Handi Ganduvaru Dhonkamana aura */
    const vp = project(1.2, 0, -0.04);
    drawGroundShadow(ctx, 1.2, -0.04, 0.48, 0.28, pal.shadowAlpha);
    blitSprite(ctx, sprites.props.valhu.canvas, sprites.props.valhu.ax, sprites.props.valhu.ay, vp.x, vp.y, (vp.scale / CAM.refScale) * 0.92, 1);
    if (state.wellSparkle > 0) {
      const glow = 0.5 + 0.5 * Math.sin(t * 7);
      ctx.fillStyle = "rgba(170, 250, 232, " + (0.55 * glow).toFixed(2) + ")";
      ctx.fillRect(Math.round(vp.x - 10), Math.round(vp.y - 22), 20, 4);
      ctx.fillStyle = "#fff8bd";
      ctx.fillRect(Math.round(vp.x - 2), Math.round(vp.y - 26 - glow * 4), 4, 4);
    }

    /* 2. Dhaigandu / Mirusdhai spice grinding stone */
    const dp = project(2.55, 0, -0.02);
    blitSprite(ctx, sprites.props.dhaigandu.canvas, sprites.props.dhaigandu.ax, sprites.props.dhaigandu.ay, dp.x, dp.y, (dp.scale / CAM.refScale) * 0.95, 1);

    /* 3. Woven Thundu Kunaa drying mat with split white Kaashi coconuts */
    const kp = project(4.35, 0, -0.05);
    blitSprite(ctx, sprites.props.kaashiMat.canvas, sprites.props.kaashiMat.ax, sprites.props.kaashiMat.ay, kp.x, kp.y, (kp.scale / CAM.refScale) * 0.92, 1);

    /* 4. Coir-rope Joli lounger seat */
    const jp = project(6.35, 0, -0.04);
    drawGroundShadow(ctx, 6.35, -0.04, 0.34, 0.2, pal.shadowAlpha);
    blitSprite(ctx, sprites.props.joli.canvas, sprites.props.joli.ax, sprites.props.joli.ay, jp.x, jp.y, (jp.scale / CAM.refScale) * 0.92, 1);
  }

  /* ------------------------------------------------------------------------
     3. True 3D Swept Kashiveli Coral-Sand 5x8 Courtyard & Lane Markers
     ------------------------------------------------------------------------ */
  function drawCourtyard3D(ctx, pal, state) {
    const cfg = AG.CONFIG;
    const totalZ = cfg.ROWS * cfg.CELL_Z;

    /* Broad surrounding coral sand apron extending far past pan & screen-shake bounds */
    drawQuad3D(ctx, [-6.5, 0, -0.45], [16.5, 0, -0.45], [16.5, 0, totalZ + 2.4], [-6.5, 0, totalZ + 2.4], pal.sandDark);

    /* Subtle porch kashiveli strip on the left where Gaadiyaa carts wait */
    drawQuad3D(ctx, [-0.85, 0, 0], [0, 0, 0], [0, 0, totalZ], [-0.85, 0, totalZ], pal.wallShade, pal.sandLine);

    /* Individual 3D perspective checkerboard tiles for crisp PvZ lane & column clarity */
    for (let r = 0; r < cfg.ROWS; r++) {
      const z0 = r * cfg.CELL_Z;
      const z1 = (r + 1) * cfg.CELL_Z;
      for (let c = 0; c < cfg.COLS; c++) {
        const x0 = c * cfg.CELL_X;
        const x1 = (c + 1) * cfg.CELL_X;
        const isLight = (r + c) % 2 === 0;
        const fill = isLight ? pal.sandLight : pal.sandDark;
        drawQuad3D(ctx, [x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], fill);

        /* Subtle swept iloshi-broom horizontal texture lines inside each tile */
        const pL = project(x0 + 0.14, 0, z0 + cfg.CELL_Z * 0.52);
        const pR = project(x1 - 0.14, 0, z0 + cfg.CELL_Z * 0.52);
        ctx.fillStyle = pal.sandLine;
        ctx.fillRect(Math.round(pL.x), Math.round(pL.y), Math.max(2, Math.round(pR.x - pL.x)), 1);
      }
    }

    /* Scattered kashiveli pale coral pebbles */
    for (let i = 0; i < PEBBLES.length; i++) {
      const pb = PEBBLES[i];
      const p = project(pb.wx, 0, pb.wz);
      ctx.fillStyle = pb.light ? "rgba(255, 252, 240, 0.55)" : "rgba(130, 114, 92, 0.32)";
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 1);
    }

    /* Crisp lane-divider guide lines + right beach-entry coral kerb */
    ctx.strokeStyle = "rgba(110, 92, 68, 0.25)";
    ctx.lineWidth = 1;
    for (let r = 0; r <= cfg.ROWS; r++) {
      const p0 = project(0, 0, r * cfg.CELL_Z);
      const p1 = project(cfg.COLS * cfg.CELL_X, 0, r * cfg.CELL_Z);
      ctx.beginPath();
      ctx.moveTo(Math.round(p0.x), Math.round(p0.y));
      ctx.lineTo(Math.round(p1.x), Math.round(p1.y));
      ctx.stroke();
    }

    /* Active threat lane markers on right entry during prep phase */
    if (state.phase === "prep" && state.threatSummary) {
      const pulse = 0.55 + 0.45 * Math.sin(state.time * 5.2);
      for (let r = 0; r < cfg.ROWS; r++) {
        const info = state.threatSummary[r];
        if (!info || info.count <= 0) continue;
        const p = project(cfg.COLS * cfg.CELL_X + 0.36, 0.05, (r + 0.5) * cfg.CELL_Z);
        const cx = Math.round(p.x);
        const cy = Math.round(p.y);
        /* Traditional red-ochre pennant arrow pointing left into the threatened lane */
        ctx.fillStyle = "rgba(196, 62, 43, " + (0.72 + pulse * 0.28).toFixed(2) + ")";
        ctx.fillRect(cx - 5, cy - 4, 14, 8);
        ctx.fillRect(cx - 9, cy - 2, 4, 4);
        ctx.fillRect(cx - 11, cy - 1, 2, 2);
        ctx.fillStyle = "#fff5d6";
        ctx.fillRect(cx - 2, cy - 1, 8, 2);
      }
    }

    /* Iloshi Fathi lane-sweep highlight when broom tool is selected */
    if ((state.phase === "prep" || state.phase === "wave") && state.selectedTool === "broom") {
      const hoverRow = state.hoverPoint && state.hoverPoint.y >= 0
        ? screenToRow(state.hoverPoint.y, state.hoverPoint.x)
        : -1;
      const targetRow = hoverRow >= 0 ? hoverRow : (state.keyCursor.visible ? state.keyCursor.row : -1);
      if (targetRow >= 0 && targetRow < cfg.ROWS) {
        const z0 = targetRow * cfg.CELL_Z;
        const z1 = (targetRow + 1) * cfg.CELL_Z;
        drawQuad3D(
          ctx,
          [0, 0.01, z0], [cfg.COLS, 0.01, z0], [cfg.COLS, 0.01, z1], [0, 0.01, z1],
          "rgba(54, 198, 190, 0.22)",
          "#24a39e"
        );
      }
    }

    /* 3D Trapezoidal Cell Highlight (hover or keyboard cursor) */
    const activeCell = state.hoverCell || (state.keyCursor.visible ? state.keyCursor : null);
    if (activeCell && (state.phase === "prep" || state.phase === "wave") && state.selectedTool !== "broom") {
      const r = activeCell.row;
      const c = activeCell.col;
      const z0 = r * cfg.CELL_Z;
      const z1 = (r + 1) * cfg.CELL_Z;
      const x0 = c * cfg.CELL_X;
      const x1 = (c + 1) * cfg.CELL_X;
      const occupied = !!state.grid[r][c];
      let fill = "rgba(86, 196, 114, 0.24)";
      let stroke = "#38a852";
      if (state.selectedTool === "udhali") {
        fill = occupied ? "rgba(222, 92, 56, 0.28)" : "rgba(180, 160, 130, 0.14)";
        stroke = occupied ? "#d6452d" : "#8f7f6a";
      } else if (occupied) {
        fill = "rgba(216, 82, 54, 0.24)";
        stroke = "#c9402b";
      }
      drawQuad3D(ctx, [x0, 0.01, z0], [x1, 0.01, z0], [x1, 0.01, z1], [x0, 0.01, z1], fill, stroke);
    }

    /* Error cell flash */
    if (state.errorCellFlash && state.errorCellFlash.timer > 0) {
      const er = state.errorCellFlash.row;
      const ec = state.errorCellFlash.col;
      drawQuad3D(
        ctx,
        [ec, 0.02, er * cfg.CELL_Z], [ec + 1, 0.02, er * cfg.CELL_Z],
        [ec + 1, 0.02, (er + 1) * cfg.CELL_Z], [ec, 0.02, (er + 1) * cfg.CELL_Z],
        "rgba(220, 58, 42, 0.35)",
        "#e03a2a"
      );
    }
  }

  /* ------------------------------------------------------------------------
     4. True 3D Left-Side Hirigaa Ge House, Shaded Fenda, Undhoali & Thatch Roof
     ------------------------------------------------------------------------ */
  function drawHirigaaGe3D(ctx, pal, state, sprites) {
    const t = state.time;
    const zBack = -0.35;
    const zFront = 6.35;
    const xWall = -1.25;
    const xPorch = -0.78;
    const wallH = 2.35;
    const roofPeakH = 3.55;

    /* Front-facing coral-stone gable wall at Z = zFront so left edge is solidly enclosed */
    drawQuad3D(ctx, [-3.6, wallH, zFront], [xWall, wallH, zFront], [xWall, 0, zFront], [-3.6, 0, zFront], pal.wallShade, "#3e464b");

    /* Elevated coral-stone porch plinth */
    drawQuad3D(ctx, [xWall, 0.22, zBack], [xPorch, 0.22, zBack], [xPorch, 0.22, zFront], [xWall, 0.22, zFront], pal.wallLit, "#52585b");
    drawQuad3D(ctx, [xPorch, 0.22, zBack], [xPorch, 0.22, zFront], [xPorch, 0, zFront], [xPorch, 0, zBack], pal.wallDeep, "#43494d");

    /* Shaded Fenda inner wall facing right into the courtyard (X = xWall) */
    drawQuad3D(ctx, [xWall, wallH, zBack], [xWall, wallH, zFront], [xWall, 0.22, zFront], [xWall, 0.22, zBack], pal.wallShade, "#3e464b");
    /* Cool shaded veranda alcove cast onto the wall */
    drawQuad3D(ctx, [xWall + 0.01, wallH, zBack], [xWall + 0.01, wallH, zFront], [xWall + 0.01, 0.22, zFront], [xWall + 0.01, 0.22, zBack], "rgba(24, 40, 56, 0.22)");

    /* Carved hardwood Dhoru doorway with Red-Ochre & Gold Liyelaa Jehun trim! */
    const dZ0 = 2.15, dZ1 = 3.95, dH = 1.78;
    drawQuad3D(ctx, [xWall + 0.02, dH + 0.14, dZ0 - 0.12], [xWall + 0.02, dH + 0.14, dZ1 + 0.12], [xWall + 0.02, 0.22, dZ1 + 0.12], [xWall + 0.02, 0.22, dZ0 - 0.12], "#a63026", "#3d120e");
    drawQuad3D(ctx, [xWall + 0.03, dH, dZ0], [xWall + 0.03, dH, dZ1], [xWall + 0.03, 0.22, dZ1], [xWall + 0.03, 0.22, dZ0], "#4f2e1c", "#29160d");
    /* Gold lacquer lintel bar */
    drawQuad3D(ctx, [xWall + 0.03, dH + 0.09, dZ0 - 0.06], [xWall + 0.03, dH + 0.09, dZ1 + 0.06], [xWall + 0.03, dH + 0.02, dZ1 + 0.06], [xWall + 0.03, dH + 0.02, dZ0 - 0.06], "#e8b43c");

    /* Warm golden Fanooz (oil lantern) doorway glow during monsoon, Maghrib & Handhuvaru! */
    if (pal.lantern > 0.05) {
      const flick = 0.88 + 0.12 * Math.sin(t * 9.5);
      const a = (pal.lantern * 0.42 * flick).toFixed(2);
      drawQuad3D(ctx, [xWall + 0.04, dH - 0.05, dZ0 + 0.08], [xWall + 0.04, dH - 0.05, dZ1 - 0.08], [xWall + 0.04, 0.24, dZ1 - 0.08], [xWall + 0.04, 0.24, dZ0 + 0.08], "rgba(255, 178, 66, " + a + ")");
      /* Spill onto courtyard porch sand */
      drawQuad3D(ctx, [xPorch, 0.02, dZ0 - 0.3], [0.45, 0.02, dZ0 - 0.5], [0.45, 0.02, dZ1 + 0.5], [xPorch, 0.02, dZ1 + 0.3], "rgba(255, 176, 72, " + (pal.lantern * 0.22 * flick).toFixed(2) + ")");
    }

    /* Gently swaying hanging Undhoali wooden swing inside the Fenda veranda! */
    const swingOff = Math.sin(t * 1.55) * 0.07;
    const uZ0 = 0.45, uZ1 = 1.65;
    const pRopeA0 = project(xPorch - 0.24, wallH - 0.15, uZ0);
    const pRopeA1 = project(xPorch - 0.24 + swingOff, 0.62, uZ0);
    const pRopeB0 = project(xPorch - 0.24, wallH - 0.15, uZ1);
    const pRopeB1 = project(xPorch - 0.24 + swingOff, 0.62, uZ1);
    ctx.strokeStyle = "#b88d56";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(Math.round(pRopeA0.x), Math.round(pRopeA0.y));
    ctx.lineTo(Math.round(pRopeA1.x), Math.round(pRopeA1.y));
    ctx.moveTo(Math.round(pRopeB0.x), Math.round(pRopeB0.y));
    ctx.lineTo(Math.round(pRopeB1.x), Math.round(pRopeB1.y));
    ctx.stroke();
    /* Undhoali wooden bench draped with red-and-cream woven kunaa mat */
    drawQuad3D(ctx, [xWall + 0.12 + swingOff, 0.62, uZ0], [xPorch - 0.12 + swingOff, 0.62, uZ0], [xPorch - 0.12 + swingOff, 0.62, uZ1], [xWall + 0.12 + swingOff, 0.62, uZ1], "#b53928", "#3b1c0e");
    drawQuad3D(ctx, [xPorch - 0.12 + swingOff, 0.62, uZ0], [xPorch - 0.12 + swingOff, 0.62, uZ1], [xPorch - 0.12 + swingOff, 0.48, uZ1], [xPorch - 0.12 + swingOff, 0.48, uZ0], "#7e4f2e", "#2e1a0e");

    /* Terracotta Kooli & brass Bandhiyaa pots on the porch */
    const potP = project(xPorch - 0.16, 0.22, 4.75);
    blitSprite(ctx, sprites.props.pots.canvas, sprites.props.pots.ax, sprites.props.pots.ay, potP.x, potP.y, (potP.scale / CAM.refScale) * 0.85, 1);

    /* Squared timber Fenda veranda posts */
    const postZs = [0.05, 2.0, 4.1, 6.0];
    for (let i = 0; i < postZs.length; i++) {
      const pz = postZs[i];
      drawQuad3D(ctx, [xPorch - 0.08, wallH, pz - 0.05], [xPorch, wallH, pz - 0.05], [xPorch, 0.22, pz - 0.05], [xPorch - 0.08, 0.22, pz - 0.05], "#5c3922", "#2b170c");
      drawQuad3D(ctx, [xPorch, wallH, pz - 0.05], [xPorch, wallH, pz + 0.06], [xPorch, 0.22, pz + 0.06], [xPorch, 0.22, pz - 0.05], "#7e4f2e", "#2b170c");
    }

    /* Warm glowing hanging Fanooz lantern bulb by doorway */
    if (pal.lantern > 0.05) {
      const lp = project(xPorch + 0.02, 1.85, 2.05);
      ctx.fillStyle = "rgba(255, 198, 86, " + (pal.lantern * 0.45).toFixed(2) + ")";
      ctx.fillRect(Math.round(lp.x - 6), Math.round(lp.y - 6), 12, 12);
      ctx.fillStyle = "#ffe57a";
      ctx.fillRect(Math.round(lp.x - 2), Math.round(lp.y - 2), 4, 5);
    }

    /* True 3D Pitched Woven Fann (Cadjan) Thatch Roof overhanging the Fenda! */
    const xRidge = -2.45;
    const xEave = -0.58;
    const eaveH = 2.26;
    drawQuad3D(
      ctx,
      [xRidge, roofPeakH, zBack - 0.2],
      [xEave, eaveH, zBack - 0.15],
      [xEave, eaveH, zFront + 0.15],
      [xRidge, roofPeakH, zFront + 0.2],
      pal.stars > 0.5 ? "#574a3c" : "#a3804e",
      "#3d2a16"
    );
    /* Horizontal woven fann thatch course lines along the roof slope */
    ctx.strokeStyle = pal.stars > 0.5 ? "rgba(32, 26, 20, 0.55)" : "rgba(74, 52, 28, 0.55)";
    ctx.lineWidth = 1;
    for (let k = 1; k <= 6; k++) {
      const f = k / 7;
      const rx = xRidge + (xEave - xRidge) * f;
      const ry = roofPeakH + (eaveH - roofPeakH) * f;
      const a = project(rx, ry, zBack - 0.15);
      const b = project(rx, ry, zFront + 0.15);
      ctx.beginPath();
      ctx.moveTo(Math.round(a.x), Math.round(a.y));
      ctx.lineTo(Math.round(b.x), Math.round(b.y));
      ctx.stroke();
    }
    /* Dark timber eave fascia border */
    drawQuad3D(
      ctx,
      [xEave, eaveH, zBack - 0.15],
      [xEave, eaveH, zFront + 0.15],
      [xEave, eaveH - 0.14, zFront + 0.15],
      [xEave, eaveH - 0.14, zBack - 0.15],
      "#472c18",
      "#26160b"
    );
  }

  /* ------------------------------------------------------------------------
     5. Depth-Sorted 3D Entities (Gaadiyaa, Plants, Spirits, Projectiles, Ghost)
     ------------------------------------------------------------------------ */
  function renderEntities3D(ctx, pal, state, sprites) {
    const drawList = [];
    const t = state.time;

    /* 5.0 Authentic wooden thatched Holhuashi sitting bench depth-sorted on right beach verge */
    drawList.push({
      wz: 0.25,
      prio: 0,
      draw: function () {
        const hp = project(9.05, 0, 0.25);
        drawGroundShadow(ctx, 9.05, 0.25, 0.82, 0.45, pal.shadowAlpha);
        blitSprite(ctx, sprites.props.holhuashi.canvas, sprites.props.holhuashi.ax, sprites.props.holhuashi.ay, hp.x, hp.y, (hp.scale / CAM.refScale) * 0.95, 1);
      }
    });

    /* 5A. Left-Edge Gaadiyaa Coconut Handcarts */
    for (let i = 0; i < state.gaadiyaas.length; i++) {
      const g = state.gaadiyaas[i];
      if (!g.active) continue;
      drawList.push({
        wz: g.wz,
        prio: 1,
        draw: function () {
          const p = project(g.wx, 0, g.wz);
          const sc = (p.scale / CAM.refScale) * 0.94;
          drawGroundShadow(ctx, g.wx, g.wz, 0.42, 0.25, pal.shadowAlpha);
          const frame = g.rolling ? (Math.floor(t * 14) & 1) : 0;
          const sp = sprites.gaadiyaa[frame];
          const bounce = g.rolling ? Math.sin(t * 24) * 1.5 : 0;
          blitSprite(ctx, sp.canvas, sp.ax, sp.ay, p.x, p.y + bounce, sc, 1);
        }
      });
    }

    /* 5B. Ghost Preview of Selected Plant on Hovered/Focused 3D Tile */
    const activeCell = state.hoverCell || (state.keyCursor.visible ? state.keyCursor : null);
    if (
      activeCell &&
      (state.phase === "prep" || state.phase === "wave") &&
      AG.PLANT_DEFS[state.selectedTool] &&
      !state.grid[activeCell.row][activeCell.col]
    ) {
      const pos = cellToWorldCenter(activeCell.row, activeCell.col);
      const frames = sprites.plants[state.selectedTool];
      if (frames && frames[0]) {
        drawList.push({
          wz: pos.z + 0.01,
          prio: 2,
          draw: function () {
            const p = project(pos.x, 0, pos.z);
            const sc = (p.scale / CAM.refScale) * 0.96;
            blitSprite(ctx, frames[0].canvas, frames[0].ax, frames[0].ay, p.x, p.y, sc, 0.48);
          }
        });
      }
    }

    /* 5C. Plant Characters */
    for (let i = 0; i < state.plants.length; i++) {
      const pl = state.plants[i];
      drawList.push({
        wz: pl.wz,
        prio: 3,
        draw: function () {
          const p = project(pl.wx, 0, pl.wz);
          const sc = (p.scale / CAM.refScale) * 0.96;
          drawGroundShadow(ctx, pl.wx, pl.wz, 0.36, 0.22, pal.shadowAlpha);

          const frames = sprites.plants[pl.type];
          let fIdx = (Math.floor(t * 2.2 + pl.bobPhase) & 1);
          if (pl.type === "mirihi") {
            if (pl.animTimer > 0) fIdx = 2;
          } else if (pl.type === "ruh") {
            if (pl.animState === "windup") fIdx = 2;
            else if (pl.animState === "throw") fIdx = 3;
          } else if (pl.type === "kashikeyo") {
            if (pl.animTimer > 0) fIdx = 3;
            else if (pl.hp <= pl.maxHp * 0.35) fIdx = 2;
            else if (pl.hp <= pl.maxHp * 0.68) fIdx = 1;
            else fIdx = 0;
          } else if (pl.type === "bilamagu" || pl.type === "mirus" || pl.type === "banbukeyo") {
            if (pl.animTimer > 0) fIdx = 2;
          } else if (pl.type === "dhunburi") {
            const pct = 1 - pl.fuseTimer / AG.PLANT_DEFS.dhunburi.fuseTime;
            fIdx = pct > 0.68 ? 2 : pct > 0.34 ? 1 : 0;
          }

          const sp = frames[fIdx] || frames[0];
          const img = pl.hitFlash > 0 ? sp.flash : sp.canvas;
          const popScale = pl.spawnPop > 0 ? 1 + Math.sin(pl.spawnPop * Math.PI) * 0.16 : 1;
          const jitterX = pl.type === "dhunburi" ? Math.sin(t * 42) * 1.5 : 0;
          blitSprite(ctx, img, sp.ax, sp.ay, p.x + jitterX, p.y, sc * popScale, 1);

          /* Safaru Kaiydha Unripening Chill Ring on Mirihi or Santhi Hush Badge */
          if (pl.chilledTimer > 0) {
            ctx.fillStyle = "rgba(116, 224, 198, 0.55)";
            ctx.fillRect(Math.round(p.x - 10), Math.round(p.y - 3), 20, 2);
          }
          if (pl.hushTimer > 0) {
            ctx.fillStyle = "#e8d6ff";
            ctx.fillRect(Math.round(p.x - 6), Math.round(p.y - 38 * sc), 12, 3);
            ctx.fillStyle = "#4b2478";
            ctx.fillRect(Math.round(p.x - 5), Math.round(p.y - 37 * sc), 10, 1);
          }

          /* Clean pixel HP bar only when damaged */
          if (pl.hp < pl.maxHp && pl.type !== "dhunburi") {
            const bw = Math.round(24 * sc);
            const bx = Math.round(p.x - bw / 2);
            const by = Math.round(p.y + 3);
            const pct = Math.max(0, pl.hp / pl.maxHp);
            ctx.fillStyle = "#18241d";
            ctx.fillRect(bx - 1, by - 1, bw + 2, 4);
            ctx.fillStyle = pct > 0.5 ? "#5ad45c" : pct > 0.25 ? "#f0b429" : "#e03e2d";
            ctx.fillRect(bx, by, Math.round(bw * pct), 2);
          }
        }
      });
    }

    /* 5D. Maldivian Folklore Spirits */
    for (let i = 0; i < state.spirits.length; i++) {
      const e = state.spirits[i];
      drawList.push({
        wz: e.wz,
        prio: 4,
        draw: function () {
          const def = AG.SPIRIT_DEFS[e.type];
          const wy = e.vaultTimer > 0 ? Math.sin((e.vaultTimer / 0.52) * Math.PI) * 1.15 : 0;
          const pGround = project(e.wx, 0, e.wz);
          const pBody = project(e.wx, wy, e.wz);
          const sc = (pGround.scale / CAM.refScale) * def.scale * 0.94;
          drawGroundShadow(ctx, e.wx, e.wz, def.width * 0.72, 0.25, pal.shadowAlpha);

          /* Foolhu Dhigu Handi live glowing spectral reaching tether across 3D tiles! */
          if (e.type === "foolhu_dhigu_handi" && e.tetherTimer > 0 && e.tetherTargetX !== null) {
            const pStart = project(e.wx - 0.15, 0.48, e.wz);
            const pEnd = project(e.tetherTargetX, 0.42, e.wz);
            const frac = Math.sin(Math.min(1, e.tetherTimer / 0.55) * Math.PI);
            const curX = pStart.x + (pEnd.x - pStart.x) * frac;
            const curY = pStart.y + (pEnd.y - pStart.y) * frac;
            ctx.strokeStyle = "#7f4fd1";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(Math.round(pStart.x), Math.round(pStart.y));
            ctx.lineTo(Math.round(curX), Math.round(curY));
            ctx.stroke();
            ctx.strokeStyle = "#f0dcff";
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(Math.round(curX - 2), Math.round(curY - 2), 4, 4);
          }

          const frames = sprites.spirits[e.type];
          const walkIdx = Math.floor(t * (e.slowTimer > 0 ? 2.4 : 4.6) + e.animSeed) & 1;
          let fIdx = walkIdx;
          if (e.type === "santhi_mariyambu") {
            const base = e.armor > 0 ? 0 : 3;
            fIdx = base + (e.attackAnim > 0 ? 2 : walkIdx);
          } else if (e.type === "kashi_handi") {
            if (e.vaultTimer > 0) fIdx = 2;
            else if (e.attackAnim > 0) fIdx = 3;
          } else if (e.type === "vigani") {
            if (e.dashTimer > 0) fIdx = 2;
            else if (e.attackAnim > 0) fIdx = 3;
          } else if (e.type === "foolhu_dhigu_handi") {
            if (e.panicTimer > 0) fIdx = 3;
            else if (e.tetherTimer > 0 || e.attackAnim > 0) fIdx = 2;
          } else if (e.type === "safaru_kaiydha") {
            if (e.summonAnim > 0) fIdx = 2;
            else if (e.attackAnim > 0) fIdx = 3;
          } else if (e.type === "bodu_fureytha") {
            const base = e.armor > 0 ? 0 : 3;
            fIdx = base + (e.attackAnim > 0 ? 2 : walkIdx);
          } else if (e.attackAnim > 0) {
            fIdx = 2;
          }

          const sp = frames[fIdx] || frames[0];
          let img = sp.canvas;
          if (e.hitFlash > 0) img = sp.flash;
          else if (e.burnTimer > 0 && (Math.floor(t * 10) & 1)) img = sp.burn;
          else if (e.slowTimer > 0) img = sp.chill;

          const wobbleY = e.stunTimer > 0 ? Math.sin(t * 28) * 1.2 : 0;
          blitSprite(ctx, img, sp.ax, sp.ay, pBody.x, pBody.y + wobbleY, sc, 1);

          /* Dizzy stars over stunned Vigani / swept spirits */
          if (e.stunTimer > 0) {
            const sy = Math.round(pBody.y - sp.h * sc * 0.95);
            const sx = Math.round(pBody.x + Math.sin(t * 10) * 8);
            ctx.fillStyle = "#ffe45e";
            ctx.fillRect(sx - 2, sy, 3, 3);
            ctx.fillRect(Math.round(pBody.x - Math.sin(t * 10) * 8), sy + 2, 2, 2);
          }

          /* Armor + Health mini pixel bar above spirit when damaged */
          if (e.hp < e.maxHp || (e.maxArmor > 0 && e.armor < e.maxArmor)) {
            const bw = Math.round(24 * sc);
            const bx = Math.round(pBody.x - bw / 2);
            const by = Math.round(pBody.y - sp.h * sc - 4);
            ctx.fillStyle = "#111622";
            ctx.fillRect(bx - 1, by - 1, bw + 2, e.maxArmor > 0 ? 6 : 4);
            ctx.fillStyle = "#de4335";
            ctx.fillRect(bx, by, Math.round(bw * Math.max(0, e.hp / e.maxHp)), 2);
            if (e.maxArmor > 0 && e.armor > 0) {
              ctx.fillStyle = "#dde8ed";
              ctx.fillRect(bx, by + 2, Math.round(bw * (e.armor / e.maxArmor)), 2);
            }
          }
        }
      });
    }

    /* 5E. True 3D Projectiles (Grounded shadow at Y=0, flying sprite at Y=wy!) */
    for (let i = 0; i < state.projectiles.length; i++) {
      const pr = state.projectiles[i];
      drawList.push({
        wz: pr.wz,
        prio: 5,
        draw: function () {
          const pAir = project(pr.wx, pr.wy, pr.wz);
          const sc = (pAir.scale / CAM.refScale) * 0.95;
          drawGroundShadow(ctx, pr.wx, pr.wz, 0.16, 0.12, Math.max(0.1, pal.shadowAlpha - pr.wy * 0.06));
          const sp = sprites.proj[pr.kind] || sprites.proj.kurumba;
          blitSprite(ctx, sp.canvas, sp.ax, sp.ay, pAir.x, pAir.y, sc, 1);
          if (pr.kind === "mirus") {
            ctx.fillStyle = "#ffae3b";
            ctx.fillRect(Math.round(pAir.x - 8), Math.round(pAir.y - 1), 3, 2);
            ctx.fillStyle = "#ff512b";
            ctx.fillRect(Math.round(pAir.x - 11), Math.round(pAir.y), 2, 2);
          }
        }
      });
    }

    /* 5F. Iloshi Fathi Roaring Swept-Sand & Sea-Breeze Waves */
    for (let i = 0; i < state.broomWaves.length; i++) {
      const bw = state.broomWaves[i];
      drawList.push({
        wz: bw.wz,
        prio: 6,
        draw: function () {
          const p = project(bw.wx, 0.42, bw.wz);
          const sc = p.scale / CAM.refScale;
          const h = Math.round(30 * sc);
          const w = Math.round(18 * sc);
          ctx.fillStyle = "rgba(116, 234, 224, 0.55)";
          ctx.fillRect(Math.round(p.x - w / 2), Math.round(p.y - h / 2), w, h);
          ctx.fillStyle = "#fff8df";
          ctx.fillRect(Math.round(p.x + w * 0.15), Math.round(p.y - h * 0.42), 4, Math.round(h * 0.84));
          ctx.fillStyle = "#7beee4";
          ctx.fillRect(Math.round(p.x - w), Math.round(p.y - 6), Math.round(w * 0.7), 2);
          ctx.fillRect(Math.round(p.x - w * 1.2), Math.round(p.y + 4), Math.round(w * 0.8), 2);
        }
      });
    }

    /* Painter's algorithm strict depth-sort back-to-front */
    drawList.sort(function (a, b) {
      if (a.wz !== b.wz) return a.wz - b.wz;
      return a.prio - b.prio;
    });

    for (let i = 0; i < drawList.length; i++) {
      drawList[i].draw();
    }
  }

  /* ------------------------------------------------------------------------
     6. Foreground Pickups (Iru Sun Orbs), Particles, Weather & Banners
     ------------------------------------------------------------------------ */
  function drawIruOrbs(ctx, state, sprites) {
    const t = state.time;
    for (let i = 0; i < state.irus.length; i++) {
      const orb = state.irus[i];
      const p = orb.collecting
        ? { x: orb.sx, y: orb.sy, scale: CAM.refScale }
        : project(orb.wx, orb.wy, orb.wz);
      const pulse = 1 + Math.sin(t * 6 + orb.phase) * 0.08;
      const sc = orb.collecting ? 0.85 : (p.scale / CAM.refScale) * 0.92 * pulse;
      if (!orb.collecting) {
        drawGroundShadow(ctx, orb.wx, orb.wz, 0.2, 0.13, 0.22);
      }
      const sp = sprites.iru[Math.floor(t * 4 + orb.phase) & 1];
      const fade = orb.life < 2 ? Math.max(0.35, 0.5 + 0.5 * Math.sin(t * 16)) : 1;
      blitSprite(ctx, sp.canvas, sp.ax, sp.ay, p.x, p.y, sc, fade);
      /* Store latest screen coords for crisp hit-testing */
      orb.lastSx = p.x;
      orb.lastSy = p.y;
    }
  }

  function drawParticlesAndWeather(ctx, pal, state) {
    /* Crisp square pixel particles (3D projected!) */
    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      const p = project(pt.wx, pt.wy, pt.wz);
      if (!p.visible) continue;
      const sz = Math.max(1, Math.round(pt.size * (p.scale / CAM.refScale)));
      ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(p.x - sz / 2), Math.round(p.y - sz / 2), sz, sz);
    }
    ctx.globalAlpha = 1;

    /* Subtle atmospheric mood veil */
    if (pal.tint) {
      ctx.fillStyle = pal.tint;
      ctx.fillRect(0, 0, AG.CONFIG.PIXEL_W, AG.CONFIG.PIXEL_H);
    }

    /* Crisp monsoon rain streaks in Hulhangu / Maghrib */
    if (pal.rain > 0.02) {
      const count = Math.round(state.rainStreaks.length * pal.rain);
      ctx.fillStyle = "rgba(218, 240, 250, 0.52)";
      for (let i = 0; i < count; i++) {
        const rs = state.rainStreaks[i];
        const rx = Math.round(rs.x);
        const ry = Math.round(rs.y);
        ctx.fillRect(rx, ry, 1, 4);
        ctx.fillRect(rx - 1, ry + 4, 1, 4);
      }
    }

    /* Warm golden fireflies in Handhuvaru moonlit night */
    if (pal.stars > 0.7) {
      for (let i = 0; i < 14; i++) {
        const fx = Math.round((i * 53 + Math.sin(state.time * 0.9 + i * 2.1) * 28 + 40) % 620);
        const fy = Math.round(135 + (i % 5) * 38 + Math.cos(state.time * 1.4 + i) * 10);
        const g = 0.35 + 0.65 * Math.sin(state.time * 3.5 + i * 1.7);
        ctx.fillStyle = "rgba(255, 232, 118, " + g.toFixed(2) + ")";
        ctx.fillRect(fx, fy, 2, 2);
      }
    }

    /* Floating pixel combat callouts */
    ctx.save();
    ctx.font = "bold 9px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < state.floatTexts.length; i++) {
      const ft = state.floatTexts[i];
      const p = ft.screenSpace ? { x: ft.wx, y: ft.wy } : project(ft.wx, ft.wy, ft.wz);
      const a = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      ctx.globalAlpha = a;
      const ix = Math.round(p.x);
      const iy = Math.round(p.y);
      ctx.fillStyle = "#121820";
      ctx.fillText(ft.text, ix + 1, iy + 1);
      ctx.fillText(ft.text, ix - 1, iy);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ix, iy);
    }
    ctx.restore();

    /* Classic PvZ Dramatic Wave Announcement Banner */
    if (state.banner && state.banner.timer > 0) {
      const alpha = Math.min(1, state.banner.timer * 1.8);
      ctx.save();
      ctx.globalAlpha = alpha;
      const by = 164;
      ctx.fillStyle = "rgba(18, 22, 34, 0.82)";
      ctx.fillRect(110, by - 16, 420, 32);
      ctx.strokeStyle = state.banner.urgent ? "#ef5b3a" : "#e8b43c";
      ctx.lineWidth = 2;
      ctx.strokeRect(111, by - 15, 418, 30);
      ctx.fillStyle = state.banner.urgent ? "#ff885e" : "#ffe88a";
      ctx.font = "bold 12px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(state.banner.text, 320, by);
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------------
     7. Master Frame Render Entrypoint
     ------------------------------------------------------------------------ */
  function renderWorld(ctx, state, sprites) {
    const wave = state.currentWave;
    const pal = AG.TIME_PALETTES[wave ? wave.palette : "hendhunu"] || AG.TIME_PALETTES.hendhunu;

    ctx.imageSmoothingEnabled = false;

    /* Full-buffer backdrop fill BEFORE shake translation so zero borders ever smear */
    ctx.fillStyle = pal.skyTop;
    ctx.fillRect(0, 0, AG.CONFIG.PIXEL_W, 124);
    ctx.fillStyle = pal.sandDark;
    ctx.fillRect(0, 124, AG.CONFIG.PIXEL_W, AG.CONFIG.PIXEL_H - 124);

    /* Screen shake offset on Bodu Fureytha slam or Dhunburi pop! */
    const shakeMag = state.screenShake > 0 ? state.screenShake * 4.5 : 0;
    const shX = shakeMag ? Math.round((Math.random() - 0.5) * shakeMag) : 0;
    const shY = shakeMag ? Math.round((Math.random() - 0.5) * shakeMag) : 0;

    ctx.save();
    if (shX || shY) ctx.translate(shX, shY);

    drawSkyAndLagoon(ctx, pal, state, sprites);
    drawCourtyard3D(ctx, pal, state);
    drawCoastalAndFaaru(ctx, pal, state, sprites);
    drawHirigaaGe3D(ctx, pal, state, sprites);
    renderEntities3D(ctx, pal, state, sprites);
    drawIruOrbs(ctx, state, sprites);
    drawParticlesAndWeather(ctx, pal, state);

    ctx.restore();
  }

  AG.World3D = {
    CAM: CAM,
    setCameraPan: setCameraPan,
    project: project,
    unprojectGround: unprojectGround,
    cellToWorldCenter: cellToWorldCenter,
    screenToCell: screenToCell,
    screenToRow: screenToRow,
    render: renderWorld
  };
})(window);
