/* Banbukeyo's throw, for the painted rig in src/rigs/banbukeyo.js.
   She leans back and dips her fruit arm, then whips it up like a springy branch: the arm BENDS along its
   length while its root stays in the trunk (so no gap opens at the joint), and the breadfruit leaves her
   hand near the top of the swing (game.js releaseBreadfruit, at def.releaseAt). The crown and the other
   fruit swing after her, the little tern stretches up on its perch, and she settles with a wobble.
   While the fruit is away her cupped hand stays on the arm and the fruit grows back into it.
   This file draws the arm, the fruit and the hand itself (paint-rig hides the "arm" layer and its child
   "fruit-right" while it acts); at rest the plant keeps paint-rig's one-picture idle.
   Rig px come from the rig's own numbers: trace px x 0.1110647 around the feet at trace (299.6, 649.7). */
(function (global) {
  "use strict";
  const AG = global.AtollGarden;
  const rig = AG.RIGS && AG.RIGS.banbukeyo;
  if (!rig) return;
  const { clamp01 } = AG.RigKit;
  const def = AG.PLANT_DEFS.banbukeyo;
  const look = Object.assign({ rate: 1, breath: 0, tilt: 0, sway: 1, regrowAt: 0.6 }, AG.PLANT_IDLE && AG.PLANT_IDLE.banbukeyo);
  const S = 0.1110646927236719, G = [299.5980861244019, 649.7097288676237];
  const RX = x => (x - G[0]) * S, RY = y => (y - G[1]) * S;
  const ease = u => u * u * (3 - 2 * u);

  /* The layers this file draws or reads (bounds, pivots and sway from src/rigs/banbukeyo.js). */
  const CROWN_BOUNDS = [37, 101, 564, 522];
  const ARM_BOUNDS = [417, 404, 643, 579], ARM_SWAY = 0.02, ARM_DEPTH = 1;
  const FRUIT_BOUNDS = [452, 264, 643, 468], FRUIT_SWAY = 0.03, FRUIT_DEPTH = 2;
  const A = [RX(432.2934609250399), RY(539.4704944178628)];   /* the arm's root, where the trunk holds it */
  const FP = [RX(543.5534290271132), RY(401.6714513556619)];  /* the fruit's own pivot */

  /* ---- timing ---- */
  const REL = def.releaseAt;                      /* the fruit leaves here */
  const FLING = 0.09;                             /* the fast upward whip */
  const WIND = REL - FLING * 0.71;                /* wind-up ends, the whip starts */
  const END = def.throwTime;
  const BACK = look.regrowAt, POP = 0.32;         /* fruit away, then pops back (as paint-rig's throwPart) */
  const ARM_BACK = 0.3, ARM_TOP = -0.62;          /* bend at the hand (canvas turn: minus lifts the hand) */

  function armAt(e) {
    if (e <= 0) return 0;
    if (e < WIND) return ARM_BACK * ease(e / WIND);
    if (e < WIND + FLING) return ARM_BACK + (ARM_TOP - ARM_BACK) * ease((e - WIND) / FLING);
    const s = e - WIND - FLING;
    return ARM_TOP * Math.exp(-s / 0.1) * Math.cos(s * 14);
  }
  /* the whole tree: lean back and squat on the wind-up, lean into the throw, settle */
  function bodyAt(e) {
    if (e <= 0) return { angle: 0, x: 0, sx: 0, sy: 0 };
    if (e < WIND) {
      const w = ease(e / WIND);
      return { angle: -0.045 * w, x: -0.5 * w, sx: 0.02 * w, sy: -0.045 * w };
    }
    if (e < WIND + FLING) {
      const u = ease((e - WIND) / FLING);
      return { angle: -0.045 + 0.105 * u, x: -0.5 + 1.4 * u, sx: 0.02 - 0.035 * u, sy: -0.045 + 0.08 * u };
    }
    const s = e - WIND - FLING;
    const d = Math.exp(-s / 0.11) * Math.cos(s * 11);
    return { angle: 0.06 * d, x: 0.9 * d, sx: -0.015 * d, sy: 0.035 * d };
  }
  /* How much of the idle breathing and swaying is left: none at the release, so the flying fruit
     starts exactly on the painted one (releasePoint), then it comes back. */
  function idleLeft(e) {
    if (e < REL) return 1 - ease(clamp01(e / WIND));
    return ease(clamp01((e - REL) / 0.5));
  }
  function pose(e) {
    const lag = bodyAt(e - 0.045), lag2 = bodyAt(e - 0.08);
    const hop = clamp01((e - WIND) / 0.34);
    return {
      body: bodyAt(e),
      arm: armAt(e),
      crown: -0.6 * lag.angle,
      fruitLeft: -1.1 * lag2.angle,
      /* the tern stands up tall in surprise; it never lifts off, so its perch never shows */
      birdSy: 0.16 * Math.sin(Math.PI * hop)
    };
  }

  /* ---- the bend: the arm is cut into thin strips across its length; each turns a little more ---- */
  const S0 = 0.6, S1 = 12, STRIPS = 22, LAP = 0.4;   /* rig px from the root; LAP = overlap between strips */
  function bendAt(a) {
    let x = A[0] + S0, y = A[1];
    const strips = [];
    for (let k = 0; k < STRIPS; k++) {
      const s = S0 + (S1 - S0) * k / STRIPS, e = S0 + (S1 - S0) * (k + 1) / STRIPS;
      const ang = a * ease((k + 0.5) / STRIPS);
      strips.push({ s, e, x, y, ang });
      x += (e - s) * Math.cos(ang);
      y += (e - s) * Math.sin(ang);
    }
    return { strips, end: { s: S1, x, y, ang: a } };
  }
  /* a rest-pose point carried by the arm's end */
  function onEnd(end, p) {
    const dx = p[0] - (A[0] + end.s), dy = p[1] - A[1], c = Math.cos(end.ang), s = Math.sin(end.ang);
    return [end.x + dx * c - dy * s, end.y + dx * s + dy * c];
  }

  /* ---- pictures, cut once from the rig's own tiles at its tile density ---- */
  const D = 4;                                     /* px per rig px, as paint-rig caches tiles */
  function frameOf(b) {
    const L = (b[0] - G[0]) * S * D, T = (b[1] - G[1]) * S * D, R = (b[2] - G[0]) * S * D, B = (b[3] - G[1]) * S * D;
    return { w: Math.ceil(R) - Math.floor(L) + 4, h: Math.ceil(B) - Math.floor(T) + 4,
      cx: (Math.floor(L) + Math.ceil(R)) / 2 / D, cy: (Math.floor(T) + Math.ceil(B)) / 2 / D };
  }
  const FRUIT_FRAME = frameOf(FRUIT_BOUNDS);
  const FRUIT = [FRUIT_FRAME.cx, FRUIT_FRAME.cy];  /* middle of the breadfruit tile (drawPart centres on it) */
  function canvasOf(w, h) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  /* One layer at rest on its own canvas; x0, y0 = rig px of the canvas corner. */
  function layerPic(id, bounds, pad) {
    const f = frameOf(bounds);
    const canvas = canvasOf(f.w + 2 * pad, f.h + 2 * pad);
    if (!rig.drawPart(canvas.getContext("2d"), id, pad + f.w / 2, pad + f.h / 2, D, 0)) return null;
    return { canvas, x0: f.cx - (pad + f.w / 2) / D, y0: f.cy - (pad + f.h / 2) / D };
  }
  function flashOf(canvas) {
    const f = canvasOf(canvas.width, canvas.height), x = f.getContext("2d");
    x.drawImage(canvas, 0, 0);
    x.globalCompositeOperation = "source-atop";
    x.fillStyle = "rgba(255,255,255," + AG.RigKit.HIT_TINT + ")";
    x.fillRect(0, 0, f.width, f.height);
    return f;
  }
  function hsv(r, g, b) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d > 0) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, mx ? d / mx : 0, mx / 255];
  }
  function dilate(m, w, h, r) {
    const out = new Uint8Array(m.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!m[y * w + x]) continue;
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        const X = x + i, Y = y + j;
        if (X >= 0 && Y >= 0 && X < w && Y < h && i * i + j * j <= r * r + r) out[Y * w + X] = 1;
      }
    }
    return out;
  }
  function soften(m, w, h) {                       /* 0/1 mask -> 0..1 with a 2 px soft edge */
    let a = Float32Array.from(m);
    for (let pass = 0; pass < 2; pass++) {
      const b = new Float32Array(a.length);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let s = 0, c = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
          const X = x + i, Y = y + j;
          if (X >= 0 && Y >= 0 && X < w && Y < h) { s += a[Y * w + X]; c++; }
        }
        b[y * w + x] = s / c;
      }
      a = b;
    }
    return a;
  }
  /* mean colour of the painting's dark outline in a picture */
  function outlineColour(px, n, skip) {
    const oc = [0, 0, 0];
    let on = 0;
    for (let i = 0; i < n; i++) {
      if (px[i * 4 + 3] < 220 || (skip && skip[i])) continue;
      const [h, , v] = hsv(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
      if (v < 0.32 && h < 50) { for (let k = 0; k < 3; k++) oc[k] += px[i * 4 + k]; on++; }
    }
    return oc.map(c => (on ? c / on : 60));
  }

  /* The mirrored skin's rim is a little smaller than the painted rim beside it, which left a step and a
     soft tail in the outline where the hand used to be. Over that stretch the rim becomes a smooth arc
     from the painted rim on one side to the painted rim on the other, with the same 4.6 px dark outline.
     fp = the fruit picture being made (changed in place), op = the painting, fm = where the hand was. */
  function smoothRim(fp, op, fm, W, H, oc) {
    const N = W * H, solid = i => op[i * 4 + 3] > 127;
    const handZone = new Uint8Array(N), leaf = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (fm[i] > 0) handZone[i] = 1;
      if (op[i * 4 + 3] > 24 && hsv(op[i * 4], op[i * 4 + 1], op[i * 4 + 2])[0] > 85) leaf[i] = 1;
    }
    const away = dilate(handZone, W, H, 8), nearLeaf = dilate(leaf, W, H, 4);
    /* circle through the painted rim, away from the hand and the stem leaf (least squares) */
    let sxx = 0, sxy = 0, syy = 0, sx = 0, sy = 0, n = 0, sxb = 0, syb = 0, sb = 0;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (!solid(i) || away[i] || nearLeaf[i]) continue;
      if (solid(i - 1) && solid(i + 1) && solid(i - W) && solid(i + W)) continue;
      const X = x + 0.5, Y = y + 0.5, b = X * X + Y * Y;
      sxx += 4 * X * X; sxy += 4 * X * Y; syy += 4 * Y * Y; sx += 2 * X; sy += 2 * Y; n++;
      sxb += 2 * X * b; syb += 2 * Y * b; sb += b;
    }
    if (n < 20) return;
    const det3 = (a, b, c, d, e, f, g, h, k) => a * (e * k - f * h) - b * (d * k - f * g) + c * (d * h - e * g);
    const D0 = det3(sxx, sxy, sx, sxy, syy, sy, sx, sy, n);
    if (!D0) return;
    const cx = det3(sxb, sxy, sx, syb, syy, sy, sb, sy, n) / D0;
    const cy = det3(sxx, sxb, sx, sxy, syb, sy, sx, sb, n) / D0;
    const c0 = det3(sxx, sxy, sxb, sxy, syy, syb, sx, sy, sb) / D0;
    const R = Math.sqrt(c0 + cx * cx + cy * cy);
    if (!(R > 4)) return;
    const at = (deg, s) => {
      const t = deg * Math.PI / 180, X = Math.floor(cx + s * Math.cos(t)), Y = Math.floor(cy + s * Math.sin(t));
      return X >= 0 && Y >= 0 && X < W && Y < H ? Y * W + X : -1;
    };
    /* the stretch of rim (whole degrees) that the hand covered */
    const span = new Uint8Array(360);
    for (let d = 0; d < 360; d++) for (let s = Math.floor(R - 8); s <= R + 8; s++) {
      const i = at(d, s);
      if (i >= 0 && handZone[i]) { span[d] = 1; break; }
    }
    let start = span.indexOf(0);
    if (start < 0) return;
    const ends = () => {
      let e0 = -1, e1 = -1;
      for (let k = 1; k <= 360; k++) if (span[(start + k) % 360]) { if (e0 < 0) e0 = start + k; e1 = start + k; }
      return [e0, e1];
    };
    let [a0, a1] = ends();
    if (a0 < 0) return;
    start = Math.round((a0 + a1) / 2 + 180) % 360;  /* count degrees from the side opposite the hand */
    [a0, a1] = ends();
    if (a1 - a0 > 300) return;
    const RAMP = 10, t0 = a0 - RAMP, t1 = a1 + RAMP;
    /* painted rim radius just outside that stretch (mean over 5 degrees) */
    const rimAt = d => {
      let sum = 0;
      for (let e = -2; e <= 2; e++) {
        let last = R - 12;
        for (let s = R - 12; s <= R + 12; s += 0.25) { const i = at(d + e, s); if (i >= 0 && solid(i)) last = s; }
        sum += last;
      }
      return sum / 5 + 0.5;
    };
    const r0 = rimAt(t0), r1 = rimAt(t1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const X = x + 0.5 - cx, Y = y + 0.5 - cy, r = Math.hypot(X, Y);
      if (r < R - 14 || r > R + 10) continue;
      let d = Math.atan2(Y, X) * 180 / Math.PI;
      while (d < start) d += 360;
      while (d >= start + 360) d -= 360;
      if (d <= t0 || d >= t1) continue;
      const w = d < a0 ? ease((d - t0) / RAMP) : d > a1 ? ease((t1 - d) / RAMP) : 1;
      const rho = r0 + (r1 - r0) * ease((d - t0) / (t1 - t0));
      const i = (y * W + x) * 4, cur = fp[i + 3] / 255, cov = clamp01(rho - r + 0.5);
      const a = cur * (1 - w) + cov * w;
      if (a <= 0) { fp[i + 3] = 0; continue; }
      if (cur <= 0) for (let k = 0; k < 3; k++) fp[i + k] = oc[k];
      const ow = w * clamp01((4.6 - (rho - r)) / 1.2);
      for (let k = 0; k < 3; k++) fp[i + k] = Math.round(fp[i + k] * (1 - ow) + oc[k] * ow);
      fp[i + 3] = Math.round(a * 255);
    }
    return { cx, cy, R, from: a0 % 360, to: a1 % 360, r0, r1 };
  }

  /* The painted "fruit-right" layer is the breadfruit AND the cupped hand under it. Cut from it: the fruit
     alone (it flies and grows back; where the hand covered it, the fruit gets its own skin mirrored from
     its shaded side, and its dark outline back) and the hand alone (it stays on the arm). */
  function fruitPics() {
    const pic = layerPic("fruit-right", FRUIT_BOUNDS, 8);
    if (!pic) return null;
    const W = pic.canvas.width, H = pic.canvas.height, N = W * H;
    const op = pic.canvas.getContext("2d").getImageData(0, 0, W, H).data;
    const orange = new Uint8Array(N), skin = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (op[i * 4 + 3] < 24) continue;
      const [h, s, v] = hsv(op[i * 4], op[i * 4 + 1], op[i * 4 + 2]);
      if (h >= 5 && h <= 42 && s >= 0.5 && v >= 0.45) orange[i] = 1;
      else if ((h > 44 && h < 150 && v >= 0.3) || (s < 0.3 && v > 0.8)) skin[i] = 1;
    }
    /* the hand: its orange and, close to it, everything that isn't fruit skin (its dark outline) */
    const near = dilate(orange, W, H, 4), hand = new Uint8Array(N);
    for (let i = 0; i < N; i++) hand[i] = orange[i] || (near[i] && !skin[i] && op[i * 4 + 3] > 0) ? 1 : 0;
    const fill = dilate(hand, W, H, 2);
    /* the fruit's round: left, right and top edge of its skin away from the hand and the leaf */
    let x0 = W, x1 = -1, y0 = H;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!skin[i] || fill[i] || hsv(op[i * 4], op[i * 4 + 1], op[i * 4 + 2])[0] > 85) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
    }
    const fcx = (x0 + x1 + 1) / 2, fcy = y0 + (x1 - x0 + 1) / 2;
    /* its shaded left side, mirrored across a line at 110 degrees, lands where the hand was */
    const mir = canvasOf(W, H), mx = mir.getContext("2d"), th = 110 * Math.PI / 180;
    mx.translate(fcx, fcy); mx.rotate(th); mx.scale(1, -1); mx.rotate(-th); mx.translate(-fcx, -fcy);
    mx.drawImage(pic.canvas, 0, 0);
    const mp = mx.getImageData(0, 0, W, H).data;
    const fm = soften(fill, W, H);
    const fruit = canvasOf(W, H), fx = fruit.getContext("2d"), F = fx.createImageData(W, H), fp = F.data;
    const handC = canvasOf(W, H), hx = handC.getContext("2d"), Hd = hx.createImageData(W, H), hp = Hd.data;
    for (let i = 0; i < N; i++) {
      const m = fm[i], ao = op[i * 4 + 3] / 255 * (1 - m), am = mp[i * 4 + 3] / 255 * m, a = ao + am;
      if (a > 0) {
        for (let k = 0; k < 3; k++) fp[i * 4 + k] = Math.round((op[i * 4 + k] * ao + mp[i * 4 + k] * am) / a);
        fp[i * 4 + 3] = Math.round(a * 255);
      }
      const ha = hand[i] ? op[i * 4 + 3] : 0;
      if (ha > 0) {
        for (let k = 0; k < 3; k++) hp[i * 4 + k] = op[i * 4 + k];
        hp[i * 4 + 3] = Math.round(ha);
      }
    }
    /* the mirrored edge where the hand was gets the fruit's dark outline */
    const oc = outlineColour(op, N, fill);
    const solid = (X, Y) => X >= 0 && Y >= 0 && X < W && Y < H && fp[(Y * W + X) * 4 + 3] > 127;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, m = fm[i];
      if (m <= 0 || !solid(x, y)) continue;
      let d2 = 99;
      for (let j = -5; j <= 5; j++) for (let k = -5; k <= 5; k++) if (!solid(x + k, y + j)) d2 = Math.min(d2, j * j + k * k);
      const w = m * clamp01((4.6 - Math.sqrt(d2)) / 1.2);
      if (w > 0) for (let k = 0; k < 3; k++) fp[i * 4 + k] = Math.round(fp[i * 4 + k] * (1 - w) + oc[k] * w);
    }
    const rim = smoothRim(fp, op, fm, W, H, oc);
    fx.putImageData(F, 0, 0);
    hx.putImageData(Hd, 0, 0);
    /* the middle of the palm: the new fruit swells out of it */
    let px = 0, py = 0, pn = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (orange[y * W + x]) { px += x; py += y; pn++; }
    const palm = pn ? [pic.x0 + px / pn / D, pic.y0 + py / pn / D] : FP;
    const at = c => ({ canvas: c, flash: flashOf(c), x0: pic.x0, y0: pic.y0 });
    return { held: at(pic.canvas), fruit: at(fruit), hand: at(handC), alpha: op, palm, rim };
  }

  /* The crown was painted with a straight cut where the fruit covers it. When the fruit swings away that
     cut would show, so the leaf grows on a little way in under the fruit (its own edge colours carried
     outward) and gets the leaf's dark outline. All of it is hidden under the fruit at rest. */
  const GROW_IN = 6;                               /* px (1.5 rig px) */
  function crownEdgePic(fruit) {
    const pic = layerPic("crown", CROWN_BOUNDS, 2);
    if (!pic) return null;
    const W = pic.canvas.width, H = pic.canvas.height, N = W * H;
    const cp = pic.canvas.getContext("2d").getImageData(0, 0, W, H).data;
    /* the fruit's footprint on the crown's canvas (both sit on the same pixel grid) */
    const fw = fruit.held.canvas.width, fh = fruit.held.canvas.height;
    const ox = Math.round((fruit.held.x0 - pic.x0) * D), oy = Math.round((fruit.held.y0 - pic.y0) * D);
    const under = new Uint8Array(N);
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      const X = x + ox, Y = y + oy;
      if (X >= 0 && Y >= 0 && X < W && Y < H && fruit.alpha[(y * fw + x) * 4 + 3] > 60) under[Y * W + X] = 1;
    }
    /* close pin-holes in that footprint (seams between the fruit's own painted pieces) */
    {
      const grownOut = dilate(under, W, H, 2), holes = new Uint8Array(N);
      for (let i = 0; i < N; i++) holes[i] = grownOut[i] ? 0 : 1;
      const back = dilate(holes, W, H, 2);
      for (let i = 0; i < N; i++) under[i] = back[i] ? 0 : 1;
    }
    const inside = (X, Y) => X >= 0 && Y >= 0 && X < W && Y < H;
    /* solid leaf only: its soft rim under the fruit is covered by the new strip too, so no seam shows */
    const leaf = new Uint8Array(N);
    for (let i = 0; i < N; i++) leaf[i] = cp[i * 4 + 3] >= 250 || (cp[i * 4 + 3] > 127 && !under[i]) ? 1 : 0;
    /* the new strip: grown out from the leaf one pixel ring at a time, under the fruit only; each new
       pixel takes the mean colour of its grown neighbours, so the leaf's colours flow out smoothly */
    const out = canvasOf(W, H), octx = out.getContext("2d"), O = octx.createImageData(W, H), opx = O.data;
    const grown = Uint8Array.from(leaf), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) if (leaf[i]) for (let k = 0; k < 3; k++) col[i * 3 + k] = cp[i * 4 + k];
    let any = false;
    for (let ring = 0; ring < GROW_IN; ring++) {
      const add = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (!under[i] || grown[i]) continue;
        let n = 0, r = 0, g = 0, b = 0;
        for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
          const X = x + k, Y = y + j, q = Y * W + X;
          if ((j || k) && inside(X, Y) && grown[q]) { n++; r += col[q * 3]; g += col[q * 3 + 1]; b += col[q * 3 + 2]; }
        }
        if (n) add.push(i, r / n, g / n, b / n);
      }
      for (let a = 0; a < add.length; a += 4) {
        const i = add[a];
        grown[i] = 1;
        col[i * 3] = add[a + 1]; col[i * 3 + 1] = add[a + 2]; col[i * 3 + 2] = add[a + 3];
        for (let k = 0; k < 3; k++) opx[i * 4 + k] = Math.round(add[a + 1 + k]);
        opx[i * 4 + 3] = 255;
        any = true;
      }
    }
    if (!any) return null;
    /* the leaf's own soft pixels along the old cut, next to the new strip: made solid, so no light
       dots show between the two */
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, a = cp[i * 4 + 3];
      if (!a || a >= 250 || opx[i * 4 + 3]) continue;
      let near = -1;
      for (let j = -2; j <= 2 && near < 0; j++) for (let k = -2; k <= 2; k++) {
        const X = x + k, Y = y + j;
        if (inside(X, Y) && grown[Y * W + X] && !leaf[Y * W + X]) { near = Y * W + X; break; }
      }
      if (near < 0) continue;
      const f = a / 255;                          /* its own colour where it was solid, the strip's elsewhere */
      for (let k = 0; k < 3; k++) opx[i * 4 + k] = Math.round(cp[i * 4 + k] * f + opx[near * 4 + k] * (1 - f));
      opx[i * 4 + 3] = 255;
      grown[i] = 1;
    }
    /* the strip also covers the leaf's own pixels for 3 px in from the old cut, so where the two meet
       there is solid leaf underneath and no light seam can show when both are drawn turned and scaled */
    const strip = new Uint8Array(N);
    for (let i = 0; i < N; i++) strip[i] = grown[i] && !leaf[i] ? 1 : 0;
    const band = dilate(strip, W, H, 3);
    for (let i = 0; i < N; i++) {
      if (!band[i] || !leaf[i] || opx[i * 4 + 3]) continue;
      for (let k = 0; k < 3; k++) opx[i * 4 + k] = cp[i * 4 + k];
      opx[i * 4 + 3] = cp[i * 4 + 3];
    }
    /* the dark outline along the grown edge (only where the outside is under the fruit) */
    const oc = outlineColour(cp, N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!grown[i] || !under[i] && !opx[i * 4 + 3]) continue;
      let d2 = 99;
      for (let j = -5; j <= 5; j++) for (let k = -5; k <= 5; k++) {
        const X = x + k, Y = y + j;
        if (inside(X, Y) && under[Y * W + X] && !grown[Y * W + X]) d2 = Math.min(d2, j * j + k * k);
      }
      const w = clamp01((4.4 - Math.sqrt(d2)) / 1.2);
      if (w <= 0) continue;
      const base = opx[i * 4 + 3] ? [opx[i * 4], opx[i * 4 + 1], opx[i * 4 + 2]] : [cp[i * 4], cp[i * 4 + 1], cp[i * 4 + 2]];
      for (let k = 0; k < 3; k++) opx[i * 4 + k] = Math.round(base[k] * (1 - w) + oc[k] * w);
      opx[i * 4 + 3] = opx[i * 4 + 3] ? 255 : Math.round(w * cp[i * 4 + 3]);
    }
    octx.putImageData(O, 0, 0);
    return { canvas: out, flash: flashOf(out), x0: pic.x0, y0: pic.y0 };
  }

  let pics;
  function picsReady() {
    if (pics) return pics;
    const fruit = fruitPics(), arm = layerPic("arm", ARM_BOUNDS, 2);
    if (!fruit || !arm) return null;
    arm.flash = flashOf(arm.canvas);
    pics = { fruit, arm, crownEdge: crownEdgePic(fruit) };
    return pics;
  }
  rig.actingPictures = picsReady;                 /* for test tools */
  function blit(ctx, pic, hit) {
    ctx.drawImage(hit ? pic.flash : pic.canvas, pic.x0, pic.y0, pic.canvas.width / D, pic.canvas.height / D);
  }
  /* part of the arm between s0 and s1 (rig px from the root), carried by tr (or at rest) */
  function armSlice(ctx, arm, img, s0, s1, tr) {
    const u0 = Math.max(0, Math.floor((A[0] + s0 - arm.x0) * D));
    const u1 = Math.min(img.width, Math.ceil((A[0] + s1 - arm.x0) * D));
    if (u1 <= u0) return;
    ctx.save();
    if (tr) {
      ctx.translate(tr.x, tr.y);
      ctx.rotate(tr.ang);
      ctx.translate(-(A[0] + tr.s), -A[1]);
    }
    ctx.drawImage(img, u0, 0, u1 - u0, img.height, arm.x0 + u0 / D, arm.y0, (u1 - u0) / D, img.height / D);
    ctx.restore();
  }

  /* The arm, bent, with the fruit and hand riding its end. ctx is in the trunk's frame. */
  function drawArm(ctx, hit, st, p) {
    ctx.save();
    if (st.armSway) {
      ctx.translate(A[0], A[1]);
      ctx.rotate(st.armSway);
      ctx.translate(-A[0], -A[1]);
    }
    const img = hit ? p.arm.flash : p.arm.canvas;
    const bend = bendAt(st.bend);
    if (Math.abs(st.bend) < 1e-4) blit(ctx, p.arm, hit);
    else {
      armSlice(ctx, p.arm, img, -99, S0 + LAP, null);
      for (const k of bend.strips) armSlice(ctx, p.arm, img, k.s - LAP, k.e + LAP, k);
      armSlice(ctx, p.arm, img, S1 - LAP, 99, bend.end);
    }
    const end = bend.end;
    ctx.translate(end.x, end.y);
    ctx.rotate(end.ang);
    ctx.translate(-(A[0] + end.s), -A[1]);
    ctx.translate(FP[0], FP[1]);
    ctx.rotate(st.fruitSway);
    ctx.translate(-FP[0], -FP[1]);
    if (st.fruit === "held") blit(ctx, p.fruit.held, hit);
    else {
      if (st.grow > 0) {
        const palm = p.fruit.palm;
        ctx.save();
        ctx.translate(palm[0], palm[1]);
        ctx.scale(st.grow, st.grow);
        ctx.translate(-palm[0], -palm[1]);
        blit(ctx, p.fruit.fruit, hit);
        ctx.restore();
      }
      blit(ctx, p.fruit.hand, hit);
    }
    ctx.restore();
  }

  const REST = { crown: {}, "fruit-left": {}, arm: {}, "fruit-right": {}, bird: {} };
  rig.action = function (plant, t, quiet) {
    /* e: seconds into the throw; after it, the settle and the fruit growing back */
    const since = plant.lastShotAt === undefined ? -1 : t - plant.lastShotAt;
    const away = since >= 0 && since < BACK + POP;
    let e;
    if (plant.animTimer > 0) e = END - plant.animTimer;
    else if (away) e = REL + since;
    else return null;                             /* resting: keep the one-picture idle */
    const p = picsReady();
    if (!p) return null;
    const ps = pose(e);
    const phase = t * 1.7 * look.rate + (plant.bobPhase || 0) * 2.3;
    const idle = quiet ? 0 : idleLeft(e);
    /* paint-rig's idle breath and tilt, kept here (ownBody) so they can fade out for the release */
    const tilt = look.tilt * Math.sin(phase) * idle, breath = look.breath * Math.sin(phase * 2) * idle;
    let grow = 0;
    if (away && since >= BACK) {
      const u = (since - BACK) / POP;
      grow = quiet ? 1 : 1 + 0.28 * Math.sin(u * Math.PI) - (1 - u) * (1 - u);
    }
    const st = {
      bend: ps.arm,
      armSway: look.sway * ARM_SWAY * Math.sin(phase - ARM_DEPTH * 0.53) * idle,
      fruitSway: look.sway * FRUIT_SWAY * Math.sin(phase - FRUIT_DEPTH * 0.53) * idle,
      fruit: away ? "away" : "held",
      grow
    };
    let trunk = null;
    return {
      amount: 1,
      quietGain: 0.5,
      ownBody: true,
      body: { angle: ps.body.angle + tilt, x: ps.body.x, sx: ps.body.sx + breath, sy: ps.body.sy - breath },
      hiddenParts: { arm: true },
      parts: Object.assign({}, REST, {
        crown: { angle: ps.crown },
        "fruit-left": { angle: ps.fruitLeft },
        bird: { sy: ps.birdSy }
      }),
      afterPart: {
        body: ctx => { trunk = ctx.getTransform(); },
        crown: (ctx, hit) => { if (p.crownEdge) blit(ctx, p.crownEdge, hit); },
        "fruit-left": (ctx, hit) => {
          if (!trunk) return;
          ctx.save();
          ctx.setTransform(trunk);
          drawArm(ctx, hit, st, p);
          ctx.restore();
        }
      }
    };
  };

  /* The flying breadfruit: like drawPart(ctx, "fruit-right", ...) but without the hand. */
  rig.drawFruit = function (ctx, x, y, size, angle) {
    const p = picsReady();
    if (!p) return rig.drawPart(ctx, "fruit-right", x, y, size, angle);
    const f = p.fruit.fruit;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle || 0);
    ctx.scale(size, size);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(f.canvas, f.x0 - FRUIT[0], f.y0 - FRUIT[1], f.canvas.width / D, f.canvas.height / D);
    ctx.restore();
    return true;
  };

  /* Where the breadfruit is when it leaves her hand, from her feet: x and height in world units, and
     its turn, so the flying fruit starts exactly on the painted one (no idle sway is left then). */
  rig.releasePoint = function (usz) {
    const ps = pose(REL);
    const end = bendAt(ps.arm).end;
    let [x, y] = onEnd(end, FRUIT);
    const b = ps.body;
    x *= 1 + b.sx; y *= 1 + b.sy;
    const cb = Math.cos(b.angle), sb = Math.sin(b.angle);
    const rx = x * cb - y * sb + b.x, ry = x * sb + y * cb;
    const k = 1.12 * (usz || 1) / 57.07;
    return { x: rx * k, y: -ry * k / 0.7716, angle: end.ang + b.angle };
  };

  /* Rig gallery: idle, wind-up, the throw, hit, and the damage stages paint2rig listed. */
  rig.demo = [
    { label: "idle", pose: {}, t: 0.6 },
    { label: "wind-up", pose: { animTimer: END - WIND }, t: 0.6 },
    { label: "throw", pose: { animTimer: END - REL }, t: 0.6 },
    { label: "hit", pose: { hitFlash: 0.1 }, t: 0.6 },
    ...(rig.demo || []).filter(d => /^Damage/.test(d.label))
  ];
  rig.loop = function (t) {
    const out = {};
    if (t >= 1 && t < 1 + END) out.animTimer = 1 + END - t;
    if (t >= 1 + REL && t < 1 + REL + 1.3) out.lastShotAt = 1 + REL;
    if (t > 2.4 && t < 2.55) out.hitFlash = 0.1;
    return out;
  };
})(window);
