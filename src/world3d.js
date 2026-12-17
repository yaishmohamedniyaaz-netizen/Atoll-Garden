/* ==========================================================================
   Atoll Garden — True World-Space 3D Shapes Blockout (Geometry Proof)
   Every floor, coral step, veranda wall, timber post, pedestal, roof plane,
   back coral wall foot, lane kerb, plant base, and Gaadiyaa wheel contact
   projects through the EXACT SAME live World3D.project(wx, wy, wz).
   Shapes only: no textures, no painted plates, no ornaments, no glow blobs.
   Original gameplay, sprites, DOM IDs, and check.mjs remain untouched.
   ========================================================================== */

(function (global) {
  "use strict";

  const AG = (global.AtollGarden = global.AtollGarden || {});

  const RENDER_SCALE = 2;
  let worldGrade = null; /* set once per frame from AG.Backdrop.grade(); null = no wash (noon) */
  const paintedCart = new Image();
  let paintedCartSprite = null;
  paintedCart.addEventListener("load", function () {
    const sprite = document.createElement("canvas");
    sprite.width = paintedCart.naturalWidth;
    sprite.height = paintedCart.naturalHeight;
    const ctx = sprite.getContext("2d");
    ctx.drawImage(paintedCart, 0, 0);

    // The exposed upper handle is isolated in this strip of the 372 × 172 painting.
    const jointX = 162;
    const top = 67;
    const height = 17;
    ctx.clearRect(0, top, jointX, height);
    // Keep the joint fixed while shortening and lifting the far tip.
    ctx.translate(jointX, 0);
    ctx.transform(0.68, 0.05, 0, 1, 0, 0);
    ctx.translate(-jointX, 0);
    ctx.drawImage(paintedCart, 0, top, jointX, height, 0, top, jointX, height);
    paintedCartSprite = sprite;
  }, { once: true });
  paintedCart.src = "assets/gaadiyaa-painted.png";

  const paintedBroom = new Image();
  paintedBroom.src = "art/paintings/iloshi-fathi.png";
  const broomReady = paintedBroom.decode().catch(function () {
    // Keep the original sand spray available if the painting cannot load.
  });

  /* Empirically selected overhead camera: 39.50 deg pitch (+3.47 deg more
     overhead than the original 36.03 deg camera atan2(11.4, 15.675)).
     Tested side-by-side against 38.0 deg and 41.0 deg captures. */
  function getQueryParam(key) {
    try {
      const qs = global.location && global.location.search ? global.location.search : "";
      const params = new URLSearchParams(qs);
      return params.get(key);
    } catch (_) {
      return null;
    }
  }

  let DEBUG_OVERLAY = getQueryParam("geomOverlay") === "1";

  const CAM = {
    baseX: 3.38,
    panX: 0,
    y: 16.856,
    z: 23.573,
    lookY: 0.0,
    lookZ: 3.125,
    cx: 319.6,
    cy: 224.75,
    focal: 1512.25,
    fy: 0,
    fz: 0,
    uy: 0,
    uz: 0,
    refScale: 57.07,
    pitchDeg: 39.5
  };

  function initCameraBasis() {
    const vy = CAM.lookY - CAM.y;
    const vz = CAM.lookZ - CAM.z;
    const len = Math.hypot(vy, vz);
    CAM.fy = vy / len;
    CAM.fz = vz / len;
    CAM.uy = -CAM.fz;
    CAM.uz = CAM.fy;
    CAM.refScale = CAM.focal / len;
    CAM.pitchDeg = (Math.atan2(CAM.y - CAM.lookY, CAM.z - CAM.lookZ) * 180) / Math.PI;
  }
  initCameraBasis();

  /* Camera pan is a flat 2D scroll of the whole picture (like PvZ), not a 3D
     camera move: moving the 3D camera made the board shift with perspective while
     the painted backdrop slid flat, so the ground looked like it was warping. */
  const SCROLL_PX_PER_PAN = 48;
  CAM.scrollPan = 0;
  function setCameraPan(panX) {
    CAM.scrollPan = panX;
  }
  function scrollPx() { return CAM.scrollPan * SCROLL_PX_PER_PAN; }

  function setDebugOverlay(enabled) {
    DEBUG_OVERLAY = !!enabled;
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
    const rx = (sx + scrollPx() - CAM.cx) / CAM.focal;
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

  /* Keep the carried art continuous. Only the destination has a small dead
     band at internal seams. Work in tile fractions so perspective and device
     pixel ratio cannot change the feel. Never clamp an outside drop to land. */
  function dragTarget(sx, sy, previous, laneOnly) {
    const g = unprojectGround(sx, sy);
    if (!g) return null;
    const cfg = AG.CONFIG;
    const x = g.x / cfg.CELL_X, z = g.z / cfg.CELL_Z;
    if (z < 0 || z >= cfg.ROWS || (!laneOnly && (x < 0 || x >= cfg.COLS))) return null;
    function pick(v, old, margin) {
      return old != null && v >= old - margin && v < old + 1 + margin ? old : Math.floor(v);
    }
    return {
      row: pick(z, previous?.row, 0.12),
      col: laneOnly ? -1 : pick(x, previous?.col, 0.085),
      wx: g.x, wz: g.z
    };
  }

  function screenToRow(sy, sx) {
    const g = unprojectGround(sx !== undefined ? sx : 320, sy);
    if (!g) return -1;
    const row = Math.floor(g.z / AG.CONFIG.CELL_Z);
    if (row < 0 || row >= AG.CONFIG.ROWS) return -1;
    return row;
  }

  /* ------------------------------------------------------------------------
     Single Source of Truth: World-Space Architectural Anchors (wy = 0 Ground)
     All coordinates are world units aligned with CONFIG (CELL_X=1, CELL_Z=1.25,
     GAADIYAA_X=-0.44, HOUSE_BREACH_X=-0.62, ROWS=5, COLS=8).
     ------------------------------------------------------------------------ */
  const GEOM = {
    /* Steps meet yard ground plane (wy = 0) at xStepFoot = -0.82 (LOCKED),
       giving 0.38 wu of flat wy = 0 apron behind all 5 Gaadiyaas (wx = -0.44)
       so zero wheels or cart decks touch steps. */
    xStepFoot: -0.82,
    xStepMid: -1.00,
    xPorchEdge: -1.18,
    xWall: -1.92,
    xHouseBack: -4.80,
    xPostCenter: -1.18,
    /* Shallow hipped veranda canopy over open 2-bay porch (alignment-v1):
       Compact 2-bay pavilion (zPavBack=-0.22..zPavFront=2.08) keeps all 3 posts,
       post capitals, slim overhanging eave, and the 3-way hip peak visible inside
       the frame at locked 39.50° pitch with visible roof band <=18% desktop & phone. */
    xFascia: -1.07,
    xEave: -1.06,
    xRidge: -2.14,

    /* Heights above shared ground plane wy = 0:
       Real 2-step coral staircase (0.36 -> 0.24 -> 0.12 -> 0.00) + open
       colonnade eave beam visibly joining all 3 posts (3.14..3.22). */
    step2H: 0.12,
    step1H: 0.24,
    porchH: 0.36,
    pedestalH: 0.60,
    parapetH: 0.92,
    eaveBeamBot: 3.14,
    eaveFasciaH: 3.22,
    eaveH: 3.26,
    wallTopH: 3.26,
    ridgeH: 3.52,

    /* Z bounds: full stepped coral terrace spans all 5 lanes (-0.22..6.32);
       covered open veranda bays span 3 evenly spaced posts (-0.04, 0.98, 2.00)
       aligned with TOP reference's 2-lane covered porch depth. */
    zWallFront: -0.22,
    zWallBack: -0.56,
    zTerraceFront: 6.32,
    zPavBack: -0.22,
    zPavFront: 2.08,
    zRoofBack: -0.22,
    zRoofFront: 2.08,
    zHipFront: 1.38,

    /* Three timber veranda posts along xPostCenter standing on wy = porchH */
    postZs: [-0.04, 0.98, 2.00],

    /* Low dry-stacked coral wall masses (coral-morning-v1):
       Clearly lower shallow irregular crests (h = 0.28..0.37 wu vs old 0.58..0.65)
       built from large interlocking flat stone masses on locked zWallFront (-0.22). */
    wallBaseStones: [
      { x0: -4.80, x1: -0.10, tone: 2 },
      { x0: -0.10, x1:  1.55, tone: 0 },
      { x0:  1.55, x1:  3.45, tone: 1 },
      { x0:  3.45, x1:  5.55, tone: 0 },
      { x0:  5.55, x1:  7.35, tone: 2 },
      { x0:  7.35, x1:  9.20, tone: 1 },
      { x0:  9.20, x1: 12.60, tone: 0 }
    ],
    wallSegs: [
      { x0: -4.80, x1:  0.55, yBase: 0.16, hL: 0.36, hR: 0.33, top: 2, face: 2 },
      { x0:  0.55, x1:  2.15, yBase: 0.18, hL: 0.31, hR: 0.37, top: 0, face: 0 },
      { x0:  2.15, x1:  3.25, yBase: 0.14, hL: 0.28, hR: 0.29, top: 1, face: 1 },
      { x0:  3.25, x1:  4.95, yBase: 0.17, hL: 0.35, hR: 0.32, top: 2, face: 0 },
      { x0:  4.95, x1:  6.45, yBase: 0.15, hL: 0.29, hR: 0.34, top: 1, face: 1 },
      { x0:  6.45, x1:  8.25, yBase: 0.18, hL: 0.37, hR: 0.33, top: 0, face: 2 },
      { x0:  8.25, x1:  9.65, yBase: 0.15, hL: 0.28, hR: 0.31, top: 1, face: 0 },
      { x0:  9.65, x1: 12.60, yBase: 0.17, hL: 0.35, hR: 0.34, top: 0, face: 1 }
    ]
  };

  /* ------------------------------------------------------------------------
     Restrained Five-Value Flat Shapes Palette (No texture, outlines, or glow)
     ------------------------------------------------------------------------ */
  const VAL = {
    v1Palm: "#162429",
    v1PostFront: "#241518",
    v1PostSide: "#3a2221",
    v1Beam: "#2b191b",
    v1Islet: "#1b2b46",
    v1Shadow: "rgba(20, 14, 22, 0.34)",

    v2SkyTop: "#765a6e",
    v2SkyMid: "#765a6e",
    v2LagoonFar: "#1f3c63",
    v2LagoonNear: "#1f3c63",
    v2RoofTop: "#7c3228",
    v2RoofGable: "#491b18",
    v2RoofTrim: "#9a4230",
    v2WoodDark: "#532c21",
    v2WoodLit: "#77432a",

    v3Horizon: "#b36c53",
    v3YardApron: "#5a443c",
    v3YardPorch: "#bc8f66",
    v3WallFoot: "#4f3f3c",
    v3WallShade: "#a26f4b",
    v3ParapetTop: "#cbb9a4",
    v3ParapetFace: "#a69280",

    v4CoralTop: "#c3b4a3",
    v4CoralTopMid: "#b9aa9a",
    v4CoralTopWarm: "#c9baa8",
    v4CoralFace: "#a39487",
    v4CoralFaceMid: "#97887d",
    v4CoralFaceWarm: "#ad9d8f",
    v4CoralEnd: "#83756c",
    v4PedestalTop: "#d7c3aa",
    v4PedestalFace: "#b29c87",
    v4PorchFloorLit: "#e5bc7f",
    v4PorchFloorOpen: "#cfb08a",
    v4Step1TopLit: "#d8b17a",
    v4Step1TopOpen: "#c3a480",
    v4Step2TopLit: "#caa372",
    v4Step2TopOpen: "#b79876",
    v4StepRiser1Lit: "#9e704c",
    v4StepRiser1Open: "#8d6b52",
    v4StepRiser2Lit: "#8c6143",
    v4StepRiser2Open: "#7d5e49",
    v4StepKerbLit: "#7b543b",
    v4StepKerbOpen: "#6f5240",
    v4StepCap: "#755b4e",
    v4SunTrack: "#8c7274",

    v5VerandaWall: "#cc9155",
    v5VerandaCore: "#f2cf8a",
    v5VerandaUnderEave: "#8b5a3c",
    v5Sun: "#dda974",

    lacquer: "#150e14",
    vermilion: "#a82a1e",
    turmeric: "#df9e38",
    ivory: "#efe1c4"
  };

  /* ------------------------------------------------------------------------
     Flat Fill Primitives (Zero strokes on scenery shapes)
     ------------------------------------------------------------------------ */
  function fillPoly(ctx, pts, fill) {
    if (!pts || pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function fillQuad3D(ctx, p0, p1, p2, p3, fill) {
    const a = project(p0[0], p0[1], p0[2]);
    const b = project(p1[0], p1[1], p1[2]);
    const c = project(p2[0], p2[1], p2[2]);
    const d = project(p3[0], p3[1], p3[2]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function strokeQuad3D(ctx, p0, p1, p2, p3, stroke, lineW) {
    const a = project(p0[0], p0[1], p0[2]);
    const b = project(p1[0], p1[1], p1[2]);
    const c = project(p2[0], p2[1], p2[2]);
    const d = project(p3[0], p3[1], p3[2]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineW || 1;
    ctx.stroke();
  }

  /* World-space 3D axis-aligned box (renders visible +X, +Y, +Z faces) */
  function fillBox3D(ctx, x0, x1, y0, y1, z0, z1, colTop, colRight, colFront) {
    if (colTop) {
      fillQuad3D(ctx, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], colTop);
    }
    if (colRight) {
      fillQuad3D(ctx, [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [x1, y0, z0], colRight);
    }
    if (colFront) {
      fillQuad3D(ctx, [x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1], colFront);
    }
  }

  function blitSprite(ctx, spriteCanvas, ax, ay, sx, sy, scaleMul, alpha, flipX) {
    if (!spriteCanvas) return;
    const dw = Math.max(1, Math.round(spriteCanvas.width * scaleMul));
    const dh = Math.max(1, Math.round(spriteCanvas.height * scaleMul));
    const dx = Math.round(sx - ax * scaleMul);
    const dy = Math.round(sy - ay * scaleMul);
    ctx.save();
    if (alpha !== undefined && alpha < 1) ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = false;
    if (flipX) {
      ctx.translate(Math.round(sx), 0);
      ctx.scale(-1, 1);
      ctx.drawImage(spriteCanvas, Math.round(-ax * scaleMul), dy, dw, dh);
    } else {
      ctx.drawImage(spriteCanvas, dx, dy, dw, dh);
    }
    ctx.restore();
  }

  /* Single flat grounded shadow ellipse centered on the wy = 0 ground plane */
  function drawGroundShadow(ctx, wx, wz, rxWorld, rzWorld) {
    const p = project(wx, 0, wz);
    if (!p.visible) return;
    const rx = Math.max(4, rxWorld * p.scale * 0.94);
    const ry = Math.max(2, rzWorld * p.scale * 0.44);
    ctx.beginPath();
    ctx.ellipse(p.x + rx * 0.10, p.y + 0.4, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = VAL.v1Shadow;
    ctx.fill();
  }

  /* ------------------------------------------------------------------------
     1. Open Dusk Sky, Continuous Indigo Lagoon, Single Far Islet & Restrained Sun
     (lagoon-morning-v1: flat fills only, zero horizon/water striping)
     ------------------------------------------------------------------------ */
  function drawSkyAndLagoonBlockout(ctx) {
    const W = AG.CONFIG.PIXEL_W;
    /* Anchor lagoon cleanly behind the projected back coral wall top */
    const pWallTop = project(3.5, 0.62, GEOM.zWallBack);
    const lagoonBotY = Math.round(pWallTop.y + 24);
    const horizonY = Math.max(54, Math.min(64, Math.round(pWallTop.y - 37)));
    const sunX = 432;

    /* Single calm dusk sky plane (clearly lighter than indigo water & dark palms; zero stripes) */
    ctx.fillStyle = VAL.v2SkyTop;
    ctx.fillRect(0, 0, W, horizonY);

    /* Small restrained setting half-sun disc resting cleanly on horizon */
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, horizonY);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(sunX, horizonY, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = VAL.v5Sun;
    ctx.fill();
    ctx.restore();

    /* One restrained distant atoll island silhouette resting low on horizon */
    fillPoly(
      ctx,
      [
        [278, horizonY],
        [294, horizonY - 2.2],
        [314, horizonY - 5.2],
        [334, horizonY - 6.8],
        [354, horizonY - 5.8],
        [372, horizonY - 3.6],
        [388, horizonY]
      ],
      VAL.v1Islet
    );

    /* One continuous deep-indigo water body (zero horizontal band splits) */
    ctx.fillStyle = VAL.v2LagoonFar;
    ctx.fillRect(0, horizonY, W, Math.max(12, lagoonBotY - horizonY));

    /* Subtle restrained reflection read directly beneath the small sun (flat, low contrast) */
    ctx.fillStyle = VAL.v4SunTrack;
    ctx.fillRect(sunX - 5.5, horizonY + 2.5, 11, 1.4);
    ctx.fillRect(sunX - 3.5, horizonY + 6.5, 7, 1.1);
  }

  /* ------------------------------------------------------------------------
     2. Edge-Framing Palm Silhouettes & Coastal Foliage (Flat Fills Only)
     Leaves a broad open sky/lagoon window across the center; readable arched
     coconut palm fronds instead of a flat serrated top ceiling.
     ------------------------------------------------------------------------ */
  function drawCurvedTrunk(ctx, x0, y0, cx, cy, x1, y1, w0, w1, fill) {
    const steps = 8;
    const leftPts = [];
    const rightPts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const px = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
      const py = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
      const tx = 2 * mt * (cx - x0) + 2 * t * (x1 - cx);
      const ty = 2 * mt * (cy - y0) + 2 * t * (y1 - cy);
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len;
      const ny = tx / len;
      const hw = (w0 + (w1 - w0) * t) * 0.5;
      leftPts.push([px + nx * hw, py + ny * hw]);
      rightPts.push([px - nx * hw, py - ny * hw]);
    }
    fillPoly(ctx, leftPts.concat(rightPts.reverse()), fill);
  }

  function drawArchingFrond(ctx, ox, oy, mx, my, ex, ey, baseThick, droop, fill) {
    const steps = 7;
    const upper = [];
    const lower = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const px = mt * mt * ox + 2 * mt * t * mx + t * t * ex;
      const py = mt * mt * oy + 2 * mt * t * my + t * t * ey;
      /* Leaf silhouette swells softly along mid-arch and tapers cleanly to pointed tip */
      const archEnv = Math.sin(t * Math.PI);
      const thickTop = baseThick * (1 - t) * 0.35 + archEnv * baseThick * 0.35;
      const thickBot = baseThick * (1 - t) * 0.55 + archEnv * (baseThick * 0.85 + droop);
      upper.push([px, py - thickTop]);
      lower.push([px, py + thickBot]);
    }
    fillPoly(ctx, upper.concat(lower.reverse()), fill);
  }

  function drawPalmsAndShoreBlockout(ctx) {
    const pBaseL = project(0.4, 0, GEOM.zWallBack);
    const baseY = Math.round(pBaseL.y);
    const palmCol = VAL.v1Palm;

    /* Restrained low coastal foliage tucked strictly behind left & right wall edges */
    fillPoly(
      ctx,
      [
        [124, baseY], [134, baseY - 22], [156, baseY - 26], [182, baseY - 22],
        [208, baseY - 16], [234, baseY - 10], [250, baseY]
      ],
      palmCol
    );
    fillPoly(
      ctx,
      [
        [528, baseY], [546, baseY - 12], [572, baseY - 18], [602, baseY - 24],
        [626, baseY - 26], [640, baseY - 24], [640, baseY]
      ],
      palmCol
    );

    /* Left Framing Palm 1 (taller outer palm rising cleanly beside veranda) */
    const l1x = 186, l1y = 18;
    drawCurvedTrunk(ctx, 162, baseY, 170, 62, l1x, l1y, 7.6, 3.4, palmCol);
    drawArchingFrond(ctx, l1x, l1y, l1x - 28, l1y - 12, l1x - 52, l1y + 6,  4.4, 2.2, palmCol);
    drawArchingFrond(ctx, l1x, l1y, l1x - 22, l1y + 2,  l1x - 42, l1y + 24, 4.0, 2.0, palmCol);
    drawArchingFrond(ctx, l1x, l1y, l1x - 8,  l1y - 18, l1x - 26, l1y - 16, 4.2, 1.5, palmCol);
    drawArchingFrond(ctx, l1x, l1y, l1x + 18, l1y - 18, l1x + 44, l1y - 8,  4.5, 1.8, palmCol);
    drawArchingFrond(ctx, l1x, l1y, l1x + 32, l1y - 8,  l1x + 58, l1y + 12, 4.6, 2.4, palmCol);
    drawArchingFrond(ctx, l1x, l1y, l1x + 24, l1y + 4,  l1x + 42, l1y + 28, 3.8, 2.0, palmCol);

    /* Left Framing Palm 2 (slender companion leaning subtly inward, leaving wide open center) */
    const l2x = 240, l2y = 30;
    drawCurvedTrunk(ctx, 212, baseY, 224, 68, l2x, l2y, 6.4, 2.8, palmCol);
    drawArchingFrond(ctx, l2x, l2y, l2x - 24, l2y - 10, l2x - 44, l2y + 8,  3.8, 1.8, palmCol);
    drawArchingFrond(ctx, l2x, l2y, l2x - 10, l2y - 18, l2x - 24, l2y - 14, 3.6, 1.4, palmCol);
    drawArchingFrond(ctx, l2x, l2y, l2x + 14, l2y - 16, l2x + 34, l2y - 8,  3.8, 1.6, palmCol);
    drawArchingFrond(ctx, l2x, l2y, l2x + 26, l2y - 6,  l2x + 48, l2y + 12, 4.0, 2.0, palmCol);
    drawArchingFrond(ctx, l2x, l2y, l2x + 18, l2y + 4,  l2x + 34, l2y + 24, 3.4, 1.8, palmCol);

    /* Right Framing Palm 1 (leaning gently from right edge, framing sun/lagoon opening) */
    const r1x = 512, r1y = 26;
    drawCurvedTrunk(ctx, 536, baseY, 526, 66, r1x, r1y, 6.8, 3.0, palmCol);
    drawArchingFrond(ctx, r1x, r1y, r1x - 28, r1y - 8,  r1x - 52, r1y + 10, 4.2, 2.0, palmCol);
    drawArchingFrond(ctx, r1x, r1y, r1x - 20, r1y + 4,  r1x - 36, r1y + 24, 3.6, 1.8, palmCol);
    drawArchingFrond(ctx, r1x, r1y, r1x - 14, r1y - 18, r1x - 36, r1y - 12, 4.0, 1.5, palmCol);
    drawArchingFrond(ctx, r1x, r1y, r1x + 16, r1y - 16, r1x + 38, r1y - 8,  4.0, 1.6, palmCol);
    drawArchingFrond(ctx, r1x, r1y, r1x + 28, r1y - 4,  r1x + 50, r1y + 14, 4.2, 2.0, palmCol);

    /* Right Framing Palm 2 (outer right-edge palm anchoring the frame corner) */
    const r2x = 588, r2y = 16;
    drawCurvedTrunk(ctx, 602, baseY, 598, 60, r2x, r2y, 7.6, 3.4, palmCol);
    drawArchingFrond(ctx, r2x, r2y, r2x - 32, r2y - 10, r2x - 58, r2y + 10, 4.6, 2.2, palmCol);
    drawArchingFrond(ctx, r2x, r2y, r2x - 22, r2y + 4,  r2x - 42, r2y + 26, 4.0, 2.0, palmCol);
    drawArchingFrond(ctx, r2x, r2y, r2x - 10, r2y - 18, r2x - 30, r2y - 14, 4.2, 1.5, palmCol);
    drawArchingFrond(ctx, r2x, r2y, r2x + 22, r2y - 12, r2x + 48, r2y + 4,  4.5, 2.0, palmCol);
    drawArchingFrond(ctx, r2x, r2y, r2x + 26, r2y + 2,  r2x + 52, r2y + 22, 4.2, 2.2, palmCol);
  }

  /* ------------------------------------------------------------------------
     3. Shared Ground Plane (wy = 0): Checkered Swept Kashiveli Coral Sand
     Cached on an offscreen 2x canvas (rebuilt only on palette or camera-pan
     change) so the painted 5x8 checkerboard + raked broom grooves cost <0.1ms.
     ------------------------------------------------------------------------ */
  const SAND_THEMES = {
    hendhunu: {
      light: "rgba(255, 242, 206, 0.37)",
      dark: "rgba(148, 78, 30, 0.17)",
      rakeHi: "rgba(255, 248, 224, 0.13)",
      rakeLo: "rgba(118, 62, 24, 0.085)",
      edgeHi: "rgba(255, 246, 218, 0.22)",
      seam: "rgba(112, 58, 24, 0.13)",
      border: "rgba(96, 48, 20, 0.20)",
      pebble: "rgba(255, 248, 228, 0.24)"
    },
    mendhuru: {
      light: "rgba(255, 252, 236, 0.40)",
      dark: "rgba(166, 110, 48, 0.19)",
      rakeHi: "rgba(255, 254, 244, 0.15)",
      rakeLo: "rgba(138, 88, 34, 0.085)",
      edgeHi: "rgba(255, 252, 236, 0.24)",
      seam: "rgba(128, 82, 34, 0.12)",
      border: "rgba(112, 70, 28, 0.18)",
      pebble: "rgba(255, 252, 238, 0.26)"
    },
    hulhangu: {
      light: "rgba(232, 218, 188, 0.25)",
      dark: "rgba(52, 38, 26, 0.21)",
      rakeHi: "rgba(238, 226, 200, 0.11)",
      rakeLo: "rgba(40, 28, 20, 0.10)",
      edgeHi: "rgba(236, 224, 198, 0.16)",
      seam: "rgba(42, 30, 22, 0.14)",
      border: "rgba(34, 24, 16, 0.22)",
      pebble: "rgba(235, 224, 202, 0.18)"
    },
    maghrib: {
      light: "rgba(255, 214, 178, 0.28)",
      dark: "rgba(110, 34, 44, 0.21)",
      rakeHi: "rgba(255, 224, 194, 0.12)",
      rakeLo: "rgba(88, 26, 36, 0.10)",
      edgeHi: "rgba(255, 222, 192, 0.18)",
      seam: "rgba(86, 26, 34, 0.14)",
      border: "rgba(70, 20, 28, 0.22)",
      pebble: "rgba(255, 228, 202, 0.20)"
    },
    handhuvaru: {
      light: "rgba(210, 224, 248, 0.24)",
      dark: "rgba(24, 28, 58, 0.25)",
      rakeHi: "rgba(222, 236, 255, 0.11)",
      rakeLo: "rgba(18, 22, 48, 0.11)",
      edgeHi: "rgba(218, 232, 255, 0.16)",
      seam: "rgba(20, 24, 52, 0.15)",
      border: "rgba(14, 18, 42, 0.24)",
      pebble: "rgba(224, 238, 255, 0.18)"
    },
    fireland: {
      light: "rgba(238, 172, 120, 0.20)",
      dark: "rgba(38, 12, 12, 0.27)",
      rakeHi: "rgba(255, 198, 146, 0.10)",
      rakeLo: "rgba(30, 8, 8, 0.12)",
      edgeHi: "rgba(255, 188, 134, 0.14)",
      seam: "rgba(32, 10, 8, 0.16)",
      border: "rgba(24, 8, 6, 0.25)",
      pebble: "rgba(255, 190, 136, 0.16)"
    }
  };

  const sandCache = { cvs: null, key: "" };
  function sandHash(n) {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  }

  /* Painted courtyard sand (Dec 8): one hand-painted top-down texture laid onto the
     ground plane in true perspective. The image spans world x -0.5..8.5 and
     z -0.2..6.45; its soft transparent margin melts into the backdrop's sand. */
  const GROUND_TEX = { x0: -0.5, x1: 8.5, z0: -0.2, z1: 6.45, img: null, ok: false };
  AG.loadGroundTexture = function () {
    if (typeof Image === "undefined") return;
    const img = new Image();
    img.onload = function () {
      if (GROUND_TEX.img === img) { GROUND_TEX.ok = true; sandCache.key = ""; }
    };
    GROUND_TEX.ok = false;
    GROUND_TEX.img = img;
    img.src = AG.reefSand || "art/ground/courtyard-sand.png";
  };
  AG.loadGroundTexture();
  /* time-of-day tint multiplied over the daylight painting */
  const GROUND_TINT = {
    hendhunu: null,
    mendhuru: "#fffaf0",
    hulhangu: "#bdb6ad",
    maghrib: "#eab0a0",
    handhuvaru: "#7680a4",
    fireland: "#a8604c"
  };
  /* night only: pull the hue toward the moonlit sky before the multiply */
  const GROUND_HUE = { handhuvaru: ["#8f86c4", 0.6] };

  /* Draws an image onto a projected quad by splitting it into small cells, each
     mapped with an affine transform (perspective is near-affine at this size). */
  function drawGroundTexture(g) {
    const T = GROUND_TEX, img = T.img;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const NX = 36, NZ = 24;
    for (let j = 0; j < NZ; j++) {
      for (let i = 0; i < NX; i++) {
        const u0 = i / NX, u1 = (i + 1) / NX, v0 = j / NZ, v1 = (j + 1) / NZ;
        const wx0 = T.x0 + (T.x1 - T.x0) * u0, wx1 = T.x0 + (T.x1 - T.x0) * u1;
        const wz0 = T.z0 + (T.z1 - T.z0) * v0, wz1 = T.z0 + (T.z1 - T.z0) * v1;
        const a = project(wx0, 0, wz0), b = project(wx1, 0, wz0), c = project(wx1, 0, wz1), d = project(wx0, 0, wz1);
        if (!a.visible || !b.visible || !c.visible || !d.visible) continue;
        /* affine from image cell (sx,sy,sw,sh) to the screen cell, using corners a, b, d */
        const sx = u0 * iw, sy = v0 * ih, sw = (u1 - u0) * iw, sh = (v1 - v0) * ih;
        g.save();
        /* clip slightly larger than the cell so neighbours overlap and no seams show */
        const cx = (a.x + b.x + c.x + d.x) / 4, cy = (a.y + b.y + c.y + d.y) / 4;
        const grow = function (p) { const dx = p.x - cx, dy = p.y - cy, l = Math.hypot(dx, dy) || 1; return [p.x + dx / l * 0.6, p.y + dy / l * 0.6]; };
        const A = grow(a), B = grow(b), C = grow(c), D = grow(d);
        g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(C[0], C[1]); g.lineTo(D[0], D[1]); g.closePath();
        g.clip();
        /* average the two triangles' affine maps for a better fit to the trapezoid */
        const ex = ((b.x - a.x) + (c.x - d.x)) / 2, ey = ((b.y - a.y) + (c.y - d.y)) / 2;
        const fx = ((d.x - a.x) + (c.x - b.x)) / 2, fy = ((d.y - a.y) + (c.y - b.y)) / 2;
        g.transform(ex / sw, ey / sw, fx / sh, fy / sh, a.x - (ex * sx / sw + fx * sy / sh) + 0, a.y - (ey * sx / sw + fy * sy / sh));
        g.drawImage(img, sx - 1, sy - 1, sw + 2, sh + 2, sx - 1, sy - 1, sw + 2, sh + 2);
        g.restore();
      }
    }
  }

  function buildPaintedSandCanvas(paletteKey) {
    const W = AG.CONFIG.PIXEL_W, H = AG.CONFIG.PIXEL_H;
    if (!sandCache.cvs) {
      sandCache.cvs = document.createElement("canvas");
      sandCache.cvs.width = W * RENDER_SCALE;
      sandCache.cvs.height = H * RENDER_SCALE;
    }
    if (!sandCache.mask) {
      sandCache.mask = document.createElement("canvas");
      sandCache.mask.width = W * RENDER_SCALE;
      sandCache.mask.height = H * RENDER_SCALE;
    }
    const g = sandCache.cvs.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, sandCache.cvs.width, sandCache.cvs.height);
    g.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    drawGroundTexture(g);
    if (GROUND_TINT[paletteKey]) {
      /* keep an untinted copy as an alpha mask, tint, then cut back to the mask */
      const m = sandCache.mask.getContext("2d");
      m.setTransform(1, 0, 0, 1, 0, 0);
      m.clearRect(0, 0, sandCache.mask.width, sandCache.mask.height);
      m.drawImage(sandCache.cvs, 0, 0);
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      const hue = GROUND_HUE[paletteKey];
      if (hue) {
        /* shift the warm sand toward the sky colour first (multiply alone only darkens) */
        g.globalCompositeOperation = "color";
        g.globalAlpha = hue[1];
        g.fillStyle = hue[0];
        g.fillRect(0, 0, sandCache.cvs.width, sandCache.cvs.height);
        g.globalAlpha = 1;
      }
      g.globalCompositeOperation = "multiply";
      g.fillStyle = GROUND_TINT[paletteKey];
      g.fillRect(0, 0, sandCache.cvs.width, sandCache.cvs.height);
      g.globalCompositeOperation = "destination-in";
      g.drawImage(sandCache.mask, 0, 0);
      g.restore();
    }
  }

  function buildCheckeredSandCanvas(paletteKey) {
    if (GROUND_TEX.ok) { buildPaintedSandCanvas(paletteKey); return; }
    const W = AG.CONFIG.PIXEL_W;
    const H = AG.CONFIG.PIXEL_H;
    const cfg = AG.CONFIG;
    if (!sandCache.cvs) {
      sandCache.cvs = document.createElement("canvas");
      sandCache.cvs.width = W * RENDER_SCALE;
      sandCache.cvs.height = H * RENDER_SCALE;
    }
    const g = sandCache.cvs.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, sandCache.cvs.width, sandCache.cvs.height);
    g.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);

    const theme = SAND_THEMES[paletteKey] || SAND_THEMES.hendhunu;
    const totalX = cfg.COLS * cfg.CELL_X;
    const totalZ = cfg.ROWS * cfg.CELL_Z;

    /* Subtle courtyard ground inset shadow framing the entire 5x8 swept kashiveli grid */
    strokeQuad3D(g, [-0.03, 0, -0.04], [totalX + 0.03, 0, -0.04], [totalX + 0.03, 0, totalZ + 0.04], [-0.03, 0, totalZ + 0.04], theme.border, 1.8);

    for (let r = 0; r < cfg.ROWS; r++) {
      const z0 = r * cfg.CELL_Z;
      const z1 = (r + 1) * cfg.CELL_Z;
      for (let c = 0; c < cfg.COLS; c++) {
        const x0 = c * cfg.CELL_X;
        const x1 = (c + 1) * cfg.CELL_X;
        const isLight = ((r + c) & 1) === 0;
        const seed = r * 19 + c * 7 + 1;

        const tl = project(x0, 0, z0);
        const tr = project(x1, 0, z0);
        const br = project(x1, 0, z1);
        const bl = project(x0, 0, z1);

        g.save();
        g.beginPath();
        g.moveTo(tl.x, tl.y);
        g.lineTo(tr.x, tr.y);
        g.lineTo(br.x, br.y);
        g.lineTo(bl.x, bl.y);
        g.closePath();
        g.fillStyle = isLight ? theme.light : theme.dark;
        g.fill();
        g.clip();

        /* Gentle organic brush variation per tile so adjacent cells look hand-swept */
        const grad = g.createLinearGradient(tl.x, tl.y, br.x, br.y);
        if (isLight) {
          grad.addColorStop(0, "rgba(255, 250, 232, 0.10)");
          grad.addColorStop(1, "rgba(160, 102, 52, 0.06)");
        } else {
          grad.addColorStop(0, "rgba(255, 240, 210, 0.04)");
          grad.addColorStop(1, "rgba(92, 46, 18, 0.09)");
        }
        g.fillStyle = grad;
        g.fillRect(Math.min(tl.x, bl.x) - 2, tl.y - 2, Math.max(tr.x, br.x) - Math.min(tl.x, bl.x) + 4, br.y - tl.y + 4);

        /* Soft painterly Maldivian iloshi-fathi raked sand sweeps across each tile */
        const arcCount = 3;
        g.lineCap = "round";
        for (let k = 0; k < arcCount; k++) {
          const f = (k + 0.55) / (arcCount + 0.15);
          const jitter = (sandHash(seed + k * 3.1) - 0.5) * 0.08;
          let pA, pM, pB;
          if (isLight) {
            /* Gentle sweeping horizontal-ish crescent broom strokes */
            const za = z0 + (f + jitter) * cfg.CELL_Z;
            const zm = z0 + (f + 0.14) * cfg.CELL_Z;
            pA = project(x0 + 0.04, 0, za - 0.05);
            pM = project(x0 + 0.52, 0, zm);
            pB = project(x1 - 0.04, 0, za + 0.04);
          } else {
            /* Soft curving diagonal broom arcs */
            const xa = x0 + (f + jitter) * cfg.CELL_X;
            const xm = x0 + (f + 0.16) * cfg.CELL_X;
            pA = project(xa - 0.06, 0, z0 + 0.04);
            pM = project(xm, 0, z0 + 0.52 * cfg.CELL_Z);
            pB = project(xa - 0.12, 0, z1 - 0.04);
          }
          g.beginPath();
          g.moveTo(pA.x, pA.y);
          g.quadraticCurveTo(pM.x, pM.y, pB.x, pB.y);
          g.strokeStyle = theme.rakeLo;
          g.lineWidth = 3.2;
          g.stroke();

          g.beginPath();
          g.moveTo(pA.x - 0.8, pA.y - 1.4);
          g.quadraticCurveTo(pM.x - 0.8, pM.y - 1.4, pB.x - 0.8, pB.y - 1.4);
          g.strokeStyle = theme.rakeHi;
          g.lineWidth = 2.2;
          g.stroke();
        }

        /* Tiny hand-painted coral sand pebble flecks near corners */
        g.fillStyle = theme.pebble;
        for (let p = 0; p < 3; p++) {
          const pxW = x0 + 0.12 + sandHash(seed * 5 + p * 11) * 0.76;
          const pzW = z0 + (0.14 + sandHash(seed * 7 + p * 17) * 0.72) * cfg.CELL_Z;
          const pt = project(pxW, 0, pzW);
          const rad = 0.75 + sandHash(seed + p * 23) * 0.55;
          g.beginPath();
          g.ellipse(pt.x, pt.y, rad * 1.25, rad * 0.7, 0.2, 0, Math.PI * 2);
          g.fill();
        }

        /* Crisp sunlit top-left bevel on light tiles so cells separate effortlessly */
        if (isLight) {
          g.beginPath();
          g.moveTo(bl.x, bl.y);
          g.lineTo(tl.x, tl.y);
          g.lineTo(tr.x, tr.y);
          g.strokeStyle = theme.edgeHi;
          g.lineWidth = 1.0;
          g.stroke();
        }
        g.restore();
      }
    }

    /* Soft lane grooves & delicate vertical cell dividers */
    for (let r = 0; r <= cfg.ROWS; r++) {
      const z = r * cfg.CELL_Z;
      fillQuad3D(g, [0, 0, z - 0.024], [totalX, 0, z - 0.024], [totalX, 0, z + 0.024], [0, 0, z + 0.024], theme.seam);
      fillQuad3D(g, [0, 0, z + 0.024], [totalX, 0, z + 0.024], [totalX, 0, z + 0.055], [0, 0, z + 0.055], theme.edgeHi);
    }
    for (let c = 1; c < cfg.COLS; c++) {
      const x = c * cfg.CELL_X;
      const a = project(x, 0, 0);
      const b = project(x, 0, totalZ);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.strokeStyle = theme.seam;
      g.lineWidth = 0.65;
      g.stroke();
    }
  }

  // Water is drawn on the same plane and from the same cell list used for planting.
  function drawTidePool(ctx, row, col, beat, ready) {
    const p = cellToWorldCenter(row,col);
    const a = project(p.x,0,p.z);
    const rx = (project(p.x+.48,0,p.z).x - a.x);
    const ry = (project(p.x,0,p.z+.55).y - a.y);
    ctx.save();
    ctx.translate(a.x,a.y);
    const shape = Math.sin(row * 5 + col * 3);
    ctx.scale(rx*(.95+.03*shape),ry*(.83+.09*shape));
    ctx.rotate(.17*shape);
    ctx.beginPath();
    ctx.moveTo(-.95,-.13);
    ctx.bezierCurveTo(-.86,-.98,-.45,-.64,-.19,-.8);
    ctx.bezierCurveTo(.23,-1,.99,-.65,.9,-.12);
    ctx.bezierCurveTo(.88,.29,1.15,.54,.33,.81);
    ctx.bezierCurveTo(-.08,.96,-.95,.67,-.87,.32);
    ctx.closePath();
    // A damp outer lip and a shadow along the far bank set the water below the sand.
    ctx.lineWidth=.23; ctx.strokeStyle="#29193447"; ctx.stroke();
    const bank=ctx.createLinearGradient(0,-.92,0,.91);
    bank.addColorStop(0,"#31203b"); bank.addColorStop(.55,"#65526a"); bank.addColorStop(1,"#b99489");
    ctx.lineWidth=.11; ctx.strokeStyle=bank; ctx.stroke();
    const water=ctx.createRadialGradient(-.11,-.26,.03,0,0,.98);
    water.addColorStop(0,"#142f54"); water.addColorStop(.6,"#14617a"); water.addColorStop(1,"#4cbbc2");
    ctx.fillStyle=water; ctx.fill();
    ctx.lineWidth=.038; ctx.strokeStyle=ready ? "#fff1a0" : "#a0ecea70"; ctx.stroke();
    ctx.clip();
    ctx.lineCap = "round";
    const ring = .53 + .14*Math.cos(beat*.68);
    ctx.strokeStyle="#76dbec91";
    ctx.beginPath(); ctx.ellipse(.01,.04,ring,ring*.64,-.09,.14,2.54); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(.01,.04,ring*.81,ring*.54,.11,3.28,5.21); ctx.stroke();
    for(let i=0;i<6;i++) {
      const x = .61*Math.sin(i*7.2+row)+.08*Math.cos(beat+i);
      const y = -.55+i*.21+.045*Math.sin(beat+i*3);
      ctx.strokeStyle=i%2 ? "#7be9fe91" : "#d9fffdae";
      ctx.beginPath(); ctx.moveTo(x-.08,y); ctx.lineTo(x+.09,y); ctx.stroke();
    }
    if (ready) {
      const glow=ctx.createRadialGradient(0,0,0,0,0,.79);
      glow.addColorStop(0,"#fffadd"); glow.addColorStop(.2,"#ffd478cd"); glow.addColorStop(1,"#ffba4900");
      ctx.fillStyle=glow; ctx.fillRect(-1,-1,2,2);
      ctx.strokeStyle="#fff8cc"; ctx.beginPath(); ctx.ellipse(0,0,.4+.09*Math.sin(beat),.24,0,0,Math.PI*2); ctx.stroke();
    }
    ctx.restore();
  }

  function drawGroundPlane3D(ctx, state, painted) {
    const cfg = AG.CONFIG;
    const totalZ = cfg.ROWS * cfg.CELL_Z;
    const totalX = cfg.COLS * cfg.CELL_X;

    /* Broad matte directional light falloff across the shared ground plane */
    const pLit = project(GEOM.xStepFoot, 0, 1.8);
    const pDark = project(8.6, 0, 5.8);
    const clay = ctx.createLinearGradient(pLit.x, pLit.y, pDark.x, pDark.y);
    clay.addColorStop(0.0, "#bd8c62");
    clay.addColorStop(0.32, "#9c6e53");
    clay.addColorStop(0.74, "#77584c");
    clay.addColorStop(1.0, "#55433f");

    const kerb = ctx.createLinearGradient(pLit.x, pLit.y, pDark.x, pDark.y);
    kerb.addColorStop(0.0, "#cfa27a");
    kerb.addColorStop(0.32, "#af8165");
    kerb.addColorStop(0.74, "#896a5a");
    kerb.addColorStop(1.0, "#67544a");

    if (painted) {
      const palKey = (AG.Backdrop && AG.Backdrop.current && AG.Backdrop.current()) ||
        (state.currentWave && state.currentWave.palette) || "hendhunu";
      const panKey = Math.round(CAM.panX * 40);
      const cacheKey = palKey + ":" + panKey;
      if (!sandCache.cvs || sandCache.key !== cacheKey) {
        sandCache.key = cacheKey;
        buildCheckeredSandCanvas(palKey);
      }
      ctx.drawImage(sandCache.cvs, 0, 0, cfg.PIXEL_W, cfg.PIXEL_H);
    } else {
    /* Outer ground plane beyond yard & bottom edge */
    fillQuad3D(ctx, [-4.5, 0, GEOM.zWallBack], [14.0, 0, GEOM.zWallBack], [14.0, 0, totalZ + 3.0], [-4.5, 0, totalZ + 3.0], clay);

    /* Porch-front flat apron (xStepFoot..-0.00): where all 5 Gaadiyaas park on wy = 0 */
    fillQuad3D(
      ctx,
      [GEOM.xStepFoot, 0, GEOM.zWallFront],
      [0.02, 0, GEOM.zWallFront],
      [0.02, 0, GEOM.zTerraceFront],
      [GEOM.xStepFoot, 0, GEOM.zTerraceFront],
      VAL.v3YardPorch
    );

    /* Five live-projected yard lanes with checkered fallback tiles */
    for (let r = 0; r < cfg.ROWS; r++) {
      const z0 = r * cfg.CELL_Z;
      const z1 = (r + 1) * cfg.CELL_Z;
      fillQuad3D(ctx, [0.0, 0, z0], [12.5, 0, z0], [12.5, 0, z1], [0.0, 0, z1], clay);
      for (let c = 0; c < cfg.COLS; c++) {
        const shade = ((r + c) & 1) === 0 ? "rgba(255, 240, 204, 0.22)" : "rgba(68, 36, 20, 0.14)";
        fillQuad3D(ctx, [c, 0, z0], [c + 1, 0, z0], [c + 1, 0, z1], [c, 0, z1], shade);
      }
    }

    /* Flat raised kerb bands between lanes terminating cleanly at xStepFoot (-0.64) */
    for (let r = 0; r <= cfg.ROWS; r++) {
      const z = r * cfg.CELL_Z;
      fillQuad3D(ctx, [GEOM.xStepFoot, 0, z - 0.08], [12.5, 0, z - 0.08], [12.5, 0, z + 0.02], [GEOM.xStepFoot, 0, z + 0.02], kerb);
      fillQuad3D(ctx, [GEOM.xStepFoot, 0, z + 0.02], [12.5, 0, z + 0.02], [12.5, 0, z + 0.055], [GEOM.xStepFoot, 0, z + 0.055], "rgba(34, 23, 26, 0.16)");
    }

    /* Shadow strip grounding the back coral wall foot onto Lane 0 (wy = 0) */
    fillQuad3D(
      ctx,
      [GEOM.xStepFoot, 0.004, GEOM.zWallFront],
      [12.6, 0.004, GEOM.zWallFront],
      [12.6, 0.004, 0.02],
      [GEOM.xStepFoot, 0.004, 0.02],
      VAL.v3WallFoot
    );

    /* Subtle grounding contact shadow along bottom coral step riser (xStepFoot) */
    fillQuad3D(
      ctx,
      [GEOM.xStepFoot, 0.004, GEOM.zWallFront],
      [GEOM.xStepFoot + 0.09, 0.004, GEOM.zWallFront],
      [GEOM.xStepFoot + 0.09, 0.004, GEOM.zTerraceFront],
      [GEOM.xStepFoot, 0.004, GEOM.zTerraceFront],
      "rgba(24, 16, 22, 0.22)"
    );
    }

    if (state.phase === "prep" || state.phase === "wave") {
      const radius = state.currentWave.openRadius;
      if (radius < 2) {
        for (let row=0; row<cfg.ROWS; row++) {
          if (Math.abs(2-row) <= radius) continue;
          const z0=row*cfg.CELL_Z, z1=z0+cfg.CELL_Z;
          fillQuad3D(ctx,[0,0,z0],[totalX,0,z0],[totalX,0,z1],[0,0,z1],"rgba(47,31,41,.48)");
        }
      }
      // Suggest a back-row producer, then a palm. Never compete with a real aim.
      if (radius === 0 && !state.hoverCell && !state.keyCursor.visible && !state.dragTool) {
        const id = state.stats.planted === 0 ? "mirihi" : "ruh";
        const col = id === "mirihi" ? 0 : (state.grid[2][2] ? 3 : 2);
        if (state.stats.planted < 2 && state.selectedTool === id && !AG.placementIssue(state,2,col,id)) {
          const z = 2 * cfg.CELL_Z, end = z + cfg.CELL_Z;
          const marks = [[col+.05,.01,z+.06],[col+.95,.01,z+.06],[col+.95,.01,end-.06],[col+.05,.01,end-.06]];
          const pulse = quietPlants.matches ? 0 : .09*Math.sin(state.time*4);
          fillQuad3D(ctx,...marks,"rgba(255,255,165," + (.34+pulse) + ")");
          strokeQuad3D(ctx,...marks,"#b0752c",3.4);
          strokeQuad3D(ctx,...marks,"#fff6ad",1.8);
        }
      }
      if (state.pools?.length) {
        const beat = quietPlants?.matches ? 0 : state.time*3;
        state.pools.forEach(([r,c],i) => drawTidePool(ctx,r,c,beat+i,
          state.skyIruTimer <= 1.7 && i === state.poolIndex % state.pools.length));
      }
    }

    // Mark only endangered lanes whose one-use cart is already gone.
    if (state.phase === "wave") {
      for (const cart of state.gaadiyaas) {
        if (cart.active || !state.spirits.some(e => e.row === cart.row && e.wx < 1.7)) continue;
        const p = project(-0.8, 0, (cart.row + 0.5) * cfg.CELL_Z);
        ctx.save();
        ctx.fillStyle = "#9c2916";
        ctx.strokeStyle = "#ffe596";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fff3bd";
        ctx.textAlign = "center";
        ctx.font = "bold 14px sans-serif";
        ctx.fillText("!", p.x, p.y + 5);
        ctx.restore();
      }
    }

    /* Live Iloshi Fathi lane-sweep highlight */
    if ((state.phase === "prep" || state.phase === "wave") && state.selectedTool === "broom") {
      const hoverRow = state.dragTool ? (state.hoverCell?.row ?? -1) : state.hoverPoint && state.hoverPoint.y >= 0
        ? screenToRow(state.hoverPoint.y, state.hoverPoint.x)
        : -1;
      const targetRow = hoverRow >= 0 ? hoverRow : (state.keyCursor.visible ? state.keyCursor.row : -1);
      if (targetRow >= 0 && targetRow < cfg.ROWS) {
        const z0 = targetRow * cfg.CELL_Z;
        const z1 = (targetRow + 1) * cfg.CELL_Z;
        fillQuad3D(ctx, [0, 0.01, z0], [cfg.COLS, 0.01, z0], [cfg.COLS, 0.01, z1], [0, 0.01, z1], "rgba(248, 198, 86, 0.26)");
        strokeQuad3D(ctx, [0, 0.01, z0], [cfg.COLS, 0.01, z0], [cfg.COLS, 0.01, z1], [0, 0.01, z1], "#ffe28a", 1.4);
      }
    }

    /* Live hovered/focused cell highlight (PvZ lane guide + luminous cell rim) */
    const activeCell = state.hoverCell || (state.keyCursor.visible ? state.keyCursor : null);
    if (activeCell && (state.phase === "prep" || state.phase === "wave") && state.selectedTool !== "broom") {
      const r = activeCell.row;
      const c = activeCell.col;
      const z0 = r * cfg.CELL_Z;
      const z1 = (r + 1) * cfg.CELL_Z;
      const x0 = c * cfg.CELL_X;
      const x1 = (c + 1) * cfg.CELL_X;
      const occupied = !!state.grid[r][c];
      let fill = "rgba(255, 224, 134, 0.28)";
      let stroke = "#fff2a8";
      let outerGlow = "rgba(255, 212, 92, 0.55)";
      if (state.selectedTool === "udhali") {
        fill = occupied ? "rgba(196, 52, 36, 0.30)" : "rgba(180, 160, 130, 0.14)";
        stroke = occupied ? "#ff7a64" : "#c8b398";
        outerGlow = occupied ? "rgba(220, 62, 42, 0.45)" : "rgba(180, 160, 130, 0.22)";
      } else if (AG.placementIssue(state, r, c, state.selectedTool)) {
        fill = "rgba(196, 52, 36, 0.26)";
        stroke = "#ff7860";
        outerGlow = "rgba(210, 56, 38, 0.42)";
      } else {
        const def = AG.PLANT_DEFS[state.selectedTool];
        const focus = cellToWorldCenter(r, c);
        const left = def.blastRadiusX ? Math.max(0, focus.x - def.blastRadiusX) : 0;
        const right = def.blastRadiusX ? Math.min(totalX, focus.x + def.blastRadiusX) : totalX;
        const back = def.blastRadiusZ ? Math.max(0, focus.z - def.blastRadiusZ) : z0;
        const front = def.blastRadiusZ ? Math.min(cfg.ROWS * cfg.CELL_Z, focus.z + def.blastRadiusZ) : z1;
        const zone = [[left, 0.008, back], [right, 0.008, back], [right, 0.008, front], [left, 0.008, front]];
        fillQuad3D(ctx, ...zone, def.instant || def.triggerRange ? "rgba(255, 101, 12, 0.31)" : "rgba(255, 236, 174, 0.09)");
        if (def.instant || def.triggerRange) strokeQuad3D(ctx, ...zone, "#ffcf61", 1.35);
      }
      fillQuad3D(ctx, [x0, 0.01, z0], [x1, 0.01, z0], [x1, 0.01, z1], [x0, 0.01, z1], fill);
      strokeQuad3D(ctx, [x0, 0.01, z0], [x1, 0.01, z0], [x1, 0.01, z1], [x0, 0.01, z1], outerGlow, 3.0);
      strokeQuad3D(ctx, [x0, 0.01, z0], [x1, 0.01, z0], [x1, 0.01, z1], [x0, 0.01, z1], stroke, 1.35);
    }

    if (state.errorCellFlash && state.errorCellFlash.timer > 0) {
      const er = state.errorCellFlash.row;
      const ec = state.errorCellFlash.col;
      fillQuad3D(
        ctx,
        [ec, 0.02, er * cfg.CELL_Z], [ec + 1, 0.02, er * cfg.CELL_Z],
        [ec + 1, 0.02, (er + 1) * cfg.CELL_Z], [ec, 0.02, (er + 1) * cfg.CELL_Z],
        "rgba(205, 52, 36, 0.36)"
      );
    }
  }

  /* ------------------------------------------------------------------------
     4. Low Dry-Stacked Coral Wall (coral-morning-v1: True 3D Flat Stone Masses)
     Two staggered courses of broad interlocking coral stones resting on locked
     ground footing wy = 0 (zWallBack = -0.56 .. zWallFront = -0.22).
     Flat fills only: zero brick stamps, outlines, noise, or holes.
     ------------------------------------------------------------------------ */
  function drawBackCoralWall3D(ctx) {
    const zB = GEOM.zWallBack;
    const zF = GEOM.zWallFront;
    const topCols  = [VAL.v4CoralTop, VAL.v4CoralTopMid, VAL.v4CoralTopWarm];
    const faceCols = [VAL.v4CoralFace, VAL.v4CoralFaceMid, VAL.v4CoralFaceWarm];
    const camX = CAM.baseX + CAM.panX;

    /* Course 1: Continuous solid lower foundation stones (wy = 0.00 .. 0.20)
       Guarantees exact wy = 0 ground footing & zero holes across full width. */
    const baseStones = GEOM.wallBaseStones;
    for (let i = 0; i < baseStones.length; i++) {
      const b = baseStones[i];
      fillQuad3D(
        ctx,
        [b.x0, 0.20, zF],
        [b.x1, 0.20, zF],
        [b.x1, 0.0,  zF],
        [b.x0, 0.0,  zF],
        faceCols[b.tone]
      );
    }

    /* Course 2: Broad interlocking upper coral stone masses with shallow
       irregular crests (h = 0.28..0.37) and honest camera-facing step end-faces. */
    const segs = GEOM.wallSegs;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      /* Gently sloped flat top stone facet */
      fillQuad3D(
        ctx,
        [s.x0, s.hL, zB],
        [s.x1, s.hR, zB],
        [s.x1, s.hR, zF],
        [s.x0, s.hL, zF],
        topCols[s.top]
      );
      /* Upper course front stone face (interlocks cleanly over Course 1 at yBase <= 0.18) */
      fillQuad3D(
        ctx,
        [s.x0, s.hL,    zF],
        [s.x1, s.hR,    zF],
        [s.x1, s.yBase, zF],
        [s.x0, s.yBase, zF],
        faceCols[s.face]
      );
    }

    /* Camera-facing 3D stone step end-faces where neighboring cap stones differ in height */
    for (let i = 0; i < segs.length - 1; i++) {
      const left = segs[i];
      const right = segs[i + 1];
      const xJoin = left.x1;
      if (xJoin < camX && left.hR > right.hL + 0.015) {
        /* Left stone is taller & left of camera: exposes its +X shaded end-face */
        fillQuad3D(
          ctx,
          [xJoin, left.hR,  zB],
          [xJoin, left.hR,  zF],
          [xJoin, right.hL, zF],
          [xJoin, right.hL, zB],
          VAL.v4CoralEnd
        );
      } else if (xJoin > camX && right.hL > left.hR + 0.015) {
        /* Right stone is taller & right of camera: exposes its -X shaded end-face */
        fillQuad3D(
          ctx,
          [xJoin, right.hL, zB],
          [xJoin, right.hL, zF],
          [xJoin, left.hR,  zF],
          [xJoin, left.hR,  zB],
          VAL.v4CoralEnd
        );
      }
    }
  }

  /* ------------------------------------------------------------------------
     5. World-Space Stepped Coral Porch Plinth, Terrace & Veranda Back Shell
     Every plane is projected through live project(wx, wy, wz).
     ------------------------------------------------------------------------ */
  function drawVerandaBaseAndWalls3D(ctx) {
    const z0 = GEOM.zWallFront;
    const zSplit = GEOM.zPavFront;
    const z1 = GEOM.zTerraceFront;

    /* 5A. Unified Stepped Coral Porch Plinth & Real 2-Step Staircase (wy = 0.36 -> 0.24 -> 0.12 -> 0.00)
       Grounded cleanly onto wy = 0 along locked xStepFoot (-0.82) with a slim contact shadow strip. */
    fillQuad3D(
      ctx,
      [GEOM.xStepFoot, 0.0, z0],
      [GEOM.xStepFoot + 0.08, 0.0, z0],
      [GEOM.xStepFoot + 0.08, 0.0, z1],
      [GEOM.xStepFoot, 0.0, z1],
      "rgba(20, 14, 22, 0.22)"
    );

    /* Main porch floor (wy = porchH = 0.36): warm amber under veranda, gentle warm-dusk continuation on front terrace */
    fillQuad3D(
      ctx,
      [GEOM.xWall, GEOM.porchH, z0],
      [GEOM.xPorchEdge, GEOM.porchH, z0],
      [GEOM.xPorchEdge, GEOM.porchH, zSplit],
      [GEOM.xWall, GEOM.porchH, zSplit],
      VAL.v4PorchFloorLit
    );
    fillQuad3D(
      ctx,
      [GEOM.xWall, GEOM.porchH, zSplit],
      [GEOM.xPorchEdge, GEOM.porchH, zSplit],
      [GEOM.xPorchEdge, GEOM.porchH, z1],
      [GEOM.xWall, GEOM.porchH, z1],
      VAL.v4PorchFloorOpen
    );

    /* Riser 1 (wx = xPorchEdge = -1.18, wy = 0.36 -> 0.24) */
    fillQuad3D(
      ctx,
      [GEOM.xPorchEdge, GEOM.porchH, z0],
      [GEOM.xPorchEdge, GEOM.porchH, zSplit],
      [GEOM.xPorchEdge, GEOM.step1H, zSplit],
      [GEOM.xPorchEdge, GEOM.step1H, z0],
      VAL.v4StepRiser1Lit
    );
    fillQuad3D(
      ctx,
      [GEOM.xPorchEdge, GEOM.porchH, zSplit],
      [GEOM.xPorchEdge, GEOM.porchH, z1],
      [GEOM.xPorchEdge, GEOM.step1H, z1],
      [GEOM.xPorchEdge, GEOM.step1H, zSplit],
      VAL.v4StepRiser1Open
    );

    /* Step 1 tread (wx = -1.18..-1.00, wy = 0.24) */
    fillQuad3D(
      ctx,
      [GEOM.xPorchEdge, GEOM.step1H, z0],
      [GEOM.xStepMid, GEOM.step1H, z0],
      [GEOM.xStepMid, GEOM.step1H, zSplit],
      [GEOM.xPorchEdge, GEOM.step1H, zSplit],
      VAL.v4Step1TopLit
    );
    fillQuad3D(
      ctx,
      [GEOM.xPorchEdge, GEOM.step1H, zSplit],
      [GEOM.xStepMid, GEOM.step1H, zSplit],
      [GEOM.xStepMid, GEOM.step1H, z1],
      [GEOM.xPorchEdge, GEOM.step1H, z1],
      VAL.v4Step1TopOpen
    );

    /* Riser 2 (wx = xStepMid = -1.00, wy = 0.24 -> 0.12) */
    fillQuad3D(
      ctx,
      [GEOM.xStepMid, GEOM.step1H, z0],
      [GEOM.xStepMid, GEOM.step1H, zSplit],
      [GEOM.xStepMid, GEOM.step2H, zSplit],
      [GEOM.xStepMid, GEOM.step2H, z0],
      VAL.v4StepRiser2Lit
    );
    fillQuad3D(
      ctx,
      [GEOM.xStepMid, GEOM.step1H, zSplit],
      [GEOM.xStepMid, GEOM.step1H, z1],
      [GEOM.xStepMid, GEOM.step2H, z1],
      [GEOM.xStepMid, GEOM.step2H, zSplit],
      VAL.v4StepRiser2Open
    );

    /* Step 2 tread (wx = -1.00..-0.82, wy = 0.12) */
    fillQuad3D(
      ctx,
      [GEOM.xStepMid, GEOM.step2H, z0],
      [GEOM.xStepFoot, GEOM.step2H, z0],
      [GEOM.xStepFoot, GEOM.step2H, zSplit],
      [GEOM.xStepMid, GEOM.step2H, zSplit],
      VAL.v4Step2TopLit
    );
    fillQuad3D(
      ctx,
      [GEOM.xStepMid, GEOM.step2H, zSplit],
      [GEOM.xStepFoot, GEOM.step2H, zSplit],
      [GEOM.xStepFoot, GEOM.step2H, z1],
      [GEOM.xStepMid, GEOM.step2H, z1],
      VAL.v4Step2TopOpen
    );

    /* Bottom kerb riser meeting yard ground wy = 0 cleanly along locked xStepFoot (-0.82) */
    fillQuad3D(
      ctx,
      [GEOM.xStepFoot, GEOM.step2H, z0],
      [GEOM.xStepFoot, GEOM.step2H, zSplit],
      [GEOM.xStepFoot, 0.0, zSplit],
      [GEOM.xStepFoot, 0.0, z0],
      VAL.v4StepKerbLit
    );
    fillQuad3D(
      ctx,
      [GEOM.xStepFoot, GEOM.step2H, zSplit],
      [GEOM.xStepFoot, GEOM.step2H, z1],
      [GEOM.xStepFoot, 0.0, z1],
      [GEOM.xStepFoot, 0.0, zSplit],
      VAL.v4StepKerbOpen
    );

    /* Front +Z end-caps of porch & both coral steps at zTerraceFront (6.32) */
    fillQuad3D(
      ctx,
      [GEOM.xWall, GEOM.porchH, z1],
      [GEOM.xPorchEdge, GEOM.porchH, z1],
      [GEOM.xPorchEdge, 0.0, z1],
      [GEOM.xWall, 0.0, z1],
      VAL.v4StepCap
    );
    fillQuad3D(
      ctx,
      [GEOM.xPorchEdge, GEOM.step1H, z1],
      [GEOM.xStepMid, GEOM.step1H, z1],
      [GEOM.xStepMid, 0.0, z1],
      [GEOM.xPorchEdge, 0.0, z1],
      VAL.v4StepCap
    );
    fillQuad3D(
      ctx,
      [GEOM.xStepMid, GEOM.step2H, z1],
      [GEOM.xStepFoot, GEOM.step2H, z1],
      [GEOM.xStepFoot, 0.0, z1],
      [GEOM.xStepMid, 0.0, z1],
      VAL.v4StepCap
    );

    /* 5B. Warm coral-stone garden wing wall extending smoothly from veranda front (zSplit..z1) */
    fillBox3D(
      ctx,
      GEOM.xHouseBack, GEOM.xWall,
      GEOM.porchH, GEOM.parapetH,
      zSplit, z1,
      VAL.v3ParapetTop,
      VAL.v3ParapetFace,
      VAL.v4StepCap
    );

    /* 5C. Covered Veranda Inner Wall (wx = xWall, wz = zPavBack..zPavFront) */
    /* Main warm ochre-coral veranda wall plane */
    fillQuad3D(
      ctx,
      [GEOM.xWall, GEOM.wallTopH, GEOM.zPavBack],
      [GEOM.xWall, GEOM.wallTopH, GEOM.zPavFront],
      [GEOM.xWall, GEOM.porchH, GEOM.zPavFront],
      [GEOM.xWall, GEOM.porchH, GEOM.zPavBack],
      VAL.v5VerandaWall
    );
    /* Crisp shaded under-eave upper wall band directly below the tucked house roof */
    fillQuad3D(
      ctx,
      [GEOM.xWall + 0.005, GEOM.wallTopH, GEOM.zPavBack],
      [GEOM.xWall + 0.005, GEOM.wallTopH, GEOM.zPavFront],
      [GEOM.xWall + 0.005, GEOM.wallTopH - 0.38, GEOM.zPavFront],
      [GEOM.xWall + 0.005, GEOM.wallTopH - 0.38, GEOM.zPavBack],
      VAL.v5VerandaUnderEave
    );
    /* Warm sunlit amber pocket framing veranda window, lantern & bench (flat shape, no glow) */
    fillQuad3D(
      ctx,
      [GEOM.xWall + 0.008, 2.74, 0.56],
      [GEOM.xWall + 0.008, 2.74, 2.02],
      [GEOM.xWall + 0.008, GEOM.porchH, 2.02],
      [GEOM.xWall + 0.008, GEOM.porchH, 0.56],
      VAL.v5VerandaCore
    );
    /* Base coral plinth skirting band along inner wall tying wall cleanly into porch slab */
    fillQuad3D(
      ctx,
      [GEOM.xWall + 0.01, GEOM.porchH + 0.20, GEOM.zPavBack],
      [GEOM.xWall + 0.01, GEOM.porchH + 0.20, GEOM.zPavFront],
      [GEOM.xWall + 0.01, GEOM.porchH, GEOM.zPavFront],
      [GEOM.xWall + 0.01, GEOM.porchH, GEOM.zPavBack],
      VAL.v4PedestalFace
    );
    /* Front return wall closing house volume cleanly at zPavFront, with matching coral base plinth */
    fillQuad3D(
      ctx,
      [GEOM.xHouseBack, GEOM.wallTopH, GEOM.zPavFront],
      [GEOM.xWall, GEOM.wallTopH, GEOM.zPavFront],
      [GEOM.xWall, GEOM.parapetH, GEOM.zPavFront],
      [GEOM.xHouseBack, GEOM.parapetH, GEOM.zPavFront],
      VAL.v3WallShade
    );
    fillQuad3D(
      ctx,
      [GEOM.xHouseBack, GEOM.parapetH, GEOM.zPavFront],
      [GEOM.xWall, GEOM.parapetH, GEOM.zPavFront],
      [GEOM.xWall, GEOM.porchH, GEOM.zPavFront],
      [GEOM.xHouseBack, GEOM.porchH, GEOM.zPavFront],
      VAL.v3ParapetFace
    );

    /* 5D. World-space carved window opening on veranda inner wall (fully open, wz = 1.24..1.90, wy = 1.28..2.18) */
    fillQuad3D(
      ctx,
      [GEOM.xWall + 0.015, 2.18, 1.24],
      [GEOM.xWall + 0.015, 2.18, 1.90],
      [GEOM.xWall + 0.015, 1.28, 1.90],
      [GEOM.xWall + 0.015, 1.28, 1.24],
      VAL.v2WoodDark
    );
    fillQuad3D(
      ctx,
      [GEOM.xWall + 0.02, 2.09, 1.31],
      [GEOM.xWall + 0.02, 2.09, 1.83],
      [GEOM.xWall + 0.02, 1.37, 1.83],
      [GEOM.xWall + 0.02, 1.37, 1.31],
      "#361f1b"
    );
    /* Simple flat timber window cross-mullions (vertical + horizontal bars, no ornament) */
    fillQuad3D(
      ctx,
      [GEOM.xWall + 0.024, 2.09, 1.54],
      [GEOM.xWall + 0.024, 2.09, 1.60],
      [GEOM.xWall + 0.024, 1.37, 1.60],
      [GEOM.xWall + 0.024, 1.37, 1.54],
      VAL.v2WoodLit
    );
    fillQuad3D(
      ctx,
      [GEOM.xWall + 0.024, 1.76, 1.31],
      [GEOM.xWall + 0.024, 1.76, 1.83],
      [GEOM.xWall + 0.024, 1.70, 1.83],
      [GEOM.xWall + 0.024, 1.70, 1.31],
      VAL.v2WoodLit
    );

    /* 5E. World-space wooden veranda bench seated squarely on wy = porchH (wz = 0.72..1.92) */
    /* Backrest */
    fillBox3D(
      ctx,
      GEOM.xWall + 0.02, GEOM.xWall + 0.09,
      GEOM.porchH + 0.34, GEOM.porchH + 0.72,
      0.72, 1.92,
      VAL.v2WoodLit, VAL.v2WoodDark, VAL.v1PostFront
    );
    /* Seat plank */
    fillBox3D(
      ctx,
      GEOM.xWall + 0.02, GEOM.xWall + 0.42,
      GEOM.porchH + 0.26, GEOM.porchH + 0.36,
      0.72, 1.92,
      VAL.v2WoodLit, VAL.v2WoodDark, VAL.v1PostFront
    );
    /* Front legs resting solidly on wy = porchH */
    fillBox3D(ctx, GEOM.xWall + 0.34, GEOM.xWall + 0.41, GEOM.porchH, GEOM.porchH + 0.26, 0.78, 0.90, null, VAL.v2WoodDark, VAL.v1PostFront);
    fillBox3D(ctx, GEOM.xWall + 0.34, GEOM.xWall + 0.41, GEOM.porchH, GEOM.porchH + 0.26, 1.74, 1.86, null, VAL.v2WoodDark, VAL.v1PostFront);

    /* Matching warm coral corner pier anchoring the front corner of the stepped terrace */
    fillBox3D(
      ctx,
      GEOM.xPostCenter - 0.10, GEOM.xPostCenter + 0.10,
      GEOM.porchH, GEOM.porchH + 0.40,
      GEOM.zTerraceFront - 0.24, GEOM.zTerraceFront - 0.04,
      VAL.v4PedestalTop, VAL.v4PedestalFace, VAL.v4StepCap
    );
  }

  /* ------------------------------------------------------------------------
     5F. Shallow Hipped Open-Porch Roof Canopy (alignment-v1)
     Reads cleanly as a shallow pitched 3D roof over an open porch: distinct
     lit yard slope, darker front hip slope meeting at a visible hip peak,
     slim overhanging terracotta drip lip, and shadowed timber fascia beam
     visibly carried by all 3 post capitals (roof band <=18% desktop & phone).
     ------------------------------------------------------------------------ */
  function drawVerandaRoof3D(ctx) {
    /* 1. Front timber cross-tie beam bridging front post cleanly back to inner wall */
    fillBox3D(
      ctx,
      GEOM.xWall, GEOM.xPostCenter + 0.05,
      GEOM.eaveBeamBot, GEOM.eaveFasciaH,
      GEOM.zPavFront - 0.10, GEOM.zPavFront,
      null, VAL.v1Beam, VAL.v1PostFront
    );

    /* 2. Continuous slim dark-timber eave beam visibly seated on all 3 post capitals */
    fillBox3D(
      ctx,
      GEOM.xPostCenter - 0.06, GEOM.xPostCenter + 0.06,
      GEOM.eaveBeamBot, GEOM.eaveFasciaH,
      GEOM.zPavBack, GEOM.zPavFront,
      null, VAL.v1Beam, VAL.v1PostFront
    );

    /* 3. Shadowed overhanging eave soffit lip projecting slightly past post beam */
    fillQuad3D(
      ctx,
      [GEOM.xPostCenter + 0.04, GEOM.eaveFasciaH, GEOM.zRoofBack],
      [GEOM.xEave, GEOM.eaveFasciaH, GEOM.zRoofBack],
      [GEOM.xEave, GEOM.eaveFasciaH, GEOM.zRoofFront],
      [GEOM.xPostCenter + 0.04, GEOM.eaveFasciaH, GEOM.zRoofFront],
      VAL.v1PostFront
    );

    /* 4. Shallow hipped terracotta roof planes (distinct value split across hip crease) */
    /* Rear roof slope behind ridge (off-left) */
    fillQuad3D(
      ctx,
      [GEOM.xHouseBack, GEOM.ridgeH - 0.08, GEOM.zRoofBack],
      [GEOM.xRidge,     GEOM.ridgeH,        GEOM.zRoofBack],
      [GEOM.xRidge,     GEOM.ridgeH,        GEOM.zHipFront],
      [GEOM.xHouseBack, GEOM.ridgeH - 0.08, GEOM.zHipFront],
      "#5b221d"
    );
    /* Main sunlit yard-facing sloped roof plane */
    fillQuad3D(
      ctx,
      [GEOM.xRidge, GEOM.ridgeH, GEOM.zRoofBack],
      [GEOM.xEave,  GEOM.eaveH,  GEOM.zRoofBack],
      [GEOM.xEave,  GEOM.eaveH,  GEOM.zRoofFront],
      [GEOM.xRidge, GEOM.ridgeH, GEOM.zHipFront],
      VAL.v2RoofTop
    );
    /* Shaded front hip bevel (clear tonal separation from yard slope gives 3D roof read) */
    fillQuad3D(
      ctx,
      [GEOM.xHouseBack, GEOM.ridgeH - 0.08, GEOM.zHipFront],
      [GEOM.xRidge,     GEOM.ridgeH,        GEOM.zHipFront],
      [GEOM.xEave,      GEOM.eaveH,         GEOM.zRoofFront],
      [GEOM.xHouseBack, GEOM.eaveH - 0.02,  GEOM.zRoofFront],
      VAL.v2RoofGable
    );
    /* Crisp slim overhanging eave drip trim along both yard eave & front return */
    fillQuad3D(
      ctx,
      [GEOM.xEave, GEOM.eaveH, GEOM.zRoofBack],
      [GEOM.xEave, GEOM.eaveH, GEOM.zRoofFront],
      [GEOM.xEave, GEOM.eaveFasciaH, GEOM.zRoofFront],
      [GEOM.xEave, GEOM.eaveFasciaH, GEOM.zRoofBack],
      VAL.v2RoofTrim
    );
    fillQuad3D(
      ctx,
      [GEOM.xHouseBack, GEOM.eaveH - 0.02, GEOM.zRoofFront],
      [GEOM.xEave,      GEOM.eaveH,        GEOM.zRoofFront],
      [GEOM.xEave,      GEOM.eaveFasciaH,  GEOM.zRoofFront],
      [GEOM.xHouseBack, GEOM.eaveFasciaH - 0.02, GEOM.zRoofFront],
      "#652721"
    );
  }

  /* ------------------------------------------------------------------------
     6. Combined Depth-Sorted (wz) Draw Pass:
        Veranda Posts (with Capitals), Hanging Lantern, Gaadiyaas, Plants, Spirits
     ------------------------------------------------------------------------ */
  /* Render-only acting, pivoted on the original ground point. The game
     timers cue movement without changing physics, costs or attack timing. */
  const quietPlants = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)");
  const actingClamp = x => Math.max(0, Math.min(1, x));
  function plantActing(pl, time) {
    if (quietPlants && quietPlants.matches) return {sx:1,sy:1,shear:0};
    const t = time + (pl.bobPhase || 0);
    const p = span => actingClamp(pl.animTimer / span);
    let sx=1, sy=1, shear=0;
    switch (pl.type) {
      case "mirihi": {
        const bloom=p(.65), sway=Math.sin(t*2.45);
        sx += .028*sway-.071*bloom; sy += -.028*sway+.135*bloom;
        shear = .058*Math.sin(t*2.18)-.023*bloom;
        break;
      }
      case "ruh": {
        shear = .043*Math.sin(t*1.42);
        if (pl.animState === "windup") {
          const wind=1-actingClamp(pl.windupTimer/.18);
          shear += .25*wind*wind; sy -= .087*wind*wind;
        } else if (pl.animState === "throw") {
          const out=p(.24);
          shear += -.271*out*out+.064*Math.sin((1-out)*Math.PI*2.1)*out;
          sy += .045*out;
        }
        break;
      }
      case "kashikeyo": {
        const brace=p(.28), wear=1-pl.hp/Math.max(1,pl.maxHp);
        sx += .016*Math.sin(t*1.65)+.185*brace; sy -= .025*wear+.134*brace;
        shear = .013*Math.sin(t*1.5)-.047*brace;
        break;
      }
      case "bilamagu": {
        const snap=p(.25), flutter=Math.sin(t*2.6)+.32*Math.sin(t*4.1);
        shear = .053*flutter-.221*snap*snap+.048*Math.sin((1-snap)*Math.PI*2)*snap;
        sy += -.012*flutter+.059*snap;
        break;
      }
      case "mirus": {
        // Each shot refreshes animTimer, so the short recoil reads twice.
        const recoil=p(.22), breath=(1+Math.sin(t*2.7))*.5;
        const gather=!recoil&&pl.burstLeft>0 ? .068 : 0;
        sx += .018*breath+.139*recoil+gather;
        sy -= .015*breath+.103*recoil+gather*.8;
        shear = .018*Math.sin(t*2.22)+gather-.078*recoil*recoil;
        break;
      }
      case "banbukeyo": {
        const lift=p(.35), settle=Math.sin((1-lift)*Math.PI*2)*lift;
        shear = .027*Math.sin(t*1.3)-.16*lift+.143*settle;
        sy += .016*Math.sin(t*1.47)+.13*lift-.052*settle; sx -= .051*lift;
        break;
      }
      case "dhunburi": {
        const fuse=actingClamp(1-(pl.fuseTimer||0)/AG.PLANT_DEFS.dhunburi.fuseTime);
        const tremor=Math.sin(t*(8+21*fuse)) * (.52+.48*Math.sin(t*3)**2);
        sx += .10*fuse+tremor*.022*fuse; sy -= .06*fuse-tremor*.035*fuse;
        shear=.03*tremor+.115*tremor*fuse;
        break;
      }
    }
    return {sx,sy,shear};
  }
  function drawActingPlant(ctx,img,ax,ay,x,y,scale,acting) {
    const dw=Math.max(1,Math.round(img.width*scale)), dh=Math.max(1,Math.round(img.height*scale));
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.translate(Math.round(x),Math.round(y));
    ctx.transform(acting.sx,0,acting.shear,acting.sy,0,0);
    ctx.drawImage(img,Math.round(-ax*scale),Math.round(-ay*scale),dw,dh);
    ctx.restore();
  }


  const CART_R = 0.24;
  const CART_HALF_TRACK = 0.26;
  const CART_REAR = -0.33;
  const CART_FRONT = 0.40;
  const CART_TILLER_LEN = 0.59;

  /* Planting squash-and-stretch thump, shared by the plant and its shadow. */
  const popOut = { sx: 1, sy: 1 };
  function plantPop(pl, quiet) {
    popOut.sx = 1; popOut.sy = 1;
    if (pl.spawnPop > 0 && !quiet) {
      const u = 1 - pl.spawnPop; // 0 -> 1 over ~0.30s
      const wave = Math.sin(u * Math.PI * 2.0) * (1 - u);
      popOut.sx = 1 + 0.24 * Math.exp(-u * 5) - 0.16 * wave;
      popOut.sy = 1 - 0.22 * Math.exp(-u * 5) + 0.19 * wave;
    }
    return popOut;
  }

  /* Health pills show for a few seconds after the last change, then fade away. */
  const hpSeen = new WeakMap();
  function hpPillAlpha(unit, value, t) {
    let rec = hpSeen.get(unit);
    if (!rec) { rec = { v: value, at: t }; hpSeen.set(unit, rec); }
    else if (rec.v !== value) { rec.v = value; rec.at = t; }
    else if (t < rec.at) rec.at = t;
    return Math.max(0, Math.min(1, 1 - (t - rec.at - 2.8) / 0.7));
  }

  /* ------------------------------------------------------------------------
     6S. Cast shadows and ground light (src/fx.js). One pass under every unit:
         each rig is drawn again, sheared flat away from the light of the
         current time of day, then the whole layer is multiplied onto the yard.
     ------------------------------------------------------------------------ */
  /* Ground shadows: a soft oval right under each unit's feet (FX.shadowBlob). Plants and
     parked carts stand still, so their ovals live in one layer that is laid down again
     only when a plant comes or goes (FX.shadowLayer). Sizes start from the old hard ovals' sizes, a little bigger. */
  const PLANT_OVAL = { rx: 0.46, rz: 0.27 };
  const CART_OVAL = { rx: 0.56, rz: 0.32 };
  const SPIRIT_OVAL = { w: 0.95, rz: 0.31 };  /* rx = the spirit's width times w */

  /* Everything that stands still this frame, for the standing layer. */
  function standingOvals(state, quiet) {
    const list = [];
    for (let i = 0; i < state.gaadiyaas.length; i++) {
      const g = state.gaadiyaas[i];
      if (!g.active || g.rolling) continue;
      list.push({ wx: g.wx, wz: g.wz, rx: CART_OVAL.rx, rz: CART_OVAL.rz, a: 0.8 });
    }
    for (let i = 0; i < state.plants.length; i++) {
      const pl = state.plants[i];
      const pop = plantPop(pl, quiet);
      if (pop.sx !== 1 || pop.sy !== 1) continue;
      const usz = AG.unitSize(pl.type);
      list.push({ wx: pl.wx, wz: pl.wz, rx: PLANT_OVAL.rx * usz, rz: PLANT_OVAL.rz * usz, a: 1 });
    }
    return list;
  }

  function drawCastShadows(ctx, state, sprites, painted) {
    const FX = AG.FX;
    if (!FX || FX.shadowState.off) return;
    const t = state.time;
    const quiet = Boolean(quietPlants && quietPlants.matches);
    const view = AG.VIEW || { padL: 0, padR: 0 };
    const light = painted && AG.Backdrop && AG.Backdrop.light ? AG.Backdrop.light() : null;
    /* shadows only fall on the yard: from just behind the back row down to the bottom edge */
    const g0 = project(0, 0, -0.35);
    const yTop = Math.max(0, Math.floor(g0.y) - 4);
    FX.shadowBegin(scrollPx() - view.padL - 6, yTop, AG.CONFIG.PIXEL_W + view.padL + view.padR + 12, AG.CONFIG.PIXEL_H - yTop, light);

    /* A fingerprint of what stands where. While it stays the same, the standing layer is reused. */
    let sig = Math.imul(Math.round(g0.x * 8), 31) + Math.round(g0.scale * 64) | 0;
    for (let i = 0; i < state.gaadiyaas.length; i++) {
      const g = state.gaadiyaas[i];
      if (g.active && !g.rolling) sig = Math.imul(sig, 31) + 3 + i * 7 + Math.round(g.wx * 50) | 0;
    }
    for (let i = 0; i < state.plants.length; i++) {
      const pl = state.plants[i];
      const pop = plantPop(pl, quiet);
      if (pop.sx !== 1 || pop.sy !== 1) continue;
      sig = Math.imul(sig, 31) + (pl.id | 0) * 13 + pl.type.length * 5 + pl.type.charCodeAt(0) + Math.round(AG.unitSize(pl.type) * 1000) | 0;
    }
    if (!FX.shadowLayer(sig)) FX.shadowLayerBuild(project, standingOvals(state, quiet), sig);

    /* Things that move get their oval each frame. */
    for (let i = 0; i < state.gaadiyaas.length; i++) {
      const g = state.gaadiyaas[i];
      if (g.active && g.rolling) FX.shadowBlob(project, g.wx, 0, g.wz, CART_OVAL.rx, CART_OVAL.rz, 0.8);
    }

    for (let i = 0; i < state.plants.length; i++) {
      const pl = state.plants[i];
      const pop = plantPop(pl, quiet);
      if (pop.sx === 1 && pop.sy === 1) continue;
      /* a plant popping out of the ground: its oval squashes and stretches with it */
      const usz = AG.unitSize(pl.type);
      FX.shadowBlob(project, pl.wx, 0, pl.wz, PLANT_OVAL.rx * usz * pop.sx, PLANT_OVAL.rz * usz * Math.min(1.2, pop.sx), 1);
    }

    for (let i = 0; i < state.spirits.length; i++) {
      const e = state.spirits[i];
      const def = AG.SPIRIT_DEFS[e.type];
      const wy = e.vaultTimer > 0 ? Math.sin((e.vaultTimer / def.vaultDuration) * Math.PI) * def.vaultHeight : 0;
      const usz = AG.unitSize(e.type);
      FX.shadowBlob(project, e.wx, wy, e.wz, def.width * SPIRIT_OVAL.w * usz, SPIRIT_OVAL.rz * usz, 1);
    }

    const ghosts = state.spiritGhosts || [];
    for (let i = 0; i < ghosts.length; i++) {
      const g = ghosts[i];
      const def = AG.SPIRIT_DEFS[g.type];
      if (!def) continue;
      const usz = AG.unitSize(g.type);
      const d = Math.min(1, g.dying || 0);
      FX.shadowBlob(project, g.wx, 0, g.wz, def.width * SPIRIT_OVAL.w * usz, SPIRIT_OVAL.rz * usz, Math.max(0, 1 - d * d));
    }

    for (let i = 0; i < state.projectiles.length; i++) {
      const pr = state.projectiles[i];
      const big = pr.kind === "banbukeyo" || pr.kind === "kaashi";
      const fade = pr.rebound ? Math.max(0, Math.min(1, (pr.rebound.duration - (pr.rebound.age || 0)) / 0.17)) : 1;
      FX.shadowBlob(project, pr.wx, pr.wy, pr.wz, big ? 0.16 : 0.12, big ? 0.12 : 0.10, fade * 0.9);
    }

    FX.shadowEnd(ctx, t);

    /* The Iru lights the sand under it. */
    const pool = light && light.pool ? light.pool : [255, 226, 150];
    for (let i = 0; i < state.irus.length; i++) {
      const orb = state.irus[i];
      if (orb.collecting) continue;
      const near = Math.max(0, Math.min(1, 1 - (orb.wy - 0.3) / 2.4));
      if (near <= 0) continue;
      const blink = orb.life < 2 ? 0.6 : 1;
      FX.lightPool(ctx, project, orb.wx, orb.wz, (orb.value >= 50 ? 0.74 : 0.62) * (1.3 - 0.3 * near), 0.62 * near * near * blink, pool);
    }
  }

  function renderDepthSortedWorldAndEntities(ctx, state, sprites, painted) {
    const drawList = [];
    const t = state.time;
    const quiet = Boolean(quietPlants && quietPlants.matches);

    /* 6.0 Veranda Timber Posts, Capitals & Warm Coral Pedestals (depth-sorted in same wz list) */
    /* (skipped when the painted backdrop supplies the house and porch) */
    for (let i = 0; i < (painted ? 0 : GEOM.postZs.length); i++) {
      const pz = GEOM.postZs[i];
      drawList.push({
        wz: pz,
        prio: 0,
        draw: function () {
          /* Warm coral pedestal resting squarely on porch floor wy = porchH */
          fillBox3D(
            ctx,
            GEOM.xPostCenter - 0.10, GEOM.xPostCenter + 0.10,
            GEOM.porchH, GEOM.pedestalH,
            pz - 0.10, pz + 0.10,
            VAL.v4PedestalTop, VAL.v4PedestalFace, VAL.v4StepCap
          );
          /* Timber post shaft rising from pedestalH straight to the eave beam */
          fillBox3D(
            ctx,
            GEOM.xPostCenter - 0.06, GEOM.xPostCenter + 0.06,
            GEOM.pedestalH, GEOM.eaveBeamBot,
            pz - 0.06, pz + 0.06,
            null, VAL.v1PostSide, VAL.v1PostFront
          );
          /* Flat stepped timber post capital / corbel visibly joining post top into the slim fascia beam */
          fillBox3D(
            ctx,
            GEOM.xPostCenter - 0.08, GEOM.xPostCenter + 0.08,
            GEOM.eaveBeamBot - 0.14, GEOM.eaveBeamBot,
            pz - 0.14, pz + 0.14,
            null, VAL.v2WoodDark, VAL.v1PostFront
          );
        }
      });
    }

    /* 6.0b Static world-space hanging lantern clearly framed between carved window & front post */
    if (!painted) drawList.push({
      wz: 1.22,
      prio: 0,
      draw: function () {
        const lx = -1.50;
        const lz = 1.22;
        const pTop = project(lx, GEOM.eaveBeamBot + 0.04, lz);
        const pBot = project(lx, 2.12, lz);
        ctx.strokeStyle = VAL.v1PostFront;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(pTop.x, pTop.y);
        ctx.lineTo(pBot.x, pBot.y);
        ctx.stroke();
        fillBox3D(ctx, lx - 0.09, lx + 0.09, 1.78, 2.12, lz - 0.09, lz + 0.09, VAL.v1PostFront, VAL.v1PostFront, VAL.v1PostFront);
        fillBox3D(ctx, lx - 0.06, lx + 0.06, 1.84, 2.06, lz - 0.06, lz + 0.06, null, "#fff2c6", "#fff2c6");
      }
    });

    /* 6A. Left-Edge Gaadiyaa Carts (v2: true 3D projected circular wheel planes
       on one common Z-axis axle, thin open 4-slat platform at hub height,
       separate tapering tiller with single joint, tiny wheel contact shadows) */
    const CART_BEAM_HALF_Z = 0.21;

    function drawWheelContactShadow(wx, wz, isFar) {
      const p = project(wx, 0, wz);
      if (!p.visible) return;
      const rx = Math.max(3.2, (isFar ? 0.12 : 0.14) * p.scale);
      const ry = Math.max(1.1, (isFar ? 0.028 : 0.034) * p.scale);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 0.35, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = isFar ? "rgba(20, 14, 22, 0.30)" : "rgba(20, 14, 22, 0.42)";
      ctx.fill();
    }

    function drawProjectedWheel3D(wx, wz, radius, spinRad, isFar) {
      const hub = project(wx, radius, wz);
      if (!hub.visible) return;
      const segs = 28;
      const rimPts = [];
      for (let k = 0; k < segs; k++) {
        const ang = (k / segs) * Math.PI * 2;
        rimPts.push(project(wx + Math.cos(ang) * radius, radius + Math.sin(ang) * radius, wz));
      }

      ctx.save();
      /* 6 crisp thin radial wrought-iron spokes (readable handful at phone scale) */
      const spokeCount = 6;
      for (let k = 0; k < spokeCount; k++) {
        const ang = spinRad + (k * Math.PI * 2) / spokeCount;
        const rimPt = project(
          wx + Math.cos(ang) * (radius - 0.012),
          radius + Math.sin(ang) * (radius - 0.012),
          wz
        );
        ctx.strokeStyle = isFar
          ? (Math.sin(ang) > 0 ? "#3f4d5b" : "#222a33")
          : (Math.sin(ang) > 0 ? "#657888" : "#28323d");
        ctx.lineWidth = isFar ? 0.78 : 0.82;
        ctx.beginPath();
        ctx.moveTo(hub.x, hub.y);
        ctx.lineTo(rimPt.x, rimPt.y);
        ctx.stroke();
      }

      /* Thin circular wrought-iron outer tire rim (projected 3D circle) */
      ctx.beginPath();
      ctx.moveTo(rimPts[0].x, rimPts[0].y);
      for (let k = 1; k < segs; k++) {
        ctx.lineTo(rimPts[k].x, rimPts[k].y);
      }
      ctx.closePath();
      ctx.strokeStyle = isFar ? "#1b222a" : "#181e25";
      ctx.lineWidth = isFar ? 1.50 : 1.75;
      ctx.lineJoin = "round";
      ctx.stroke();

      /* Sunlit upper-left steel rim glint (keeps rim clear on sand & phone) */
      ctx.beginPath();
      for (let k = 3; k <= 13; k++) {
        const pt = rimPts[k % segs];
        if (k === 3) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = isFar ? "#6d8194" : "#a3b5c4";
      ctx.lineWidth = isFar ? 0.65 : 0.85;
      ctx.lineCap = "round";
      ctx.stroke();

      /* Compact forged-iron axle hub */
      const hr = Math.max(1.4, (isFar ? 0.032 : 0.040) * hub.scale);
      ctx.beginPath();
      ctx.arc(hub.x, hub.y, hr, 0, Math.PI * 2);
      ctx.fillStyle = isFar ? "#212932" : "#1f262e";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hub.x - hr * 0.25, hub.y - hr * 0.25, hr * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = isFar ? "#667888" : "#9ab0bf";
      ctx.fill();
      ctx.restore();
    }

    function drawGaadiyaa3D(g) {
      const wx = g.wx;
      const wz = g.wz;
      const zFar = wz - CART_HALF_TRACK;
      const zNear = wz + CART_HALF_TRACK;
      const xRear = wx + CART_REAR;
      const xFront = wx + CART_FRONT;
      const xHandleTip = xRear - CART_TILLER_LEN;
      const zBeamFar = wz - CART_BEAM_HALF_Z;
      const zBeamNear = wz + CART_BEAM_HALF_Z;
      const bounceY = g.rolling ? Math.abs(Math.sin(t * 20)) * 0.025 : 0;
      const deckY = CART_R + bounceY;
      const spin = g.rolling ? -t * 7.5 : 0.28; /* 0.28 rad avoids horizontal equator spoke */

      /* 1. Tiny grounded contact shadows directly beneath each wheel tire on wy = 0 */
      drawWheelContactShadow(wx, zFar, true);
      drawWheelContactShadow(wx, zNear, false);

      if (paintedCartSprite) {
        const nearContact = project(wx, bounceY, zNear);
        const width = (xFront - xHandleTip) * nearContact.scale;
        /* The painted near tire touches down at x = 251 on the 372 px canvas. */
        const left = nearContact.x - width * (251 / 372);
        const top = project(wx, 2 * CART_R + bounceY, zFar).y;
        const height = nearContact.y - top;
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        drawGraded(ctx, left, top, width, height, function (c, dx, dy) {
          c.drawImage(paintedCartSprite, left + dx, top + dy, width, height);
        });
        ctx.restore();
        return;
      }

      /* 2. Far wrought-iron spoked wheel (projected circular plane at wz = zFar) */
      drawProjectedWheel3D(wx, zFar, CART_R, spin + 0.16, true);

      /* 3. Straight common iron axle anchored strictly to actual wheel hubs (wy = CART_R) */
      const pAxFar = project(wx, CART_R, zFar);
      const pAxNear = project(wx, CART_R, zNear);
      ctx.save();
      ctx.strokeStyle = "#20272f";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pAxFar.x, pAxFar.y);
      ctx.lineTo(pAxNear.x, pAxNear.y);
      ctx.stroke();
      ctx.strokeStyle = "#5c6d7c";
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(pAxFar.x - 0.5, pAxFar.y - 0.5);
      ctx.lineTo(pAxNear.x - 0.5, pAxNear.y - 0.5);
      ctx.stroke();
      ctx.restore();

      /* 4. Thin structural far side beam + front/rear cross-bearers (no tall chest panel) */
      const beamH = 0.036;
      const beamW = 0.036;
      fillBox3D(ctx, xRear, xFront, deckY - beamH, deckY, zBeamFar, zBeamFar + beamW, "#93643e", "#4e311d", "#3c2415");
      fillBox3D(ctx, xRear + 0.04, xRear + 0.09, deckY - beamH, deckY - 0.004, zBeamFar + beamW, zBeamNear - beamW, "#7e5433", "#492d1a", "#3a2213");
      fillBox3D(ctx, xFront - 0.09, xFront - 0.04, deckY - beamH, deckY - 0.004, zBeamFar + beamW, zBeamNear - beamW, "#7e5433", "#492d1a", "#3a2213");

      /* 5. Four broad thin open wooden deck slats at hub height with real open gaps
         (no continuous dark horizontal stripes; axle & far lower rim peek honestly through gaps) */
      const slatCount = 4;
      const zSpan = (zBeamNear - zBeamFar) - 0.02;
      const zStart = zBeamFar + 0.01;
      const gap = 0.022;
      const slatW = (zSpan - gap * (slatCount - 1)) / slatCount;
      const slatTopY = deckY + 0.014;
      const slatBotY = deckY - 0.006;
      const slatCols = ["#b8885a", "#c59666", "#b58456", "#c89a6b"];
      for (let s = 0; s < slatCount; s++) {
        const sz0 = zStart + s * (slatW + gap);
        const sz1 = sz0 + slatW;
        /* Wafer-thin plank top + subtle front/near end thickness (zero thick dark borders) */
        fillQuad3D(ctx, [xRear, slatTopY, sz0], [xFront, slatTopY, sz0], [xFront, slatTopY, sz1], [xRear, slatTopY, sz1], slatCols[s]);
        fillQuad3D(ctx, [xFront, slatTopY, sz0], [xFront, slatTopY, sz1], [xFront, slatBotY, sz1], [xFront, slatBotY, sz0], "#5a3822");
      }

      /* 6. Restrained near structural side beam (slim rail thickness only) */
      fillBox3D(
        ctx,
        xRear, xFront,
        deckY - beamH, slatTopY,
        zBeamNear - beamW, zBeamNear,
        "#cfa273", "#50311d", "#633d24"
      );

      /* 7. Readable single tiller joint + separate long straight tapering wooden steering bar (~5 ft) */
      const jx0 = xRear - 0.055;
      const jx1 = xRear + 0.015;
      /* Single wooden yoke / lashed collar joint separating deck from pole */
      fillBox3D(ctx, jx0, jx1, deckY - 0.036, deckY + 0.030, wz - 0.050, wz + 0.050, "#966840", "#3a2213", "#4c2d19");
      /* Tapering wooden tiller shaft from the porch-side joint toward the house. */
      const pBaseTop = project(jx0 + 0.008, deckY + 0.023, wz);
      const pBaseBot = project(jx0 + 0.008, deckY - 0.021, wz);
      const pTipTop  = project(xHandleTip, deckY + 0.068, wz);
      const pTipBot  = project(xHandleTip, deckY + 0.043, wz);
      fillPoly(ctx, [[pBaseTop.x, pBaseTop.y], [pTipTop.x, pTipTop.y], [pTipBot.x, pTipBot.y], [pBaseBot.x, pBaseBot.y]], "#99673e");
      /* Crisp sunlit top edge + subtle underside shadow on tapering pole */
      ctx.save();
      ctx.strokeStyle = "#d9ae7e";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(pBaseTop.x, pBaseTop.y + 0.3);
      ctx.lineTo(pTipTop.x, pTipTop.y + 0.3);
      ctx.stroke();
      ctx.strokeStyle = "#301c10";
      ctx.lineWidth = 0.78;
      ctx.beginPath();
      ctx.moveTo(pBaseBot.x, pBaseBot.y);
      ctx.lineTo(pTipBot.x, pTipBot.y);
      ctx.stroke();
      ctx.restore();

      /* 8. Near wrought-iron spoked wheel (projected circular plane at wz = zNear) */
      drawProjectedWheel3D(wx, zNear, CART_R, spin, false);
    }

    for (let i = 0; i < state.gaadiyaas.length; i++) {
      const g = state.gaadiyaas[i];
      if (!g.active) continue;
      drawList.push({
        wz: g.wz,
        prio: 1,
        draw: function () {
          drawGaadiyaa3D(g);
        }
      });
    }

    /* 6B. Ghost Preview of Selected Plant on Hovered/Focused 3D Tile */
    const activeCell = state.hoverCell || (state.keyCursor.visible ? state.keyCursor : null);
    if (
      activeCell && !state.dragTool &&
      (state.phase === "prep" || state.phase === "wave") &&
      AG.PLANT_DEFS[state.selectedTool] &&
      !AG.placementIssue(state, activeCell.row, activeCell.col, state.selectedTool)
    ) {
      const pos = cellToWorldCenter(activeCell.row, activeCell.col);
      const id = state.selectedTool;
      const rig = AG.RIGS && AG.RIGS[id];
      const frame = sprites.plants[id]?.[0];
      if (rig || frame) {
        drawList.push({
          wz: pos.z + 0.01,
          prio: 2,
          draw: function () {
            const p = project(pos.x, 0, pos.z);
            const sc = (p.scale / CAM.refScale) * 1.12 * AG.unitSize(id);
            if (rig) {
              ctx.save();
              ctx.globalAlpha *= 0.52;
              AG.drawRigPreview(ctx, id, p.x, p.y, sc, null, t, quiet);
              ctx.restore();
            } else {
              blitSprite(ctx, frame.canvas, frame.ax, frame.ay, p.x, p.y, sc, 0.52);
            }
          }
        });
      }
    }

    /* 6C. Plant Characters (local acting above the same wy = 0 contact) */
    for (let i = 0; i < state.plants.length; i++) {
      const pl = state.plants[i];
      drawList.push({
        wz: pl.wz,
        prio: 3,
        draw: function () {
          const p = project(pl.wx, 0, pl.wz);
          const usz = AG.unitSize(pl.type);
          const sc = (p.scale / CAM.refScale) * 1.12 * usz;
          if (!AG.FX) drawGroundShadow(ctx, pl.wx, pl.wz, 0.38 * usz, 0.22);

          /* Juicy PvZ-feel planting squash-and-stretch thump */
          const pop = plantPop(pl, quiet);
          const popSx = pop.sx, popSy = pop.sy;
          const rig = AG.RIGS && AG.RIGS[pl.type];
          if (rig) {
            const rb = rig.box || { w: 90, h: 100, ax: 45, ay: 85 };
            const padSc = sc * Math.max(1.18, popSx, popSy);
            drawGraded(ctx, p.x - (rb.ax + 14) * padSc, p.y - (rb.ay + 14) * padSc, (rb.w + 28) * padSc, (rb.h + 28) * padSc, function (c, dx, dy) {
              if (popSx !== 1 || popSy !== 1) {
                c.save();
                c.translate(p.x + dx, p.y + dy);
                c.scale(popSx, popSy);
                rig.draw(c, 0, 0, sc, pl, t, quiet);
                c.restore();
              } else {
                rig.draw(c, p.x + dx, p.y + dy, sc, pl, t, quiet);
              }
            });
          } else {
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
            const act = plantActing(pl, t);
            drawActingPlant(ctx, img, sp.ax, sp.ay, p.x, p.y, sc, { sx: act.sx * popSx, sy: act.sy * popSy, shear: act.shear });
          }

          const FX = AG.FX;
          if (pl.chilledTimer > 0) FX.chillMark(ctx, p.x, p.y, 17 * sc, t);
          if (pl.hushTimer > 0) FX.hushMark(ctx, p.x + 2 * sc, p.y - ((rig && rig.height) || 36) * sc - 7, quiet ? 0 : t);

          if (pl.hp < pl.maxHp && pl.type !== "dhunburi") {
            const pct = Math.max(0, pl.hp / pl.maxHp);
            FX.healthPill(ctx, p.x, p.y + 3.5, Math.round(22 * sc),
              [{ pct: pct, color: pct > 0.5 ? "#7ccf5f" : pct > 0.25 ? VAL.turmeric : VAL.vermilion }],
              hpPillAlpha(pl, pl.hp, t));
          }
        }
      });
    }

    /* 6D. Maldivian Folklore Spirits (untouched sprites) */
    for (let i = 0; i < state.spirits.length; i++) {
      const e = state.spirits[i];
      drawList.push({
        wz: e.wz,
        prio: 4,
        draw: function () {
          const def = AG.SPIRIT_DEFS[e.type];
          const wy = e.vaultTimer > 0 ? Math.sin((e.vaultTimer / def.vaultDuration) * Math.PI) * def.vaultHeight : 0;
          const pGround = project(e.wx, 0, e.wz);
          const pBody = project(e.wx, wy, e.wz);
          const usz = AG.unitSize(e.type);
          const sc = (pGround.scale / CAM.refScale) * def.scale * 1.10 * usz;
          const spiritRig = AG.SPIRIT_RIGS && AG.SPIRIT_RIGS[e.type];
          const tethering = e.type === "foolhu_dhigu_handi" && e.tetherTimer > 0 && e.tetherTargetX !== null;
          if (!AG.FX) drawGroundShadow(ctx, e.wx, e.wz, def.width * 0.80 * usz, 0.27);

          if (tethering && !spiritRig) {
            const pStart = project(e.wx - 0.15, 0.48, e.wz);
            const pEnd = project(e.tetherTargetX, 0.42, e.wz);
            const frac = Math.sin(Math.min(1, e.tetherTimer / 0.55) * Math.PI);
            const curX = pStart.x + (pEnd.x - pStart.x) * frac;
            const curY = pStart.y + (pEnd.y - pStart.y) * frac;
            ctx.strokeStyle = "#7f4fd1";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(pStart.x, pStart.y);
            ctx.lineTo(curX, curY);
            ctx.stroke();
            ctx.strokeStyle = "#f0dcff";
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(Math.round(curX - 2), Math.round(curY - 2), 4, 4);
          }

          const frames = sprites.spirits[def.baseRig || e.type];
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
          const sb = (spiritRig && spiritRig.box) || { w: 120, h: 140, ax: 60, ay: 120 };
          let drawCord;
          drawGraded(ctx, pBody.x - (sb.ax + 16) * sc, pBody.y + wobbleY - (sb.ay + 16) * sc, (sb.w + 32) * sc, (sb.h + 32) * sc + Math.max(0, pGround.y - pBody.y), function (c, dx, dy) {
            if (!spiritRig) {
              blitSprite(c, img, sp.ax, sp.ay, pBody.x + dx, pBody.y + wobbleY + dy, sc, 1);
              return;
            }
            let drawState = e;
            if (e.type === "foolhu_dhigu_handi" && !e.paintRest) {
              // Convert the moving fist back to board space. A two-tile cast
              // extends beyond the cropped grading buffer used at twilight.
              const toBoard = c.getTransform().inverse();
              const tx = tethering ? e.tetherTargetX : e.tetherAim?.x;
              const target = Number.isFinite(tx) ? project(tx, 0.42, e.wz) : null;
              drawState = { ...e, drawTether(paint, grip, render) {
                const hand = toBoard.multiply(paint.getTransform()).transformPoint(grip);
                const x = hand.x - dx, y = hand.y - dy;
                const alpha = paint.globalAlpha;
                drawCord = () => {
                  ctx.save();
                  ctx.globalAlpha = alpha;
                  ctx.translate(x, y);
                  ctx.scale(sc, sc);
                  render(ctx, target && (target.x - x) / sc, target && (target.y - y) / sc, (pGround.y - y) / sc);
                  ctx.restore();
                };
              }};
            }
            spiritRig.draw(c, pBody.x + dx, pBody.y + wobbleY + dy, sc, drawState, t, quiet);
          });

          drawCord?.();

          /* Marks ride the rig's real top (painted height), not the old sprite frame. */
          const topH = spiritRig && spiritRig.height ? spiritRig.height : sp.h;
          if (e.stunTimer > 0) {
            AG.FX.stunStars(ctx, pBody.x, pBody.y - topH * sc - 1, 9 * sc, quiet ? 0.4 : t);
          }
          if (e.slowTimer > 0) AG.FX.chillMark(ctx, pGround.x, pGround.y, def.width * 26 * sc, t);

          if (e.hp < e.maxHp || (e.maxArmor > 0 && e.armor < e.maxArmor)) {
            const bars = [{ pct: e.hp / e.maxHp, color: VAL.vermilion }];
            if (e.maxArmor > 0) bars.push({ pct: e.armor / e.maxArmor, color: VAL.ivory });
            AG.FX.healthPill(ctx, pBody.x, pBody.y - topH * sc - (e.stunTimer > 0 ? 11 : 6), Math.round(22 * sc), bars,
              hpPillAlpha(e, e.hp + (e.armor || 0), t));
          }
        }
      });
    }

    /* 6D2. Painted spirit defeat fades */
    for (let i = 0; i < (state.spiritGhosts || []).length; i++) {
      const g = state.spiritGhosts[i];
      drawList.push({
        wz: g.wz,
        prio: 4,
        draw: function () {
          const rig = AG.SPIRIT_RIGS && AG.SPIRIT_RIGS[g.type];
          if (!rig) return;
          const def = AG.SPIRIT_DEFS[g.type];
          const p = project(g.wx, 0, g.wz);
          const gsc = (p.scale / CAM.refScale) * def.scale * 1.10 * AG.unitSize(g.type);
          if (g.ash) {
            AG.MirusFX.ash(ctx, p.x, p.y, gsc, g, rig, t, quiet);
            return;
          }
          const gb = rig.box || { w: 120, h: 140, ax: 60, ay: 120 };
          drawGraded(ctx, p.x - (gb.ax + 16) * gsc, p.y - (gb.ay + 16) * gsc, (gb.w + 32) * gsc, (gb.h + 32) * gsc, function (c, dx, dy) {
            rig.draw(c, p.x + dx, p.y + dy, gsc, g, t, quiet);
          });
        }
      });
    }

    /* 6D3. Armor follows its own fall from the point of impact. */
    if (!quiet) for (const drop of state.spiritArmorDrops || []) {
      drawList.push({
        wz: drop.wz,
        prio: 5,
        draw: function () {
          const rig = AG.SPIRIT_RIGS?.[drop.type];
          if (!rig) return;
          const def = AG.SPIRIT_DEFS[drop.type];
          const p = project(drop.wx, 0, drop.wz);
          const sc = (p.scale / CAM.refScale) * def.scale * 1.10 * AG.unitSize(drop.type);
          rig.drawFallenPart(ctx, p.x, p.y, sc, drop, (t - drop.at) / AG.SPIRIT_ARMOR_FALL_TIME);
        }
      });
    }

    /* 6E. True 3D Projectiles (untouched sprites) */
    for (let i = 0; i < state.projectiles.length; i++) {
      const pr = state.projectiles[i];
      drawList.push({
        wz: pr.wz,
        prio: 5,
        draw: function () {
          const pAir = project(pr.wx, pr.wy, pr.wz);
          const sc = (pAir.scale / CAM.refScale) * 1.08;
          if (pr.kind === "kurumba" || pr.kind === "kaashi") {
            const age = pr.rebound?.age || 0;
            ctx.save();
            if (pr.rebound) ctx.globalAlpha *= Math.min(1, (pr.rebound.duration - age) / 0.17);
            if (!AG.FX) drawGroundShadow(ctx, pr.wx, pr.wz, 0.12, 0.10);
            const spin = quietPlants && quietPlants.matches ? 0 : pr.elapsed * 8 - age * 16;
            const heavy = pr.kind === "kaashi";
            AG.RIGS.ruh.drawCoconut(ctx, pAir.x, pAir.y, sc * (heavy ? 1.81 : 1.64), spin, heavy);
            ctx.restore();
            return;
          }
          if (pr.kind === "kashi" && AG.RIGS && AG.RIGS.kashikeyo && AG.RIGS.kashikeyo.drawKashi) {
            /* Kashikeyo's kashi flies cap first, drawn at the plant's own size. It leaves the mouth
               small and grows to full size over the first half tile, so it looks spat out. */
            if (!AG.FX) drawGroundShadow(ctx, pr.wx, pr.wz, 0.12, 0.10);
            const out = Math.min(1, Math.max(0, (pr.wx - (pr.startX ?? pr.wx)) / 0.45));
            const leave = AG.RIGS.kashikeyo.kashiLeave || 0.72, full = AG.RIGS.kashikeyo.kashiSize || 1;
            const grow = leave + (full - leave) * (1 - (1 - out) * (1 - out));
            const wobble = quiet ? 0 : Math.sin(pr.wx * 9) * 0.05;
            AG.RIGS.kashikeyo.drawKashi(ctx, pAir.x, pAir.y, sc * (1.12 / 1.08) * AG.unitSize("kashikeyo") * grow, wobble);
            return;
          }
          if (!AG.FX) drawGroundShadow(ctx, pr.wx, pr.wz, 0.16, 0.12);
          /* Thrown fruit is the plant's own painted fruit, tumbling. */
          const fruitRig = AG.RIGS && AG.RIGS[pr.kind];
          const tumble = (pr.spin0 || 0) + (quiet ? 0 : (pr.elapsed !== undefined ? pr.elapsed * 7.5 : pr.wx * 4.2));
          /* Banbukeyo's breadfruit leaves her hand at its painted size (plants draw at 1.12, projectiles at 1.08)
             and swells to a heavy 1.35x early in the flight */
          const fruitK = pr.kind === "banbukeyo"
            ? (1.12 / 1.08) * AG.unitSize("banbukeyo") * (1 + 0.35 * Math.min(1, (pr.elapsed || 0) / Math.max(0.01, (pr.duration || 1) * 0.35)))
            : 1.55;
          if (fruitRig && fruitRig.drawFruit && fruitRig.drawFruit(ctx, pAir.x, pAir.y, sc * fruitK, tumble)) return;
          if (fruitRig && fruitRig.drawPart && fruitRig.drawPart(ctx, "fruit-right", pAir.x, pAir.y, sc * fruitK, tumble)) return;
          const sp = sprites.proj[pr.kind] || sprites.proj.kurumba;
          blitSprite(ctx, sp.canvas, sp.ax, sp.ay, pAir.x, pAir.y, sc, 1);
          if (pr.kind === "mirus") {
            ctx.fillStyle = VAL.turmeric;
            ctx.fillRect(Math.round(pAir.x - 8), Math.round(pAir.y - 1), 3, 2);
            ctx.fillStyle = VAL.vermilion;
            ctx.fillRect(Math.round(pAir.x - 11), Math.round(pAir.y), 2, 2);
          }
        }
      });
    }

    /* 6F. Iloshi Fathi Swept-Sand Wave */
    for (let i = 0; i < state.broomWaves.length; i++) {
      const bw = state.broomWaves[i];
      drawList.push({
        wz: bw.wz,
        prio: 6,
        draw: function () {
          const p = project(bw.wx, 0.42, bw.wz);
          const sc = p.scale / CAM.refScale;
          const h = 30 * sc;
          const w = 16 * sc;
          if (paintedBroom.complete && paintedBroom.naturalWidth) {
            const contact = project(bw.wx, 0, bw.wz);
            const swish = Math.sin(bw.wx * 3.8) * (quiet ? 0.25 : 1);
            const size = 72 * sc;
            ctx.save();
            ctx.translate(contact.x + (-7 + swish * 5) * sc, contact.y - 2 * sc);
            ctx.rotate(-0.12 + swish * 0.30);
            ctx.scale(-1, 1);
            // Mirror the card painting so its tips lead, and pivot at the tips.
            ctx.drawImage(paintedBroom, -size * 0.25, -size * 0.87, size, size);
            ctx.restore();
          }
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(p.x + w * 0.4, p.y - h * 0.48);
          ctx.quadraticCurveTo(p.x + w * 0.85, p.y, p.x + w * 0.4, p.y + h * 0.48);
          ctx.quadraticCurveTo(p.x - w * 0.25, p.y + h * 0.35, p.x - w * 0.6, p.y);
          ctx.quadraticCurveTo(p.x - w * 0.25, p.y - h * 0.35, p.x + w * 0.4, p.y - h * 0.48);
          ctx.closePath();
          ctx.fillStyle = "rgba(235, 200, 128, 0.58)";
          ctx.fill();
          ctx.restore();
        }
      });
    }

    /* 6G. Banbukeyo breadfruit burst and its flying rind, pulp and juice, sorted in with the units */
    if (AG.BreadfruitSplash) AG.BreadfruitSplash.queue(drawList, ctx, state, project, CAM.refScale);

    AG.ReefCapFX.queue(drawList, ctx, state, project, CAM.refScale, quiet);
    AG.MirusFX.queue(drawList, ctx, state, project, quiet);
    drawList.sort(function (a, b) {
      if (a.wz !== b.wz) return a.wz - b.wz;
      return a.prio - b.prio;
    });

    for (let i = 0; i < drawList.length; i++) {
      drawList[i].draw();
    }
  }

  /* ------------------------------------------------------------------------
     7. Foreground Corners, Iru Orbs, Particles & Banner
     ------------------------------------------------------------------------ */
  function drawForegroundBlockout(ctx) {
    fillPoly(
      ctx,
      [[0, 360], [0, 344], [34, 349], [68, 344], [100, 353], [124, 360]],
      VAL.v1Palm
    );
    fillPoly(
      ctx,
      [[558, 360], [584, 351], [612, 345], [640, 342], [640, 360]],
      VAL.v1Palm
    );
  }

  function drawIruOrbs(ctx, state, sprites) {
    const t = state.time;
    const quiet = Boolean(quietPlants && quietPlants.matches);
    const FX = AG.FX;
    for (let i = 0; i < state.irus.length; i++) {
      const orb = state.irus[i];
      /* Once collected the page draws the flight to the bank, above the HUD (game.js). */
      if (orb.collecting && orb.domFly) continue;
      const p = orb.collecting
        ? { x: orb.sx, y: orb.sy, scale: CAM.refScale }
        : project(orb.wx, orb.wy, orb.wz);
      const isDouble = orb.value >= 50;
      const breathe = quiet ? 1 : 1 + Math.sin(t * 2.6 + orb.phase) * 0.045;
      const sc = orb.collecting
        ? 0.95 + (orb.collectPop || 0) * 0.45
        : (p.scale / CAM.refScale) * 1.12 * breathe;
      let sx = 1, sy = 1;
      if (!orb.collecting && orb.bounceTimer > 0 && !quiet) {
        const b = Math.sin(orb.bounceTimer * Math.PI * 3.5) * orb.bounceTimer;
        sx = 1 + b * 0.24;
        sy = 1 - b * 0.22;
      }
      /* A landed Iru floats a little; it never spins. */
      const hover = !orb.collecting && orb.landed && !quiet ? Math.sin(t * 2.1 + orb.phase * 1.7) * 1.4 * sc : 0;
      const fade = !orb.collecting && orb.life < 2 ? 0.6 + 0.4 * Math.sin(t * 14) : 1;
      FX.drawIru(ctx, p.x, p.y + hover, sc, t, { phase: orb.phase, double: isDouble, quiet: quiet, alpha: fade, sx: sx, sy: sy });
      orb.lastSx = p.x;
      orb.lastSy = p.y + hover;
    }
  }

  function drawParticlesAndBanner(ctx, state) {
    const FX = AG.FX;
    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      const p = project(pt.wx, pt.wy, pt.wz);
      if (!p.visible) continue;
      const ratio = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      const sz = Math.max(1.2, pt.size * (p.scale / CAM.refScale));
      FX.drawParticle(ctx, pt, p, sz, ratio, state.time);
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.font = '800 10.5px Fraunces, Georgia, serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < state.floatTexts.length; i++) {
      const ft = state.floatTexts[i];
      const p = ft.screenSpace ? { x: ft.wx, y: ft.wy } : project(ft.wx, ft.wy, ft.wz);
      const frac = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      ctx.globalAlpha = Math.min(1, frac * 1.6);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = "#2b160c";
      ctx.strokeText(ft.text, p.x, p.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, p.x, p.y);
    }
    ctx.restore();

    if (state.banner && state.banner.timer > 0) {
      const bn = state.banner;
      const totalDur = bn.duration || 2.8;
      const elapsed = Math.max(0, totalDur - bn.timer);
      const fadeOut = Math.min(1, bn.timer * 2.4);
      const fadeIn = Math.min(1, elapsed * 7.5);
      const alpha = fadeIn * fadeOut;
      const quiet = Boolean(quietPlants && quietPlants.matches);

      ctx.save();
      ctx.globalAlpha = alpha;

      if (bn.epic) {
        /* Dramatic PvZ-feel Maldivian Wave / Huge Wave / Final Wave Center Banner */
        const slam = quiet ? 1 : (elapsed < 0.24 ? 1.42 - 0.42 * (elapsed / 0.24) + Math.sin((elapsed / 0.24) * Math.PI) * 0.14 : 1.0);
        const cx = AG.CONFIG.PIXEL_W * 0.52;
        const cy = 176;
        ctx.translate(cx, cy);
        ctx.scale(slam, slam);
        if (!quiet && bn.urgent) {
          ctx.rotate(-0.025 + Math.sin(elapsed * 22) * 0.008 * Math.max(0, 1 - elapsed * 1.6));
        }

        /* Soft dark-warm vignette ribbon behind big lettering for instant legibility */
        const ribbonW = bn.urgent ? 440 : 360;
        const ribbonH = bn.thaana ? 64 : 50;
        const rGrd = ctx.createLinearGradient(-ribbonW / 2, 0, ribbonW / 2, 0);
        if (bn.urgent) {
          rGrd.addColorStop(0, "rgba(42, 12, 10, 0)");
          rGrd.addColorStop(0.18, "rgba(58, 16, 12, 0.78)");
          rGrd.addColorStop(0.5, "rgba(74, 20, 14, 0.86)");
          rGrd.addColorStop(0.82, "rgba(58, 16, 12, 0.78)");
          rGrd.addColorStop(1, "rgba(42, 12, 10, 0)");
        } else {
          rGrd.addColorStop(0, "rgba(38, 22, 14, 0)");
          rGrd.addColorStop(0.2, "rgba(52, 30, 18, 0.72)");
          rGrd.addColorStop(0.8, "rgba(52, 30, 18, 0.72)");
          rGrd.addColorStop(1, "rgba(38, 22, 14, 0)");
        }
        ctx.fillStyle = rGrd;
        ctx.fillRect(-ribbonW / 2, -ribbonH / 2, ribbonW, ribbonH);

        /* Carved gold top & bottom hairline rules */
        const ruleGrd = ctx.createLinearGradient(-ribbonW * 0.42, 0, ribbonW * 0.42, 0);
        ruleGrd.addColorStop(0, "rgba(255, 212, 106, 0)");
        ruleGrd.addColorStop(0.25, bn.urgent ? "rgba(255, 198, 92, 0.9)" : "rgba(242, 204, 126, 0.75)");
        ruleGrd.addColorStop(0.75, bn.urgent ? "rgba(255, 198, 92, 0.9)" : "rgba(242, 204, 126, 0.75)");
        ruleGrd.addColorStop(1, "rgba(255, 212, 106, 0)");
        ctx.fillStyle = ruleGrd;
        ctx.fillRect(-ribbonW * 0.42, -ribbonH / 2 + 1, ribbonW * 0.84, 1.5);
        ctx.fillRect(-ribbonW * 0.42, ribbonH / 2 - 2.5, ribbonW * 0.84, 1.5);

        /* Bold headline */
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const headSize = bn.urgent ? 23 : 19;
        ctx.font = "900 " + headSize + "px Fraunces, Georgia, serif";
        const headY = bn.sub ? -11 : 0;
        ctx.lineJoin = "round";
        ctx.lineWidth = 5.5;
        ctx.strokeStyle = "#240d07";
        ctx.strokeText(bn.text, 0, headY + 1.2);
        const txtGrd = ctx.createLinearGradient(0, headY - 12, 0, headY + 12);
        if (bn.urgent) {
          txtGrd.addColorStop(0, "#fff2a8");
          txtGrd.addColorStop(0.45, "#ffae42");
          txtGrd.addColorStop(1, "#e84a27");
        } else {
          txtGrd.addColorStop(0, "#fff8db");
          txtGrd.addColorStop(1, "#f2bf5e");
        }
        ctx.fillStyle = txtGrd;
        ctx.fillText(bn.text, 0, headY);

        /* Subtitle */
        if (bn.sub) {
          ctx.font = '800 10.5px "Segoe UI", system-ui, sans-serif';
          ctx.lineWidth = 3.2;
          ctx.strokeStyle = "#240d07";
          ctx.strokeText(bn.sub, 0, 10);
          ctx.fillStyle = "#fff1cf";
          ctx.fillText(bn.sub, 0, 10);
        }

        /* Dhivehi Thaana line */
        if (bn.thaana) {
          ctx.font = '12px "Faruma", "Noto Sans Thaana", "MV Boli", sans-serif';
          ctx.lineWidth = 2.6;
          ctx.strokeStyle = "#240d07";
          ctx.strokeText(bn.thaana, 0, 23);
          ctx.fillStyle = "#ffd884";
          ctx.fillText(bn.thaana, 0, 23);
        }
      } else {
        /* Sleek non-blocking carved cream ribbon in the upper sea/wall band */
        const bannerLines = wrapBannerText(ctx, bn.text, 332);
        const by = 78;
        const bw = Math.max(...bannerLines.map(line => ctx.measureText(line).width), 120) + 26;
        const bh = bannerLines.length > 1 ? 34 : 23;
        const bx = (AG.CONFIG.PIXEL_W - bw) * 0.5;
        const top = by - bh / 2;

        ctx.beginPath();
        ctx.moveTo(bx + 6, top);
        ctx.lineTo(bx + bw - 5, top + 1);
        ctx.lineTo(bx + bw, top + 5);
        ctx.lineTo(bx + bw - 1, top + bh - 4);
        ctx.lineTo(bx + bw - 7, top + bh);
        ctx.lineTo(bx + 3, top + bh - 1);
        ctx.lineTo(bx, top + bh - 6);
        ctx.lineTo(bx + 1, top + 5);
        ctx.closePath();
        ctx.fillStyle = bn.urgent ? "#eebc8d" : "#f6e0b8";
        ctx.fill();
        ctx.strokeStyle = bn.urgent ? "#8d462b" : "#6e4228";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.fillStyle = "#3c2112";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (let li = 0; li < bannerLines.length; li++) {
          ctx.fillText(bannerLines[li], 320, by + 0.5 + (li - (bannerLines.length - 1) / 2) * 12);
        }
      }
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------------
     8. Projected Geometry Registration Overlay (Enabled ONLY via ?geomOverlay=1
        or setDebugOverlay(true) for documentary verification; off in live play)
     ------------------------------------------------------------------------ */
  /* Draws one world entity through a small scratch canvas so the phase grade only touches the
     entity's own pixels (never the HUD or the painting behind it). fn(ctx, dx, dy) must draw the
     entity at (x + dx, y + dy). The box is in logical units. */
  let gradeScratch = null;
  let gradeRim = null;
  function drawGraded(ctx, bx, by, bw, bh, fn) {
    const g = worldGrade;
    if (!g) { fn(ctx, 0, 0); return; }
    const x0 = Math.floor(bx), y0 = Math.floor(by);
    const pw = Math.ceil((bw + 2) * RENDER_SCALE), ph = Math.ceil((bh + 2) * RENDER_SCALE);
    if (!gradeScratch) gradeScratch = document.createElement("canvas");
    if (gradeScratch.width < pw || gradeScratch.height < ph) {
      gradeScratch.width = Math.max(gradeScratch.width, pw);
      gradeScratch.height = Math.max(gradeScratch.height, ph);
    }
    const lc = gradeScratch.getContext("2d");
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.globalCompositeOperation = "source-over";
    lc.globalAlpha = 1;
    lc.clearRect(0, 0, pw, ph);
    lc.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
    lc.imageSmoothingEnabled = true;
    fn(lc, -x0, -y0);
    lc.setTransform(1, 0, 0, 1, 0, 0);
    if (g.rim > 0.01) {
      /* Warm ember rim on the side facing the burning boat (right): the silhouette minus a copy
         of itself pushed left leaves a thin lit edge. */
      if (!gradeRim) gradeRim = document.createElement("canvas");
      if (gradeRim.width < pw || gradeRim.height < ph) { gradeRim.width = gradeScratch.width; gradeRim.height = gradeScratch.height; }
      const rc = gradeRim.getContext("2d");
      rc.globalCompositeOperation = "source-over";
      rc.clearRect(0, 0, pw, ph);
      rc.drawImage(gradeScratch, 0, 0, pw, ph, 0, 0, pw, ph);
      rc.globalCompositeOperation = "destination-out";
      rc.drawImage(gradeScratch, 0, 0, pw, ph, -2.5 * RENDER_SCALE, RENDER_SCALE * 0.5, pw, ph);
      rc.globalCompositeOperation = "source-in";
      rc.fillStyle = "rgba(255,140,50," + (0.8 * g.rim).toFixed(3) + ")";
      rc.fillRect(0, 0, pw, ph);
      rc.globalCompositeOperation = "source-over";
      lc.globalCompositeOperation = "source-atop";
      lc.fillStyle = "rgba(" + Math.round(g.r) + "," + Math.round(g.g) + "," + Math.round(g.b) + "," + g.a.toFixed(3) + ")";
      lc.fillRect(0, 0, pw, ph);
      lc.globalCompositeOperation = "source-over";
      lc.drawImage(gradeRim, 0, 0, pw, ph, 0, 0, pw, ph);
    } else {
      lc.globalCompositeOperation = "source-atop";
      lc.fillStyle = "rgba(" + Math.round(g.r) + "," + Math.round(g.g) + "," + Math.round(g.b) + "," + g.a.toFixed(3) + ")";
      lc.fillRect(0, 0, pw, ph);
      lc.globalCompositeOperation = "source-over";
    }
    ctx.drawImage(gradeScratch, 0, 0, pw, ph, x0, y0, pw / RENDER_SCALE, ph / RENDER_SCALE);
  }

  function wrapBannerText(ctx, text, maxW) {
    ctx.font = '800 11.5px Fraunces, Georgia, serif';
    const words = String(text).split(" ");
    const lines = [];
    let line = "";
    for (const w of words) {
      const next = line ? line + " " + w : w;
      if (line && ctx.measureText(next).width > maxW) { lines.push(line); line = w; } else line = next;
    }
    if (line) lines.push(line);
    return lines.slice(0, 2);
  }

  function drawMarker(ctx, x, y, r, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - r - 2, y);
    ctx.lineTo(x + r + 2, y);
    ctx.moveTo(x, y - r - 2);
    ctx.lineTo(x, y + r + 2);
    ctx.stroke();
  }

  function drawLine3D(ctx, p0, p1, color, lw, dash) {
    const a = project(p0[0], p0[1], p0[2]);
    const b = project(p1[0], p1[1], p1[2]);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 0.85;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  function drawGeometryRegistrationOverlay(ctx, state) {
    const cfg = AG.CONFIG;
    const totalX = cfg.COLS * cfg.CELL_X;
    const totalZ = cfg.ROWS * cfg.CELL_Z;

    ctx.save();

    /* 1. Exact 5x8 yard grid lines on wy = 0 (cyan) */
    for (let r = 0; r <= cfg.ROWS; r++) {
      const z = r * cfg.CELL_Z;
      drawLine3D(ctx, [0, 0, z], [totalX, 0, z], "rgba(96, 236, 255, 0.82)", 0.75);
      /* Show lane line extending across apron to meet step foot at xStepFoot (-0.64) */
      drawLine3D(ctx, [GEOM.xStepFoot, 0, z], [0, 0, z], "rgba(255, 224, 112, 0.78)", 0.75, [2.5, 2.5]);
    }
    for (let c = 0; c <= cfg.COLS; c++) {
      const x = c * cfg.CELL_X;
      drawLine3D(ctx, [x, 0, 0], [x, 0, totalZ], "rgba(96, 236, 255, 0.82)", 0.75);
    }

    /* 2. All 40 planting cell centers on wy = 0 */
    for (let r = 0; r < cfg.ROWS; r++) {
      for (let c = 0; c < cfg.COLS; c++) {
        const p = project(c + 0.5, 0, (r + 0.5) * cfg.CELL_Z);
        ctx.fillStyle = "#7cf2ff";
        ctx.fillRect(p.x - 1.2, p.y - 1.2, 2.4, 2.4);
      }
    }

    /* 3. Back coral wall foot line (wz = -0.22, wy = 0) */
    drawLine3D(ctx, [GEOM.xPorchEdge, 0, GEOM.zWallFront], [totalX + 1.0, 0, GEOM.zWallFront], "#ffe680", 1.1);

    /* 4. Porch floor, 2-step edges, post-attached slim fascia & tucked roof wireframe (magenta/gold) */
    drawLine3D(ctx, [GEOM.xStepFoot, 0, GEOM.zWallFront], [GEOM.xStepFoot, 0, GEOM.zTerraceFront], "#ff72d2", 1.15);
    drawLine3D(ctx, [GEOM.xStepMid, GEOM.step1H, GEOM.zWallFront], [GEOM.xStepMid, GEOM.step1H, GEOM.zTerraceFront], "rgba(255, 114, 210, 0.65)", 0.75, [2, 2]);
    drawLine3D(ctx, [GEOM.xPorchEdge, GEOM.porchH, GEOM.zWallFront], [GEOM.xPorchEdge, GEOM.porchH, GEOM.zTerraceFront], "#ff72d2", 0.95);
    drawLine3D(ctx, [GEOM.xWall, GEOM.porchH, GEOM.zWallFront], [GEOM.xWall, GEOM.porchH, GEOM.zTerraceFront], "#ff72d2", 0.85, [3, 2]);
    /* Slim post-attached fascia beam line */
    drawLine3D(ctx, [GEOM.xFascia, GEOM.eaveFasciaH, GEOM.zPavBack], [GEOM.xFascia, GEOM.eaveFasciaH, GEOM.zPavFront], "#ffd166", 1.1);
    drawLine3D(ctx, [GEOM.xFascia, GEOM.eaveBeamBot, GEOM.zPavBack], [GEOM.xFascia, GEOM.eaveBeamBot, GEOM.zPavFront], "rgba(255, 209, 102, 0.75)", 0.8, [2, 2]);
    /* Tucked roof plane front eave & hip edge */
    drawLine3D(ctx, [GEOM.xEave, GEOM.eaveH, GEOM.zRoofBack], [GEOM.xEave, GEOM.eaveH, GEOM.zRoofFront], "#ff9f1c", 1.0);
    drawLine3D(ctx, [GEOM.xRidge, GEOM.ridgeH, GEOM.zHipFront], [GEOM.xEave, GEOM.eaveH, GEOM.zRoofFront], "#ff9f1c", 0.95);

    /* Porch corner markers & timber post plumb lines (wy = porchH -> eaveFasciaH) */
    const porchCorners = [
      [GEOM.xStepFoot, 0, GEOM.zWallFront],
      [GEOM.xStepFoot, 0, GEOM.zTerraceFront],
      [GEOM.xPorchEdge, GEOM.porchH, GEOM.zWallFront],
      [GEOM.xPorchEdge, GEOM.porchH, GEOM.zPavFront],
      [GEOM.xPorchEdge, GEOM.porchH, GEOM.zTerraceFront]
    ];
    for (let i = 0; i < porchCorners.length; i++) {
      const pt = project(porchCorners[i][0], porchCorners[i][1], porchCorners[i][2]);
      drawMarker(ctx, pt.x, pt.y, 2.5, "#ff72d2");
    }
    for (let i = 0; i < GEOM.postZs.length; i++) {
      const pz = GEOM.postZs[i];
      drawLine3D(ctx, [GEOM.xPostCenter, GEOM.porchH, pz], [GEOM.xPostCenter, GEOM.eaveFasciaH, pz], "#ff72d2", 0.9, [2, 2]);
      const pFoot = project(GEOM.xPostCenter, GEOM.porchH, pz);
      const pTop = project(GEOM.xPostCenter, GEOM.eaveBeamBot, pz);
      drawMarker(ctx, pFoot.x, pFoot.y, 3.0, "#ffe680");
      drawMarker(ctx, pTop.x, pTop.y, 2.2, "#ffd166");
    }

    /* 5. Gaadiyaa v2 true 3D wheel ground contacts, hub heights & common Z-axle */
    for (let i = 0; i < state.gaadiyaas.length; i++) {
      const g = state.gaadiyaas[i];
      if (!g.active) continue;
      const pNear = project(g.wx, 0, g.wz + 0.26);
      const pFar = project(g.wx, 0, g.wz - 0.26);
      const hNear = project(g.wx, 0.24, g.wz + 0.26);
      const hFar = project(g.wx, 0.24, g.wz - 0.26);
      ctx.strokeStyle = "#ff9f1c";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(pFar.x, pFar.y);
      ctx.lineTo(pNear.x, pNear.y);
      ctx.stroke();
      ctx.save();
      ctx.strokeStyle = "rgba(255, 226, 130, 0.8)";
      ctx.lineWidth = 0.7;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo(hFar.x, hFar.y);
      ctx.lineTo(hNear.x, hNear.y);
      ctx.stroke();
      ctx.restore();
      drawMarker(ctx, pNear.x, pNear.y, 2.8, "#ff9f1c");
      drawMarker(ctx, pFar.x, pFar.y, 2.2, "#ffd166");
    }

    /* 6. Planted feet anchors on wy = 0 (bright green) */
    for (let i = 0; i < state.plants.length; i++) {
      const pl = state.plants[i];
      const p = project(pl.wx, 0, pl.wz);
      drawMarker(ctx, p.x, p.y, 3.8, "#52ff7f");
    }

    /* Compact documentary readout tag in upper center-left sky (clear of HUD) */
    const tag = "PITCH " + CAM.pitchDeg.toFixed(2) + "° | f=" + CAM.focal + " y=" + CAM.y.toFixed(2) + " z=" + CAM.z.toFixed(2) + " | wy=0 GRID + STEPS + WHEELS + FEET";
    ctx.font = '700 6.8px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = "rgba(15, 10, 14, 0.82)";
    ctx.fillRect(196, 6, 250, 12);
    ctx.fillStyle = "#7cf2ff";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(tag, 200, 12);

    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     9. Master Frame Render Entrypoint
     ------------------------------------------------------------------------ */
  /* Ground effects that belong to a spirit. Safaru Kaiydha: a faint stink haze as wide as her chill
     reaches (SPIRIT_DEFS chillRadius), so it shows which Mirihi she slows. It lies on the ground,
     under plants and spirits. */
  function drawSpiritAuras(ctx, state) {
    const FX = AG.FX;
    if (!FX || !FX.stinkAura) return;
    const def = AG.SPIRIT_DEFS.safaru_kaiydha;
    if (!def || !def.chillRadius) return;
    for (let i = 0; i < state.spirits.length; i++) {
      const e = state.spirits[i];
      if (e.type === "safaru_kaiydha") FX.stinkAura(ctx, project, e.wx, e.wz, def.chillRadius, 1, state.time, e.animSeed || 0);
    }
    const ghosts = state.spiritGhosts || [];
    for (let i = 0; i < ghosts.length; i++) {
      const g = ghosts[i];
      if (g.type !== "safaru_kaiydha") continue;
      const d = Math.min(1, g.dying || 0);
      FX.stinkAura(ctx, project, g.wx, g.wz, def.chillRadius, 1 - d, state.time, g.animSeed || 0);
    }
  }

  function renderWorld(ctx, state, sprites) {
    const W = AG.CONFIG.PIXEL_W;
    const H = AG.CONFIG.PIXEL_H;
    /* wide phones: the view grows sideways (more beach) instead of stretching */
    const view = AG.VIEW || { padL: 0, padR: 0 };
    const VW = W + view.padL + view.padR;
    const targetW = Math.round(VW * RENDER_SCALE);
    const targetH = H * RENDER_SCALE;
    if (ctx.canvas.width !== targetW || ctx.canvas.height !== targetH) {
      ctx.canvas.width = targetW;
      ctx.canvas.height = targetH;
    }

    ctx.save();
    ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
    ctx.imageSmoothingEnabled = true;
    worldGrade = null;

    ctx.fillStyle = VAL.v2SkyTop;
    ctx.fillRect(0, 0, VW, 125);
    ctx.fillStyle = VAL.v3YardApron;
    ctx.fillRect(0, 125, VW, H - 125);
    if (view.padL) ctx.translate(view.padL, 0);

    const shakeMag = !state.paused && !state.dialogPaused && !state.dragTool && !quietPlants?.matches && state.screenShake > 0 ? state.screenShake * 4.5 : 0;
    const shX = shakeMag ? (Math.random() - 0.5) * shakeMag : 0;
    const shY = shakeMag ? (Math.random() - 0.5) * shakeMag : 0;
    if (shX || shY) ctx.translate(shX, shY);
    const scroll = scrollPx();
    ctx.save();
    if (scroll) ctx.translate(-scroll, 0);

    /* Painted backdrop replaces sky, sea, palms, house, wall and ground fill.
       The code-drawn scenery stays as a fallback until the painting has loaded. */
    const painted = !!(AG.Backdrop && AG.Backdrop.draw(ctx, state));
    if (!painted) {
      drawSkyAndLagoonBlockout(ctx);
      drawPalmsAndShoreBlockout(ctx);
    }
    worldGrade = painted && AG.Backdrop.grade ? AG.Backdrop.grade() : null;
    drawGroundPlane3D(ctx, state, painted);
    if (painted && AG.Backdrop.drawGround) AG.Backdrop.drawGround(ctx, state, project);
    if (!painted) {
      drawBackCoralWall3D(ctx);
      drawVerandaBaseAndWalls3D(ctx);
    }
    /* Banbukeyo's breadfruit splatter lies on the sand, under the shadows and the units */
    if (AG.BreadfruitSplash) AG.BreadfruitSplash.drawGround(ctx, state, project);
    drawCastShadows(ctx, state, sprites, painted);
    drawSpiritAuras(ctx, state);
    if (STYLE === "hybrid") drawPixelLayer(ctx, function (c) { renderDepthSortedWorldAndEntities(c, state, sprites, painted); });
    else renderDepthSortedWorldAndEntities(ctx, state, sprites, painted);
    if (!painted) {
      drawVerandaRoof3D(ctx);
      drawForegroundBlockout(ctx);
    }
    drawIruOrbs(ctx, state, sprites);
    drawParticlesAndBanner(ctx, state);
    ctx.restore();

    if (DEBUG_OVERLAY) {
      drawGeometryRegistrationOverlay(ctx, state);
    }

    ctx.restore();
    if (STYLE === "pixel") pixelate(ctx.canvas, 0, 0, ctx.canvas.width, ctx.canvas.height);
  }

  /* Style experiment (?style=pixel|hybrid). pixel: the whole frame snaps to the
     640x360 logical grid. hybrid: painted backdrop and ground stay smooth, the
     plants and spirits snap to the logical pixel grid. */
  const STYLE = (function () {
    try { return new URLSearchParams(global.location.search).get("style") || ""; } catch (_) { return ""; }
  })();
  const pix = { big: null, small: null };
  function pixelCanvases(w, h) {
    if (!pix.big) { pix.big = document.createElement("canvas"); pix.small = document.createElement("canvas"); }
    if (pix.big.width !== w || pix.big.height !== h) { pix.big.width = w; pix.big.height = h; }
    const sw = Math.round(w / RENDER_SCALE), sh = Math.round(h / RENDER_SCALE);
    if (pix.small.width !== sw || pix.small.height !== sh) { pix.small.width = sw; pix.small.height = sh; }
    return pix;
  }
  function pixelate(src, x, y, w, h) {
    const p = pixelCanvases(w, h);
    const sg = p.small.getContext("2d");
    sg.imageSmoothingEnabled = true; sg.imageSmoothingQuality = "high";
    sg.clearRect(0, 0, p.small.width, p.small.height);
    sg.drawImage(src, 0, 0, p.small.width, p.small.height);
    const g = src.getContext("2d");
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, w, h);
    g.drawImage(p.small, 0, 0, w, h);
    g.restore();
  }
  function drawPixelLayer(ctx, drawFn) {
    const w = ctx.canvas.width, h = ctx.canvas.height;
    const p = pixelCanvases(w, h);
    const bg = p.big.getContext("2d");
    bg.setTransform(1, 0, 0, 1, 0, 0);
    bg.clearRect(0, 0, w, h);
    bg.setTransform(ctx.getTransform());
    bg.imageSmoothingEnabled = true;
    drawFn(bg);
    const sg = p.small.getContext("2d");
    sg.setTransform(1, 0, 0, 1, 0, 0);
    /* nearest-neighbour downscale: hard pixel edges, no soft halo */
    sg.imageSmoothingEnabled = false;
    sg.clearRect(0, 0, p.small.width, p.small.height);
    sg.drawImage(p.big, 0, 0, p.small.width, p.small.height);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(p.small, 0, 0, w, h);
    ctx.restore();
  }

  AG.World3D = {
    CAM: CAM,
    GEOM: GEOM,
    broomReady: broomReady,
    setCameraPan: setCameraPan,
    setDebugOverlay: setDebugOverlay,
    project: project,
    unprojectGround: unprojectGround,
    cellToWorldCenter: cellToWorldCenter,
    screenToCell: screenToCell,
    dragTarget: dragTarget,
    screenToRow: screenToRow,
    render: renderWorld,
    scrollPx: scrollPx
  };
})(window);
