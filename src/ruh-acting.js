/* Game-driven motion and coconut attachments for the painted Dhivehi Ruh rig. */
(function (global) {
  "use strict";
  const AG = global.AtollGarden;
  const { clamp01, easeOut, tint } = AG.RigKit;
  const def = AG.PLANT_DEFS.ruh;
  const rig = AG.RIGS.ruh;
  // The fruit pile extends beyond the bounds of the traced painting.
  rig.box = { ...rig.box, w: rig.box.w + 8 };
  const lowerNuts = [
    { x: 13.1, y: -24.5, size: 0.93, angle: -0.22 },
    { x: 23.8, y: -29.8, size: 0.97, angle: 1.35 },
    { x: 14.6, y: -34.1, size: 1.00, angle: 0.05 },
    { x: 25.1, y: -39.1, size: 0.99, angle: 1.22 }
  ];
  const top = { x: 21.3, y: -47.3, size: 0.96, angle: 0.85 };
  const heavyFilter = "hue-rotate(-30deg) saturate(0.70) brightness(0.76)";

  function drawFruit(ctx, x, y, size, angle, heavy, hit) {
    rig.drawDetached(ctx, "kurumba", x, y, size, angle, hit, heavy ? heavyFilter : "none");
  }

  // Projectile scales are based on the original 11 px coconut.
  rig.drawCoconut = function (ctx, x, y, scale, angle, heavy, hit = 0) {
    drawFruit(ctx, x, y, scale, angle, heavy, hit);
  };

  function drawStack(ctx, plant, grab, hit) {
    const count = plant.kurumbaCount ?? def.kurumbaCapacity;
    const growth = easeOut(clamp01((def.regrowStart - (plant.cooldown ?? def.cooldown)) /
      (def.regrowStart - def.regrowEnd)));
    const paintedTint = hit ? AG.RigKit.HIT_TINT : 0;

    if (count > 0 || growth > 0) {
      ctx.beginPath();
      ctx.moveTo(11.4, -43.8);
      ctx.bezierCurveTo(25.4, -47.0, 25.6, -32.5, 13.1, -24.5);
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = tint("#553415", paintedTint);
      ctx.stroke();
    }

    for (const [i, fruit] of lowerNuts.entries()) {
      const fullness = i < count ? 1 : i === count ? growth : 0;
      if (fullness > 0) drawFruit(ctx, fruit.x, fruit.y - (1 - fullness) * 5,
        fruit.size * fullness, fruit.angle, false, hit);
    }
    const fullness = count > lowerNuts.length ? 1 : count === lowerNuts.length ? growth : 0;
    if (fullness > 0) {
      const heavy = plant.animState === "windup" && ((plant.shotCount || 0) + 1) % def.kaashiEvery === 0;
      drawFruit(ctx, top.x + 7 * grab, top.y - 9 * grab - (1 - fullness) * 5,
        top.size * fullness, top.angle + 0.58 * grab, heavy, hit);
    }
  }

  rig.action = function (plant, t, quiet) {
    const phase = t * 1.5 + (plant.bobPhase || 0) * 2.3;
    const idle = quiet ? 0 : 1;
    const actionGain = quiet ? 0.65 : 1;
    let trunk = idle * 0.034 * Math.sin(phase);
    let head = idle * -0.042 * Math.sin(phase - 0.8);
    let sweep = idle * -0.04 * Math.cos(phase - 0.5);
    let squash = 0;
    let open = 1;
    let grab = 0;
    let reach = 0;
    let grin = 0;

    if (plant.animState === "windup") {
      const progress = 1 - clamp01((plant.windupTimer || 0) / def.windupTime);
      grab = easeOut(clamp01((progress - 0.12) / 0.88));
      reach = grab;
      const wind = easeOut(progress) * actionGain;
      trunk -= 0.29 * wind;
      head -= 0.17 * wind;
      sweep += 0.28 * wind;
      squash -= 0.045 * wind;
    } else if (plant.animState === "throw") {
      const progress = 1 - clamp01((plant.animTimer || 0) / def.throwTime);
      const swing = Math.cos(progress * Math.PI * 1.2) * (1 - progress) ** 2 * actionGain;
      reach = (1 - progress) ** 2;
      trunk += 0.22 * swing;
      head += 0.2 * swing;
      sweep -= 0.5 * swing;
      squash += 0.05 * Math.max(0, swing);
      open = 0.65 + 0.35 * progress;
      grin = reach * actionGain;
    }

    const frond = i => idle * 0.085 * Math.sin(phase * 1.3 + i * 1.1);
    return {
      amount: 1,
      quietGain: 1,
      open,
      body: { angle: trunk, sy: squash, sx: 0.09 - squash * 0.5 },
      hiddenParts: { "painted-stack": true },
      parts: {
        head: { angle: head },
        face: { sx: 0.19, sy: 0.16 },
        grin: { sx: 0.2 * grin, sy: 0.25 * grin },
        "left-low": { angle: frond(0) + sweep },
        "left-wide": { angle: frond(1) + sweep * 0.8 },
        "left-up": { angle: frond(2) + sweep * 0.75 },
        spear: { angle: frond(3) * 0.55 + sweep * 0.5 },
        "right-up": { angle: frond(4) + sweep * 0.75 },
        "right-low": { angle: frond(5) + sweep + reach * 0.34 * actionGain }
      },
      afterPart: { head: (ctx, hit) => drawStack(ctx, plant, grab, hit) }
    };
  };

  rig.demo = [
    { label: "idle", pose: {}, t: 0.4 },
    { label: "wind-up", pose: { animState: "windup", windupTimer: 0 }, t: 0.4 },
    { label: "throw", pose: { animState: "throw", animTimer: def.throwTime, kurumbaCount: def.kurumbaCapacity - 1 }, t: 0.4 },
    { label: "hit", pose: { hitFlash: 0.1 }, t: 0.4 }
  ];
  rig.loop = function (t) {
    const elapsed = t - 1.2;
    if (elapsed >= 0 && elapsed < def.windupTime) return { animState: "windup", windupTimer: def.windupTime - elapsed };
    const afterThrow = elapsed - def.windupTime;
    if (afterThrow >= 0 && afterThrow < def.cooldown - def.regrowEnd) {
      return {
        animState: afterThrow < def.throwTime ? "throw" : "idle",
        animTimer: Math.max(0, def.throwTime - afterThrow),
        kurumbaCount: def.kurumbaCapacity - 1,
        cooldown: def.cooldown - afterThrow
      };
    }
    return {};
  };
})(window);
