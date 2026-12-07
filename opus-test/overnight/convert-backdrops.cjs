// Converts art/backdrops/<name>.png (1672x941) to art/backdrops/web/<name>.jpg (1600 px wide).
// fire-land is dim: gamma-lift + warm it a little during conversion.
// Run: node opus-test/overnight/convert-backdrops.cjs   (needs @napi-rs/canvas from ../AG-pipeline/tools/paint2rig/node_modules)
const path = require("path"), fs = require("fs");
const root = path.resolve(__dirname, "../..");
const { createCanvas, loadImage } = require(path.resolve(root, "../AG-pipeline/tools/paint2rig/node_modules/@napi-rs/canvas"));
(async () => {
  for (const n of ["hendhunu", "mendhuru", "hulhangu", "maghrib", "handhuvaru", "fire-land"]) {
    const im = await loadImage(path.join(root, "art/backdrops", n + ".png"));
    const c = createCanvas(1600, 900);
    const x = c.getContext("2d");
    x.drawImage(im, 0, 0, 1600, 900);
    if (n === "fire-land") {
      const d = x.getImageData(0, 0, 1600, 900), p = d.data;
      const lut = new Uint8Array(256);
      for (let i = 0; i < 256; i++) lut[i] = Math.min(255, Math.round(255 * Math.pow(i / 255, 0.74)));
      for (let i = 0; i < p.length; i += 4) {
        p[i] = Math.min(255, lut[p[i]] * 1.14);
        p[i + 1] = Math.min(255, lut[p[i + 1]] * 1.04);
        p[i + 2] = Math.min(255, lut[p[i + 2]] * 0.92);
      }
      x.putImageData(d, 0, 0);
    }
    const b = c.toBuffer("image/jpeg", 82);
    fs.writeFileSync(path.join(root, "art/backdrops/web", n + ".jpg"), b);
    console.log(n, b.length);
  }
})();
