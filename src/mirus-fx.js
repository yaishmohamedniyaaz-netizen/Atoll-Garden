/* The blast itself is instantaneous. A ground ribbon and an advancing crest
   share the lane's depth, with only the short front lip crossing the actors. */
(function (AG) {
  "use strict";
  const { smooth, clamp } = AG.Motion;
  const tau = Math.PI * 2;
  const life = 1.02;
  function ignite(state, pl) {
    state.fires.push({ wx: pl.wx, wz: pl.wz, age: 0 });
  }
  function tick(state, dt) {
    for (let i = state.fires.length - 1; i >= 0; --i)
      if ((state.fires[i].age += dt) >= life) state.fires.splice(i, 1);
  }
  function oval(c, color, x, y, w, h) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, tau);
    c.fill();
  }
  function crest(c, x, y, w, h, tip, color) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x - w, y);
    c.bezierCurveTo(x - w * 1.2, y - h * 0.49, x + tip * 0.5, y - h * 0.51, x + tip, y - h);
    c.quadraticCurveTo(x + w * 0.9, y - h * 0.65, x + w * 0.36, y - h * 0.36);
    c.quadraticCurveTo(x + w * 0.8, y - h * 0.42, x + w * 0.89, y - h * 0.57);
    c.bezierCurveTo(x + w, y - h * 0.36, x + w * 1.3, y + h * 0.13, x, y + h * 0.09);
    c.closePath();
    c.fill();
  }
  function lane(c, project, f, front, quiet) {
    const n = AG.CONFIG.COLS * 3, age = f.age;
    const left = project(0, 0, f.wz), right = project(AG.CONFIG.COLS, 0, f.wz);
    const cell = (right.x - left.x) / AG.CONFIG.COLS;
    const width = right.x - left.x;
    const a = 1 - smooth((age - 0.53) / 0.49);
    if (!a) return;
    c.save();
    c.translate(left.x, left.y);
    c.rotate(Math.atan2(right.y - left.y, width));
    if (!front) {
      c.globalAlpha *= a;
      oval(c, "#ba411d", width / 2, 0, width * 0.51, cell * 0.24);
      oval(c, "#ffae21", width / 2, 0, width * 0.5, cell * 0.17);
      oval(c, "#fff4ac", width / 2, -cell * 0.03, width * 0.49, cell * 0.09);
    }
    const colors = front ? ["#f26413", "#ffbe20", "#fff59b"] : ["#bd2a10", "#ff6113", "#ffcb27"];
    for (let layer = 0; layer < 3; layer++) {
      for (let i = 0; i < n; ++i) {
        const wx = (i + 0.5) / 3;
        const start = quiet ? 0 : Math.abs(wx - f.wx) * 0.024;
        const t = age - start;
        if (t < 0) continue;
        const wave = quiet ? 0 : Math.sin(t * 16 + i * 1.37);
        const curl = Math.sin(i * 4.73 + (quiet ? 0 : t * 9));
        const reach = 0.87 + 0.20 * wave + 0.16 * Math.cos(i * 2.4) + 0.11 * curl;
        const lift = quiet ? 0.38 : (0.23 + 0.77 * smooth(t / 0.095)) * (1 - smooth((t - 0.34) / 0.47));
        if (lift < 0.05) continue;
        const x = wx * cell, y = cell * (front ? 0.15 : 0.015);
        const h = cell * lift * (front ? 0.48 : 1.02) * reach;
        const tip = cell * (0.095 * Math.sign(wx - f.wx) + curl * 0.19 + wave * 0.10);
        crest(c, x, y, cell * (0.255 - layer * 0.035), h * (1 - layer * 0.29), tip, colors[layer]);
        if (layer === 1 && !front && !quiet) {
          const u = (i * 0.61 + 2 * t) % 1;
          oval(c, i % 2 ? "#ff7423" : "#fff69c", x + tip * u, y - h * (0.69 + u * 0.75), cell * 0.033 * (1-u), cell * 0.068 * (1-u));
        }
      }
    }
    c.restore();
  }
  function queue(list, c, state, project, quiet) {
    for (const f of state.fires || []) {
      for (const front of [false, true]) list.push({ wz: f.wz, prio: front ? 5 : 2,
        draw: () => lane(c, project, f, front, quiet) });
    }
  }

  // The pile holds a straight face, squints, and sneezes itself into little soot flecks.
  function ash(c, x, y, scale, g, rig, t, quiet) {
    const age = g.dying * g.duration;
    const fall = quiet ? 1 : smooth((age - 0.32) / 0.27);
    c.save();
    c.translate(x, y);
    if (fall < 1) {
      c.save();
      c.scale(1 + 0.15 * fall, 1 - 0.97 * fall);
      rig.draw(c, 0, 0, scale, g, t, false, "ash");
      c.restore();
    }
    if (fall > 0) {
      const gag = age - (g.duration - 1.65);
      const u = clamp((gag - 1.1) / 0.47);
      const pinch = quiet ? 0 : Math.sin(Math.PI * clamp((gag - 0.91) / 0.22));
      const size = scale * Math.max(0.8, Math.min(1.35, rig.height / 58));
      c.scale(size, size);
      c.globalAlpha *= fall * (1 - smooth(u));
      c.save();
      if (!quiet) c.scale(1 + 0.18 * pinch + u, 1 - 0.26 * pinch - 0.71 * u);
      oval(c, "#43262866", 0, 0, 19, 3);
      oval(c, "#281f2b", 0, -2.5, 17, 4.5);
      oval(c, "#281f2b", -1, -6, 11.7, 9.4);
      oval(c, "#514356", -2, -9, 8.5, 5.4);
      oval(c, "#847384", -5, -12, 3.4, 1.25);
      for (const side of [-1, 1]) {
        const ex = side * 3.8 - 1;
        c.save();
        c.translate(ex, -7);
        c.scale(1, 1 - 0.91 * pinch);
        oval(c, "#ffefb0", 0, 0, 3.2, 3.7);
        oval(c, "#311d29", quiet ? 0 : -1 + 2 * smooth((gag - 0.66) / 0.09), -0.25, 1.4, 2.2);
        c.restore();
      }
      c.restore();
      if (!quiet && u > 0) for (let i = 0; i < 13; i++) {
        const dx = Math.sin(i * 4.5), dy = 0.5 + (i % 4) * 0.24;
        oval(c, i % 3 ? "#3f303d" : "#796273", dx * (7 + 27 * u) - 14 * u, -6 - dy * 31 * u + 19 * u * u, 1.9, 1.6);
      }
    }
    c.restore();
  }
  AG.MirusFX = { ignite, tick, queue, ash };
})(window.AtollGarden);
