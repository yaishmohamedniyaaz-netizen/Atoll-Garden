/* ==========================================================================
   Atoll Garden — Pure Integer HD Pixel-Art Rasterizer
   Direct ImageData pixel plotting, Bayer 4x4 dithering, directional hue-ramp
   shading, pinnate palm-frond geometry, and crisp 1px chromatic outlining.
   ========================================================================== */

(function (global) {
  "use strict";

  const AG = (global.AtollGarden = global.AtollGarden || {});

  /* 4x4 Ordered Bayer threshold matrix (0..15) */
  const BAYER4 = [
    0, 8, 2, 10,
    12, 4, 14, 6,
    3, 11, 1, 9,
    15, 7, 13, 5
  ];

  const colorCache = Object.create(null);

  function parseColor(hex) {
    if (typeof hex === "number") return hex >>> 0;
    if (colorCache[hex] !== undefined) return colorCache[hex];
    let s = hex;
    if (s[0] === "#") s = s.slice(1);
    let r = 0, g = 0, b = 0, a = 255;
    if (s.length === 3) {
      r = parseInt(s[0] + s[0], 16);
      g = parseInt(s[1] + s[1], 16);
      b = parseInt(s[2] + s[2], 16);
    } else if (s.length === 6) {
      r = parseInt(s.slice(0, 2), 16);
      g = parseInt(s.slice(2, 4), 16);
      b = parseInt(s.slice(4, 6), 16);
    } else if (s.length === 8) {
      r = parseInt(s.slice(0, 2), 16);
      g = parseInt(s.slice(2, 4), 16);
      b = parseInt(s.slice(4, 6), 16);
      a = parseInt(s.slice(6, 8), 16);
    }
    /* Little-endian ABGR packed uint32 for ImageData */
    const packed = ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
    colorCache[hex] = packed >>> 0;
    return packed >>> 0;
  }

  function bayerVal(x, y) {
    return BAYER4[((y & 3) << 2) | (x & 3)] / 16;
  }

  function makeRng(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function PixelSurface(w, h) {
    this.w = w | 0;
    this.h = h | 0;
    this.canvas = document.createElement("canvas");
    this.canvas.width = this.w;
    this.canvas.height = this.h;
    this.ctx = this.canvas.getContext("2d");
    this.img = this.ctx.createImageData(this.w, this.h);
    this.u32 = new Uint32Array(this.img.data.buffer);
  }

  PixelSurface.prototype.px = function (x, y, color) {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    const c = parseColor(color);
    const a = c >>> 24;
    if (a === 0) return;
    if (a === 255) {
      this.u32[iy * this.w + ix] = c;
      return;
    }
    const idx = iy * this.w + ix;
    const dst = this.u32[idx];
    const da = dst >>> 24;
    if (da === 0) {
      this.u32[idx] = c;
      return;
    }
    const alpha = a / 255;
    const inv = 1 - alpha;
    const sr = c & 255;
    const sg = (c >>> 8) & 255;
    const sb = (c >>> 16) & 255;
    const dr = dst & 255;
    const dg = (dst >>> 8) & 255;
    const db = (dst >>> 16) & 255;
    const rr = (sr * alpha + dr * inv) | 0;
    const rg = (sg * alpha + dg * inv) | 0;
    const rb = (sb * alpha + db * inv) | 0;
    const ra = Math.min(255, a + ((da * inv) | 0));
    this.u32[idx] = ((ra << 24) | (rb << 16) | (rg << 8) | rr) >>> 0;
  };

  PixelSurface.prototype.getPx = function (x, y) {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return 0;
    return this.u32[iy * this.w + ix];
  };

  PixelSurface.prototype.clearPx = function (x, y) {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    this.u32[iy * this.w + ix] = 0;
  };

  /* Choose color from ordered ramp [dark..light] with crisp Bayer dithering */
  PixelSurface.prototype.rampPx = function (x, y, t, ramp) {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    const clamped = t < 0 ? 0 : t > 1 ? 1 : t;
    const scaled = clamped * (ramp.length - 1);
    const lo = Math.floor(scaled);
    const hi = Math.min(ramp.length - 1, lo + 1);
    const frac = scaled - lo;
    const pick = frac > bayerVal(ix, iy) ? ramp[hi] : ramp[lo];
    this.px(ix, iy, pick);
  };

  PixelSurface.prototype.rect = function (x, y, w, h, color) {
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.w, Math.round(x + w));
    const y1 = Math.min(this.h, Math.round(y + h));
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        this.px(px, py, color);
      }
    }
  };

  PixelSurface.prototype.ditherRect = function (x, y, w, h, colorA, colorB, ratio) {
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.w, Math.round(x + w));
    const y1 = Math.min(this.h, Math.round(y + h));
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        this.px(px, py, ratio > bayerVal(px, py) ? colorB : colorA);
      }
    }
  };

  PixelSurface.prototype.disc = function (cx, cy, r, color) {
    const r2 = r * r;
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + r));
    for (let py = y0; py <= y1; py++) {
      const dy = py - cy;
      for (let px = x0; px <= x1; px++) {
        const dx = px - cx;
        if (dx * dx + dy * dy <= r2) {
          this.px(px, py, color);
        }
      }
    }
  };

  PixelSurface.prototype.ellipse = function (cx, cy, rx, ry, color) {
    if (rx <= 0 || ry <= 0) return;
    const invRx2 = 1 / (rx * rx);
    const invRy2 = 1 / (ry * ry);
    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + ry));
    for (let py = y0; py <= y1; py++) {
      const dy = py - cy;
      const ny2 = dy * dy * invRy2;
      for (let px = x0; px <= x1; px++) {
        const dx = px - cx;
        if (dx * dx * invRx2 + ny2 <= 1.0) {
          this.px(px, py, color);
        }
      }
    }
  };

  /* Directional lit spherical/ovoid pixel-art shading with hue-shifted ramp */
  PixelSurface.prototype.shadedEllipse = function (cx, cy, rx, ry, ramp, lx, ly) {
    if (rx <= 0 || ry <= 0) return;
    const lightX = lx !== undefined ? lx : -0.45;
    const lightY = ly !== undefined ? ly : -0.55;
    const invRx = 1 / rx;
    const invRy = 1 / ry;
    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + ry));
    for (let py = y0; py <= y1; py++) {
      const ny = (py - cy) * invRy;
      const ny2 = ny * ny;
      for (let px = x0; px <= x1; px++) {
        const nx = (px - cx) * invRx;
        const d2 = nx * nx + ny2;
        if (d2 <= 1.0) {
          const nz = Math.sqrt(Math.max(0, 1.0 - d2));
          const dot = nx * lightX + ny * lightY + nz * 0.72;
          const t = Math.max(0, Math.min(1, (dot + 0.35) * 0.78));
          this.rampPx(px, py, t, ramp);
        }
      }
    }
  };

  /* Crisp Bresenham line with optional thickness */
  PixelSurface.prototype.line = function (x0, y0, x1, y1, color, radius) {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    const r = radius || 0;
    while (true) {
      if (r <= 0.6) this.px(ix0, iy0, color);
      else this.disc(ix0, iy0, r, color);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = err * 2;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  };

  /* Shaded tapered capsule (great for trunks, limbs, chili pods, ropes) */
  PixelSurface.prototype.capsule = function (x0, y0, x1, y1, r0, r1, ramp) {
    const vx = x1 - x0;
    const vy = y1 - y0;
    const len = Math.hypot(vx, vy) || 1;
    const nx = -vy / len;
    const ny = vx / len;
    const maxR = Math.max(r0, r1) + 1;
    const minX = Math.max(0, Math.floor(Math.min(x0, x1) - maxR));
    const maxX = Math.min(this.w - 1, Math.ceil(Math.max(x0, x1) + maxR));
    const minY = Math.max(0, Math.floor(Math.min(y0, y1) - maxR));
    const maxY = Math.min(this.h - 1, Math.ceil(Math.max(y0, y1) + maxR));
    const len2 = len * len;

    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const dx = px - x0;
        const dy = py - y0;
        let u = (dx * vx + dy * vy) / len2;
        if (u < 0) u = 0;
        else if (u > 1) u = 1;
        const cx = x0 + vx * u;
        const cy = y0 + vy * u;
        const r = r0 + (r1 - r0) * u;
        const dist = Math.hypot(px - cx, py - cy);
        if (dist <= r) {
          /* Cross-section lighting from top-left */
          const side = ((px - cx) * nx + (py - cy) * ny) / Math.max(0.5, r);
          const radial = Math.sqrt(Math.max(0, 1 - (dist * dist) / (r * r + 0.01)));
          const shade = 0.45 - side * 0.34 + radial * 0.32 - (py - cy) * 0.05;
          this.rampPx(px, py, Math.max(0, Math.min(1, shade)), ramp);
        }
      }
    }
  };

  /* Integer scanline polygon rasterizer with optional directional ramp */
  PixelSurface.prototype.poly = function (pts, colorOrRamp, lightDir) {
    if (!pts || pts.length < 3) return;
    let minY = this.h;
    let maxY = 0;
    let minX = this.w;
    let maxX = 0;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i][1] < minY) minY = pts[i][1];
      if (pts[i][1] > maxY) maxY = pts[i][1];
      if (pts[i][0] < minX) minX = pts[i][0];
      if (pts[i][0] > maxX) maxX = pts[i][0];
    }
    const yStart = Math.max(0, Math.floor(minY));
    const yEnd = Math.min(this.h - 1, Math.ceil(maxY));
    const isRamp = Array.isArray(colorOrRamp);
    const lx = lightDir ? lightDir[0] : -0.45;
    const ly = lightDir ? lightDir[1] : -0.85;
    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);
    const nodes = [];

    for (let py = yStart; py <= yEnd; py++) {
      nodes.length = 0;
      const fy = py + 0.5;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i][0], yi = pts[i][1];
        const xj = pts[j][0], yj = pts[j][1];
        if ((yi <= fy && yj > fy) || (yj <= fy && yi > fy)) {
          nodes.push(xi + ((fy - yi) * (xj - xi)) / (yj - yi));
        }
      }
      nodes.sort(function (a, b) { return a - b; });
      for (let k = 0; k < nodes.length - 1; k += 2) {
        const x0 = Math.max(0, Math.ceil(nodes[k] - 0.5));
        const x1 = Math.min(this.w - 1, Math.floor(nodes[k + 1] - 0.5));
        for (let px = x0; px <= x1; px++) {
          if (!isRamp) {
            this.px(px, py, colorOrRamp);
          } else {
            const nx = (px - minX) / spanX - 0.5;
            const ny = (py - minY) / spanY - 0.5;
            const t = 0.54 + nx * lx + ny * ly;
            this.rampPx(px, py, t, colorOrRamp);
          }
        }
      }
    }
  };

  /* Arching pinnate coconut palm frond (fann) with individual feather leaflets */
  PixelSurface.prototype.palmFrond = function (x0, y0, cx, cy, x1, y1, leafLen, ramp, sideBias) {
    const steps = 22;
    const ribColor = ramp[ramp.length - 1];
    const darkRib = ramp[1] || ramp[0];
    let prevX = x0;
    let prevY = y0;

    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const it = 1 - t;
      const sx = it * it * x0 + 2 * it * t * cx + t * t * x1;
      const sy = it * it * y0 + 2 * it * t * cy + t * t * y1;
      const tx = 2 * it * (cx - x0) + 2 * t * (x1 - cx);
      const ty = 2 * it * (cy - y0) + 2 * t * (y1 - cy);
      const tLen = Math.hypot(tx, ty) || 1;
      const ux = tx / tLen;
      const uy = ty / tLen;
      /* Envelope peaks in middle of frond and tapers at base & tip */
      const env = Math.sin(t * Math.PI) * (0.55 + 0.45 * (1 - t * 0.4));
      const len = leafLen * env;

      /* Lower hanging leaflets (classic drooping coconut pinnate silhouette) */
      if (i >= 2 && len > 1.3) {
        const dropAngle = Math.atan2(uy, ux) + (ux >= 0 ? 1.05 : -1.05);
        const droopX = Math.cos(dropAngle) * len * 0.65 + ux * len * 0.35;
        const droopY = Math.abs(Math.sin(dropAngle)) * len * 0.85 + len * 0.25;
        const cIdx = t > 0.65 ? Math.min(ramp.length - 1, 2) : (i % 2 === 0 ? 1 : 0);
        this.line(sx, sy, sx + droopX, sy + droopY, ramp[cIdx], 0.8);
        /* Sunlit upper leaflets when frond arches upward */
        if (sideBias !== -1 && i % 2 === 0) {
          const upX = -uy * len * 0.48 * (ux >= 0 ? -1 : 1) + ux * len * 0.35;
          const upY = -Math.abs(ux) * len * 0.42 - len * 0.14;
          const hiIdx = t < 0.72 ? ramp.length - 1 : Math.max(0, ramp.length - 2);
          this.line(sx, sy, sx + upX, sy + upY, ramp[hiIdx], 0.7);
        }
      }
      /* Central spine (iloshi midrib) */
      this.line(prevX, prevY, sx, sy, t < 0.65 ? ribColor : darkRib, 0.7);
      prevX = sx;
      prevY = sy;
    }
  };

  /* Draw expressive PvZ-style pixel eyes & mouth directly on characters */
  PixelSurface.prototype.drawEyes = function (x, y, sep, lookX, mood, eyeColor) {
    const lx = Math.round(x - sep * 0.5);
    const rx = Math.round(x + sep * 0.5);
    const iy = Math.round(y);
    const pupil = eyeColor || "#13171e";
    const ox = lookX || 1;

    if (mood === "happy") {
      /* Joyful squinted arcs */
      this.line(lx - 2, iy + 1, lx, iy - 1, pupil, 0);
      this.line(lx, iy - 1, lx + 2, iy + 1, pupil, 0);
      this.line(rx - 2, iy + 1, rx, iy - 1, pupil, 0);
      this.line(rx, iy - 1, rx + 2, iy + 1, pupil, 0);
      return;
    }

    /* Crisp white sclera + glossy dark pupil + 1px catchlight */
    const ew = mood === "wide" ? 3 : 2.5;
    const eh = mood === "squint" ? 1.8 : 2.8;
    this.ellipse(lx, iy, ew, eh, "#fffdf5");
    this.ellipse(rx, iy, ew, eh, "#fffdf5");

    this.rect(lx - 1 + ox, iy - 1, 2, 2, pupil);
    this.rect(rx - 1 + ox, iy - 1, 2, 2, pupil);
    /* Specular sparkle pixel */
    this.px(lx - 1 + ox, iy - 1, "#ffffff");
    this.px(rx - 1 + ox, iy - 1, "#ffffff");

    if (mood === "fierce") {
      this.line(lx - 3, iy - 3, lx + 2, iy - 1, pupil, 0.6);
      this.line(rx + 3, iy - 3, rx - 2, iy - 1, pupil, 0.6);
    } else if (mood === "determined") {
      this.line(lx - 2, iy - 3, lx + 2, iy - 2, pupil, 0.5);
      this.line(rx - 2, iy - 2, rx + 2, iy - 3, pupil, 0.5);
    } else if (mood === "worried") {
      this.line(lx - 2, iy - 2, lx + 2, iy - 3, pupil, 0.5);
      this.line(rx - 2, iy - 3, rx + 2, iy - 2, pupil, 0.5);
    } else if (mood === "sour") {
      /* Cheeky asymmetric wink/squint */
      this.rect(lx - 2, iy - 2, 5, 1, pupil);
      this.line(rx - 2, iy - 3, rx + 2, iy - 1, pupil, 0.5);
    }
  };

  /* Automatic 4-neighbor chromatic 1px pixel-art silhouette outliner */
  PixelSurface.prototype.outline = function (outlineColor) {
    const c = parseColor(outlineColor);
    const w = this.w;
    const h = this.h;
    const src = new Uint32Array(this.u32);
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        if ((src[row + x] >>> 24) > 20) continue;
        const left = x > 0 && (src[row + x - 1] >>> 24) > 120;
        const right = x < w - 1 && (src[row + x + 1] >>> 24) > 120;
        const up = y > 0 && (src[row - w + x] >>> 24) > 120;
        const down = y < h - 1 && (src[row + w + x] >>> 24) > 120;
        if (left || right || up || down) {
          this.u32[row + x] = c;
        }
      }
    }
    return this;
  };

  /* Create a tinted variant (white flash, sour chill, chili burn) preserving alpha */
  PixelSurface.prototype.makeTintedCanvas = function (rMix, gMix, bMix, amount) {
    const out = document.createElement("canvas");
    out.width = this.w;
    out.height = this.h;
    const octx = out.getContext("2d");
    const img = octx.createImageData(this.w, this.h);
    const dst = new Uint32Array(img.data.buffer);
    const src = this.u32;
    const inv = 1 - amount;
    for (let i = 0; i < src.length; i++) {
      const p = src[i];
      const a = p >>> 24;
      if (a === 0) continue;
      const r = ((p & 255) * inv + rMix * amount) | 0;
      const g = (((p >>> 8) & 255) * inv + gMix * amount) | 0;
      const b = (((p >>> 16) & 255) * inv + bMix * amount) | 0;
      dst[i] = ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
    }
    octx.putImageData(img, 0, 0);
    return out;
  };

  PixelSurface.prototype.commit = function () {
    this.ctx.putImageData(this.img, 0, 0);
    return this.canvas;
  };

  AG.Pixel = {
    Surface: PixelSurface,
    parseColor: parseColor,
    bayerVal: bayerVal,
    makeRng: makeRng
  };
})(window);
