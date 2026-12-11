/* Kaashi's damage stages, for the painted rig in src/rigs/kaashi.js.
   Kaashi is the wall: it does not attack, it only takes bites. As its health drops the husk cracks,
   the tufts of coir fall off (paint2rig hideBelow, game.js drops them), and at the end a chunk of
   husk is gone so the white coconut meat shows through.
   Shapes are written in painting px (art/paintings/kaashi-1.png) and turned into rig px with the
   numbers paint2rig used for the rig: ground at (640, 1150), 630 / 1254 trace scale x 0.07433896053012623 (the rig's scale). */
(function (global) {
  "use strict";
  const AG = global.AtollGarden;
  const rig = AG.RIGS && AG.RIGS.kaashi;
  if (!rig) return;
  const { tint } = AG.RigKit;
  const K = 0.07433896053012623 * 630 / 1254;
  const X = x => (x - 640) * K, Y = y => (y - 1150) * K;
  const path = pts => {
    const p = new Path2D();
    pts.forEach(([x, y], i) => (i ? p.lineTo(X(x), Y(y)) : p.moveTo(X(x), Y(y))));
    return p;
  };

  const INK = "#3a1404", LIP = "#e7a35c", SHELL = "#4a2208", MEAT = "#fbf1dc", MEAT_SHADE = "#e9dcbf";

  /* Stage 1 (below 66%): one long split from the top of the husk down its left side, with branches. */
  const crack1 = [
    [[505, 312], [488, 366], [530, 424], [480, 500], [524, 570], [486, 650], [514, 724]],
    [[530, 424], [600, 446], [624, 500]],
    [[480, 500], [410, 526], [378, 582]],
    [[524, 570], [580, 596]]
  ].map(path);
  /* Stage 2 (below 33%): more splits, low on the left and under the grin. */
  const crack2 = [
    [[168, 880], [240, 856], [276, 916], [342, 906], [378, 976], [448, 992], [486, 1058]],
    [[276, 916], [256, 984], [294, 1038]],
    [[342, 906], [374, 850]],
    [[660, 900], [628, 956], [668, 1004], [636, 1070]],
    [[628, 956], [580, 972]]
  ].map(path);
  /* Stage 2: a chunk of husk bitten out of the left cheek; the shell ring and white meat show inside. */
  const hole = path([[211, 690], [253, 642], [313, 654], [347, 616], [415, 630], [445, 678],
    [425, 730], [449, 782], [395, 820], [337, 798], [277, 822], [225, 782], [239, 736]]);
  const meat = path([[241, 696], [273, 664], [319, 676], [353, 646], [403, 660], [421, 692],
    [403, 732], [419, 772], [383, 794], [337, 776], [281, 796], [247, 766], [259, 734]]);
  const meatShade = path([[241, 696], [273, 664], [319, 676], [353, 646], [403, 660], [411, 678],
    [367, 668], [327, 698], [281, 690], [251, 718]]);

  function strokeCracks(ctx, list, hit) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    /* a light lip under each crack, then the dark split on top */
    ctx.strokeStyle = tint(LIP, hit);
    ctx.lineWidth = 1.35;
    ctx.save();
    ctx.translate(0.3, 0.45);
    list.forEach(p => ctx.stroke(p));
    ctx.restore();
    ctx.strokeStyle = tint(INK, hit);
    ctx.lineWidth = 1.05;
    list.forEach(p => ctx.stroke(p));
  }

  function damage(hp) {
    return (ctx, hit) => {
      if (hp < 0.33) {
        ctx.fillStyle = tint(SHELL, hit);
        ctx.fill(hole);
        ctx.fillStyle = tint(MEAT, hit);
        ctx.fill(meat);
        ctx.fillStyle = tint(MEAT_SHADE, hit);
        ctx.fill(meatShade);
        ctx.strokeStyle = tint(INK, hit);
        ctx.lineWidth = 1.05;
        ctx.lineJoin = "round";
        ctx.stroke(hole);
      }
      if (hp < 0.66) strokeCracks(ctx, crack1, hit);
      if (hp < 0.33) strokeCracks(ctx, crack2, hit);
    };
  }

  /* Blink: the painted eyes stay whole and a husk lid slides down over each one (drawn here, so no
     painted piece has to squash). Eyes in painting px: centre, radii. */
  const EYES = [[781, 700, 104, 80], [1005, 679, 62, 80]];
  const LID = "#e06d22", LID_DARK = "#b9521a";
  const { blink } = AG.RigKit;
  function lids(ctx, shut, hit) {
    if (shut <= 0.01) return;
    for (const [cx, cy, rx, ry] of EYES) {
      const x = X(cx), y = Y(cy), w = rx * K, h = ry * K, edge = y - h + 2 * h * shut;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x, y, w * 1.04, h * 1.04, 0, 0, Math.PI * 2);
      ctx.clip();
      const g = ctx.createLinearGradient(0, y - h, 0, edge);
      g.addColorStop(0, tint(LID, hit));
      g.addColorStop(1, tint(LID_DARK, hit));
      ctx.fillStyle = g;
      ctx.fillRect(x - w * 1.1, y - h * 1.1, w * 2.2, edge - (y - h * 1.1));
      ctx.restore();
      /* the lid's edge: a dark curve across the eye */
      const half = w * Math.sqrt(Math.max(0, 1 - ((edge - y) / h) ** 2));
      ctx.strokeStyle = tint(INK, hit);
      ctx.lineWidth = 1.05;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x - half, edge);
      ctx.quadraticCurveTo(x, edge + h * 0.18, x + half, edge);
      ctx.stroke();
    }
  }

  rig.action = function (plant, t, quiet) {
    const hp = plant.maxHp > 0 ? plant.hp / plant.maxHp : 1;
    let open = blink(t, plant, 3.9, quiet);
    if (plant.hitFlash > 0) open = Math.min(open, 0.35);   /* it winces when bitten */
    if (hp < 0.33) open = Math.min(open, 0.78);           /* tired eyes once badly hurt */
    const shut = 1 - open;
    if (hp >= 0.66 && shut <= 0.01) return null;           /* healthy and eyes open: keep the one-picture idle */
    const hurt = hp < 0.66 ? damage(hp) : null;
    return {
      afterPart: { body: (ctx, hit) => { if (hurt) hurt(ctx, hit); lids(ctx, shut, hit); } }
    };
  };

  rig.demo = [
    { label: "idle", pose: {}, t: 0.6 },
    { label: "hit", pose: { hitFlash: 0.1 }, t: 0.6 },
    { label: "Damage · 66% HP", pose: { hp: 0.65, maxHp: 1 }, t: 0.6 },
    { label: "Damage · 33% HP", pose: { hp: 0.32, maxHp: 1 }, t: 0.6 }
  ];
})(window);
