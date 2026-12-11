import { createCanvas, loadImage } from "@napi-rs/canvas";
import { ColorMode, Hierarchical, PathSimplifyMode, vectorizeRawSync } from "@neplex/vectorizer";
import { resolve } from "node:path";

const INK = [51, 26, 12, 255];
const INK_WIDTH = 1.5;

function bounds(mask, width) {
  let left = width, top = Infinity, right = 0, bottom = 0;
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    const x = i % width;
    const y = Math.floor(i / width);
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x + 1);
    bottom = Math.max(bottom, y + 1);
  }
  return [left, top, right, bottom];
}

function contains(points, x, y) {
  if (!points) return true;
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[j];
    if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
  }
  return inside;
}

function adjacent(i, width, height, visit) {
  if (i % width) visit(i - 1);
  if ((i + 1) % width) visit(i + 1);
  if (i >= width) visit(i - width);
  if (i < width * (height - 1)) visit(i + width);
}

function flood(width, height, seeds, accepts) {
  const seen = new Uint8Array(width * height);
  const queue = new Int32Array(seen.length);
  let tail = 0;
  function visit(i) {
    if (!seen[i] && accepts(i)) {
      seen[i] = 1;
      queue[tail++] = i;
    }
  }
  seeds.forEach(visit);
  for (let head = 0; head < tail; head++) adjacent(queue[head], width, height, visit);
  return seen;
}

// Grow a mask and remember which original pixel supplies each new pixel.
function spread(mask, width, height, radius, accepts) {
  const source = new Int32Array(mask.length).fill(-1);
  const distance = new Uint16Array(mask.length);
  const queue = new Int32Array(mask.length);
  let tail = 0;
  for (let i = 0; i < mask.length; i++) {
    if (mask[i]) {
      source[i] = i;
      queue[tail++] = i;
    }
  }
  for (let head = 0; head < tail; head++) {
    const i = queue[head];
    if (distance[i] >= radius) continue;
    adjacent(i, width, height, next => {
      if (source[next] >= 0 || !accepts(next)) return;
      source[next] = source[i];
      distance[next] = distance[i] + 1;
      queue[tail++] = next;
    });
  }
  return source;
}

function traceLayer(pixels, width, bounds, trace) {
  const [left, top, right, bottom] = bounds;
  const w = right - left + 4;
  const h = bottom - top + 4;
  const crop = Buffer.alloc(w * h * 4);
  for (let y = top; y < bottom; y++) {
    const start = (y * width + left) * 4;
    pixels.copy(crop, ((y - top + 2) * w + 2) * 4, start, start + (right - left) * 4);
  }
  const svg = vectorizeRawSync(crop, { width: w, height: h }, {
    colorMode: ColorMode.Color, hierarchical: Hierarchical.Stacked, mode: PathSimplifyMode.Spline,
    colorPrecision: trace.colorPrecision ?? 6, layerDifference: trace.layerDifference ?? 14,
    filterSpeckle: trace.filterSpeckle ?? 4, cornerThreshold: 65, lengthThreshold: 4,
    maxIterations: 10, spliceThreshold: 45, pathPrecision: 1
  });
  const paths = [];
  for (const [, attributes] of svg.matchAll(/<path\b([^>]+)\/>/g)) {
    if (/\bd=""/.test(attributes)) continue;
    const fill = attributes.match(/\bfill="(#[0-9a-fA-F]{6})"/)?.[1];
    const d = attributes.match(/\bd="([^"]+)"/)?.[1];
    const transform = attributes.match(/\btransform="([^"]+)"/)?.[1];
    const offset = transform?.match(/^translate\(([-\d.]+)[, ]+([-\d.]+)\)$/);
    if (!fill || !d || (transform && !offset)) throw Error("Unexpected VTracer path format");
    paths.push([fill, left - 2 + Number(offset?.[1] ?? 0), top - 2 + Number(offset?.[2] ?? 0), d]);
  }
  if (!paths.length) throw Error("VTracer returned no paths. Check the mask or lower trace.filterSpeckle.");
  return paths;
}

