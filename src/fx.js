/* Atoll Garden effects kit (Fable wave 1): cast shadows, soft light sprites, the Iru sun,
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
  function blobSprite() {
    return radial("blob", 96, [[0, "rgba(0,0,0,1)"], [0.38, "rgba(0,0,0,0.80)"], [0.72, "rgba(0,0,0,0.26)"], [1, "rgba(0,0,0,0)"]]);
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
     Cast shadows.
     Every plant, spirit and cart is drawn a second time, sheared flat onto the
     ground away from the light, into one low-resolution buffer. The buffer is
     then turned into a single flat colour and multiplied onto the yard once, so
     overlapping shadows merge instead of stacking, and the shadow has the real
     shape of the thing that casts it. A soft blob at the feet seats each unit.
     ------------------------------------------------------------------------ */
  const DEFAULT_LIGHT = { dx: -0.30, dz: 0.95, len: 0.5, a: 0.34, contact: 0.3, r: 58, g: 34, b: 52, pool: [255, 226, 150], flicker: 0 };
  const shadow = { canvas: null, c: null, pw: 0, ph: 0, x0: 0, y0: 0, vw: 0, vh: 0, res: 0.5, light: DEFAULT_LIGHT, on: false,
    bx0: 0, by0: 0, bx1: 0, by1: 0, dx: 0, dy: 0, dw: 0, dh: 0, off: false, blend: null,
    ver: 1, ldx: 0, ldz: 0, llen: 0, lres: 0, lk: 0, useLayer: false };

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
    const L = shadow.light = light || DEFAULT_LIGHT;
    /* Kept shadows (the standing layer, the sprites) are only good for the light they were
       laid down under. The light is compared in whole steps, so a slow fade between two
       times of day lays them down a few times, not every frame. */
    const qdx = Math.round(L.dx * 100), qdz = Math.round(L.dz * 100), qlen = Math.round(L.len * 100), qk = Math.round(L.contact / Math.max(0.05, L.a) * 40);
    if (qdx !== shadow.ldx || qdz !== shadow.ldz || qlen !== shadow.llen || res !== shadow.lres || qk !== shadow.lk) {
      shadow.ldx = qdx; shadow.ldz = qdz; shadow.llen = qlen; shadow.lres = res; shadow.lk = qk;
      shadow.ver++;
    }
    shadow.on = true;
    return c;
  }
  function shadowMark(x0, y0, x1, y1) {
    if (x0 < shadow.bx0) shadow.bx0 = x0;
    if (y0 < shadow.by0) shadow.by0 = y0;
    if (x1 > shadow.bx1) shadow.bx1 = x1;
    if (y1 > shadow.by1) shadow.by1 = y1;
  }

  /* Start the shadow of something standing at ground point (wx, wz), lifted wy above it.
     Returns the buffer context, set so that drawing the unit with its feet at (0, 0),
     exactly as on the board, lays it down along the light. hw and hh are its half width
     and its height in logical px. Draw, then call shadowCastEnd(). Returns null when the
     shadow is off or out of sight: then draw nothing and do not call shadowCastEnd(). */
  function shadowCastBegin(project, wx, wy, wz, hw, hh) {
    if (!shadow.on) return null;
    const L = shadow.light, c = shadow.c;
    const g = project(wx, 0, wz);
    const U = g.y - project(wx, 1, wz).y;
    if (!(U > 1)) return null;
    const tip = project(wx + L.dx * L.len, 0, wz + L.dz * L.len);
    const kx = (tip.x - g.x) / U, ky = (tip.y - g.y) / U;
    const p0 = wy > 0.001 ? project(wx + L.dx * L.len * wy, 0, wz + L.dz * L.len * wy) : g;
    /* the unit's box (feet at 0,0, up to -hh) under the shear x' = x + kx*h, y' = ky*h */
    const tx = kx * hh, ty = ky * hh;
    const bx0 = p0.x - hw + Math.min(0, tx) - 3, bx1 = p0.x + hw + Math.max(0, tx) + 3;
    const by0 = p0.y + Math.min(0, ty) - 3, by1 = p0.y + Math.max(0, ty) + 3;
    if (bx1 < shadow.x0 || bx0 > shadow.x0 + shadow.vw || by1 < shadow.y0 || by0 > shadow.y0 + shadow.vh) return null;
    shadowMark(bx0, by0, bx1, by1);
    c.save();
    c.translate(p0.x, p0.y);
    c.transform(1, 0, -kx, -ky, 0, 0);
    return c;
  }
  function shadowCastEnd() { shadow.c.restore(); }

  /* The fast way to cast a shadow. The unit's shadow is laid down once into a small
     sprite at buffer size (kept in `cache`, which the caller owns), then copied in
     with a plain blit each frame. The sprite is redrawn when `sig` changes, when the
     unit's size changes, or when the light does. drawFn(ctx, a1..a5) must draw the
     unit with its feet at (0, 0), exactly as on the board; if it returns false the
     sprite is not kept.
     hw, hh: half width and height of the unit in logical px.
     bw, bh: half size of the soft contact blob at its feet in logical px (0 = none).
     snap: the unit stands still, so its sprite sits on whole buffer pixels (the
     cheapest copy); the leftover fraction of a pixel is baked into the sprite. */
  function shadowStamp(project, wx, wy, wz, hw, hh, bw, bh, cache, sig, snap, drawFn, a1, a2, a3, a4, a5) {
    if (!shadow.on) return;
    const L = shadow.light, c = shadow.c, res = shadow.res;
    const g = project(wx, 0, wz);
    const p0 = wy > 0.001 ? project(wx + L.dx * L.len * wy, 0, wz + L.dz * L.len * wy) : g;
    if (cache.sig !== sig || cache.ver !== shadow.ver || cache.hw !== hw || cache.hh !== hh || cache.bw !== bw) {
      const U = g.y - project(wx, 1, wz).y;
      if (!(U > 1)) return;
      const tip = project(wx + L.dx * L.len, 0, wz + L.dz * L.len);
      /* a point h px above the feet lands kx*h to the side and ky*h down the screen */
      const kx = (tip.x - g.x) / U, ky = (tip.y - g.y) / U;
      const tx = kx * hh, ty = ky * hh;
      let rx0 = -hw + (tx < 0 ? tx : 0), rx1 = hw + (tx > 0 ? tx : 0);
      let ry0 = ty < 0 ? ty : 0, ry1 = ty > 0 ? ty : 0;
      if (bw > 0) {
        if (-bw < rx0) rx0 = -bw;
        if (bw > rx1) rx1 = bw;
        if (-bh < ry0) ry0 = -bh;
        if (bh > ry1) ry1 = bh;
      }
      rx0 -= 6; rx1 += 6; ry0 -= 6; ry1 += 6;
      const w = Math.ceil((rx1 - rx0) * res) + 2, h = Math.ceil((ry1 - ry0) * res) + 2;
      if (!cache.canvas) {
        cache.canvas = makeCanvas(w + 4, h + 4);
        cache.c = cache.canvas.getContext("2d");
      }
      const sc = cache.c, cv = cache.canvas;
      sc.setTransform(1, 0, 0, 1, 0, 0);
      /* the sprite canvas only ever grows, so a walking spirit does not keep reallocating it */
      if (cv.width < w || cv.height < h) {
        cv.width = Math.max(cv.width, w + 4);
        cv.height = Math.max(cv.height, h + 4);
      } else sc.clearRect(0, 0, cv.width, cv.height);
      let ox = 0, oy = 0;
      if (snap) {
        const fx0 = (p0.x + rx0 - shadow.x0) * res, fy0 = (p0.y + ry0 - shadow.y0) * res;
        ox = fx0 - Math.floor(fx0);
        oy = fy0 - Math.floor(fy0);
      }
      sc.imageSmoothingEnabled = true;
      if (bw > 0) {
        sc.setTransform(res, 0, 0, res, ox - rx0 * res, oy - ry0 * res);
        sc.globalAlpha = clamp01(L.contact / Math.max(0.05, L.a));
        sc.drawImage(blobSprite(), -bw, -bh, bw * 2, bh * 2);
      }
      sc.globalAlpha = 1;
      /* buffer scale, the box corner moved to 0,0, and the shear along the light */
      sc.setTransform(res, 0, -kx * res, -ky * res, ox - rx0 * res, oy - ry0 * res);
      const kept = drawFn(sc, a1, a2, a3, a4, a5) !== false;
      cache.sig = kept ? sig : NaN;
      cache.ver = shadow.ver; cache.hw = hw; cache.hh = hh; cache.bw = bw;
      cache.w = w; cache.h = h; cache.rx0 = rx0; cache.ry0 = ry0; cache.ox = ox; cache.oy = oy;
    }
    const w = cache.w, h = cache.h;
    let fx = (p0.x + cache.rx0 - shadow.x0) * res - cache.ox, fy = (p0.y + cache.ry0 - shadow.y0) * res - cache.oy;
    if (snap) { fx = Math.round(fx); fy = Math.round(fy); }
    if (fx + w < 0 || fx > shadow.pw || fy + h < 0 || fy > shadow.ph) return;
    shadowMark(shadow.x0 + fx / res, shadow.y0 + fy / res, shadow.x0 + (fx + w) / res, shadow.y0 + (fy + h) / res);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(cache.canvas, 0, 0, w, h, fx, fy, w, h);
    c.setTransform(res, 0, 0, res, -shadow.x0 * res, -shadow.y0 * res);
  }

  /* The standing layer. Plants and parked carts do not move, so their shadows are laid
     down once into one layer (same scale as the buffer) and copied in with a single blit
     each frame. It is laid down again only when the things standing, their size or the
     light change: `sig` is the caller's fingerprint of what stands where. */
  const layer = { canvas: null, c: null, x0: 0, y0: 0, w: 0, h: 0, sig: NaN, ver: 0, color: "" };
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
    if (layer.sig !== sig || layer.ver !== shadow.ver) return false;
    shadow.useLayer = true;
    return true;
  }
  /* casters: [{ wx, wz, hw, hh, bw, bh, draw }]. hw, hh: half width and height in logical
     px. bw, bh: half size of the contact blob (0 = none). draw(ctx) paints the thing with
     its feet at (0, 0), exactly as on the board, and may return false while its art is
     still loading (the layer is then laid down again on the next frame). */
  function shadowLayerBuild(project, casters, sig) {
    if (!shadow.on) return;
    const L = shadow.light, res = shadow.res;
    const geo = [];
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (let i = 0; i < casters.length; i++) {
      const k = casters[i];
      const g = project(k.wx, 0, k.wz);
      const U = g.y - project(k.wx, 1, k.wz).y;
      if (!(U > 1)) { geo.push(null); continue; }
      const tip = project(k.wx + L.dx * L.len, 0, k.wz + L.dz * L.len);
      /* a point h px above the feet lands kx*h to the side and ky*h down the screen */
      const kx = (tip.x - g.x) / U, ky = (tip.y - g.y) / U;
      const tx = kx * k.hh, ty = ky * k.hh;
      const x0 = g.x + Math.min(-k.hw + Math.min(0, tx), -k.bw) - 6, x1 = g.x + Math.max(k.hw + Math.max(0, tx), k.bw) + 6;
      const y0 = g.y + Math.min(Math.min(0, ty), -k.bh) - 6, y1 = g.y + Math.max(Math.max(0, ty), k.bh) + 6;
      if (x0 < bx0) bx0 = x0;
      if (y0 < by0) by0 = y0;
      if (x1 > bx1) bx1 = x1;
      if (y1 > by1) by1 = y1;
      geo.push({ x: g.x, y: g.y, kx: kx, ky: ky });
    }
    layer.ver = shadow.ver;
    layer.color = "";
    shadow.useLayer = true;
    if (bx1 < bx0) { layer.w = 0; layer.h = 0; layer.sig = sig; return; }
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
    if (cv.width < w || cv.height < h) {
      cv.width = Math.max(cv.width, w);
      cv.height = Math.max(cv.height, h);
    } else c.clearRect(0, 0, cv.width, cv.height);
    c.imageSmoothingEnabled = true;
    const blobA = clamp01(L.contact / Math.max(0.05, L.a));
    let ok = true;
    for (let i = 0; i < casters.length; i++) {
      const k = casters[i], q = geo[i];
      if (!q) continue;
      c.setTransform(res, 0, 0, res, (q.x - x0) * res, (q.y - y0) * res);
      if (k.bw > 0) {
        c.globalAlpha = blobA;
        c.drawImage(blobSprite(), -k.bw, -k.bh, k.bw * 2, k.bh * 2);
        c.globalAlpha = 1;
      }
      if (k.draw) {
        c.save();
        c.transform(1, 0, -q.kx, -q.ky, 0, 0);
        if (k.draw(c) === false) ok = false;
        c.restore();
      }
    }
    layer.x0 = x0; layer.y0 = y0; layer.w = w; layer.h = h;
    layer.sig = ok ? sig : NaN;
  }

  /* Soft ellipse on the ground. rx and rz are world radii. strength 1 = a full contact shadow. */
  function shadowBlob(project, wx, wy, wz, rx, rz, strength) {
    if (!shadow.on) return;
    const L = shadow.light, c = shadow.c;
    const p = project(wx + L.dx * L.len * wy, 0, wz + L.dz * L.len * wy);
    if (!p.visible) return;
    const w = Math.max(2, rx * p.scale), h = Math.max(1, rz * p.scale * 0.63);
    shadowMark(p.x - w - 1, p.y - h - 1, p.x + w + 1, p.y + h + 1);
    const a = clamp01((strength === undefined ? 1 : strength) * Math.min(1, L.contact / Math.max(0.05, L.a)));
    c.globalAlpha = a;
    c.drawImage(blobSprite(), p.x - w, p.y - h, w * 2, h * 2);
    c.globalAlpha = 1;
  }

  function shadowEnd(ctx, time) {
    if (!shadow.on) return;
    shadow.on = false;
    const L = shadow.light, c = shadow.c, res = shadow.res;
    const color = "rgb(" + Math.round(L.r) + "," + Math.round(L.g) + "," + Math.round(L.b) + ")";
    let a = L.a;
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
    shadowCastBegin: shadowCastBegin,
    shadowCastEnd: shadowCastEnd,
    shadowStamp: shadowStamp,
    shadowLayer: shadowLayer,
    shadowLayerBuild: shadowLayerBuild,
    shadowBlob: shadowBlob,
    shadowEnd: shadowEnd,
    shadowState: shadow,
    lightPool: lightPool,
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
