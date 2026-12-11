/* Atoll Garden effects kit (Fable wave 1): ground shadows, soft light sprites, the Iru sun,
   particles and small status marks. This file only draws; game state stays in game.js. */
(function (global) {
  "use strict";
  const AG = global.AtollGarden;
  const TAU = Math.PI * 2;
  const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }

  function rgbOf(color) {
    if (Array.isArray(color)) return color[0] + "," + color[1] + "," + color[2];
    const m = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(color || "");
    if (m) return parseInt(m[1], 16) + "," + parseInt(m[2], 16) + "," + parseInt(m[3], 16);
    const s = /^#([\da-f])([\da-f])([\da-f])$/i.exec(color || "");
    if (s) return parseInt(s[1] + s[1], 16) + "," + parseInt(s[2] + s[2], 16) + "," + parseInt(s[3] + s[3], 16);
    return "255,255,255";
  }

  /* ------------------------------------------------------------------------
     Cached soft sprites (radial gradients are painted once, then blitted)
     ------------------------------------------------------------------------ */
  const cache = new Map();
  function radial(key, size, stops) {
    let c = cache.get(key);
    if (c) return c;
    c = makeCanvas(size, size);
    const g = c.getContext("2d");
    const r = size / 2;
    const grd = g.createRadialGradient(r, r, 0, r, r, r);
    for (let i = 0; i < stops.length; i++) grd.addColorStop(stops[i][0], stops[i][1]);
    g.fillStyle = grd;
    g.fillRect(0, 0, size, size);
    cache.set(key, c);
    return c;
  }
  /* The ground shadow: an oval that is solid in the middle and blurs out to nothing at the
     edge, with no hard line (PvZ style). Drawn squashed, so the soft edge is soft both ways. */
  function ovalSprite() {
    return radial("oval", 128, [[0, "rgba(0,0,0,1)"], [0.42, "rgba(0,0,0,0.94)"], [0.62, "rgba(0,0,0,0.70)"], [0.8, "rgba(0,0,0,0.33)"], [0.92, "rgba(0,0,0,0.09)"], [1, "rgba(0,0,0,0)"]]);
  }
  function glowSprite(color) {
    const rgb = rgbOf(color);
    return radial("glow:" + rgb, 128, [[0, "rgba(" + rgb + ",1)"], [0.22, "rgba(" + rgb + ",0.66)"], [0.55, "rgba(" + rgb + ",0.20)"], [1, "rgba(" + rgb + ",0)"]]);
  }
  function puffSprite(color) {
    const rgb = rgbOf(color);
    return radial("puff:" + rgb, 64, [[0, "rgba(" + rgb + ",1)"], [0.5, "rgba(" + rgb + ",0.92)"], [0.8, "rgba(" + rgb + ",0.38)"], [1, "rgba(" + rgb + ",0)"]]);
  }

  /* ------------------------------------------------------------------------
     Ground shadows.
     Every plant, spirit, cart and thrown fruit sits on a soft dark oval right under
     its feet. That oval is what makes a unit look like it stands on the ground, so it
     is never pushed sideways by the light. All ovals are drawn into one low-resolution
     buffer, turned into one flat colour (a little warm or cool for the time of day)
     and multiplied onto the yard once, so two ovals that overlap merge softly.
     ------------------------------------------------------------------------ */
  const DEFAULT_LIGHT = { dx: -0.30, dz: 0.95, len: 0.5, a: 0.34, contact: 0.3, r: 58, g: 34, b: 52, pool: [255, 226, 150], flicker: 0 };
  const OVAL_STRENGTH = 0.56;  /* how dark the middle of an oval is (0..1) */
  const OVAL_SOFT = 1.22;      /* the soft edge reaches this much past the old hard oval */
  const shadow = { canvas: null, c: null, pw: 0, ph: 0, x0: 0, y0: 0, vw: 0, vh: 0, res: 0.5, light: DEFAULT_LIGHT, on: false,
    bx0: 0, by0: 0, bx1: 0, by1: 0, dx: 0, dy: 0, dw: 0, dh: 0, off: false, blend: null, useLayer: false };

  /* Screen size of a unit's oval: rx and rz are world radii (the same numbers the old hard
     ovals used), lifted is how high the unit is off the ground in world units. */
  const ovalOut = { x: 0, y: 0, w: 0, h: 0, a: 0 };
  function ovalAt(project, wx, wz, rx, rz, lifted) {
    const p = project(wx, 0, wz);
    if (!p.visible) return null;
    const up = lifted > 0 ? lifted : 0;
    const shrink = 1 / (1 + up * 0.45);
    ovalOut.w = Math.max(3, rx * p.scale * 0.94 * OVAL_SOFT * shrink);
    ovalOut.h = Math.max(1.5, rz * p.scale * 0.44 * OVAL_SOFT * shrink);
    /* a little in front of the feet, so the unit stands in the back half and the front half shows */
    ovalOut.x = p.x + ovalOut.w * 0.05;
    ovalOut.y = p.y + ovalOut.h * 0.28;
    ovalOut.a = 1 / (1 + up * 1.6);
    return ovalOut;
  }

  /* The buffer covers the logical rectangle (x0, y0, vw, vh): the strip of ground where
     shadows can fall. Only the part that really gets drawn on is cleared, flattened
     and put on the yard (the "dirty box"), so an almost empty yard costs almost nothing. */
  function shadowBegin(x0, y0, vw, vh, light) {
    const res = shadow.res;
    const pw = Math.ceil(vw * res), ph = Math.ceil(vh * res);
    if (!shadow.canvas) shadow.canvas = makeCanvas(pw, ph);
    const c = shadow.c = shadow.c || shadow.canvas.getContext("2d");
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    if (shadow.canvas.width !== pw || shadow.canvas.height !== ph) {
      shadow.canvas.width = pw;
      shadow.canvas.height = ph;
    } else if (shadow.dw > 0) {
      c.clearRect(shadow.dx, shadow.dy, shadow.dw, shadow.dh);
    }
    c.setTransform(res, 0, 0, res, -x0 * res, -y0 * res);
    c.imageSmoothingEnabled = true;
    shadow.pw = pw; shadow.ph = ph; shadow.x0 = x0; shadow.y0 = y0; shadow.vw = vw; shadow.vh = vh;
    shadow.bx0 = 1e9; shadow.by0 = 1e9; shadow.bx1 = -1e9; shadow.by1 = -1e9;
    shadow.dw = 0;
    shadow.useLayer = false;
    shadow.light = light || DEFAULT_LIGHT;
    shadow.on = true;
    return c;
  }
  function shadowMark(x0, y0, x1, y1) {
    if (x0 < shadow.bx0) shadow.bx0 = x0;
    if (y0 < shadow.by0) shadow.by0 = y0;
    if (x1 > shadow.bx1) shadow.bx1 = x1;
    if (y1 > shadow.by1) shadow.by1 = y1;
  }

  /* The standing layer. Plants and parked carts do not move, so their ovals are laid down
     once into one layer (same scale as the buffer) and copied in with a single blit each
     frame. It is laid down again only when what stands where changes: `sig` is the
     caller's fingerprint of that. */
  const layer = { canvas: null, c: null, x0: 0, y0: 0, w: 0, h: 0, sig: NaN, color: "" };
  function layerBlit() {
    if (!(layer.w > 0)) return;
    const res = shadow.res, c = shadow.c;
    let fx = (layer.x0 - shadow.x0) * res, fy = (layer.y0 - shadow.y0) * res;
    /* while the camera rests the layer sits on whole buffer pixels: the cheapest copy */
    if (Math.abs(fx - Math.round(fx)) < 0.02) fx = Math.round(fx);
    if (Math.abs(fy - Math.round(fy)) < 0.02) fy = Math.round(fy);
    if (fx + layer.w < 0 || fx > shadow.pw || fy + layer.h < 0 || fy > shadow.ph) return;
    shadowMark(layer.x0, layer.y0, layer.x0 + layer.w / res, layer.y0 + layer.h / res);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(layer.canvas, 0, 0, layer.w, layer.h, fx, fy, layer.w, layer.h);
    c.setTransform(res, 0, 0, res, -shadow.x0 * res, -shadow.y0 * res);
  }
  /* Use the standing layer in this frame. Returns false when it is out of date: then
     call shadowLayerBuild with the list of standing things. */
  function shadowLayer(sig) {
    if (!shadow.on) return true;
    if (layer.sig !== sig) return false;
    shadow.useLayer = true;
    return true;
  }
  /* things: [{ wx, wz, rx, rz, a }] with world radii as for shadowBlob, a = strength (0..1). */
  function shadowLayerBuild(project, things, sig) {
    if (!shadow.on) return;
    const res = shadow.res;
    const ovals = [];
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (let i = 0; i < things.length; i++) {
      const k = things[i];
      const o = ovalAt(project, k.wx, k.wz, k.rx, k.rz, 0);
      if (!o) continue;
      ovals.push({ x: o.x, y: o.y, w: o.w, h: o.h, a: k.a === undefined ? 1 : k.a });
      if (o.x - o.w < bx0) bx0 = o.x - o.w;
      if (o.y - o.h < by0) by0 = o.y - o.h;
      if (o.x + o.w > bx1) bx1 = o.x + o.w;
      if (o.y + o.h > by1) by1 = o.y + o.h;
    }
    layer.color = "";
    layer.sig = sig;
    shadow.useLayer = true;
    if (!ovals.length) { layer.w = 0; layer.h = 0; return; }
    bx0 -= 2; by0 -= 2; bx1 += 2; by1 += 2;
    /* on the frame buffer's pixel grid at this camera position, so the copy is a plain blit */
    const x0 = shadow.x0 + Math.floor((bx0 - shadow.x0) * res) / res, y0 = shadow.y0 + Math.floor((by0 - shadow.y0) * res) / res;
    const w = Math.ceil((bx1 - x0) * res) + 1, h = Math.ceil((by1 - y0) * res) + 1;
    if (!layer.canvas) {
      layer.canvas = makeCanvas(w, h);
      layer.c = layer.canvas.getContext("2d");
    }
    const c = layer.c, cv = layer.canvas;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
    if (cv.width < w || cv.height < h) {
      cv.width = Math.max(cv.width, w);
      cv.height = Math.max(cv.height, h);
    } else c.clearRect(0, 0, cv.width, cv.height);
    c.imageSmoothingEnabled = true;
    c.setTransform(res, 0, 0, res, -x0 * res, -y0 * res);
    const sprite = ovalSprite();
    for (let i = 0; i < ovals.length; i++) {
      const o = ovals[i];
      c.globalAlpha = clamp01(o.a);
      c.drawImage(sprite, o.x - o.w, o.y - o.h, o.w * 2, o.h * 2);
    }
    c.globalAlpha = 1;
    layer.x0 = x0; layer.y0 = y0; layer.w = w; layer.h = h;
  }

  /* One soft oval under something at (wx, wz) that is lifted wy above the ground.
     rx and rz are world radii. strength 1 = a full shadow. The oval stays right below
     the thing; the higher it is, the smaller and fainter the oval. */
  function shadowBlob(project, wx, wy, wz, rx, rz, strength) {
    if (!shadow.on) return;
    const o = ovalAt(project, wx, wz, rx, rz, wy);
    if (!o) return;
    const a = clamp01((strength === undefined ? 1 : strength) * o.a);
    if (a <= 0.01) return;
    shadowMark(o.x - o.w - 1, o.y - o.h - 1, o.x + o.w + 1, o.y + o.h + 1);
    const c = shadow.c;
    c.globalAlpha = a;
    c.drawImage(ovalSprite(), o.x - o.w, o.y - o.h, o.w * 2, o.h * 2);
    c.globalAlpha = 1;
  }

  function shadowEnd(ctx, time) {
    if (!shadow.on) return;
    shadow.on = false;
    const L = shadow.light, c = shadow.c, res = shadow.res;
    /* the colour is the time of day's shadow tint, made dark enough to read as a shadow */
    const color = "rgb(" + Math.round(L.r * 0.7) + "," + Math.round(L.g * 0.7) + "," + Math.round(L.b * 0.7) + ")";
    let a = OVAL_STRENGTH;
    if (L.flicker > 0.01) a *= 1 - 0.16 * L.flicker * (0.5 + 0.5 * Math.sin(time * 9.1) * Math.sin(time * 5.3 + 1.7));
    const standing = shadow.useLayer && layer.w > 0;
    if (standing && shadow.bx1 < shadow.bx0) {
      /* Nothing moved into the buffer this frame, so the standing layer goes on the yard
         as it is. It keeps the flat shadow colour itself, so this frame draws nothing new. */
      if (layer.color !== color) {
        const lc = layer.c;
        lc.setTransform(1, 0, 0, 1, 0, 0);
        lc.globalAlpha = 1;
        lc.globalCompositeOperation = "source-in";
        lc.fillStyle = color;
        lc.fillRect(0, 0, layer.w, layer.h);
        lc.globalCompositeOperation = "source-over";
        layer.color = color;
      }
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.globalCompositeOperation = shadow.blend || "multiply";
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(layer.canvas, 0, 0, layer.w, layer.h, layer.x0, layer.y0, layer.w / res, layer.h / res);
      ctx.restore();
      return;
    }
    if (standing) layerBlit();
    /* the dirty box in whole buffer pixels */
    const sx = Math.max(0, Math.floor((shadow.bx0 - shadow.x0) * res) - 1);
    const sy = Math.max(0, Math.floor((shadow.by0 - shadow.y0) * res) - 1);
    const ex = Math.min(shadow.pw, Math.ceil((shadow.bx1 - shadow.x0) * res) + 1);
    const ey = Math.min(shadow.ph, Math.ceil((shadow.by1 - shadow.y0) * res) + 1);
    const sw = ex - sx, sh = ey - sy;
    if (sw <= 0 || sh <= 0) return;
    shadow.dx = sx; shadow.dy = sy; shadow.dw = sw; shadow.dh = sh;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-in";
    c.fillStyle = color;
    c.fillRect(sx, sy, sw, sh);
    c.globalCompositeOperation = "source-over";
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.globalCompositeOperation = shadow.blend || "multiply";
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(shadow.canvas, sx, sy, sw, sh, shadow.x0 + sx / res, shadow.y0 + sy / res, sw / res, sh / res);
    ctx.restore();
  }

  /* Warm pool of light on the ground (under an Iru orb, a fuse, a flame). */
  function lightPool(ctx, project, wx, wz, radius, strength, color) {
    const p = project(wx, 0, wz);
    if (!p.visible || strength <= 0.01) return;
    const w = radius * p.scale, h = radius * p.scale * 0.6;
    ctx.save();
    ctx.globalAlpha *= clamp01(strength);
    ctx.globalCompositeOperation = "screen";
    ctx.drawImage(glowSprite(color || [255, 226, 150]), p.x - w, p.y - h, w * 2, h * 2);
    ctx.restore();
  }

  /* Safaru Kaiydha's stink: a thin, murky green haze lying on the ground around her, exactly as wide as
     her chill reaches (world radius r), so the player can read which plants she affects. It is faint in
     the middle and a little thicker toward the rim; a few slow wisps drift around inside it.
     Kept subtle on purpose: it tints the sand, it does not cover it. */
  function hazeSprite() {
    return radial("haze", 160, [[0, "rgba(150,196,112,0.42)"], [0.4, "rgba(142,190,108,0.6)"], [0.74, "rgba(128,180,100,0.82)"],
      [0.88, "rgba(120,172,96,0.5)"], [1, "rgba(116,168,92,0)"]]);
  }
  function stinkAura(ctx, project, wx, wz, r, strength, t, seed) {
    const p = project(wx, 0, wz);
    if (!p.visible || strength <= 0.01) return;
    const back = project(wx, 0, wz - r), front = project(wx, 0, wz + r);
    const w = r * p.scale, cy = (back.y + front.y) / 2, h = (front.y - back.y) / 2;
    const s0 = seed || 0;
    ctx.save();
    const base = ctx.globalAlpha * clamp01(strength);
    ctx.globalAlpha = base * (0.36 + 0.04 * Math.sin(t * 1.1 + s0));
    ctx.drawImage(hazeSprite(), p.x - w, cy - h, w * 2, h * 2);
    /* wisps: soft puffs that circle slowly, each on its own ring, swelling and thinning */
    const puff = puffSprite([172, 208, 128]);
    for (let i = 0; i < 6; i++) {
      const dir = i % 2 ? -1 : 1;
      const a = s0 * 1.7 + i * 1.047 + dir * t * (0.16 + 0.03 * i);
      const ring = r * (0.42 + 0.4 * (0.5 + 0.5 * Math.sin(t * 0.31 + i * 2.1 + s0)));
      const q = project(wx + Math.cos(a) * ring, 0, wz + Math.sin(a) * ring * 0.92);
      if (!q.visible) continue;
      const pw = (0.44 + 0.12 * Math.sin(t * 0.9 + i)) * q.scale, phh = pw * 0.42;
      ctx.globalAlpha = base * (0.17 + 0.06 * Math.sin(t * 0.7 + i * 1.3 + s0));
      ctx.drawImage(puff, q.x - pw, q.y - phh, pw * 2, phh * 2);
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     The Iru sun: a round ball of light with soft petal rays that breathe in
     place. It does not spin and it casts light, not a dark shadow.
     ------------------------------------------------------------------------ */
  const IRU_D = 6;      /* sprite pixels per logical pixel */
  const IRU_R = 8.2;    /* core radius in logical pixels at scale 1 */
  let iruCore = null;
  function iruCoreSprite() {
    if (iruCore) return iruCore;
    const pad = 1.5, half = IRU_R + pad;
    const c = makeCanvas(half * 2 * IRU_D, half * 2 * IRU_D);
    const g = c.getContext("2d");
    g.scale(IRU_D, IRU_D);
    g.translate(half, half);
    const body = g.createRadialGradient(-IRU_R * 0.30, -IRU_R * 0.34, IRU_R * 0.06, 0, 0, IRU_R);
    body.addColorStop(0, "#fffde8");
    body.addColorStop(0.28, "#fff09a");
    body.addColorStop(0.62, "#ffd24a");
    body.addColorStop(0.88, "#fba623");
    body.addColorStop(1, "#ee8a16");
    g.beginPath();
    g.arc(0, 0, IRU_R, 0, TAU);
    g.fillStyle = body;
    g.fill();
    g.lineWidth = 1.0;
    g.strokeStyle = "rgba(168, 78, 10, 0.78)";
    g.stroke();
    /* bounce light low on the far side */
    g.beginPath();
    g.arc(0, 0, IRU_R * 0.74, 0.12 * Math.PI, 0.56 * Math.PI);
    g.lineWidth = 1.2;
    g.lineCap = "round";
    g.strokeStyle = "rgba(255, 244, 178, 0.55)";
    g.stroke();
    /* gloss */
    g.save();
    g.translate(-IRU_R * 0.36, -IRU_R * 0.42);
    g.rotate(-0.62);
    g.beginPath();
    g.ellipse(0, 0, IRU_R * 0.34, IRU_R * 0.19, 0, 0, TAU);
    g.fillStyle = "rgba(255,255,255,0.9)";
    g.fill();
    g.restore();
    g.beginPath();
    g.arc(IRU_R * 0.08, -IRU_R * 0.66, IRU_R * 0.07, 0, TAU);
    g.fillStyle = "rgba(255,255,255,0.8)";
    g.fill();
    iruCore = { canvas: c, half: half };
    return iruCore;
  }

  function star4(ctx, x, y, r, pinch) {
    const q = r * (pinch === undefined ? 0.2 : pinch);
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + q, y - q, x + r, y);
    ctx.quadraticCurveTo(x + q, y + q, x, y + r);
    ctx.quadraticCurveTo(x - q, y + q, x - r, y);
    ctx.quadraticCurveTo(x - q, y - q, x, y - r);
    ctx.closePath();
  }

  /* o: phase, double, quiet, alpha, sx, sy (squash), glow (false to leave the halo out), still (no ray pulse) */
  function drawIru(ctx, x, y, s, t, o) {
    o = o || {};
    const quiet = !!o.quiet;
    const ph = o.phase || 0;
    const big = o.double ? 1.17 : 1;
    const a = o.alpha === undefined ? 1 : o.alpha;
    const beat = quiet || o.still ? 0 : Math.sin(t * 3.3 + ph);
    const R = IRU_R * big;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s * (o.sx || 1), s * (o.sy || 1));
    if (o.glow !== false) {
      const gr = R * (2.75 + 0.2 * beat);
      ctx.globalAlpha = a * (0.62 + 0.1 * beat);
      ctx.globalCompositeOperation = "screen";
      ctx.drawImage(glowSprite([255, 212, 92]), -gr, -gr, gr * 2, gr * 2);
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.globalAlpha = a;

    /* Petal rays: long and short ones trade length, in place. */
    const n = 12;
    const r0 = R * 0.86;
    ctx.lineJoin = "round";
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let k = pass; k < n; k += 2) {
        const len = R * (pass ? 0.42 : 0.66) * (1 + (pass ? -0.24 : 0.24) * beat);
        const w = R * (pass ? 0.17 : 0.215);
        const ang = (k / n) * TAU - Math.PI / 2;
        const cs = Math.cos(ang), sn = Math.sin(ang);
        const bx = cs * r0, by = sn * r0;
        const tx = cs * (r0 + len), ty = sn * (r0 + len);
        const mx = cs * (r0 + len * 0.5), my = sn * (r0 + len * 0.5);
        ctx.moveTo(bx - sn * w, by + cs * w);
        ctx.quadraticCurveTo(mx - sn * w * 0.9, my + cs * w * 0.9, tx, ty);
        ctx.quadraticCurveTo(mx + sn * w * 0.9, my - cs * w * 0.9, bx + sn * w, by - cs * w);
        ctx.closePath();
      }
      ctx.fillStyle = pass ? "#ffbe38" : "#ffd24c";
      ctx.fill();
      ctx.lineWidth = 0.75;
      ctx.strokeStyle = "rgba(176, 84, 12, 0.72)";
      ctx.stroke();
    }

    const core = iruCoreSprite();
    const h = core.half * big;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(core.canvas, -h, -h, h * 2, h * 2);

    /* Two small twinkles that open and close at fixed spots. */
    if (!quiet && !o.still) {
      for (let k = 0; k < 2; k++) {
        const u = (t * 0.9 + ph * 0.31 + k * 0.5) % 1;
        const tw = Math.sin(u * Math.PI);
        if (tw < 0.05) continue;
        const ang = ph + k * 2.4 + Math.floor(t * 0.9 + ph * 0.31 + k * 0.5) * 1.9;
        const d = R * 1.55;
        ctx.globalAlpha = a * tw * 0.95;
        star4(ctx, Math.cos(ang) * d, Math.sin(ang) * d * 0.9, R * 0.34 * tw, 0.14);
        ctx.fillStyle = "#fffdf0";
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /* A still Iru on a transparent square canvas, for the HUD icon and the fly-to-bank sprite. */
  function iruIcon(px, glow) {
    const c = makeCanvas(px, px);
    const g = c.getContext("2d");
    const s = px / (IRU_R * (glow ? 5.6 : 3.5));
    drawIru(g, px / 2, px / 2, s, 0, { still: true, glow: !!glow });
    return c;
  }

  /* ------------------------------------------------------------------------
     Particles. pt.shape picks the look; old particles map on to round shapes.
     ------------------------------------------------------------------------ */
  function drawParticle(ctx, pt, p, sz, ratio, t) {
    const shape = pt.shape || (pt.ring ? "ring" : pt.puff ? "puff" : pt.water ? "water" : "dot");
    const base = pt.alpha === undefined ? 1 : pt.alpha;
    if (shape === "ring") {
      const grow = 1 + (1 - ratio) * (pt.spread || 2.2);
      ctx.globalAlpha = ratio * base;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, sz * grow * 1.4, sz * grow * 0.56, 0, 0, TAU);
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(0.6, (pt.width || 2.1) * ratio);
      ctx.stroke();
      return;
    }
    if (shape === "puff" || shape === "wisp") {
      const r = sz * (0.8 + (1 - ratio) * (shape === "wisp" ? 1.5 : 1.05));
      ctx.globalAlpha = Math.min(1, ratio * 1.6) * base * (shape === "wisp" ? 0.6 : 0.82);
      ctx.drawImage(puffSprite(pt.color), p.x - r, p.y - r * 0.86, r * 2, r * 1.72);
      return;
    }
    if (shape === "glow") {
      const r = sz * (1 + (1 - ratio) * 0.6);
      ctx.save();
      ctx.globalAlpha = ratio * base;
      ctx.globalCompositeOperation = "screen";
      ctx.drawImage(glowSprite(pt.color), p.x - r, p.y - r, r * 2, r * 2);
      ctx.restore();
      return;
    }
    if (shape === "water") {
      ctx.globalAlpha = ratio * base;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, sz * 0.78, sz * 0.38, Math.atan2(-pt.vy, pt.vx), 0, TAU);
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = "#6f766c";
      ctx.lineWidth = 0.7;
      ctx.stroke();
      ctx.fill();
      return;
    }
    const spin = (pt.rot || 0) + (pt.spin || 0) * (pt.maxLife - pt.life);
    if (shape === "part") {
      /* a painted piece of a plant rig, knocked loose */
      const rig = AG.RIGS && AG.RIGS[pt.rig];
      ctx.globalAlpha = Math.min(1, ratio * 3.2) * base;
      if (rig && rig.drawPart) rig.drawPart(ctx, pt.part, p.x, p.y, sz, spin);
      return;
    }
    ctx.globalAlpha = Math.min(1, ratio * 1.8) * base;
    if (shape === "spark") {
      const r = sz * (0.55 + 0.45 * Math.sin(ratio * Math.PI));
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.translate(p.x, p.y);
      ctx.rotate(spin);
      star4(ctx, 0, 0, r, 0.16);
      ctx.fillStyle = pt.color;
      ctx.fill();
      ctx.restore();
      return;
    }
    if (shape === "leaf" || shape === "petal") {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(spin);
      ctx.beginPath();
      if (shape === "leaf") {
        ctx.moveTo(-sz * 0.9, 0);
        ctx.quadraticCurveTo(0, -sz * 0.62, sz * 0.9, 0);
        ctx.quadraticCurveTo(0, sz * 0.62, -sz * 0.9, 0);
      } else {
        ctx.ellipse(0, 0, sz * 0.7, sz * 0.42, 0, 0, TAU);
      }
      ctx.fillStyle = pt.color;
      ctx.fill();
      if (sz > 2.2) {
        ctx.lineWidth = 0.6;
        ctx.strokeStyle = "rgba(40, 24, 10, 0.55)";
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    if (shape === "chunk") {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(spin);
      const r = sz * 0.62;
      ctx.beginPath();
      ctx.moveTo(-r, -r * 0.3);
      ctx.lineTo(-r * 0.2, -r);
      ctx.lineTo(r * 0.9, -r * 0.5);
      ctx.lineTo(r, r * 0.5);
      ctx.lineTo(-r * 0.1, r);
      ctx.lineTo(-r * 0.95, r * 0.55);
      ctx.closePath();
      ctx.fillStyle = pt.color;
      ctx.fill();
      ctx.lineWidth = 0.7;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(54, 26, 10, 0.8)";
      ctx.stroke();
      ctx.restore();
      return;
    }
    /* dot: a round bit, stretched a little along its flight */
    const r = Math.max(0.7, sz * 0.5);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, TAU);
    ctx.fillStyle = pt.color;
    ctx.fill();
  }

  /* ------------------------------------------------------------------------
     Small board marks
     ------------------------------------------------------------------------ */
  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arc(x + w - r, y + r, r, -Math.PI / 2, 0);
    ctx.lineTo(x + w, y + h - r);
    ctx.arc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    ctx.lineTo(x + r, y + h);
    ctx.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
    ctx.lineTo(x, y + r);
    ctx.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
    ctx.closePath();
  }

  /* Health pill. bars: [{ pct, color }] stacked top to bottom. cx = centre x, y = top. */
  function healthPill(ctx, cx, y, w, bars, alpha) {
    if (alpha <= 0.01) return;
    const bh = 2.4, gap = 0.8;
    const h = bars.length * bh + (bars.length - 1) * gap;
    const x = cx - w / 2;
    ctx.save();
    ctx.globalAlpha *= alpha;
    roundRectPath(ctx, x - 1.2, y - 1.2, w + 2.4, h + 2.4, (h + 2.4) / 2);
    ctx.fillStyle = "rgba(38, 18, 10, 0.92)";
    ctx.fill();
    for (let i = 0; i < bars.length; i++) {
      const by = y + i * (bh + gap);
      const pw = Math.max(0, Math.min(1, bars[i].pct)) * w;
      if (pw <= 0.3) continue;
      roundRectPath(ctx, x, by, Math.max(bh, pw), bh, bh / 2);
      ctx.fillStyle = bars[i].color;
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(x + 1, by + 0.35, Math.max(0, pw - 2), 0.7);
    }
    ctx.restore();
  }

  /* Dizzy stars circling a stunned head. */
  function stunStars(ctx, x, y, r, t) {
    ctx.save();
    for (let k = 0; k < 3; k++) {
      const ang = t * 6.2 + k * (TAU / 3);
      const sx = x + Math.cos(ang) * r;
      const sy = y + Math.sin(ang) * r * 0.34;
      const front = Math.sin(ang) > 0;
      ctx.globalAlpha = front ? 1 : 0.55;
      star4(ctx, sx, sy, front ? 3.1 : 2.3, 0.3);
      ctx.fillStyle = "#ffd75a";
      ctx.fill();
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = "rgba(92, 46, 8, 0.9)";
      ctx.stroke();
    }
    ctx.restore();
  }

  /* Cold breath on the ground under a chilled unit. */
  function chillMark(ctx, x, y, w, t) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha *= 0.5 + 0.12 * Math.sin(t * 4);
    ctx.drawImage(glowSprite([120, 236, 214]), x - w, y - w * 0.34, w * 2, w * 0.68);
    ctx.restore();
  }

  /* A small "shh" bubble over a hushed plant. */
  function hushMark(ctx, x, y, t) {
    const bob = Math.sin(t * 3.2) * 0.8;
    ctx.save();
    ctx.translate(x, y + bob);
    roundRectPath(ctx, -8, -5, 16, 9, 4.5);
    ctx.fillStyle = "#efe2ff";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#3d1d66";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, 3.6);
    ctx.lineTo(0, 7);
    ctx.lineTo(2.4, 3.6);
    ctx.closePath();
    ctx.fillStyle = "#efe2ff";
    ctx.fill();
    ctx.fillStyle = "#4b2478";
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.arc(k * 4, -0.5, 1.15, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  AG.FX = {
    shadowBegin: shadowBegin,
    shadowLayer: shadowLayer,
    shadowLayerBuild: shadowLayerBuild,
    shadowBlob: shadowBlob,
    shadowEnd: shadowEnd,
    shadowState: shadow,
    lightPool: lightPool,
    stinkAura: stinkAura,
    glowSprite: glowSprite,
    puffSprite: puffSprite,
    drawIru: drawIru,
    iruIcon: iruIcon,
    IRU_R: IRU_R,
    drawParticle: drawParticle,
    healthPill: healthPill,
    stunStars: stunStars,
    chillMark: chillMark,
    hushMark: hushMark,
    star4: star4,
    roundRectPath: roundRectPath
  };
})(window);
