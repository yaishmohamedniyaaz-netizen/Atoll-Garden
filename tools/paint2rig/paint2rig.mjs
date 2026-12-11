import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { compile } from "./trace.mjs";
import { makeRenderer, renderProof } from "./proof.mjs";

const root = new URL("../../", import.meta.url);
const slug = /^[a-z][a-z0-9_-]*$/;
const isPoint = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
const inRange = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;

function validate(config) {
  if (!slug.test(config.id ?? "") || !inRange(config.height, 2, 250) || !isPoint(config.ground)) {
    throw Error("Config needs a lowercase id, a target height in game pixels and a ground point [x,y]");
  }
  if (config.background && !["white", "transparent"].includes(config.background)) {
    throw Error('background must be "white" or "transparent" when supplied');
  }
  if (config.kind !== undefined && !["plant", "spirit"].includes(config.kind)) throw Error('kind must be "plant" or "spirit"');
  if (config.hitBlink !== undefined && !inRange(config.hitBlink, 0.1, 1)) throw Error("hitBlink must be 0.1–1");
  if (config.bodyUnderlap !== undefined && !inRange(config.bodyUnderlap, 0, 30)) throw Error("bodyUnderlap must be 0–30 px");
  if (config.inkWidth !== undefined && !inRange(config.inkWidth, 0, 3)) throw Error("inkWidth must be 0–3 px");
  if (config.whiteThreshold !== undefined && !inRange(config.whiteThreshold, 1, 255)) throw Error("whiteThreshold must be 1–255");
  if (config.trace?.resolution !== undefined && !inRange(config.trace.resolution, 64, 1600)) throw Error("trace.resolution must be 64–1600 px");
  if (config.backgroundHoles && !config.backgroundHoles.every(isPoint)) throw Error("backgroundHoles must contain [x,y] points");
  const parts = new Set(["body"]);
  for (const part of config.parts || []) {
    if (!slug.test(part.id ?? "") || parts.has(part.id) || !isPoint(part.pivot) || !parts.has(part.parent ?? "body")) {
      throw Error(`Part "${part.id}" requires a unique id, a pivot and an earlier parent`);
    }
    const separateImage = part.image && Array.isArray(part.rect) && part.rect.length === 4 &&
      part.rect.every(Number.isFinite) && part.rect[2] > 0 && part.rect[3] > 0;
    if ((part.image && !separateImage) ||
        (!separateImage && !part.points && !part.colors) ||
        (part.points && !(part.points.length >= 3 && part.points.every(isPoint))) ||
        (part.colors && !(part.colors.length && part.colors.every(hex => /^#[\da-f]{6}$/i.test(hex))))) {
      throw Error(`Part "${part.id}" requires polygon points, hex colors or an image with a placement rectangle`);
    }
    if ((part.hideBelow !== undefined && !inRange(part.hideBelow, 0, 1)) ||
        (part.expand !== undefined && !inRange(part.expand, 0, 80)) ||
        (part.underlap !== undefined && !inRange(part.underlap, 0, 30)) ||
        (part.underBody !== undefined && !(part.behind && inRange(part.underBody, 0, 30))) ||
        (part.bodyOver !== undefined && typeof part.bodyOver !== "boolean")) {
      throw Error(`Part "${part.id}" has an out-of-range hideBelow, expand, underlap or underBody (underBody needs behind: true)`);
    }
    parts.add(part.id);
  }
  const ids = new Set((config.parts || []).map(part => part.id));
  for (const [owner, shades] of [["body", config.bodyUnderShade], ...(config.parts || []).map(part => [part.id, part.underShade])]) {
    if (shades === undefined) continue;
    if (!Array.isArray(shades) || !shades.every(shade => Array.isArray(shade.under) && shade.under.length &&
        shade.under.every(id => ids.has(id)) && Array.isArray(shade.points) && shade.points.length >= 3 &&
        shade.points.every(isPoint) && /^#[\da-f]{6}$/i.test(shade.color ?? "") &&
        (shade.fade === undefined || inRange(shade.fade, 0, 30)))) {
      throw Error(`"${owner}" underShade entries need under (part ids), points (a polygon), a hex color and a fade of 0–30 px`);
    }
  }
  const action = config.action;
  if (action && (!/^[A-Za-z][A-Za-z0-9]*$/.test(action.timer) ||
      !Number.isFinite(action.duration) || action.duration <= 0 ||
      !["snap", "countdown"].includes(action.mode ?? "snap") ||
      Object.keys(action.parts || {}).some(id => !parts.has(id)))) {
    throw Error("action needs a state timer, positive duration, supported mode and known part ids");
  }
}

async function writeAtomic(path, contents) {
  const staged = `${path}.${randomUUID()}.tmp`;
  try {
    await writeFile(staged, contents);
    await rename(staged, path);
  } finally {
    await rm(staged, { force: true });
  }
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      "rig-dir": { type: "string" },
      "preview-dir": { type: "string" },
      "compare-existing": { type: "string" }
    }
  });
  if (positionals.length !== 2) {
    throw Error("Usage: node tools/paint2rig/paint2rig.mjs painting.png config.json [--rig-dir folder] [--preview-dir folder] [--compare-existing rig.js]");
  }
  const [painting, json] = positionals;
  const config = JSON.parse((await readFile(json, "utf8")).replace(/^\uFEFF/, ""));
  validate(config);
  const png = await readFile(painting);
  if (!png.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) throw Error("Input must be a PNG");
  const { art, source } = await compile(png, config, dirname(resolve(json)));
  const { id, name, height, action, kind, hitBlink } = config;
  const data = art.layers.map(layer => {
    const { paths, ...meta } = layer;
    return `    { ...${JSON.stringify(meta)}, paths: [\n${paths.map(p => "      " + JSON.stringify(p)).join(",\n")}\n    ] }`;
  });
  const header = `/* Generated by paint2rig from ${basename(painting).replace(/[^.\w-]/g, "_")} and ${basename(json).replace(/[^.\w-]/g, "_")}. */`;
  const { layers, ...layout } = art;
  const code = `${header}\nwindow.AtollGarden.RigKit.registerPainting(${JSON.stringify({ id, name, height, action, kind, hitBlink })}, {\n  ...${JSON.stringify(layout)},\n  layers: [\n${data.join(",\n")}\n  ]\n});\n`;
  const { run, AG } = await makeRenderer(root);
  const oldPath = values["compare-existing"];
  let existing;
  if (oldPath) {
    run(await readFile(oldPath, "utf8"), oldPath);
    existing = AG.RIGS[id];
    if (!existing) throw Error(`${oldPath} did not register "${id}"`);
  }
  run(code, id + ".js");
  const { match, strip, metrics } = renderProof(AG, id, art, source, existing);
  const path = join(resolve(values["rig-dir"] ?? "src/rigs"), id + ".js");
  const preview = resolve(values["preview-dir"] ?? "opus-test/rig-output/paint2rig");
  await Promise.all([mkdir(dirname(path), { recursive: true }), mkdir(preview, { recursive: true })]);
  await Promise.all([
    writeAtomic(path, code),
    writeAtomic(join(preview, id + "-match.png"), match),
    writeAtomic(join(preview, id + "-poses.png"), strip)
  ]);
  console.log(`${id}: ${layers.length} pieces, ${layers.reduce((n, part) => n + part.paths.length, 0)} paths`);
  console.log(JSON.stringify(metrics));
  console.log(path);
  console.log(preview);
}

main().catch(error => {
  console.error(`paint2rig: ${error.message}`);
  process.exitCode = 1;
});
