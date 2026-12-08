import { createRequire } from "module";
const D = process.argv[2];
const require = createRequire(D + "/tools/paint2rig/package.json");
const { createCanvas, loadImage } = require("@napi-rs/canvas");
const fs = require("fs");
const img = await loadImage(D + "/art/paintings/kuda-fureytha-3.png");
const c = createCanvas(img.width, img.height), g = c.getContext("2d");
g.drawImage(img, 0, 0);
const INK = "#3b1d12";
// ---- horns
function horn(base1, base2, tip, ctrl1, ctrl2) {
  g.beginPath();
  g.moveTo(...base1);
  g.quadraticCurveTo(...ctrl1, ...tip);
  g.quadraticCurveTo(...ctrl2, ...base2);
  g.closePath();
  const gr = g.createLinearGradient(base1[0], base1[1], tip[0], tip[1]);
  gr.addColorStop(0, "#c9a777"); gr.addColorStop(0.6, "#ecd9b3"); gr.addColorStop(1, "#fff4dc");
  g.fillStyle = gr; g.fill();
  g.lineWidth = 11; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke();
}
function hornRidges(pts) { g.lineWidth = 5; g.strokeStyle = "#8a6440"; g.lineCap = "round";
  for (const [a, b] of pts) { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } }
function shine(x, y, w, h, r) { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,0.85)"; g.fill(); g.restore(); }

function crescent(bx, by, w, dir, h) { // base centre, base width, dir=-1 left/+1 right, height
  const tipX = bx + dir * h * 0.55, tipY = by - h;
  g.beginPath();
  g.moveTo(bx - w / 2, by);
  g.bezierCurveTo(bx - w / 2 + dir * h * 0.05, by - h * 0.55, tipX - dir * h * 0.25, tipY + h * 0.05, tipX, tipY);
  g.bezierCurveTo(tipX - dir * h * 0.05, tipY + h * 0.35, bx + w / 2 + dir * h * 0.05, by - h * 0.5, bx + w / 2, by);
  g.closePath();
  const gr = g.createLinearGradient(bx, by, tipX, tipY);
  gr.addColorStop(0, "#6e4e33"); gr.addColorStop(0.45, "#c9a676"); gr.addColorStop(1, "#f7e7c6");
  g.fillStyle = gr; g.fill(); g.lineWidth = 11; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke();
  // ring ridges
  g.lineWidth = 4; g.strokeStyle = "rgba(70,40,20,0.55)"; g.lineCap = "round";
  for (const f of [0.22, 0.42, 0.62]) { const y = by - h * f, cx = bx + dir * h * 0.55 * f * f * 1.2, hw = w / 2 * (1 - f * 0.9);
    g.beginPath(); g.moveTo(cx - hw, y + 4); g.quadraticCurveTo(cx, y + 10, cx + hw, y + 2); g.stroke(); }
  shine(bx + dir * h * 0.12 - dir * w * 0.12, by - h * 0.45, 7, 18, dir * 0.5);
}
function hairOver(pts) { g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.closePath();
  g.fillStyle = "#2c2236"; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); }
crescent(740, 150, 64, 1, 135);
g.save(); g.translate(455, 0); g.scale(-1, 1); crescent(0, 170, 68, 1, 145); g.restore();
{ // let the original dark hair sit back over the horn roots
  const og = createCanvas(img.width, img.height).getContext("2d"); og.drawImage(img, 0, 0);
  for (const [x0, y0, x1, y1] of [[690, 95, 800, 175], [395, 105, 520, 195]]) {
    const o = og.getImageData(x0, y0, x1 - x0, y1 - y0), n = g.getImageData(x0, y0, x1 - x0, y1 - y0);
    for (let i = 0; i < o.data.length; i += 4) {
      const row = Math.floor(i / 4 / (x1 - x0)), lum = (o.data[i] + o.data[i+1] + o.data[i+2]) / 3;
      const fade = Math.min(1, Math.max(0, (row - (y1 - y0) * 0.35) / ((y1 - y0) * 0.25)));
      if (lum < 110 && fade > 0) for (let k = 0; k < 3; k++) n.data[i+k] = n.data[i+k] * (1 - fade) + o.data[i+k] * fade;
    }
    g.putImageData(n, x0, y0);
  }
}

// ---- coir rope belt along the waistcloth top
const p0 = [740, 668], p1 = [900, 628], p2 = [1062, 600];
function pt(t) { const u = 1 - t; return [u*u*p0[0] + 2*u*t*p1[0] + t*t*p2[0], u*u*p0[1] + 2*u*t*p1[1] + t*t*p2[1]]; }
g.lineCap = "round"; g.lineJoin = "round";
const path = () => { g.beginPath(); g.moveTo(...p0); g.quadraticCurveTo(...p1, ...p2); };
path(); g.lineWidth = 58; g.strokeStyle = INK; g.stroke();
path(); g.lineWidth = 44; g.strokeStyle = "#7a4a22"; g.stroke();
const N = 17;
for (let i = 0; i < N; i++) {
  const t = (i + 0.5) / N, [x, y] = pt(t), [x2, y2] = pt(Math.min(1, t + 0.01));
  const ang = Math.atan2(y2 - y, x2 - x);
  g.save(); g.translate(x, y); g.rotate(ang + 0.75);
  g.beginPath(); g.ellipse(0, 0, 9.5, 27, 0, 0, Math.PI * 2);
  const gr = g.createLinearGradient(-10, -27, 10, 27); gr.addColorStop(0, "#d9a868"); gr.addColorStop(0.5, "#a8703a"); gr.addColorStop(1, "#6a3f1c");
  g.fillStyle = gr; g.fill(); g.lineWidth = 4.5; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.moveTo(-3, -18); g.lineTo(-1, -6); g.lineWidth = 3.5; g.strokeStyle = "rgba(255,236,190,0.85)"; g.stroke();
  for (const fx of [-4, 3]) { g.beginPath(); g.moveTo(fx, 8); g.lineTo(fx + 2, 18); g.lineWidth = 2; g.strokeStyle = "rgba(60,30,12,0.6)"; g.stroke(); }
  g.restore();
}
// knot + hanging ends near the front
const kx = 800, ky = 655;
function strand(pts) { g.beginPath(); g.moveTo(...pts[0]); g.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]);
  g.lineWidth = 30; g.strokeStyle = INK; g.stroke(); g.lineWidth = 18; g.strokeStyle = "#9a6434"; g.stroke();
  g.lineWidth = 6; g.strokeStyle = "#c99a5e"; g.stroke(); }
strand([[kx, ky], [790, 720], [810, 760], [785, 815]]);
strand([[kx + 10, ky], [835, 715], [850, 760], [845, 800]]);
g.beginPath(); g.ellipse(kx + 4, ky, 30, 24, -0.2, 0, Math.PI * 2); g.fillStyle = "#a36c38"; g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke();
g.beginPath(); g.moveTo(kx - 14, ky - 8); g.quadraticCurveTo(kx + 4, ky + 10, kx + 22, ky - 6); g.lineWidth = 5; g.strokeStyle = "#5c3518"; g.stroke();
shine(kx - 6, ky - 10, 9, 4, -0.3);
// frayed tips
for (const [x, y] of [[785, 815], [845, 800]]) for (let k = -2; k <= 2; k++) {
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + k * 6, y + 22 + Math.abs(k) * -3); g.lineWidth = 4; g.strokeStyle = "#6e431f"; g.stroke(); }
fs.writeFileSync(process.argv[3], c.toBuffer("image/png"));
