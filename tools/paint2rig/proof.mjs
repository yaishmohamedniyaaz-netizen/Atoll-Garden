import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { createCanvas, Path2D } from "@napi-rs/canvas";

export async function makeRenderer(root) {
  const window = {};
  const document = {
    createElement(tag) {
      if (tag !== "canvas") throw Error(`Unexpected render element "${tag}"`);
      return createCanvas(1, 1);
    }
  };
  const sandbox = vm.createContext({ window, document, Path2D });
  function run(code, filename) {
    vm.runInContext(code, sandbox, { filename });
  }
  for (const file of ["src/rig-kit.js", "src/paint-rig.js", "src/rig.js", "src/spirits.js"]) {
    run(await readFile(new URL(file, root), "utf8"), file);
  }
  return { run, AG: window.AtollGarden };
}

function measure(a, b) {
  const first = a.getContext("2d").getImageData(0, 0, a.width, a.height).data;
  const second = b.getContext("2d").getImageData(0, 0, b.width, b.height).data;
  let union = 0, intersection = 0, error = 0;
  for (let i = 0; i < first.length; i += 4) {
    const sa = first[i + 3] / 255, sb = second[i + 3] / 255;
    if (sa < 0.5 && sb < 0.5) continue;
    union++;
    if (sa >= 0.5 && sb >= 0.5) intersection++;
    for (let c = 0; c < 3; c++) {
      error += Math.abs(sa * (first[i + c] - 255) - sb * (second[i + c] - 255));
    }
  }
  if (!union) throw Error("Comparison rendered an empty frame");
  return { silhouetteIoU: +(intersection / union).toFixed(4), meanRGBError: +(error / (3 * union)).toFixed(2) };
}

function sheet(panels, zoom) {
  const { width, height } = panels[0].canvas;
  const canvas = createCanvas(width * panels.length, height + 50);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f3ebdc";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = "center";
  ctx.font = "14px sans-serif";
  panels.forEach(({ canvas: sample, label }, i) => {
    const x = i * width;
    ctx.fillStyle = "#e7d8c2";
    ctx.fillRect(x + 4, 26, width - 8, height + 19);
    ctx.fillStyle = "#352617";
    ctx.fillText(label, x + width / 2, 19);
    ctx.drawImage(sample, x, 26);
    if (zoom) ctx.drawImage(sample, x + width - width / zoom - 7, height + 43 - height / zoom, width / zoom, height / zoom);
  });
  return canvas.toBuffer("image/png");
}

export function renderProof(AG, id, art, source, existing) {
  const spirit = AG.SPIRIT_RIGS?.[id];
  const rig = spirit || AG.RIGS[id];
  const zoom = 4;
  const width = Math.max(176, (art.box.w + 20) * zoom);
  const height = (art.box.h + 14) * zoom;
  const x = (width - art.box.w * zoom) / 2 + art.box.ax * zoom;
  const y = (art.box.ay + 6) * zoom;
  function draw(label, pose, t, quiet) {
    const canvas = createCanvas(width, height);
    if (spirit) AG.drawSpiritPreview(canvas.getContext("2d"), id, x, y, zoom, pose, t, quiet);
    else AG.drawRigPreview(canvas.getContext("2d"), id, x, y, zoom, pose, t, quiet);
    return { canvas, label };
  }
  const sourceCanvas = createCanvas(width, height);
  const ctx = sourceCanvas.getContext("2d");
  const s = art.scale * zoom;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, x - art.ground[0] * s, y - art.ground[1] * s, source.width * s, source.height * s);
  const neutral = draw("Generated rig", { paintRest: true }, 0.4, true);
  const comparison = [{ label: "Source painting", canvas: sourceCanvas }, neutral];
  const metrics = { painting: measure(sourceCanvas, neutral.canvas) };
  const poses = [
    draw(spirit ? "Walk · a" : "Idle · left", {}, 0.85),
    draw(spirit ? "Walk · b" : "Idle · right", {}, spirit ? 1.05 : 2.75),
    ...(spirit ? AG.SPIRIT_DRIVERS[id].demo : rig.demo.slice(1)).map(({ label, pose, t }) => draw(label, pose, t))
  ];
  if (art.layers.some(layer => layer.blink)) poses.push(draw("Blink", {}, 3.94));
  if (existing) {
    AG.RIGS[id] = existing;
    const current = draw("Current game rig", { fuseTimer: 0, paintRest: true }, 0, true);
    AG.RIGS[id] = rig;
    comparison.push(current);
    metrics.current = measure(current.canvas, neutral.canvas);
  }
  return { match: sheet(comparison, zoom), strip: sheet(poses), metrics };
}
