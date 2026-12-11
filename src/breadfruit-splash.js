/* Banbukeyo's breadfruit splash.
   Where the breadfruit lands it bursts: a cream pulp splash flares out, the green rind breaks into
   shards, pulp chunks and juice drops fly, and a pulp splatter spreads on the sand over the 3x3 area
   that takes the splash damage. Drawn in code, in the painted look of the plants: dark brown outline,
   cream pulp, lime rind with round bumps.
   game.js calls spawn() at the landing and update() every frame; world3d.js calls drawGround()
   under the units and queue() to sort the burst and the flying bits in with the units. */
(function (global) {
  "use strict";
  const AG = (global.AtollGarden = global.AtollGarden || {});
  const TAU = Math.PI * 2;

  const C = {
    line: "#4a2a0e",
    pulp: "#f5e39f",
    pulpHi: "#fff8d6",
    pulpShade: "#d8b964",
    fibre: "#c9a24f",
    rind: "#9cc63a",
    rindHi: "#eef89a",
    rindDark: "#5c861e",
    rindBump: "#c2e050",
    stain: "#f3e2a2",
    stainEdge: "#b98c46",
    stainHi: "#fff8d8"
  };

  const T_GROW = 0.11;  /* the splatter spreads over the sand in this time */
  const T_PEAK = 0.05;  /* the pulp splash in the air is full size */
  const T_BREAK = 0.2;  /* ...then it shrinks away (no see-through fade) */
  const T_GONE = 0.34;
  const LIFE = 1.35;    /* the splatter has faded by then */
  const GRAV = 14;
  const REST = 0.35;    /* a fallen piece lies this long, then shrinks away */

  const clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  const easeOut = function (u) { return 1 - (1 - u) * (1 - u) * (1 - u); };
  const ease01 = function (u) { u = clamp01(u); return u * u * (3 - 2 * u); };
  const backOut = function (u) { const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };

  function rng(seed) {
    let a = (Math.imul(seed | 0, 2654435761) >>> 0) || 1;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Distance from the middle to the edge of a rounded square (half sizes hx, hz) in direction a. */
  function reachAt(a, hx, hz) {
    const c = Math.abs(Math.cos(a)) / hx;
    const s = Math.abs(Math.sin(a)) / hz;
    return 1 / Math.pow(Math.pow(c, 4) + Math.pow(s, 4), 0.25);
  }

  /* A smooth closed blob through n radii around (cx, cy). */
  function blobPath(ctx, cx, cy, R, radii) {
    const n = radii.length;
    const px = [], py = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      px.push(cx + Math.cos(a) * R * radii[i]);
      py.push(cy + Math.sin(a) * R * radii[i]);
    }
    ctx.moveTo((px[n - 1] + px[0]) / 2, (py[n - 1] + py[0]) / 2);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      ctx.quadraticCurveTo(px[i], py[i], (px[i] + px[j]) / 2, (py[i] + py[j]) / 2);
    }
    ctx.closePath();
  }

  /* A splash arm: wide at r0, thin and round at the tip (distance L, tip radius rt). */
  function spikePath(ctx, a, r0, w0, L, rt) {
    const c = Math.cos(a), s = Math.sin(a);
    const nx = -s, ny = c;
    const mx = c * (r0 + (L - r0) * 0.58), my = s * (r0 + (L - r0) * 0.58);
    const tx = c * L, ty = s * L;
    ctx.moveTo(c * r0 + nx * w0, s * r0 + ny * w0);
    ctx.quadraticCurveTo(mx + nx * rt * 0.95, my + ny * rt * 0.95, tx + nx * rt, ty + ny * rt);
    ctx.arc(tx, ty, rt, a + Math.PI / 2, a - Math.PI / 2, true);
    ctx.quadraticCurveTo(mx - nx * rt * 0.95, my - ny * rt * 0.95, c * r0 - nx * w0, s * r0 - ny * w0);
    ctx.closePath();
  }

  function circlePath(ctx, x, y, r) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
  }

  /* Draw a set of shapes as one: a dark outline around the outside, then one fill over all of them. */
  function unionDraw(ctx, shapes, lineColor, lineWidth, fill) {
    ctx.lineJoin = "round";
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = lineWidth;
    for (let i = 0; i < shapes.length; i++) { ctx.beginPath(); shapes[i](ctx); ctx.stroke(); }
    ctx.fillStyle = fill;
    for (let i = 0; i < shapes.length; i++) { ctx.beginPath(); shapes[i](ctx); ctx.fill(); }
  }

  function spawn(state, x, y, z, opts) {
    opts = opts || {};
    const seed = opts.seed !== undefined ? opts.seed : Math.floor(Math.random() * 1e9);
    const r = rng(seed);
    const calm = !!opts.calm;
    /* keep the splatter a little inside the area that takes damage */
    const hx = (opts.spanX || 1.5) * 0.93;
    const hz = (opts.spanZ || 1.5) * 0.82;

    /* splatter on the sand, in world units around the landing spot */
    const blob = [];
    for (let i = 0; i < 12; i++) blob.push(0.72 + r() * 0.5);
    const streaks = [];
    const NS = 8;
    for (let i = 0; i < NS; i++) {
      const a = ((i + 0.15 + r() * 0.7) / NS) * TAU;
      /* a little longer forward (+x), the way the fruit was flying */
      const reach = reachAt(a, hx, hz) * (0.94 + 0.06 * Math.cos(a));
      const len = reach * (0.48 + r() * 0.3);
      const trail = [];
      let d = len, rr = 0.04 + r() * 0.03;
      const n = 2 + Math.floor(r() * 2);
      for (let k = 0; k < n; k++) {
        d += 0.05 + r() * 0.07 + rr;
        if (d + rr > reach) break;
        trail.push({ d: d, r: rr });
        d += rr;
        rr *= 0.62 + r() * 0.18;
      }
      streaks.push({ a: a, len: len, w: 0.06 + r() * 0.08, tip: 0.028 + r() * 0.022, trail: trail });
    }
    const dots = [];
    for (let i = 0; i < 18; i++) {
      const a = r() * TAU;
      const f = 0.3 + 0.7 * Math.sqrt(r());
      const reach = reachAt(a, hx, hz);
      dots.push({ x: Math.cos(a) * reach * f, z: Math.sin(a) * reach * f, r: 0.018 + r() * 0.04 * (1.3 - f) });
    }
    const specks = [];
    for (let i = 0; i < 6; i++) {
      const a = r() * TAU, d = 0.14 + r() * 0.5;
      specks.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, r: 0.03 + r() * 0.026, rot: r() * TAU });
    }

    /* the pulp splash in the air, in the picture plane: a middle blob with fat round fingers
       and a few thin spikes that end in a ball, like a cartoon splat */
    const crown = [];
    for (let i = 0; i < 12; i++) crown.push(0.86 + r() * 0.26);
    const arms = [];
    const NA = 7;
    for (let i = 0; i < NA; i++) {
      const a = ((i + 0.2 + r() * 0.6) / NA) * TAU - Math.PI / 2;
      const down = Math.max(0, Math.sin(a)); /* the picture's y grows downward */
      arms.push({ a: a, len: (0.4 + r() * 0.55) * (1 - 0.3 * down), base: 0.4 + r() * 0.12, tip: 0.2 + r() * 0.09, ball: r() < 0.55 ? 0.13 + r() * 0.06 : 0 });
    }
    /* flying bits: pieces of the fruit, pulp chunks and juice drops */
    const bits = [];
    const ratioZ = hz / hx;
    function bit(kind, h, up, size, dir) {
      const a = dir !== undefined ? dir : r() * TAU;
      const shape = [];
      for (let i = 0; i < 7; i++) shape.push(0.74 + r() * 0.42);
      bits.push({
        kind: kind, size: size, blob: shape,
        x: x + (r() - 0.5) * 0.08, y: y + (r() - 0.3) * 0.12, z: z + (r() - 0.5) * 0.06,
        vx: Math.cos(a) * h, vy: up, vz: Math.sin(a) * h * ratioZ,
        rot: r() * TAU, spin: (r() - 0.5) * (kind === "chunk" ? 11 : 16), bounced: 0, rest: 0
      });
    }
    /* big broken pieces of the fruit fly out first, then small skin bits, pulp and juice */
    const nC = calm ? 3 : 6, nR = calm ? 1 : 4, nP = calm ? 2 : 7, nD = calm ? 6 : 16;
    for (let i = 0; i < nC; i++) bit("chunk", 1.1 + r() * 0.8, 1.9 + r() * 0.9, 0.13 + r() * 0.05, ((i + 0.3 + r() * 0.4) / nC) * TAU);
    for (let i = 0; i < nR; i++) bit("rind", 1.3 + r() * 1.1, 1.6 + r() * 1.0, 0.065 + r() * 0.03);
    for (let i = 0; i < nP; i++) bit("pulp", 0.9 + r() * 1.3, 1.4 + r() * 1.2, 0.045 + r() * 0.035);
    for (let i = 0; i < nD; i++) bit("drop", 1.7 + r() * 1.2, 1.0 + r() * 1.2, 0.036 + r() * 0.024, ((i + r()) / nD) * TAU);

    const list = state.fruitSplats || (state.fruitSplats = []);
    list.push({ x: x, y: y, z: z, age: 0, calm: calm, blob: blob, streaks: streaks, dots: dots, specks: specks,
      crown: crown, arms: arms, bits: bits, landed: [] });
    if (list.length > 8) list.shift();
  }

  function update(state, dt) {
    const list = state.fruitSplats;
    if (!list || !list.length) return;
    for (let i = list.length - 1; i >= 0; i--) {
      const s = list[i];
      s.age += dt;
      if (s.age >= LIFE) { list.splice(i, 1); continue; }
      for (let j = s.bits.length - 1; j >= 0; j--) {
        const b = s.bits[j];
        if (b.rest) {
          b.rest += dt;
          if (b.rest > REST + 0.2) s.bits.splice(j, 1);
          continue;
        }
        b.vy -= GRAV * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        b.rot += b.spin * dt;
        if (b.y <= 0) {
          if (b.kind === "drop") {
            /* a drop that lands leaves a spot in the splatter */
            if (s.landed.length < 24) s.landed.push({ x: b.x - s.x, z: b.z - s.z, r: b.size * 1.15 });
            s.bits.splice(j, 1);
            continue;
          }
          b.y = 0;
          if (b.bounced) { b.rest = 0.0001; b.vx = b.vy = b.vz = 0; b.spin = 0; }
          else { b.bounced = 1; b.vy = Math.abs(b.vy) * 0.22; b.vx *= 0.35; b.vz *= 0.35; b.spin *= 0.4; }
        }
      }
    }
  }

  /* ---- splatter on the sand ---- */
  function drawSplatter(ctx, s, project) {
    const o = project(s.x, 0, s.z);
    if (!o.visible) return;
    const ox = project(s.x + 1, 0, s.z), oz = project(s.x, 0, s.z + 1);
    const grow = easeOut(clamp01(s.age / T_GROW));
    const fade = s.age < LIFE - 0.55 ? 1 : clamp01((LIFE - s.age) / 0.55);
    if (fade <= 0 || grow <= 0) return;
    ctx.save();
    ctx.transform(ox.x - o.x, ox.y - o.y, oz.x - o.x, oz.y - o.y, o.x, o.y);
    ctx.globalAlpha *= 0.92 * fade;
    const shapes = [];
    const R = 0.44 * grow;
    shapes.push(function (c) { blobPath(c, 0, 0, R, s.blob); });
    for (let i = 0; i < s.streaks.length; i++) {
      const k = s.streaks[i];
      const L = Math.max(R * 0.9, k.len * grow);
      shapes.push(function (c) {
        spikePath(c, k.a, R * 0.6, k.w, L, k.tip);
        const cs = Math.cos(k.a), sn = Math.sin(k.a);
        for (let j = 0; j < k.trail.length; j++) {
          const t = k.trail[j];
          const show = clamp01((grow - 0.5 - 0.12 * j) / 0.25);
          if (show > 0) circlePath(c, cs * t.d * grow, sn * t.d * grow, t.r * show);
        }
      });
    }
    if (grow > 0.6) {
      const dk = Math.min(1, (grow - 0.6) / 0.3);
      shapes.push(function (c) {
        for (let i = 0; i < s.dots.length; i++) {
          const d = s.dots[i];
          circlePath(c, d.x, d.z, d.r * dk);
        }
      });
    }
    if (s.landed.length) {
      shapes.push(function (c) {
        for (let i = 0; i < s.landed.length; i++) {
          const d = s.landed[i];
          circlePath(c, d.x, d.z, d.r);
        }
      });
    }
    unionDraw(ctx, shapes, C.stainEdge, 0.045, C.stain);
    /* glossy wet top on the middle */
    ctx.save();
    ctx.fillStyle = C.stainHi;
    ctx.globalAlpha *= 0.85;
    ctx.beginPath();
    blobPath(ctx, -0.06 * grow, -0.08 * grow, R * 0.55, s.blob);
    ctx.fill();
    ctx.restore();
    /* green rind specks */
    if (grow > 0.5) {
      ctx.lineWidth = 0.016;
      ctx.strokeStyle = C.rindDark;
      ctx.fillStyle = C.rind;
      for (let i = 0; i < s.specks.length; i++) {
        const p = s.specks[i];
        const rr = p.r * Math.min(1, (grow - 0.5) / 0.3);
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const a = p.rot + k * (TAU / 4) + (k % 2) * 0.35;
          const rk = rr * (k % 2 ? 0.7 : 1);
          if (k === 0) ctx.moveTo(p.x * grow + Math.cos(a) * rk, p.z * grow + Math.sin(a) * rk);
          else ctx.lineTo(p.x * grow + Math.cos(a) * rk, p.z * grow + Math.sin(a) * rk);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawGround(ctx, state, project) {
    const list = state.fruitSplats;
    if (!list || !list.length) return;
    for (let i = 0; i < list.length; i++) drawSplatter(ctx, list[i], project);
  }

  /* ---- the pulp splash in the air ---- */
  function drawCrown(ctx, s, project, refScale) {
    const age = s.age;
    if (age >= T_GONE) return;
    const p = project(s.x, s.y, s.z);
    if (!p.visible) return;
    const k = p.scale / refScale;
    const U = 14.5 * k; /* middle blob radius: a quarter of a tile */
    let size, stretch = 1, alpha = 1;
    if (age < T_PEAK) size = 0.3 + 0.7 * backOut(age / T_PEAK);
    else if (age < T_BREAK) { size = 1; stretch = 1 + 0.22 * (age - T_PEAK) / (T_BREAK - T_PEAK); }
    else {
      const u = (age - T_BREAK) / (T_GONE - T_BREAK);
      size = 1 - 0.8 * u * u;
      stretch = 1.22 + 0.3 * u;
      alpha = u < 0.85 ? 1 : (1 - u) / 0.15;
    }
    const sag = age > T_PEAK ? U * 0.35 * ease01((age - T_PEAK) / (T_GONE - T_PEAK)) : 0;
    ctx.save();
    ctx.translate(p.x, p.y + sag);
    /* a short white flash where it hits */
    if (!s.calm && age < 0.09) {
      const f = 1 - age / 0.09;
      const rad = U * 3.4;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
      g.addColorStop(0, "rgba(255, 253, 240, " + (0.85 * f).toFixed(3) + ")");
      g.addColorStop(0.45, "rgba(255, 248, 222, " + (0.45 * f).toFixed(3) + ")");
      g.addColorStop(1, "rgba(255, 244, 210, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
    }
    ctx.globalAlpha *= alpha;
    const R = U * size;
    const shapes = [];
    shapes.push(function (c) { blobPath(c, 0, 0, R, s.crown); });
    const breakU = age < T_BREAK ? 0 : (age - T_BREAK) / (T_GONE - T_BREAK);
    for (let i = 0; i < s.arms.length; i++) {
      const arm = s.arms[i];
      const L = R * (1 + arm.len * stretch);
      const rt = R * arm.tip * (1 - 0.35 * breakU);
      shapes.push(function (c) {
        spikePath(c, arm.a, R * 0.5, R * arm.base, L, rt);
        if (arm.ball) {
          const rb = R * arm.ball * (1 - 0.3 * breakU);
          const d = L + rt + rb * (1.4 + 3 * (stretch - 1));
          circlePath(c, Math.cos(arm.a) * d, Math.sin(arm.a) * d, rb);
        }
      });
    }
    const g2 = ctx.createRadialGradient(-R * 0.35, -R * 0.45, R * 0.1, 0, 0, R * 2.4);
    g2.addColorStop(0, C.pulpHi);
    g2.addColorStop(0.35, C.pulp);
    g2.addColorStop(1, C.pulpShade);
    unionDraw(ctx, shapes, C.line, 2.1 * k, g2);
    /* wet shine */
    ctx.fillStyle = C.pulpHi;
    ctx.beginPath();
    ctx.ellipse(-R * 0.32, -R * 0.38, R * 0.36, R * 0.2, -0.55, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(R * 0.18, -R * 0.52, R * 0.08, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  /* ---- flying bits ---- */
  /* A broken piece of breadfruit: bumpy green skin on the round side, jagged cream flesh on the
     broken side. radii (7 values) make each piece a little different. */
  function piecePath(ctx, S, radii) {
    /* round skin side: from angle 200 deg over the top to -20 deg */
    const n = 5;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI * (1.1 + 0.8 * (i / n)) + (i === 0 ? 0 : 0);
      const rr = S * radii[i];
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else {
        const am = Math.PI * (1.1 + 0.8 * ((i - 0.5) / n));
        const rm = S * (radii[i] + radii[i - 1]) * 0.56;
        ctx.quadraticCurveTo(Math.cos(am) * rm, Math.sin(am) * rm, x, y);
      }
    }
    /* broken side: a jagged line back underneath */
    const j = radii[6];
    ctx.lineTo(S * 0.62, S * (0.42 + 0.12 * j));
    ctx.lineTo(S * 0.26, S * 0.22);
    ctx.lineTo(-S * 0.06, S * (0.5 + 0.1 * j));
    ctx.lineTo(-S * 0.42, S * 0.26);
    ctx.lineTo(-S * 0.72, S * (0.44 - 0.1 * j));
    ctx.closePath();
  }
  const SKIN_BUMPS = [[-0.62, -0.42], [-0.22, -0.62], [0.2, -0.6], [0.58, -0.36], [-0.4, -0.08], [0.02, -0.22], [0.4, -0.04]];
  function drawPiece(ctx, x, y, S, rot, k, radii, bumps) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    piecePath(ctx, S, radii);
    ctx.fillStyle = C.pulp;
    ctx.fill();
    ctx.save();
    ctx.clip();
    /* the green skin covers the round side; the cream flesh shows along the broken side */
    const g = ctx.createLinearGradient(-S * 0.5, -S, S * 0.5, S * 0.3);
    g.addColorStop(0, C.rindHi);
    g.addColorStop(0.35, C.rind);
    g.addColorStop(1, C.rindDark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-S * 1.3, -S * 1.3);
    ctx.lineTo(S * 1.3, -S * 1.3);
    ctx.lineTo(S * 1.3, S * 0.1);
    ctx.lineTo(S * 0.55, S * 0.22);
    ctx.lineTo(S * 0.22, S * 0.04);
    ctx.lineTo(-S * 0.1, S * 0.26);
    ctx.lineTo(-S * 0.45, S * 0.06);
    ctx.lineTo(-S * 1.3, S * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = C.rindDark;
    ctx.lineWidth = Math.max(0.5, 0.7 * k);
    ctx.stroke();
    /* round bumps of the skin */
    const br = S * 0.2;
    for (let i = 0; i < bumps; i++) {
      const b = SKIN_BUMPS[i];
      ctx.beginPath();
      ctx.arc(b[0] * S, b[1] * S, br, 0, TAU);
      ctx.fillStyle = C.rindBump;
      ctx.fill();
      ctx.strokeStyle = C.rindDark;
      ctx.lineWidth = Math.max(0.4, 0.55 * k);
      ctx.stroke();
    }
    ctx.fillStyle = C.rindHi;
    ctx.beginPath();
    ctx.ellipse(-S * 0.38, -S * 0.66, S * 0.22, S * 0.09, -0.45, 0, TAU);
    ctx.fill();
    /* a little shade on the flesh */
    ctx.fillStyle = C.pulpShade;
    ctx.globalAlpha *= 0.7;
    ctx.beginPath();
    ctx.ellipse(S * 0.1, S * 0.62, S * 0.7, S * 0.22, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    piecePath(ctx, S, radii);
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(0.8, 1.3 * k);
    ctx.strokeStyle = C.line;
    ctx.stroke();
    ctx.restore();
  }

  function drawPulp(ctx, x, y, S, rot, k, radii) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    blobPath(ctx, 0, 0, S, radii);
    const g = ctx.createRadialGradient(-S * 0.3, -S * 0.35, S * 0.1, 0, 0, S * 1.15);
    g.addColorStop(0, C.pulpHi);
    g.addColorStop(0.55, C.pulp);
    g.addColorStop(1, C.pulpShade);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(0.7, 1.1 * k);
    ctx.strokeStyle = C.line;
    ctx.stroke();
    ctx.restore();
  }

  function drawDrop(ctx, x, y, S, dx, dy, k) {
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const a = Math.atan2(uy, ux);
    const tail = S * 2.7;
    const lx = x + Math.cos(a + Math.PI / 2) * S, ly = y + Math.sin(a + Math.PI / 2) * S;
    const rx = x + Math.cos(a - Math.PI / 2) * S, ry = y + Math.sin(a - Math.PI / 2) * S;
    const tx = x - ux * tail, ty = y - uy * tail;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.arc(x, y, S, a - Math.PI / 2, a + Math.PI / 2, false);
    ctx.quadraticCurveTo(lx - ux * S * 1.1, ly - uy * S * 1.1, tx, ty);
    ctx.quadraticCurveTo(rx - ux * S * 1.1, ry - uy * S * 1.1, rx, ry);
    ctx.closePath();
    ctx.fillStyle = C.pulp;
    ctx.fill();
    ctx.lineWidth = Math.max(0.5, 0.75 * k);
    ctx.strokeStyle = C.line;
    ctx.stroke();
    ctx.fillStyle = C.pulpHi;
    ctx.beginPath();
    ctx.arc(x + ux * S * 0.15 - uy * S * 0.35, y + uy * S * 0.15 + ux * S * 0.35, S * 0.38, 0, TAU);
    ctx.fill();
  }

  function drawBit(ctx, b, project, refScale) {
    const p = project(b.x, b.y, b.z);
    if (!p.visible) return;
    const k = p.scale / refScale;
    const S = b.size * p.scale * (b.rest ? 1 - easeOut(clamp01((b.rest - REST) / 0.2)) : 1);
    if (S < 0.3) return;
    ctx.save();
    if (b.kind === "chunk") drawPiece(ctx, p.x, p.y, S, b.rot, k, b.blob, 7);
    else if (b.kind === "rind") drawPiece(ctx, p.x, p.y, S, b.rot, k, b.blob, 4);
    else if (b.kind === "pulp") drawPulp(ctx, p.x, p.y, S, b.rot, k, b.blob);
    else {
      const q = project(b.x + b.vx * 0.03, b.y + b.vy * 0.03, b.z + b.vz * 0.03);
      drawDrop(ctx, p.x, p.y, S, q.x - p.x, q.y - p.y, k);
    }
    ctx.restore();
  }

  /* Adds the burst and every flying bit to world3d's depth-sorted draw list. */
  function queue(drawList, ctx, state, project, refScale) {
    const list = state.fruitSplats;
    if (!list || !list.length) return;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (s.age < T_GONE) {
        drawList.push({ wz: s.z + 0.03, prio: 6, draw: function () { drawCrown(ctx, s, project, refScale); } });
      }
      for (let j = 0; j < s.bits.length; j++) {
        const b = s.bits[j];
        drawList.push({ wz: b.z + 0.035, prio: 6, draw: function () { drawBit(ctx, b, project, refScale); } });
      }
    }
  }

  AG.BreadfruitSplash = { spawn: spawn, update: update, drawGround: drawGround, queue: queue, LIFE: LIFE };
})(window);
