/* Runtime for paint2rig modules. The vector paths are painted once per moving piece. */
(function (global) {
  "use strict";
  const { RigKit, Motion } = global.AtollGarden;
  const { clamp01, blink } = RigKit;
  const density = 4;
  const idleDensity = 2;
  const idleSteps = 48;
  const idlePad = 7; /* rig px of room around the box so the livelier idle is not clipped */
  const circle = Math.PI * 2;
  /* How lively a plant stands (AG.PLANT_IDLE in data.js can set each plant). Spirits keep the old small values. */
  const PLANT_LOOK = { rate: 1, breath: 0.028, tilt: 0.022, sway: 1.8 };
  const SPIRIT_LOOK = { rate: 1, breath: 0.015, tilt: 0.014, sway: 1 };

  /* Part images (PvZ-style cutout rigs): a layer with `img` is one painted PNG placed at `bounds` in
     the rig's source space instead of traced paths. Images load async; a layer is not cached until ready. */
  const images = new Map();
  function partImage(src) {
    if (!images.has(src)) {
      const img = new Image();
      img.src = src;
      images.set(src, img);
    }
    return images.get(src);
  }
  const imageReady = layer => !layer.img || (partImage(layer.img).complete && partImage(layer.img).naturalWidth > 0);

  function cacheLayer(layer, scale, ground) {
    if (!imageReady(layer)) return null;
    const [left, top, right, bottom] = layer.bounds;
    const x = Math.floor((left - ground[0]) * scale * density) - 2;
    const y = Math.floor((top - ground[1]) * scale * density) - 2;
    const width = Math.ceil((right - ground[0]) * scale * density) - x + 2;
    const height = Math.ceil((bottom - ground[1]) * scale * density) - y + 2;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(scale * density, 0, 0, scale * density,
      -x - ground[0] * scale * density, -y - ground[1] * scale * density);
    if (layer.img) ctx.drawImage(partImage(layer.img), left, top, right - left, bottom - top);
    for (const [color, tx, ty, path] of layer.paths || []) {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.fillStyle = color;
      ctx.fill(new Path2D(path), "evenodd");
      ctx.restore();
    }

    layer.decorate?.(ctx);
    const flash = document.createElement("canvas");
    flash.width = width;
    flash.height = height;
    const fx = flash.getContext("2d");
    fx.drawImage(canvas, 0, 0);
    fx.globalCompositeOperation = "source-atop";
    fx.fillStyle = "rgba(255,255,255," + RigKit.HIT_TINT + ")";
    fx.fillRect(0, 0, width, height);
    return { canvas, flash, x: x / density, y: y / density, w: width / density, h: height / density, tints: {} };
  }

  // Spirit combat tints use the same colours as the pixel atlas (sprites.js addCombatTints).
  const TINTS = { ash: "#312332", burn: "rgba(255,110,42,0.45)", chill: "rgba(125,230,145,0.44)" };
  function tintedTile(tile, kind) {
    if (kind === "flash") return tile.flash;
    return tile.tints[kind] ||= (() => {
      const c = document.createElement("canvas");
      c.width = tile.canvas.width;
      c.height = tile.canvas.height;
      const fx = c.getContext("2d");
      fx.drawImage(tile.canvas, 0, 0);
      fx.globalCompositeOperation = "source-atop";
      fx.fillStyle = TINTS[kind];
      fx.fillRect(0, 0, c.width, c.height);
      return c;
    })();
  }

  function actionAmount(id, action, pl) {
    if (!action || !(pl[action.timer] > 0) || pl[action.timer] > action.duration) return 0;
    const p = clamp01(1 - pl[action.timer] / action.duration);
    if (action.mode === "countdown") return p * p;
    const timing = Motion.action(id, p);
    if (timing !== null) return timing;
    // Anticipate, snap past rest, and settle to rest at timer expiry.
    if (p < 0.2) return -0.35 * Math.sin(p / 0.2 * Math.PI / 2);
    if (p < 0.4) return -0.35 + 1.35 * RigKit.easeOut((p - 0.2) / 0.2);
    return Math.pow(1 - (p - 0.4) / 0.6, 2) * Math.cos((p - 0.4) * 8);
  }

  function registerPainting(config, art) {
    const { id, name, height, action, kind, hitBlink = 1 } = config;
    // A study can substitute independent pieces before the lazy cache is built.
    const variant = global.AtollGarden.paintVariants?.[id];
    if (variant) art = variant(art);
    const { scale, ground, box } = art;
    const AGX = global.AtollGarden;
    const look = kind === "spirit" ? SPIRIT_LOOK : Object.assign({}, PLANT_LOOK, AGX.PLANT_IDLE && AGX.PLANT_IDLE[id]);
    const layers = art.layers.map(layer => ({
      ...layer,
      px: (layer.pivot[0] - ground[0]) * scale,
      py: (layer.pivot[1] - ground[1]) * scale
    }));
    const detached = new Map(layers.filter(layer => layer.detached).map(layer => [layer.id, layer]));
    const paintOrder = [...layers.keys()].sort((a, b) => Number(Boolean(layers[b].behind)) - Number(Boolean(layers[a].behind)));
    const actionPose = action ? { [action.timer]: action.duration * (action.mode === "countdown" ? 0.12 : 0.60) } : {};
    const demo = [
      { label: "idle", pose: {}, t: 0.6 },
      { label: "action", pose: actionPose, t: 1.15 },
      { label: "hit", pose: { hitFlash: 0.1 }, t: 0.6 }
    ];
    for (const threshold of new Set(layers.map(layer => layer.hideBelow).filter(Boolean))) {
      demo.push({ label: "Damage · " + Math.round(threshold * 100) + "% HP", pose: { hp: threshold - 0.01, maxHp: 1 }, t: 0.6 });
    }

    function paint(ctx, x, y, size, { idle, phase, hp = 1, open = 1, hit = 0, amount = 0, motion, t = 0, tint = null, swayGain = look.sway, hide = null, alpha = 1, grow = null, recoil = 0 }) {
      const body = motion?.body || action?.body || {};
      /* ownBody: the driver places the body itself (Kuda plants its feet by solving its legs against it). */
      const own = Boolean(motion?.ownBody);
      const breath = idle && !own ? look.breath * Math.sin(phase * 2) : 0;
      const shake = (idle ? body.shake || 0 : 0) * Math.sin(t * 53) * amount;
      const tilt = idle && !own ? look.tilt * Math.sin(phase) : 0;
      ctx.save();
      if (alpha < 1) ctx.globalAlpha *= alpha;
      ctx.translate(x, y);
      ctx.scale(size, size);
      ctx.imageSmoothingEnabled = true;
      ctx.translate((body.x || 0) * amount + shake, (body.y || 0) * amount);
      ctx.rotate(-0.089 * recoil + tilt + (body.angle || 0) * amount + shake * 0.035);
      ctx.scale(1 + breath + 0.074 * recoil + (body.sx || 0) * amount,
        1 - breath - 0.095 * recoil + (body.sy || 0) * amount);

      const hidden = [];
      const transforms = [];
      for (const [i, layer] of layers.entries()) {
        hidden[i] = layer.detached || hidden[layer.parent] || hp < (layer.hideBelow || 0) || Boolean(hide?.[layer.id]);
        if (hidden[i]) continue;
        const k = motion?.parts?.[layer.id] || action?.parts?.[layer.id] || {};
        const g = grow && grow[layer.id] !== undefined ? grow[layer.id] : 1;
        transforms[i] = {
          angle: (idle ? swayGain * layer.sway * Math.sin(phase - layer.depth * 0.53) : 0) + (k.angle || 0) * amount,
          dx: (k.x || 0) * amount,
          dy: (k.y || 0) * amount,
          sx: g * (1 + (k.sx || 0) * amount),
          sy: g * (layer.blink ? open : 1) * (1 + (k.sy || 0) * amount)
        };
      }
      function apply(i) {
        const layer = layers[i];
        if (layer.parent >= 0) apply(layer.parent);
        const { angle, dx, dy, sx, sy } = transforms[i];
        if (angle || dx || dy || sx !== 1 || sy !== 1) {
          ctx.translate(layer.px + dx, layer.py + dy);
          ctx.rotate(angle);
          ctx.scale(sx, sy);
          ctx.translate(-layer.px, -layer.py);
        }
      }
      for (const i of paintOrder) {
        const layer = layers[i];
        if (hidden[i]) continue;
        const tile = layer.tile ||= cacheLayer(layer, scale, ground);
        if (!tile) continue;
        ctx.save();
        apply(i);
        ctx.drawImage(hit ? tile.flash : tint ? tintedTile(tile, tint) : tile.canvas, tile.x, tile.y, tile.w, tile.h);
        motion?.afterPart?.[layer.id]?.(ctx, hit);
        if (layer.glow && amount > 0 && !hit) {
          // Glow: a bright wash over the part while its action runs (Mirihi daisies making Iru).
          ctx.globalAlpha *= Math.min(0.8, amount * 0.7);
          ctx.drawImage(tile.flash, tile.x, tile.y, tile.w, tile.h);
        }
        ctx.restore();
      }
      ctx.restore();
    }

    const idleFrames = new Array(idleSteps);
    function drawIdle(ctx, x, y, size, phase) {
      // Keep the common board pose to one blit. Preview zooms and actions still use the individual parts.
      const step = Math.round(phase * idleSteps / circle);
      const i = (step % idleSteps + idleSteps) % idleSteps;
      // Bake only the requested pose, never all 48 frames on the first placement.
      if (!idleFrames[i]) {
        const frame = document.createElement("canvas");
        frame.width = (box.w + idlePad * 2) * idleDensity;
        frame.height = (box.h + idlePad * 2) * idleDensity;
        paint(frame.getContext("2d"), (box.ax + idlePad) * idleDensity, (box.ay + idlePad) * idleDensity, idleDensity,
          { idle: true, phase: i * circle / idleSteps });
        idleFrames[i] = frame;
      }
      const frame = idleFrames[i];
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(frame, x - (box.ax + idlePad) * size, y - (box.ay + idlePad) * size, (box.w + idlePad * 2) * size, (box.h + idlePad * 2) * size);
      ctx.restore();
    }

    if (kind === "spirit") {
      registerSpirit(id, name, height, box, paint, layers, scale, ground);
      return;
    }

    RigKit.register(id, {
      name: variant ? AGX.PLANT_DEFS[id].name : name || id,
      height,
      box,
      demo,
      action: null,
      /* where each piece sits (rig px from the feet, y up is negative), for effects in game code */
      parts: layers.map(layer => {
        const [l, t0, r, b] = layer.bounds;
        return { id: layer.id, hideBelow: layer.hideBelow || 0, x: ((l + r) / 2 - ground[0]) * scale, y: ((t0 + b) / 2 - ground[1]) * scale };
      }),
      /* One painted piece on its own, centred on (x, y): thrown fruit, a key knocked off. */
      drawPart(ctx, partId, x, y, size, angle) {
        const layer = layers.find(l => l.id === partId);
        if (!layer) return false;
        const tile = layer.tile ||= cacheLayer(layer, scale, ground);
        if (!tile) return false;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle || 0);
        ctx.scale(size, size);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(tile.canvas, -tile.w / 2, -tile.h / 2, tile.w, tile.h);
        ctx.restore();
        return true;
      },
      drawDetached(ctx, id, x, y, size, angle, hit, filter = "none") {
        const layer = detached.get(id);
        const tile = layer.tile ||= cacheLayer(layer, scale, ground);
        if (!tile) return;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.scale(size, size);
        ctx.imageSmoothingEnabled = true;
        if (!hit && filter !== "none") ctx.filter = filter;
        ctx.drawImage(hit ? tile.flash : tile.canvas, tile.x - layer.px, tile.y - layer.py, tile.w, tile.h);
        ctx.restore();
      },
      loop(t) {
        if (action && t >= 1 && t < 1 + action.duration) return { [action.timer]: 1 + action.duration - t };
        if (t > 2.4 && t < 2.55) return { hitFlash: 0.1 };
        return {};
      },
      draw(ctx, x, y, size, pl, t, quiet, hit) {
        const rest = pl.paintRest === true;
        const idle = !quiet && !rest;
        const phase = Motion.phase(id, t, pl.bobPhase || 0, look.rate);
        const timerAmount = rest ? 0 : actionAmount(id, action, pl) || Motion.prepare(id, pl, quiet);
        const motion = !rest && this.action?.(pl, t, quiet, timerAmount);
        if (motion?.hide) return;
        const amount = (motion?.amount ?? timerAmount) * (quiet ? (motion?.quietGain ?? 0.38) : 1);
        const open = idle ? blink(t, pl, 3.9, quiet) : 1;
        const hp = pl.maxHp > 0 ? pl.hp / pl.maxHp : 1;
        /* A thrown fruit leaves the plant, then grows back with a small pop. */
        let hide = motion?.hiddenParts, grow = null;
        if (look.throwPart && !rest && pl.lastShotAt !== undefined) {
          const since = t - pl.lastShotAt;
          const back = look.regrowAt || 0.6;
          if (since >= 0 && since < back) hide = Object.assign({ [look.throwPart]: true }, hide);
          else if (since >= back && since < back + 0.32) {
            const u = (since - back) / 0.32;
            grow = { [look.throwPart]: quiet ? 1 : 1 + 0.28 * Math.sin(u * Math.PI) - (1 - u) * (1 - u) };
          }
        }
        if (idle && size <= idleDensity && !hit && !amount && !motion && !hide && !grow && open === 1 && hp >= 1 && layers.every(imageReady)) {
          drawIdle(ctx, x, y, size, phase);
          return;
        }
        // Recoil settles around the root. Heavy plants yield less.
        const recoil = hit && !quiet ? Motion.smooth(pl.hitFlash / 0.14) / Motion.profile(id).weight : 0;
        paint(ctx, x, y, size, { idle, phase, hp, recoil, open: Math.min(open, motion?.open ?? 1, hit ? hitBlink : 1), hit, amount, motion, t, hide, grow });
      }
    });
  }

  /* Spirits (the "zombies") share the painted runtime. Their motion comes from game state
     through AG.SPIRIT_DRIVERS[id] (src/spirits.js); they live apart from the plant registry. */
  const spiritTints = ["flash", "burn", "chill", "ash"];
  function registerSpirit(id, name, height, box, paint, layers, scale, ground) {
    const AG = global.AtollGarden;
    const hasEyes = layers.some(layer => layer.blink);
    (AG.SPIRIT_RIGS ||= {})[id] = {
      name: name || id,
      height,
      box,
      parts: layers.some(layer => layer.img),
      layers,
      /* e is the game's spirit object. tintKind overrides the state-derived tint (used by previews). */
      draw(ctx, x, y, size, e, t, quiet = false, tintKind) {
        const driver = AG.SPIRIT_DRIVERS?.[id] || AG.defaultSpiritDriver;
        const motion = driver ? driver.pose(e, t, quiet) : { body: {}, parts: {} };
        const tint = tintKind || (e.hitFlash > 0 ? "flash" : e.burnTimer > 0 && (quiet || (Math.floor(t * 5) & 1)) ? "burn" : e.slowTimer > 0 ? "chill" : null);
        const open = hasEyes && !e.paintRest ? blink(t + (e.animSeed || 0) * 0.37, e, 3.9, quiet) : 1;
        paint(ctx, x, y, size, {
          idle: !quiet, phase: motion.phase ?? t * 3, open, amount: 1, motion, t, tint: spiritTints.includes(tint) ? tint : null,
          swayGain: motion.swayGain ?? 1, hide: AG.hiddenSpiritArmor(id, e), alpha: motion.alpha ?? 1
        });
      },
      drawFallenPart(ctx, x, y, size, drop, progress) {
        const layer = layers.find(layer => layer.id === drop.part);
        if (!layer) return;
        const tile = layer.tile ||= cacheLayer(layer, scale, ground);
        if (!tile) return;
        const fall = Math.min(1, progress / 0.78);
        const landing = -tile.h * 0.36;
        const travelY = (landing - layer.py) * fall ** 2 - 4 * Math.sin(Math.PI * fall);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(size, size);
        ctx.translate(layer.px + drop.drift * fall, layer.py + travelY);
        ctx.rotate(drop.spin * fall);
        ctx.globalAlpha *= 1 - clamp01((progress - 0.46) / 0.54);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(tile.canvas, tile.x - layer.px, tile.y - layer.py, tile.w, tile.h);
        ctx.restore();
      }
    };
  }

  RigKit.registerPainting = registerPainting;
})(window);
