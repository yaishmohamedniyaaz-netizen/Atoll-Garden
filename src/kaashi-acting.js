/* Kaashi's damage stages, for the painted rig in src/rigs/kaashi.js.
   Kaashi is the wall: it does not attack, it only takes bites. As its health drops the husk cracks,
   the tufts of coir fall off (paint2rig hideBelow, game.js drops them), and at the end a chunk of
   husk is gone so the white coconut meat shows through.
   Shapes are written in painting px (art/paintings/kaashi-1.png) and turned into rig px with the
   numbers paint2rig used for the rig: ground at (640, 1086), 630 / 1254 trace scale x 0.0843091. */
(function (global) {
  "use strict";
  const AG = global.AtollGarden;
  const rig = AG.RIGS && AG.RIGS.kaashi;
  if (!rig) return;
  const { tint } = AG.RigKit;
  const K = 0.0843091 * 630 / 1254;
  const X = x => (x - 640) * K, Y = y => (y - 1086) * K;
  const path = pts => {
    const p = new Path2D();
    pts.forEach(([x, y], i) => (i ? p.lineTo(X(x), Y(y)) : p.moveTo(X(x), Y(y))));
    return p;
  };

  const INK = "#3a1404", LIP = "#e7a35c", SHELL = "#4a2208", MEAT = "#fbf1dc", MEAT_SHADE = "#e9dcbf";

  /* Stage 1 (below 66%): one long split from the top of the husk down its left side, with branches. */
  const crack1 = [
    [[468, 262], [452, 300], [494, 338], [446, 410], [488, 476], [450, 548], [478, 610]],
    [[494, 338], [560, 362], [584, 418]],
    [[446, 410], [384, 432], [350, 484]],
    [[488, 476], [540, 500]]
  ].map(path);
  /* Stage 2 (below 33%): more splits, low on the left and over the top right. */
  const crack2 = [
    [[170, 800], [246, 776], [282, 836], [348, 826], [384, 896], [454, 912], [492, 978]],
    [[282, 836], [262, 904], [300, 958]],
    [[348, 826], [380, 770]],
    [[700, 236], [676, 274], [718, 310], [684, 370]],
    [[676, 274], [622, 292]]
  ].map(path);
  /* Stage 2: a chunk of husk bitten out of the left cheek; the shell ring and white meat show inside. */
  const hole = path([[236, 560], [278, 512], [338, 524], [372, 486], [440, 500], [470, 548],
    [450, 600], [474, 652], [420, 690], [362, 668], [302, 692], [250, 652], [264, 606]]);
  const meat = path([[266, 566], [298, 534], [344, 546], [378, 516], [428, 530], [446, 562],
    [428, 602], [444, 642], [408, 664], [362, 646], [306, 666], [272, 636], [284, 604]]);
  const meatShade = path([[266, 566], [298, 534], [344, 546], [378, 516], [428, 530], [436, 548],
    [392, 538], [352, 568], [306, 560], [276, 588]]);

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

  rig.action = function (plant) {
    const hp = plant.maxHp > 0 ? plant.hp / plant.maxHp : 1;
    if (hp >= 0.66) return null;   /* healthy: keep the one-picture idle */
    return {
      /* the eyes droop a little once it is badly hurt */
      open: hp < 0.33 ? 0.82 : 1,
      afterPart: { body: damage(hp) }
    };
  };

  rig.demo = [
    { label: "idle", pose: {}, t: 0.6 },
    { label: "hit", pose: { hitFlash: 0.1 }, t: 0.6 },
    { label: "Damage · 66% HP", pose: { hp: 0.65, maxHp: 1 }, t: 0.6 },
    { label: "Damage · 33% HP", pose: { hp: 0.32, maxHp: 1 }, t: 0.6 }
  ];
})(window);