export async function compile(png, config, imageDir) {
  const image = await loadImage(png);
  const ratio = Math.min(1, (config.trace?.resolution ?? 500) / Math.max(image.width, image.height));
  const gutter = 24;
  const w = Math.round(image.width * ratio);
  const h = Math.round(image.height * ratio);
  const width = w + gutter * 2, height = h + gutter * 2;
  const source = createCanvas(width, height);
  const ctx = source.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, gutter, gutter, w, h);
  const rgba = ctx.getImageData(0, 0, width, height);
  const pixels = Buffer.from(rgba.data.buffer, rgba.data.byteOffset, rgba.data.byteLength);
  const point = p => [p[0] * w / image.width + gutter, p[1] * h / image.height + gutter];
  for (const [x, y] of [config.ground, ...(config.backgroundHoles || [])]) {
    if (x < 0 || y < 0 || x >= image.width || y >= image.height) {
      throw Error("ground and backgroundHoles must be inside the source PNG");
    }
  }
  const ground = point(config.ground);
  const rim = [];
  for (let x = gutter; x < gutter + w; x++) rim.push(gutter * width + x, (gutter + h - 1) * width + x);
  for (let y = gutter; y < gutter + h; y++) rim.push(y * width + gutter, y * width + gutter + w - 1);
  const transparent = config.background === "transparent" ||
    (config.background !== "white" && rim.some(i => pixels[i * 4 + 3] < 64));
  const threshold = config.whiteThreshold ?? 239;
  const seeds = rim.concat((config.backgroundHoles || []).map(p => {
    const [x, y] = point(p).map(Math.floor);
    return y * width + x;
  }));
  const paper = transparent ? null : flood(width, height, seeds, i => {
    const k = i * 4;
    return Math.min(pixels[k], pixels[k + 1], pixels[k + 2]) >= threshold;
  });
  const original = new Uint8Array(width * height);
  for (let i = 0; i < original.length; i++) {
    if (pixels[i * 4 + 3] >= 128 && !paper?.[i]) original[i] = 1;
    else pixels.fill(0, i * 4, i * 4 + 4);
  }
  ctx.putImageData(rgba, 0, 0);
  const separate = new Map(await Promise.all((config.parts || []).filter(part => part.image).map(async part => {
    const overlay = createCanvas(width, height);
    const layerCtx = overlay.getContext("2d");
    const [x, y, w, h] = part.rect;
    const [left, top] = point([x, y]);
    const [right, bottom] = point([x + w, y + h]);
    layerCtx.imageSmoothingQuality = "high";
    layerCtx.drawImage(await loadImage(resolve(imageDir, part.image)), left, top, right - left, bottom - top);
    const data = layerCtx.getImageData(0, 0, width, height).data;
    const mask = new Uint8Array(width * height);
    for (let i = 0; i < mask.length; i++) {
      const k = i * 4;
      mask[i] = Number(data[k + 3] >= 128);
      data[k + 3] = mask[i] * 255;
    }
    const limits = bounds(mask, width);
    if (!Number.isFinite(limits[1])) throw Error(`Part "${part.id}" image is empty`);
    return [part.id, { overlay, limits, data: Buffer.from(data) }];
  })));
  const top = Math.min(bounds(original, width)[1], ...Array.from(separate.values(), layer => layer.limits[1]));
  if (!Number.isFinite(top)) throw Error("The PNG contains no foreground");
  if (ground[1] <= top) throw Error("ground must sit below the top of the painting");
  const ink = config.inkWidth ?? INK_WIDTH;
  const scale = (config.height - ink / 2) / (ground[1] - top);

  const parts = [{ id: "body", pivot: config.ground, sway: 0, parent: -1, depth: 0, underlap: config.bodyUnderlap }];
  const owner = new Int16Array(original.length);
  for (const part of config.parts || []) {
    const parent = parts.findIndex(other => other.id === (part.parent ?? "body"));
    const depth = parts[parent].depth + 1;
    parts.push({ ...part, parent, depth });
    if (part.image) continue;
    const polygon = part.points?.map(point);
    const colors = part.colors?.map(hex => Array.from(Buffer.from(hex.slice(1), "hex")));
    const selected = original.map((present, i) => {
      if (!present || !contains(polygon, i % width + 0.5, Math.floor(i / width) + 0.5)) return 0;
      const match = colors?.some(rgb => rgb.every((v, c) => Math.abs(pixels[i * 4 + c] - v) <= (part.tolerance ?? 35)));
      return Number(!colors || match);
    });
    const reach = spread(selected, width, height, Math.round((part.expand || 0) * ratio),
      i => original[i] && contains(polygon, i % width + 0.5, Math.floor(i / width) + 0.5));
    for (let i = 0; i < reach.length; i++) if (reach[i] >= 0) owner[i] = parts.length - 1;
  }
  if (parts.some(part => part.detached)) {
    const mountedSource = ctx.createImageData(width, height);
    mountedSource.data.set(pixels);
    for (let i = 0; i < owner.length; i++) {
      if (parts[owner[i]].detached) mountedSource.data.fill(0, i * 4, i * 4 + 4);
    }
    ctx.putImageData(mountedSource, 0, 0);
  }

  const exterior = spread(original, width, height, Math.round(ink / 2 / scale), () => true);
  const layers = parts.map((part, layerIndex) => {
    const { id, parent, depth, blink, hideBelow, glow, detached, behind } = part;
    const meta = { id, parent, depth, blink, hideBelow, glow, detached, behind,
      sway: part.sway ?? (blink ? 0 : 0.031), pivot: point(part.pivot) };
    const separatePart = separate.get(id);
    if (separatePart) {
      const { limits, data } = separatePart;
      return { ...meta, bounds: limits, paths: traceLayer(data, width, limits, config.trace || {}) };
    }
    const output = Buffer.alloc(pixels.length);
    const own = original.map((present, i) => Number(present && owner[i] === layerIndex));
    // bodyOver: false keeps the body's own underlap off that part (a leg that has underBody instead).
    const under = spread(own, width, height, Math.ceil((part.underlap ?? 0.65) / scale),
      i => original[i] && owner[i] > layerIndex && !(layerIndex === 0 && parts[owner[i]].bodyOver === false));
    // A piece painted behind the body may also reach under the body's own paint, so a swinging leg
    // shows its own colour, not a hole, where it comes out from under the clothes.
    const underBody = layerIndex > 0 && part.behind && part.underBody
      ? spread(own, width, height, Math.ceil(part.underBody / scale), i => original[i] && owner[i] === 0)
      : null;
    // Moving expression ink needs a complete patch of the parent's paint behind it.
    const underFace = spread(own, width, height, width + height,
      i => original[i] && (parts[owner[i]].blink || parts[owner[i]].fillBehind) &&
        parts[owner[i]].parent === layerIndex);
    // copyUnder: under these later parts the underlap is the painting's own paint there, not this
    // part's nearest colour. For one surface cut in two (cloth, hair) the seam then cannot show at rest.
    const copyUnder = new Set((layerIndex === 0 ? config.bodyCopyUnder : part.copyUnder) || []);
    // underShade: under the named later parts the under-paint fills a drawn shape instead of spreading a
    // set distance, and fades from the nearest own colour to one shadow colour. The edge that shows when
    // the part on top swings away is then a line someone drew, not the stepped limit of the spread.
    const shades = ((layerIndex === 0 ? config.bodyUnderShade : part.underShade) || []).map(shade => ({
      under: new Set(shade.under), polygon: shade.points.map(point),
      color: Array.from(Buffer.from(shade.color.slice(1), "hex")), fade: (shade.fade ?? 0.5) / scale }));
    const shadeAt = shades.length ? original.map((present, i) => present && owner[i] > layerIndex
      ? shades.findIndex(shade => shade.under.has(parts[owner[i]].id)) + 1 : 0) : null;
    const nearestOwn = shades.length ? spread(own, width, height, width + height, () => true) : null;
    const occupied = original.map((present, i) => {
      if (own[i]) {
        pixels.copy(output, i * 4, i * 4, i * 4 + 4);
      } else if (shadeAt?.[i] && underFace[i] < 0) {
        // a part that has a drawn shade gets this layer's paint only inside the drawn shape
        const shade = shades.find(other => other.under.has(parts[owner[i]].id) &&
          contains(other.polygon, i % width + 0.5, Math.floor(i / width) + 0.5));
        const k = nearestOwn[i];
        if (!shade || k < 0) return 0;
        const far = Math.hypot(i % width - k % width, Math.floor(i / width) - Math.floor(k / width));
        const mixed = shade.fade > 0 ? Math.min(1, far / shade.fade) : 1;
        for (let c = 0; c < 3; c++) output[i * 4 + c] = Math.round(pixels[k * 4 + c] + (shade.color[c] - pixels[k * 4 + c]) * mixed);
      } else if (present && (under[i] >= 0 || underFace[i] >= 0 || underBody?.[i] >= 0)) {
        const k = (underFace[i] >= 0 ? underFace[i]
          : under[i] >= 0 ? (copyUnder.has(parts[owner[i]].id) ? i : under[i]) : underBody[i]) * 4;
        pixels.copy(output, i * 4, k, k + 4);
      } else if (!present && exterior[i] >= 0 && owner[exterior[i]] === layerIndex) {
        output.set(INK, i * 4);
      } else {
        return 0;
      }
      output[i * 4 + 3] = 255;
      return 1;
    });
    const limits = bounds(occupied, width);
    if (!Number.isFinite(limits[1])) throw Error(`Part "${part.id}" didn't select any pixels`);
    return { ...meta, bounds: limits, paths: traceLayer(output, width, limits, config.trace || {}) };
  });
  for (const part of parts) {
    if (!part.image || part.detached) continue;
    ctx.globalCompositeOperation = part.behind ? "destination-over" : "source-over";
    ctx.drawImage(separate.get(part.id).overlay, 0, 0);
  }

  const mounted = layers.filter(layer => !layer.detached);
  const left = Math.floor((Math.min(...mounted.map(p => p.bounds[0])) - ground[0]) * scale) - 7;
  const right = Math.ceil((Math.max(...mounted.map(p => p.bounds[2])) - ground[0]) * scale) + 7;
  const upper = Math.floor((Math.min(...mounted.map(p => p.bounds[1])) - ground[1]) * scale) - 7;
  const bottom = Math.ceil((Math.max(...mounted.map(p => p.bounds[3])) - ground[1]) * scale) + 5;
  return { art: { scale, ground, box: { w: right - left, h: bottom - upper, ax: -left, ay: -upper }, layers }, source };
}
