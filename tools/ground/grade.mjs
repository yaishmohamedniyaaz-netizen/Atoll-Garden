// Grades the painted courtyard texture to the backdrop's sand palette and adds soft
// raked-sand ridges between plots: node tools/ground/grade.mjs [raw] [out] [lightRGB] [darkRGB]
import { createRequire } from "module";
import { writeFileSync } from "fs";
const req = createRequire(process.cwd() + "/tools/paint2rig/package.json");
const { loadImage, createCanvas } = req("@napi-rs/canvas");
const [raw = "art/ground/courtyard-sand-raw.png", out = "art/ground/courtyard-sand.png",
  light = "247,193,128", dark = "228,156,92"] = process.argv.slice(2);
const L = light.split(",").map(Number), D = dark.split(",").map(Number);
const X0 = 114, Y0 = 45.5, CW = 227.5, CH = 284.6;
const img = await loadImage(raw);
const W = img.width, H = img.height;
const c = createCanvas(W, H), g = c.getContext("2d");
g.drawImage(img, 0, 0);
const id = g.getImageData(0, 0, W, H), d = id.data;
/* measure the raw light and dark plot averages */
function avg(isLight) {
  const s = [0, 0, 0]; let n = 0;
  for (let r = 0; r < 5; r++) for (let k = 0; k < 8; k++) {
    if (((r + k) % 2 === 0) !== isLight) continue;
    for (let y = Math.round(Y0 + r * CH + 30); y < Y0 + (r + 1) * CH - 30; y += 3)
      for (let x = Math.round(X0 + k * CW + 30); x < X0 + (k + 1) * CW - 30; x += 3) {
        const i = (y * W + x) * 4; s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++;
      }
  }
  return s.map(v => v / n);
}
const RL = avg(true), RD = avg(false);
console.log("raw light", RL.map(Math.round), "raw dark", RD.map(Math.round));
/* per-channel line through (rawDark -> dark) and (rawLight -> light) */
const slope = [0, 1, 2].map(k => (L[k] - D[k]) / ((RL[k] - RD[k]) || 1));
for (let i = 0; i < d.length; i += 4) {
  for (let k = 0; k < 3; k++) d[i + k] = Math.max(0, Math.min(255, D[k] + (d[i + k] - RD[k]) * slope[k]));
}
g.putImageData(id, 0, 0);
/* soft raked ridges along plot borders: wobbly shadow then a highlight just above */
function wob(t, seed) { return Math.sin(t * 0.031 + seed) * 2.2 + Math.sin(t * 0.083 + seed * 2.1) * 1.1; }
function ridge(x0, y0, x1, y1, seed) {
  const len = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
  const pass = (off, width, col) => {
    g.beginPath();
    for (let t = 0; t <= len; t += 6) {
      const w = wob(t, seed) + off;
      const x = x0 + (x1 - x0) * t / len + nx * w, y = y0 + (y1 - y0) * t / len + ny * w;
      t ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.lineWidth = width; g.strokeStyle = col; g.lineCap = "round"; g.stroke();
  };
  for (const [off, w, col] of [[4, 16, "rgba(120,58,18,0.05)"], [3, 9, "rgba(120,58,18,0.07)"], [2, 4, "rgba(110,52,16,0.10)"],
                               [-4, 10, "rgba(255,236,200,0.06)"], [-3, 4, "rgba(255,240,210,0.12)"]]) pass(off, w, col);
}
for (let r = 0; r <= 5; r++) ridge(X0 - 20, Y0 + r * CH, X0 + 8 * CW + 20, Y0 + r * CH, r * 3.7);
for (let k = 0; k <= 8; k++) ridge(X0 + k * CW, Y0 - 15, X0 + k * CW, Y0 + 5 * CH + 15, k * 5.3 + 1);
/* keep the original soft alpha margin */
const id2 = g.getImageData(0, 0, W, H), d2 = id2.data;
for (let i = 3; i < d2.length; i += 4) d2[i] = d[i];
g.putImageData(id2, 0, 0);
writeFileSync(out, c.toBuffer("image/png"));
console.log("wrote", out);
