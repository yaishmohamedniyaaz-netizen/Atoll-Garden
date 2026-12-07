// Retouch mirihi-2.png: bigger, brighter daisies on taller stems and a bigger, darker face.
// Output: art/paintings/mirihi-3.png (same 1254 px canvas, painting shifted down to make headroom).
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { writeFile } from "node:fs/promises";

const DY = 130;
const INK = "#3b2506";
const src = await loadImage(new URL("../../art/paintings/mirihi-2.png", import.meta.url));
const cv = createCanvas(1254, 1254);
const g = cv.getContext("2d");
g.fillStyle = "#fff";
g.fillRect(0, 0, 1254, 1254);
g.drawImage(src, 0, DY);

// Wipe the two tall daisy heads and stems above the mound (white paper behind). The low head is simply covered.
for (const [x0, y0, x1, y1] of [[375, 115, 585, 305], [430, 250, 520, 420], [755, 275, 935, 440]]) {
  g.fillStyle = "#fff";
  g.fillRect(x0, y0 + DY, x1 - x0, y1 - y0);
}

function stem(points, width) {
  g.lineCap = "round";
  g.lineJoin = "round";
  const path = () => {
    g.beginPath();
    g.moveTo(points[0][0], points[0][1] + DY);
    g.bezierCurveTo(points[1][0], points[1][1] + DY, points[2][0], points[2][1] + DY, points[3][0], points[3][1] + DY);
  };
  path(); g.strokeStyle = INK; g.lineWidth = width + 16; g.stroke();
  path(); g.strokeStyle = "#5c8e1c"; g.lineWidth = width; g.stroke();
  path(); g.strokeStyle = "#9ccb35"; g.lineWidth = width * 0.3; g.stroke();
}

function daisy(cx, cy, r, turn) {
  cy += DY;
  const petals = 6;
  const petal = (i, fill, grow, shift = 0) => {
    const a = turn + i * Math.PI * 2 / petals;
    g.beginPath();
    g.ellipse(cx + Math.cos(a) * r * 0.58, cy + Math.sin(a) * r * 0.58 + shift, r * 0.5 + grow, r * 0.4 + grow, a, 0, Math.PI * 2);
    g.fillStyle = fill; g.fill();
  };
  for (let i = 0; i < petals; i++) petal(i, INK, 9);
  g.beginPath(); g.arc(cx, cy, r * 0.62, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  for (let i = 0; i < petals; i++) petal(i, "#f0a800", 0, r * 0.05);
  for (let i = 0; i < petals; i++) {
    const a = turn + i * Math.PI * 2 / petals;
    g.beginPath();
    g.ellipse(cx + Math.cos(a) * r * 0.6 - r * 0.04, cy + Math.sin(a) * r * 0.6 - r * 0.05, r * 0.42, r * 0.32, a, 0, Math.PI * 2);
    g.fillStyle = "#ffd91c"; g.fill();
    g.beginPath();
    g.ellipse(cx + Math.cos(a) * r * 0.66 - r * 0.1, cy + Math.sin(a) * r * 0.66 - r * 0.12, r * 0.15, r * 0.08, a, 0, Math.PI * 2);
    g.fillStyle = "#fff6a8"; g.fill();
  }
  g.beginPath(); g.arc(cx, cy, r * 0.34, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  g.beginPath(); g.arc(cx, cy, r * 0.26, 0, Math.PI * 2); g.fillStyle = "#e8740c"; g.fill();
  g.beginPath(); g.arc(cx - r * 0.07, cy - r * 0.08, r * 0.09, 0, Math.PI * 2); g.fillStyle = "#ffc24a"; g.fill();
}

stem([[488, 600], [482, 430], [455, 330], [470, 160]], 26);
stem([[782, 520], [820, 440], [845, 360], [880, 245]], 22);
stem([[612, 560], [612, 520], [612, 500], [615, 470]], 18);
daisy(470, 95, 118, 0.2);
daisy(885, 205, 100, 0.5);
daisy(615, 440, 92, 0.1);

// Bigger, darker bead eyes with a bold glint.
function eye(cx, cy, rx, ry) {
  cy += DY;
  g.beginPath(); g.ellipse(cx, cy, rx + 9, ry + 9, 0, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = "#1c0d03"; g.fill();
  g.beginPath(); g.arc(cx - rx * 0.28, cy - ry * 0.3, rx * 0.26, 0, Math.PI * 2); g.fillStyle = "#fffdf1"; g.fill();
}
eye(937, 748, 56, 52);
eye(1078, 716, 44, 41);

await writeFile(new URL("../../art/paintings/mirihi-3.png", import.meta.url), cv.toBuffer("image/png"));
