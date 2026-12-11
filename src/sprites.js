/* ==========================================================================
   Atoll Garden — Handcrafted HD Pixel-Art Sprite Atlas
   Pre-bakes crisp nearest-neighbor multi-frame sprites for every Maldivian
   plant character, folklore spirit, projectile, prop, and coastal landmark.
   ========================================================================== */

(function (global) {
  "use strict";

  const AG = (global.AtollGarden = global.AtollGarden || {});

  /* Shared hue-shifted pixel-art color ramps [deepest -> brightest] */
  const PAL = {
    leafDark:  ["#193b25", "#245732", "#357c3d", "#57a646", "#8fd056"],
    leafLush:  ["#1c472b", "#2d6b39", "#469643", "#73c24f", "#b6e66c"],
    leafOlive: ["#243d24", "#3b6131", "#5b893d", "#87b54c", "#c0dd6c"],
    trunkPalm: ["#4e3d30", "#735d49", "#9b8269", "#c2aa8e", "#e0ccb4"],
    barkWarm:  ["#3d2419", "#5e3824", "#855233", "#ad7449", "#d19b68"],
    kurumba:   ["#1e552c", "#2f7f38", "#4db245", "#81d95d", "#cdf59a"],
    kaashi:    ["#3e2011", "#68371c", "#955529", "#be7a3e", "#dfa564"],
    goldSun:   ["#9d4b12", "#d47d19", "#f0b429", "#ffe055", "#fff9bd"],
    orangeHot: ["#7a2013", "#ba3c1a", "#e46b24", "#f9a43b", "#ffe07d"],
    chiliRed:  ["#5e0f18", "#9e1922", "#d92b2b", "#f45d3b", "#ffa663"],
    sourLime:  ["#33591b", "#578c24", "#88c22e", "#bceb47", "#e8ff9c"],
    breadfruit:["#294d26", "#457835", "#6ea342", "#9ec954", "#cfe680"],
    coralRock: ["#6c7273", "#989d97", "#c4c6ba", "#e5e3d6", "#f8f6ec"],
    woodTeak:  ["#331e12", "#55331e", "#7e4f2e", "#a97246", "#cfa06e"],
    thatch:    ["#4b3721", "#765934", "#a3804e", "#cca96c", "#ead09a"],
    redOchre:  ["#4d1514", "#82241d", "#b53928", "#dc5b3e", "#f4926c"],
    brass:     ["#5c3b11", "#93631b", "#c9922c", "#efc44d", "#fff2a6"],
    spiritSkin:["#232c45", "#384a6b", "#587296", "#87a4c2", "#bdd6e8"],
    spiritTeal:["#15303d", "#224f5e", "#357885", "#58a8ad", "#9ce0da"],
    spiritPlum:["#241636", "#3e2659", "#603c80", "#8b5cad", "#be92db"],
    spiritDark:["#141524", "#242740", "#3a4063", "#58628c", "#8593bd"],
    crimson:   ["#470e1d", "#7d192e", "#b8293d", "#e34f56", "#ff9185"],
    hempSack:  ["#4a3724", "#755a3b", "#a38258", "#cca979", "#ebd0a4"],
    pearl:     ["#7e8b9c", "#b0bec9", "#dbe6ed", "#f5fafd", "#ffffff"],
    iron:      ["#1d242b", "#333e47", "#53626e", "#7f92a1", "#bdcdd9"]
  };

  function makeSprite(w, h, ax, ay, outlineHex, drawFn) {
    const s = new AG.Pixel.Surface(w, h);
    drawFn(s);
    if (outlineHex) s.outline(outlineHex);
    const canvas = s.commit();
    return {
      canvas: canvas,
      surface: s,
      w: w,
      h: h,
      ax: ax,
      ay: ay
    };
  }

  function addCombatTints(sp) {
    sp.flash = sp.surface.makeTintedCanvas(255, 252, 235, 0.72);
    sp.chill = sp.surface.makeTintedCanvas(125, 230, 145, 0.44);
    sp.burn  = sp.surface.makeTintedCanvas(255, 110, 42, 0.45);
    return sp;
  }

  /* ========================================================================
     1. MALDIVIAN PLANT CHARACTERS
     ======================================================================== */

  function buildMirihi(frame) {
    /* frame: 0 idleA, 1 idleB, 2 glow/produce */
    return makeSprite(44, 48, 22, 43, "#142719", function (s) {
      const sway = frame === 1 ? 1.5 : frame === 0 ? -1 : 0;
      const hx = 22 + sway;
      const hy = frame === 2 ? 17 : 19;

      /* Base coastal leaves */
      s.poly([[22, 41], [10, 38], [6, 42], [14, 44], [22, 43]], PAL.leafLush, [-0.3, -0.8]);
      s.poly([[22, 41], [34, 38], [38, 42], [30, 44], [22, 43]], PAL.leafLush, [0.3, -0.8]);
      s.poly([[22, 39], [14, 32], [11, 36], [19, 41]], PAL.leafDark);
      s.poly([[22, 39], [30, 32], [33, 36], [25, 41]], PAL.leafDark);

      /* Stem */
      s.capsule(22, 42, hx, hy + 8, 2.5, 2.2, PAL.leafLush);

      /* Radiant Mirihi golden petals */
      const petalCount = 12;
      const pRamp = frame === 2 ? ["#d47d19", "#f5be2e", "#ffe866", "#fffcd0"] : PAL.goldSun;
      for (let i = 0; i < petalCount; i++) {
        const ang = (i / petalCount) * Math.PI * 2 + (frame === 1 ? 0.14 : 0);
        const px = hx + Math.cos(ang) * 11.2;
        const py = hy + Math.sin(ang) * 10.2;
        const tx = hx + Math.cos(ang) * 15.2;
        const ty = hy + Math.sin(ang) * 13.8;
        s.capsule(hx + Math.cos(ang) * 6, hy + Math.sin(ang) * 5.5, px, py, 3.0, 2.4, pRamp);
        s.disc(tx * 0.35 + px * 0.65, ty * 0.35 + py * 0.65, 1.9, pRamp[pRamp.length - 1]);
      }

      /* Warm honey-brown smiling face disc */
      s.shadedEllipse(hx, hy, 8.8, 8.2, ["#6b3314", "#9c511d", "#cc7d2c", "#eba844", "#ffd578"]);
      /* Rosy cheeks */
      s.ellipse(hx - 5.2, hy + 2.2, 1.7, 1.1, "#e86452");
      s.ellipse(hx + 5.2, hy + 2.2, 1.7, 1.1, "#e86452");
      /* Expressive eyes & grin */
      s.drawEyes(hx + 0.5, hy - 1.2, 7, 1, frame === 2 ? "happy" : "normal", "#231208");
      s.line(hx - 2.5, hy + 3, hx, hy + 4.5, "#3a1b0a", 0.5);
      s.line(hx, hy + 4.5, hx + 3, hy + 3, "#3a1b0a", 0.5);
      if (frame === 2) {
        s.ellipse(hx + 0.3, hy + 3.5, 2.2, 1.4, "#fff2b3");
      }
    });
  }

  function buildDhivehiRuh(frame) {
    /* Flagship Coconut Palm Character! 78x84, anchor (37, 78)
       frame: 0 idleA, 1 idleB, 2 windup (lean back), 3 launch (snap forward!) */
    return makeSprite(78, 84, 37, 78, "#14261a", function (s) {
      const ox = 6;
      const oy = 10;
      const lean = frame === 2 ? -6.5 : frame === 3 ? 5.5 : frame === 1 ? 1.5 : -0.5;
      const crownX = 33 + ox + lean;
      const crownY = (frame === 2 ? 27 : frame === 3 ? 25 : 24) + oy;

      /* Swollen fibrous root base gripping the coral sand */
      s.shadedEllipse(30 + ox, 66 + oy, 10.5, 4.2, PAL.trunkPalm, -0.3, -0.7);
      s.line(23 + ox, 67 + oy, 19 + ox, 69 + oy, "#6e5844", 0.9);
      s.line(37 + ox, 67 + oy, 42 + ox, 69 + oy, "#6e5844", 0.9);

      /* Gracefully curved ringed coconut trunk (multi-segment Bezier) */
      const midX = 28 + ox + lean * 0.45;
      const midY = 46 + oy;
      s.capsule(30 + ox, 65 + oy, midX, midY, 5.2, 4.3, PAL.trunkPalm);
      s.capsule(midX, midY, crownX, crownY + 5, 4.3, 4.8, PAL.trunkPalm);

      /* Authentic horizontal coconut palm growth rings */
      for (let i = 1; i <= 7; i++) {
        const t = i / 8;
        const it = 1 - t;
        const rx = it * it * (30 + ox) + 2 * it * t * midX + t * t * crownX;
        const ry = it * it * (65 + oy) + 2 * it * t * midY + t * t * (crownY + 5);
        s.line(rx - 3.6, ry + 0.5, rx + 3.4, ry - 0.6, "#574334", 0);
        s.line(rx - 2.6, ry - 0.4, rx + 2.6, ry - 1.3, "#e3d3bc", 0);
      }

      /* Back darker arching fann fronds */
      const sway = frame === 1 ? 2 : frame === 2 ? -4 : frame === 3 ? 4 : 0;
      s.palmFrond(crownX, crownY, crownX - 16, crownY - 14 + sway * 0.4, crownX - 27, crownY - 2 + sway, 9.5, PAL.leafDark, 0);
      s.palmFrond(crownX, crownY, crownX + 16, crownY - 15 - sway * 0.3, crownX + 27, crownY - 4 - sway * 0.5, 9.5, PAL.leafDark, 0);
      s.palmFrond(crownX, crownY, crownX - 6, crownY - 20, crownX - 18, crownY - 17 + sway * 0.5, 8.5, PAL.leafDark, 0);

      /* Hanging Kurumba & Kaashi coconut cluster beneath crown */
      if (frame !== 3) {
        s.shadedEllipse(crownX - 5.5, crownY + 8.5, 4.3, 4.7, PAL.kurumba);
        s.px(crownX - 7, crownY + 6.5, "#e8ffbd");
      }
      s.shadedEllipse(crownX + 5.8, crownY + 8.0, 4.4, 4.8, PAL.kaashi);
      s.px(crownX + 4.3, crownY + 6.2, "#f0c888");
      if (frame === 2) {
        /* Cocked bright green kurumba held high in the frond ready to launch! */
        s.shadedEllipse(crownX - 11, crownY + 1, 4.5, 4.5, PAL.kurumba);
        s.px(crownX - 12.5, crownY - 0.5, "#f0ffd4");
      } else if (frame === 3) {
        /* Launched nut leaving crown */
        s.shadedEllipse(crownX + 15, crownY + 3, 4.4, 4.4, PAL.kurumba);
      }

      /* Expressive palm character head/face right at the crown neck! */
      s.shadedEllipse(crownX + 1.2, crownY + 2.5, 7.6, 6.8, ["#2e6632", "#478c3f", "#6bb548", "#9cd95d"]);
      /* Woven coir (roanu) bandana headband */
      s.line(crownX - 6, crownY - 1.5, crownX + 8, crownY - 1.8, "#b83828", 1.1);
      s.line(crownX - 5, crownY - 2.3, crownX + 7, crownY - 2.5, "#f2c14e", 0);

      const mood = frame === 2 ? "fierce" : frame === 3 ? "wide" : "determined";
      s.drawEyes(crownX + 2.5, crownY + 1.5, 6.5, 1, mood, "#111b14");
      if (frame === 3) {
        /* Open shouting launch mouth */
        s.ellipse(crownX + 3.5, crownY + 6.0, 2.7, 2.0, "#1c2e1c");
        s.rect(crownX + 2, crownY + 5, 3, 1, "#fff8e8");
      } else {
        /* Confident island grin */
        s.line(crownX, crownY + 5.8, crownX + 4.5, crownY + 5.4, "#152917", 0.5);
        s.px(crownX + 5.2, crownY + 4.6, "#152917");
      }

      /* Front sunlit arching pinnate fann fronds */
      s.palmFrond(crownX, crownY - 2, crownX + 11, crownY - 18, crownX + 24, crownY - 12 + sway * 0.4, 9.6, PAL.leafLush, 1);
      s.palmFrond(crownX, crownY - 2, crownX - 12, crownY - 17, crownX - 23, crownY - 9 - sway * 0.4, 9.0, PAL.leafLush, 1);
      s.palmFrond(crownX, crownY - 3, crownX + 2, crownY - 21, crownX + 14, crownY - 19, 8.0, PAL.leafLush, 1);
      s.palmFrond(crownX, crownY + 1, crownX + 14, crownY - 3, crownX + 25, crownY + 9 + sway * 0.3, 8.6, PAL.leafLush, -1);
    });
  }

  function buildKashikeyo(frame) {
    /* Spiky stilt-rooted coastal screwpine shield! 58x58, anchor (29, 53)
       frame: 0 fresh, 1 scuffed, 2 battered, 3 whack pushback */
    return makeSprite(58, 58, 29, 53, "#1c1f14", function (s) {
      const ox = 3;
      const oy = 2;
      const flare = frame === 3 ? 4.5 : 0;

      /* Iconic aerial stilt prop-roots digging into sand */
      s.capsule(22 + ox, 41 + oy, 14 + ox, 50 + oy, 2.2, 1.5, PAL.barkWarm);
      s.capsule(26 + ox, 42 + oy, 24 + ox, 51 + oy, 2.4, 1.6, PAL.barkWarm);
      s.capsule(30 + ox, 41 + oy, 38 + ox, 50 + oy, 2.2, 1.5, PAL.barkWarm);
      s.capsule(19 + ox, 39 + oy, 10 + ox, 48 + oy, 1.8, 1.2, PAL.trunkPalm);
      s.capsule(33 + ox, 39 + oy, 42 + ox, 48 + oy, 1.8, 1.2, PAL.trunkPalm);

      /* Back spiky saw-toothed emerald screwpine leaf collar */
      s.poly([[26 + ox, 36 + oy], [6 + ox - flare, 24 + oy], [12 + ox - flare, 34 + oy], [24 + ox, 41 + oy]], PAL.leafDark);
      s.poly([[26 + ox, 36 + oy], [46 + ox + flare, 22 + oy], [41 + ox + flare, 34 + oy], [28 + ox, 41 + oy]], PAL.leafDark);
      s.poly([[26 + ox, 22 + oy], [11 + ox - flare, 8 + oy], [18 + ox, 22 + oy]], PAL.leafOlive);
      s.poly([[26 + ox, 22 + oy], [41 + ox + flare, 8 + oy], [34 + ox, 22 + oy]], PAL.leafOlive);

      /* Chunky glowing orange-gold segmented Kashikeyo fruit body */
      s.shadedEllipse(26 + ox, 27 + oy, 13.5, 14.5, PAL.orangeHot, -0.4, -0.5);

      /* Geometric faceted wedge scales (signature pandanus look!) */
      const scalePts = [
        [20, 17], [26, 15], [32, 17],
        [16, 23], [22, 22], [29, 22], [35, 23],
        [17, 31], [23, 33], [30, 33], [35, 30],
        [21, 37], [28, 37]
      ];
      for (let i = 0; i < scalePts.length; i++) {
        const sx = scalePts[i][0] + ox, sy = scalePts[i][1] + oy;
        s.line(sx - 2, sy, sx + 2, sy, "#8c2612", 0);
        s.px(sx, sy - 1, "#ffe680");
      }

      /* Damage visual cracks / scuffing */
      if (frame === 1 || frame === 2) {
        s.line(18 + ox, 18 + oy, 22 + ox, 23 + oy, "#3b1109", 0.5);
        s.line(33 + ox, 19 + oy, 29 + ox, 25 + oy, "#3b1109", 0.5);
      }
      if (frame === 2) {
        /* White woven coir bandage strip across forehead */
        s.rect(19 + ox, 16 + oy, 14, 3, "#f2ead8");
        s.line(19 + ox, 17 + oy, 33 + ox, 17 + oy, "#c9bba2", 0);
        s.line(31 + ox, 31 + oy, 36 + ox, 35 + oy, "#3b1109", 0.8);
      }

      /* Front spiky green saw-leaves framing cheeks */
      s.poly([[16 + ox, 36 + oy], [5 + ox - flare, 33 + oy], [14 + ox, 42 + oy], [22 + ox, 42 + oy]], PAL.leafLush);
      s.poly([[36 + ox, 36 + oy], [47 + ox + flare, 31 + oy], [38 + ox, 42 + oy], [30 + ox, 42 + oy]], PAL.leafLush);
      /* Top spiky crown */
      s.poly([[26 + ox, 14 + oy], [22 + ox, 4 + oy], [26 + ox, 11 + oy], [30 + ox, 3 + oy], [31 + ox, 13 + oy]], PAL.leafLush);

      /* Expressive stubborn shield face */
      const mood = frame === 2 ? "fierce" : frame === 1 ? "worried" : frame === 3 ? "fierce" : "determined";
      s.drawEyes(27 + ox, 25 + oy, 8.5, 1, mood, "#240d07");
      if (frame === 2 || frame === 3) {
        /* Gritted clenched teeth */
        s.rect(23 + ox, 30 + oy, 8, 3, "#fffdf2");
        s.line(23 + ox, 31 + oy, 31 + ox, 31 + oy, "#521b0c", 0);
        s.px(25 + ox, 30 + oy, "#521b0c");
        s.px(28 + ox, 30 + oy, "#521b0c");
      } else {
        s.line(23 + ox, 31 + oy, 30 + ox, 31 + oy, "#4a170b", 0.6);
      }
    });
  }

  function buildBilamagu(frame) {
    /* Cauliflorous sour bilimbi tree! 48x56, anchor (24, 51)
       frame: 0 idleA, 1 idleB, 2 fling sour bilimbi */
    return makeSprite(48, 56, 24, 51, "#172914", function (s) {
      const shake = frame === 2 ? 2.5 : frame === 1 ? -1 : 0;

      /* Trunk with cauliflorous flowers & dangling sour fruits! */
      s.capsule(24, 50, 24 + shake * 0.5, 22, 4.6, 3.6, PAL.barkWarm);
      s.shadedEllipse(24, 50, 7.5, 3.0, PAL.barkWarm);

      /* Tiny velvety crimson-maroon 5-petal trunk flowers */
      const flowers = [[20, 38], [28, 34], [21, 29], [27, 42]];
      for (let i = 0; i < flowers.length; i++) {
        const fx = flowers[i][0] + shake * 0.4, fy = flowers[i][1];
        s.disc(fx, fy, 1.7, "#9e1c33");
        s.px(fx, fy, "#ff99a8");
      }

      /* Dangling waxy chartreuse sour bilimbi mini-cucumbers off the bark! */
      s.capsule(18 + shake, 33, 15 + shake, 40, 2.3, 2.1, PAL.sourLime);
      s.capsule(29 + shake, 36, 32 + shake, 43, 2.3, 2.0, PAL.sourLime);
      if (frame !== 2) {
        s.capsule(29 + shake, 28, 34 + shake, 33, 2.2, 2.0, PAL.sourLime);
      } else {
        s.capsule(35, 25, 41, 27, 2.2, 2.1, PAL.sourLime);
      }

      /* Feathery pinnate bilimbi leaf crown */
      const cx = 24 + shake;
      const cy = 17;
      s.shadedEllipse(cx - 10, cy + 1, 9, 6.2, PAL.leafLush);
      s.shadedEllipse(cx + 10, cy + 1, 9, 6.2, PAL.leafLush);
      s.shadedEllipse(cx, cy - 5, 11, 7.5, PAL.leafLush);
      s.shadedEllipse(cx, cy + 2, 10, 7.2, PAL.leafOlive);
      /* Individual tiny feathery leaflet dabs */
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        s.disc(cx + Math.cos(ang) * 12, cy + Math.sin(ang) * 7 - 1, 2.4, a % 2 ? "#73c24f" : "#b6e66c");
      }

      /* Cheeky sour-pucker face */
      s.drawEyes(cx + 1.5, cy + 1, 7.5, 1, frame === 2 ? "sour" : "squint", "#1a2910");
      /* Puckered '3' / 'o' sour lips! */
      if (frame === 2) {
        s.disc(cx + 3.5, cy + 5.5, 2.2, "#c6f25c");
        s.disc(cx + 3.5, cy + 5.5, 1.1, "#2a4515");
      } else {
        s.line(cx - 1, cy + 5.5, cx + 2, cy + 4.5, "#1a2b10", 0.5);
        s.line(cx + 2, cy + 4.5, cx + 4, cy + 5.8, "#1a2b10", 0.5);
      }
    });
  }

  function buildGitheyoMirus(frame) {
    /* Fiery Maldivian Scotch Bonnet Chili Character! 46x48, anchor (23, 43)
       frame: 0 idleA, 1 idleB, 2 blazing fire-spit! */
    return makeSprite(46, 48, 23, 43, "#2b0d10", function (s) {
      const bob = frame === 1 ? -1 : frame === 2 ? 1.5 : 0;
      const hx = 23 + (frame === 2 ? 2 : 0);
      const hy = 22 + bob;

      /* Bushy dark emerald chili leaves at base */
      s.poly([[23, 41], [8, 34], [10, 42], [23, 43]], PAL.leafDark);
      s.poly([[23, 41], [38, 34], [36, 42], [23, 43]], PAL.leafDark);
      s.shadedEllipse(14, 34, 6.5, 4.5, PAL.leafLush);
      s.shadedEllipse(32, 34, 6.5, 4.5, PAL.leafLush);

      /* Traffic-light side Scotch bonnet pods (lime-green & golden-yellow!) */
      s.shadedEllipse(12, 37, 4.0, 4.5, PAL.sourLime);
      s.shadedEllipse(34, 36, 4.2, 4.4, PAL.goldSun);
      /* Tiny white star chili blossom */
      s.disc(17, 40, 1.8, "#fffdf5");
      s.px(17, 40, "#f0b429");

      /* Sculpted, wrinkled blazing-red Scotch Bonnet lantern head! */
      const cRamp = frame === 2 ? ["#9e1922", "#e83924", "#ff7a2e", "#ffe066"] : PAL.chiliRed;
      s.shadedEllipse(hx - 4.5, hy + 2, 7.2, 9.2, cRamp, -0.5, -0.5);
      s.shadedEllipse(hx + 4.5, hy + 2, 7.5, 9.4, cRamp, -0.3, -0.5);
      s.shadedEllipse(hx, hy + 3.5, 9.0, 9.5, cRamp, -0.4, -0.5);
      /* Characteristic Scotch bonnet crinkled bottom lobe & green calyx hat */
      s.shadedEllipse(hx, hy + 11, 5.2, 3.2, cRamp);
      s.poly([[hx - 5, hy - 6], [hx, hy - 12], [hx + 5, hy - 6], [hx, hy - 4]], PAL.leafLush);
      s.capsule(hx, hy - 10, hx - 2, hy - 15, 1.5, 1.1, PAL.leafDark);

      /* Specular glossy skin shine */
      s.line(hx - 6, hy - 2, hx - 6, hy + 3, "#ffcf9e", 0.5);
      s.px(hx - 5, hy - 3, "#fff4d9");

      /* Fiery furrowed brows & eyes */
      s.drawEyes(hx + 1.5, hy + 1.5, 7.5, 1, "fierce", "#290707");
      if (frame === 2) {
        /* Open fiery ember-spitting mouth + steam puffs! */
        s.ellipse(hx + 4.5, hy + 7.2, 3.6, 2.8, "#3d0909");
        s.ellipse(hx + 4.5, hy + 7.2, 2.2, 1.6, "#ffe46b");
        s.disc(hx - 8, hy - 10, 2.0, "#fff2cf");
        s.disc(hx + 9, hy - 11, 1.8, "#ff9947");
      } else {
        s.line(hx - 1, hy + 7.5, hx + 5, hy + 6.5, "#3d0909", 0.7);
      }
    });
  }

  function buildLacquerMirus(frame) {
    // Hand-drawn paths baked once into the same atlas contract as the pixel sprites.
    // At the same world-space foot, a grown plant rather than a floating face.
    const w = 56, h = 57, ax = 28, ay = 53;
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const c = canvas.getContext("2d");
    const path = (d, color) => { c.fillStyle = color; c.fill(new Path2D(d)); };
    const ink = (d, color, width) => {
      c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round";
      c.lineJoin = "round"; c.stroke(new Path2D(d));
    };

    // Keep the roots fixed while the fruit-bearing crown leans before each volley.
    const lean = frame === 2 ? 2.0 : frame === 1 ? -0.65 : 0;
    ink("M27 52 Q26 46 28 39 M27 51 Q24 51 21 53 M27 52 Q31 50 35 53", "#453322", 1.6);
    c.save();
    c.transform(1, 0, -lean / 38, 1, lean * 50 / 38, 0);
    ink("M27 51 Q29 35 27 22 Q26 12 30 6 M28 38 Q18 23 12 21 M28 34 Q36 24 44 21 M28 29 Q27 20 20 15", "#253422", 2.1);
    ink("M27 49 Q29 34 27 21 Q26 13 30 6 M28 38 Q19 24 12 21 M28 34 Q37 23 44 21", "#8a8b42", .75);

    const leaf = (x,y,a,length,wide,tint) => {
      const palette = [
        ["#152d24","#285138","#55784a","#9b9d53"],
        ["#203326","#39643a","#748344","#b3ab58"],
        ["#152a25","#244635","#4c6943","#8c9052"]
      ][tint];
      c.save(); c.translate(x,y); c.rotate(a); c.scale(length/18,wide/5);
      path("M0 0 C3 -2 4 -6 9 -6 C14 -6 16 -3 19 -2 C16 0 15 4 10 5 C5 6 3 3 0 1Z",palette[0]);
      path("M1 0 C4 -2 5 -5 9 -5 C14 -5 17 -2 18 -2 Q12 1 1 1Z",palette[2]);
      path("M1 1 Q12 1 18 -2 C15 2 13 4 10 4 Q5 4 1 1Z",palette[1]);
      ink("M1 1 Q10 0 16 -2 M6 0 L8 -2 M10 0 L13 2",palette[3],.49);
      c.restore();
    };

    // Single dominant sprig with space between sprays; warm light from upper left.
    leaf(28,19,-1.68,16,3.7,1);
    leaf(26,18,-2.57,15,4.0,1);
    leaf(28,20,-.62,14,3.7,0);
    leaf(22,28,-2.94,17,4.7,1);
    leaf(34,27,-.32,16,4.4,2);
    leaf(23,35,2.69,16,4.6,2);
    leaf(32,34,.29,18,5.2,0);
    leaf(25,43,2.42,12,3.0,0);
    leaf(29,47,.44,12,3.4,2);

    const fruit = (x,y,a,scale,colors) => {
      c.save(); c.translate(x,y); c.rotate(a); c.scale(scale,scale);
      ink("M0 2 Q1 -3 -1 -6", "#647144", 1.65);
      path("M0 0 C-2 -2 -7 -1 -8 4 C-9 8 -7 11 -6 14 Q-5 18 -3 16 Q-2 18 0 16 Q2 18 4 16 C8 15 9 6 6 2 Q4 -2 0 0Z", colors[0]);
      path("M-1 1 C-4 -1 -7 1 -7 5 Q-8 10 -4 15 Q-1 17 0 14 Q3 17 4 14 C6 12 7 6 4 3 Q3 0 -1 1Z",colors[1]);
      path("M-2 1 C-5 1 -7 3 -7 6 Q-7 10 -4 12 Q-5 7 -1 5 Q1 2 -2 1Z",colors[2]);
      path("M2 3 C4 4 5 7 4 11 Q3 14 2 14 Q3 9 2 3Z",colors[2]);
      path("M-3 2 Q-6 3 -6 7 Q-4 6 -3 2Z",colors[3]);
      path("M-4 0 Q-1 -1 0 -3 L3 0 L4 3 L1 2 L0 4 L-2 2 L-4 2Z","#385031");
      ink("M-2 0 Q0 -2 2 0", "#a0a35a", .65);
      c.restore();
    };
    const red = frame === 2 ? ["#501c17","#db4920","#ff8c33","#ffd079"] :
      ["#492020","#ac3727","#d36539","#f1b169"];
    fruit(39,29,-.38,.57,["#353324","#737238","#a09047","#d4bb69"]);
    fruit(19,31,.26,.69,["#4f2c1f","#b4672e","#df9944","#f4ca76"]);
    fruit(29,29,-.12,1.01,red);
    leaf(22,28,-2.0,11,3.1,0);
    leaf(32,26,-.15,11.5,3.6,1);
    c.restore();

    const surface = {
      makeTintedCanvas(r, g, b, alpha) {
        const tinted = document.createElement("canvas");
        tinted.width = w; tinted.height = h;
        const t = tinted.getContext("2d");
        t.drawImage(canvas, 0, 0);
        t.globalCompositeOperation = "source-atop";
        t.fillStyle = "rgba(" + [r,g,b,alpha].join(",") + ")";
        t.fillRect(0,0,w,h);
        return tinted;
      }
    };
    return { canvas, surface, w, h, ax, ay };
  }


  /* Lacquer & Ink roster. These paths bake once, just like the original atlas;
     local origin is the ground point, with species-specific dimensions. */
  function lacquerPlant(w,h,ax,ay,draw) {
    const hi=document.createElement("canvas");
    hi.width=w*3; hi.height=h*3;
    const c=hi.getContext("2d");c.scale(3,3);
    c.translate(ax,ay); c.scale(w/69,ay/64); c.translate(-32,-58);
    const fill=(d,color)=>{c.fillStyle=color;c.fill(new Path2D(d));};
    const line=(d,color,width=1)=>{c.strokeStyle=color;c.lineCap="round";c.lineJoin="round";c.lineWidth=width;c.stroke(new Path2D(d));};
    const oval=(x,y,rx,ry,color,a=0)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,a,0,Math.PI*2);c.fill();};
    const light=(x0,y0,x1,y1,...colors)=>{
      const g=c.createLinearGradient(x0,y0,x1,y1);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
    };
    function at(x,y,a,sx,sy,fn){c.save();c.translate(x,y);c.rotate(a);c.scale(sx,sy);fn();c.restore();}
    function leaf(x,y,a,length,width,p=0) {
      const colors = [
        ["#182d25","#415e35","#7c8b3c","#c4a945"],
        ["#262f23","#766334","#b2a449","#e0c666"],
        ["#192e28","#354e2b","#626e35","#aaa24e"],
        ["#3b2d24","#6b5836","#a08147","#d3ad63"]
      ][p];
      at(x,y,a,length/20,width/10,()=>{
        fill("M0 0 C4 -2 5 -6 10 -6 C15 -6 17 -2 20 -1 C16 1 14 5 9 5 C5 5 3 2 0 0Z",colors[0]);
        fill("M1 0 C5 -2 6 -5 10 -5 C15 -5 17 -2 19 -1 Q11 1 1 0Z",colors[2]);
        fill("M1 .6 Q11 1 18 -1 C14 2 13 4 9 4 Q5 4 1 .6Z",colors[1]);
        line("M2 0 Q10 .8 17 -1 M6 0 L8 -2.2 M10 0 L13 2",colors[3],.49);
      });
    }
    function inkEyes(x,y,gap,size=1.1,color="#352319"){
      oval(x,y,size,size,color);oval(x+gap,y,size,size,color);
      for(const px of [x,x+gap]) oval(px-size*.29,y-size*.33,size*.39,size*.37,"rgba(255,246,224,.94)");
    }
    // Opaque pigment, clipped to the painted form so a dry stroke cannot enlarge the sprite.
    const brush=(d,color,alpha=.45)=>{c.save();c.globalCompositeOperation="source-atop";c.globalAlpha=alpha;fill(d,color);c.restore();};
    draw({c,fill,line,oval,light,at,leaf,inkEyes,brush});
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;const out=canvas.getContext("2d");out.imageSmoothingQuality="high";out.drawImage(hi,0,0,w,h);
    const surface={
      makeTintedCanvas(r,g,b,alpha){
        const tint=document.createElement("canvas");tint.width=w;tint.height=h;
        const t=tint.getContext("2d");t.drawImage(canvas,0,0);
        t.globalCompositeOperation="source-atop";
        t.fillStyle="rgba("+[r,g,b,alpha].join(",")+")";t.fillRect(0,0,w,h);
        return tint;
      }
    };
    return {canvas,surface,w,h,ax,ay,artCanvas:hi};
  }

  function lacquerMirihi(f) {
    return lacquerPlant(49,52,24,47,({fill,line,oval,light,at,leaf,inkEyes})=>{
      leaf(32,55,2.93,24,9,2); leaf(33,50,-.5,22,10,0);
      leaf(31,47,-2.56,16,8,1);leaf(34,56,.23,19,8,0);
      const x=f===1?30.8:32.6, y=f===2?20:22;
      line("M31 58 C37 46 30 35 "+x+" "+(y+6),"#293c28",3);
      line("M32 54 Q34 45 32 38","#9b9e5d",.75);
      at(x,y,-.18,1,.92,()=>{
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6+(i%3)*.025, len=[19,21,17,20,18][i%5];
          at(0,0,a,len/20,1,()=>{
            fill("M5 -2 Q10 -5 17 -4 Q20 -3 20 0 Q19 4 14 4 Q8 3 5 2Z","#683d23");
            fill("M6 -1 Q10 -4 17 -3 Q19 -3 19 0 Q17 2 14 2.8 Q10 2.5 6 -1Z",
              light(7,2,18,-3,"#9c521d",f===2?"#ffc34f":"#eaa53e","#f8d080"));
            line("M9 -.5 Q13 -1.8 17 -1.5","#f9dc8c",.62);
          });
        }
        oval(0,0,10.8,9.1,"#61351f",-.1);
        oval(-.8,-1,9.5,7.7,light(-8,-7,7,8,"#ffe09a","#de982c","#996024"),-.1);
        for(const [x,y] of [[-6,-1],[-5,-4],[-2,-6],[1,-6],[4,-5],[6,-3],[7,1],[5,4],[3,5],[-2,6],[-5,4]])oval(x,y,.55,.46,"#9e5e25");
        inkEyes(-2.7,.8,6.1,1.12);
      });
    });
  }

  function lacquerRuh(f) {
    return lacquerPlant(78,84,37,78,({fill,line,oval,light,at,inkEyes})=>{
      const bend=[0,1,-5,4][f];
      fill("M28 58 Q26 53 28 47 Q33 31 29 21 Q30 18 36 19 Q40 35 34 49 Q33 54 40 57 Q37 60 33 57 Q30 60 28 58Z","#322722");
      fill("M30 55 Q30 49 33 40 Q35 30 31 22 L34 21 Q39 34 34 46 Q31 56 37 57 Q32 57 30 55Z",light(28,32,38,36,"#b18d53","#836844","#574431"));
      line("M31 27 L36 27 M32 31 L37 32 M32 37 L37 38 M31 43 L35 44 M29 49 L33 50 M28 53 L33 54","#574632",.85);
      at(33+bend,19,f===3?.11:f===2?-.13:0,1,1,()=>{
        const frond=(a,len,width,bright)=>{
          at(0,0,a,len/27,width/15,()=>{
            fill("M0 1 C7 -9 18 -12 27 -5 C23 -5 24 -3 25 0 L20 -2 L21 3 L16 0 L16 5 L11 2 L10 5 L7 3 L3 4Z",bright?"#244436":"#1b342b");
            fill("M1 1 C8 -8 19 -10 25 -5 C17 -6 9 -3 1 1Z",bright?"#78844c":"#4b7050");
            line("M1 1 Q11 -6 23 -5","#99a269",.63);
          });
        };
        frond(-2.78,27,13,1);frond(-2.2,24,14,1);frond(-.78,23,12,1);
        frond(-.27,28,12,1);frond(.42,27,14,0);frond(2.59,25,13,0);
        for(const [x,y,rx,ry] of [[-4,4,4.9,5.5],[4,6,5.6,6.1],[0,9,4.8,5.9]]){
          oval(x,y,rx,ry,"#203d2a",-.25);
          oval(x-.45,y-.5,rx-.65,ry-.8,light(x-3,y-5,x+3,y+4,"#a1a356","#6c8142","#31583a"),-.25);
          line("M"+(x-2)+" "+(y-3)+" q-1 2 -1 3","#c9b97a",.61);
        }
      });
      inkEyes(32.5,39,3.9,.72);
    });
  }

  function lacquerKashikeyo(f) {
    return lacquerPlant(62,62,31,57,({fill,line,oval,light,at,leaf,inkEyes})=>{
      // Split sword leaves, braced aerial roots, and the segmented orange shield.
      const spread=f===3?1.12:1;
      at(32,37,0,spread,1,()=>{
        for(const [a,l,w] of [[-2.6,27,7],[-2.28,28,7],[-1.95,30,6],[-1.64,31,6],[-1.28,29,6],[-.94,28,6],[-.63,26,7],[-.29,25,6]]) {
          at(0,0,a,l/24,w/6,()=>{
            fill("M0 2 Q7 -5 24 -1 L20 0 L21 .7 L17 1 L18 1.8 L14 2 L15 2.8 L10 3 Q4 5 0 2Z","#193027");
            fill("M2 1 Q8 -4 23 -1 Q15 0 7 2Z","#778b4e");
            line("M2 2 Q10 -.9 21 -1","#a0a566",.49);
          });
        }
      });
      const roots=[["M27 43 Q22 51 14 57 L19 58 Q27 54 31 46Z","M19 55 L27 47"],["M33 43 Q38 51 48 58 L53 58 Q43 49 39 43Z","M48 56 L37 46"],["M30 43 Q29 52 25 58 L30 59 Q35 51 35 44Z","M28 57 L32 46"],["M35 44 Q37 51 39 58 L44 58 Q41 49 40 44Z","M42 57 L37 47"]];
      for(const [d,l] of roots){fill(d,"#453422");line(l,"#a68b54",1.04);}
      const fruit="M32 17 C46 15 53 25 52 34 C52 44 39 50 31 49 C19 50 12 43 13 33 C12 23 22 16 32 17Z";
      fill(fruit,"#41251c");oval(32,33,18,14.7,light(20,19,44,48,"#fac36e","#ce7634","#7c432b"));
      for(let row=0;row<5;row++)for(let j=0;j<(row===0||row===4?4:5);j++){
        const n=row===0||row===4?4:5;const x=32+(j-(n-1)/2)*6.9+(row%2?1.75:-.8)+((j*5+row*3)%5-2)*.34,y=21.2+row*5.6+((j*7+row)%4-1.5)*.43;
        if(f===2 && ((j+row*3)%8===5))continue;
        at(x,y,((j+row)%3-1)*.05,1,1,()=>{
          fill("M-3 -2 L1 -3 L3.6 -.4 L2.5 2.6 L-1.4 3 L-3.5 1Z","#884227");
          fill("M-2.7 -1.7 L.7 -2.6 L3 -.4 L-.3 1 L-2.8 .6Z",(j+row)%3?"#e8994b":"#f6ac56");
          line("M-1.8 -1.45 L.3 -2","#f7d28c",.5);
        });
      }
      if(f===1||f===2)line("M16 32 L21 33 L20 37 L26 40"+(f===2?" M44 24 L38 30 L39 36 L35 40":""),"#542f23",1.6);
      fill("M24 27 Q31 25 40 27 L42 31 Q33 34 24 32Z","#b36733");
      inkEyes(28.2,30.1,8.9,1.15);
      line("M26 27 L29 28 M36 28 L39 26.6","#54301f",.76);
    });
  }

  function lacquerBilamagu(f) {
    return lacquerPlant(54,63,27,58,({fill,line,oval,light,at,leaf,inkEyes})=>{
      fill("M30 58 Q28 56 22 57 L25 53 Q29 44 29 38 Q29 27 24 19 L29 17 Q36 27 36 37 Q37 49 39 53 L44 57 Q39 58 35 56 L32 59Z",light(25,27,40,53,"#a28457","#70583e","#3d3028"));
      line("M32 49 Q35 34 30 26 M26 55 L30 52 M35 49 L39 54","#453929",1);
      line("M32 28 Q40 17 50 16 M31 31 Q24 18 13 18 M33 22 Q34 12 32 7","#3c5236",1.65);
      for(const [x,y,a,l,w,v] of [[32,14,-1.38,13,7,0],[31,14,-2.47,16,6,1],[26,22,-2.88,20,8,0],[23,21,-2.05,13,7,2],[39,21,-.68,17,7,1],[40,20,.18,20,9,0],[36,16,-.96,12,7,2],[21,20,2.7,13,6,2]])leaf(x,y,a+(f===1 && y<20 ? .065 : 0),l,w,v);
      const pods=[[27,31,-.53,1],[38,34,.34,1.03],[30,39,-.3,.96],[39,46,.34,.91],[22,38,-.34,.73],[30,48,-.2,.78]];
      for(let i=0;i<pods.length;i++){
        const [x,y,a,s]=pods[i];
        at(x+(f===2&&i===1?2:0),y,a,s,s,()=>{
          line("M0 -3 L0 -5","#767d41",1);
          fill("M0 -4 Q4 -4 4 1 L4 6 Q3 10 0 10 Q-4 10 -4 6 L-4 1 Q-3 -3 0 -4Z","#35432a");
          fill("M0 -3 Q3 -3 3 1 L3 6 Q2 9 0 9 Q-3 9 -3 5 L-3 0 Q-2 -3 0 -3Z",
            light(-3,0,3,4,"#c5be68","#929d4c","#4b773b"));
          line("M-1.5 -.8 Q-2 3 -1.5 6.9","#e8cd83",.62);
        });
      }
      for(const [x,y] of [[33,27],[29,29],[34,42]]) {
        for(let j=0;j<5;j++){const a=j*6.283/5;oval(x+Math.cos(a)*1.15,y+Math.sin(a)*1.15,1,.53,"#9d473c",a);}
        oval(x,y,.65,.6,"#e5ac65");
      }
      inkEyes(30.6,43.2,4.3,.72);
    });
  }

  function lacquerBanbukeyo(f) {
    return lacquerPlant(69,77,33,71,({fill,line,oval,light,at,inkEyes})=>{
      fill("M18 58 Q25 54 25 44 Q27 37 25 29 L20 23 L24 20 L31 27 Q34 23 39 21 L45 23 Q38 27 37 33 Q39 43 35 51 Q37 55 45 58 L39 59 L31 56 L26 59Z",
        light(24,32,39,54,"#a58757","#795c40","#44342a"));
      line("M28 54 Q33 48 31 41 Q29 33 32 28 M35 48 L34 53 M24 55 L25 52","#4b392c",1);
      function breadLeaf(x,y,a,len,w,bright){
        at(x,y,a,len/23,w/11,()=>{
          fill("M0 0 Q5 -2 7 -7 Q9 -8 10 -5 Q12 -10 16 -10 Q17 -8 16 -5 Q20 -9 23 -6 Q23 -4 21 -2 L25 -1 L23 1 Q23 4 20 4 L17 2 Q20 6 17 8 Q13 8 12 4 Q13 9 9 8 Q5 6 0 1Z","#21382b");
          fill("M1 0 Q5 -2 8 -6 Q9 -7 10 -4 Q13 -9 15 -8 L15 -4 Q20 -8 22 -6 L20 -2 L23 -1 Q13 .2 1 0Z",bright?"#82934f":"#59764c");
          fill("M1 1 Q12 1 23 -.6 Q23 3 20 3 L16 1 Q18 6 16 7 Q13 6 12 3 Q12 7 9 7 Q5 5 1 1Z",bright?"#476d45":"#365c44");
          line("M3 1 Q13 -1 22 -1 M8 0 L11 -4 M12 0 L15 3 M15 -1 L18 -4","#a0a266",.53);
        });
      }
      const shift=f===2?-.09:f===1?.025:0;
      for(const [x,y,a,l,w,b] of [[23,20,2.95,20,13,0],[25,20,-2.7,23,12,1],[30,18,-2.11,19,11,1],[32,16,-1.37,18,10,1],[35,17,-.74,20,12,1],[38,18,-.35,20,10,0],[37,20,.22,22,13,0],[25,23,2.44,18,10,0]])breadLeaf(x,y,a+shift,l,w,b);
      const fruit=(x,y,s)=>{
        at(x,y,-.14,s,s,()=>{
          line("M0 -5 Q-2 -9 1 -11","#6e7d48",1.4);
          oval(0,0,8.3,9.2,"#283625");
          oval(-.45,-.6,7.35,8.2,light(-6,-7,6,5,"#b0ab63","#828b4b","#395b39"));
          for(let r=0;r<4;r++)for(let k=0;k<4;k++){
            const xx=(k-1.5)*3.25+(r%2?.8:0),yy=(r-1.6)*3.3;
            if(xx*xx+yy*yy>46)continue;
            oval(xx,yy,.9,.76,"#566f41");oval(xx-.35,yy-.35,.41,.36,"#c4b879");
          }
        });
      };
      fruit(21,33,.72);fruit(f===2?43:37,f===2?26:35,1);
      // Small ivory Dhon Dheeni on an exposed branch. Not a second face in the crown.
      line("M37 28 Q44 22 52 24","#675239",1.3);
      at(49,22,f===2?-.2:0,1,1,()=>{
        fill("M-7 0 L-3 -2 Q-1 -6 3 -6 Q4 -9 7 -8 Q9 -7 9 -5 L13 -4 L8 -3 Q6 1 2 1 L-1 4 L-2 1 L-7 2Z","#485452");
        fill("M-6 .7 L-2 -1 Q2 -5 5 -5 Q4 -8 7 -7 Q9 -6 8 -4 Q5 -.2 2 0 L-.8 2.3 L-1 .4Z","#eee3c4");
        fill("M-2 -.4 Q1 -4 5 -4 Q4 -.9 1 .2Z","#b1bdac");
        oval(7,-5.9,.53,.56,"#262a29");
      });
      inkEyes(28,42,5.5,.76);
    });
  }

  function lacquerDhunburi(f) {
    return lacquerPlant(55,54,27,49,({fill,line,oval,light,at,leaf,inkEyes})=>{
      // A tied, curling leaf ward: its silhouette stays leafy even at ignition.
      const hot=["#d16b33","#ec8f41","#ffbf5d"][f];
      fill("M13 54 Q14 49 22 47 Q23 41 26 35 L31 34 Q34 43 45 48 L51 54 Q42 59 31 58 Q23 60 13 54Z","#322620");
      leaf(31,52,3.07,26,12,3);leaf(33,52,.12,24,12,3);
      leaf(32,49,-2.13,30,13,2);leaf(32,43,-1.22,28,14,1);leaf(35,44,-.68,26,13,3);
      at(31,50,f===2?.14:0,1,1,()=>{
        fill("M-10 0 Q-14 -4 -8 -10 Q-7 -16 -3 -17 Q0 -15 2 -11 Q6 -14 11 -12 Q9 -7 12 -5 Q15 0 9 4 Q-1 9 -10 0Z","#4d3024");
        fill("M-9 -1 Q-12 -4 -7 -8 Q-6 -12 -3 -15 Q0 -12 2 -9 Q7 -12 9 -11 Q8 -7 10 -4 Q12 0 8 3 Q0 7 -9 -1Z",
          light(-6,-13,8,4,hot,"#bb6136","#603d2a"));
        line("M-8 -3 Q1 -9 9 -5 M-8 0 Q1 -4 10 -2","#d7ac69",1.15);
        line("M-7 -.5 Q2 -3 9 -1","#6a4630",.6);
        oval(-3,-6,.85,.95,"#462324");oval(3,-6.5,.85,.95,"#462324");
      });
      if(f>0){
        fill("M32 35 Q33 28 37 25 Q35 31 39 34 Q42 36 38 41 Q34 42 32 35Z",hot);
        if(f===2)fill("M36 37 Q38 33 37 30 Q41 34 39 38 Q38 40 36 37Z","#ffe0a0");
      }
    });
  }


  function livelyMirihi(f) {
    const bloom = f === 2;
    return lacquerPlant(49,52,24,47,({fill,line,oval,light,at,leaf,inkEyes,brush})=>{
      // Low springy beach leaves frame an open, eager flower instead of a round face on a stick.
      leaf(33,54,3.02,26,11,2);
      leaf(32,49,-.62,23,10,1);
      leaf(31,47,-2.53,17,8,0);
      leaf(33,55,.25,20,8,0);
      line("M21 53 Q16 55 11 55 M38 48 Q43 44 48 43","#adc56f",.65);
      const x=[29.6,33.7,31.7][f], y=[24.2,25.5,22.2][f];
      const top=(y+7.5).toFixed(1);
      line("M31 58 C35 49 31 43 "+x+" "+top,"#325219",4.15);
      line("M31 55 C33 48 31 42 "+(x-.9)+" "+(y+9),"#b6ad3d",1.43);
      at(x,y,[-.24,.17,-.04][f],bloom?1.085:1,bloom?.97:.89,()=>{
        // Individually varied petal lengths and creases, shaded from toasted copper to cream.
        const lens=[23,19,14.6,18.5,21.4,22.1,18.9,20.6,23.8,23,18,15.5];
        const offsets=[.04,-.06,.02,-.035,.035,0,.055,.01,-.04,.025,-.045,0];
        for(let i=0;i<12;i++){
          const a=(i+.13)*Math.PI/6+offsets[i];
          const front=i>5;
          at(0,0,a,lens[i]/21,front?1.06:.99,()=>{
            fill("M5 -2 C8 -5 14 -6 18 -4.6 C21 -3.6 22 -.2 20.1 2.35 C18.4 4.85 13.2 5.25 8.1 3.5 Q6 2.7 5 -2Z","#813821");
            fill("M6 -1.7 Q9.5 -5 17.5 -3.7 Q20.3 -3.35 20.4 -.5 Q20.1 2.4 17.1 3.1 Q12 4.2 6 -1.7Z",
              light(8,1.5,18,-2,bloom?"#df7b19":"#cc5724",front||bloom?"#ffe37b":"#ffb629",bloom?"#fff3b9":front?"#ffe180":"#f8cc6f"));
            fill("M7 .8 Q12 2.1 19 .25 Q16 2.8 11 3 Q8.6 2.8 7 .8Z",front?"#dc7724":"#c15425");
            brush("M7 -.7 Q11 -3.1 16.9 -2.7 L15 -1.7 Q11.1 -1.5 8.6 .3Z","#fff0a2",front?.47:.32);
            brush("M9 2.3 Q13.5 2.8 17 1.55 L15.4 2.75 Q12.2 3.8 9 2.3Z","#ac3d25",.27);
            line("M11 -1.7 Q14.9 -3.1 18.3 -2.05",front?"#fff3b2":"#ffe194",.67);
          });
        }
        oval(.1,.68,12.4,10.25,"#613016",-.07);
        oval(-.34,-.55,11.5,9.25,
          light(-8,-8,7,9,bloom?"#fff0a6":"#ffcb39","#ed8c1d","#e18a24","#a13a29"),-.17);
        line("M-8.1 -4.4 Q-4.8 -8.2 -.1 -8","#fff0b1",.8);
        for(const [xx,yy] of [[-7,-3],[-5,-5],[-2.6,-6],[.2,-6.7],[3.4,-6],[6,-4.8],[8.2,-2.1],[-7.9,3.8],[6.7,4.7],[3.9,6.4],[-4.1,6.4]])
          oval(xx,yy,.5,.52,yy<0?"#bd6e24":"#97501d");
        brush("M-8.3 -3.4 Q-5.4 -7 -.4 -7.4 L2 -6.2 Q-4.1 -5.7 -6.6 -3Z","#fff2bd",.49);
        brush("M-8 3.1 Q-2.5 7.8 4.3 6.25 L6.6 5 Q4.3 8.2 .5 8.2 Q-5.2 7.8 -8 3.1Z","#88372b",.35);
        const ex=bloom?-3.5:-2.95;
        inkEyes(ex,-.2,7.15,bloom?1.5:1.38,"#2b1b16");
        line(bloom?"M-5.4 -3.75 Q-3.8 -5.35 -1.9 -4.28 M2.15 -4.35 Q3.92 -5.6 5.9 -4.03":"M-4.8 -3.15 Q-3.4 -4.45 -1.9 -3.65 M2.7 -3.9 Q4.36 -5.03 5.95 -3.85","#8f5424",.76);
        oval(-6.25,2.4,1.72,1.04,"#e77b3d",-.29);
        oval(7.45,2.35,1.53,1.01,"#e77b3d",.17);
        if(bloom){
          fill("M-2.3 2.6 Q1.1 4.2 5 2.3 Q3.1 6.8 .35 6.15 Q-1.1 5.9 -2.3 2.6Z","#6e351e");
          line("M .15 5.25 Q1.85 5.8 3.12 4.83","#efab59",.68);
        } else {
          line("M-2.15 2.8 Q.8 5.45 4.15 2.68","#67341c",1.05);
        }
      });
    });
  }

  function livelyRuh(f) {
    return lacquerPlant(78,84,37,78,({fill,line,oval,light,at,inkEyes,brush})=>{
      const bend=[1.3,2.35,-6.1,5.35][f];
      const neck=32.5+bend, cy=[19.4,19.9,21.6,19.7][f];
      // Draw the growing trunk all the way to each pose's crown; the roots never skate.
      fill("M28.4 58.1 Q25.9 57.8 23.3 58.1 Q27.1 54.2 28 49.9 Q30.2 44.6 30.1 38.9 Q30.9 31.5 "+(neck-3.4)+" "+(cy+2.9)+" Q"+neck+" "+(cy-.6)+" "+(neck+3.15)+" "+(cy+2.2)+" Q37.9 33.7 36.3 42.3 Q35.3 51.8 41.2 57 Q38.5 58.6 34.4 57.6 Q31.3 60.1 28.4 58.1Z","#302822");
      fill("M28.5 55.8 Q30 51.2 31.7 45.4 Q32.5 36.3 "+(neck-1.9)+" "+(cy+3.5)+" Q"+(neck+.8)+" "+(cy+1.1)+" "+(neck+1.9)+" "+(cy+3)+" Q36.4 34.2 34.9 43.1 Q33.3 52.5 37.6 56.2 Q34.5 56.5 32.15 57.2Z",
        light(28,42,37,42,"#e6ac64","#b87742","#784431","#52302d"));
      brush("M30.4 53 Q33.8 47 33.3 38 L35 36.6 Q35.6 46 33.1 50.7 L33 55Z","#713e32",.39);
      line("M29 54 Q31.7 48.2 32.2 43.5 M25.9 57 Q29.2 56.2 30.3 54.4 M34.8 55 Q37.6 57.5 39.1 57.05","#c49c65",.71);
      for(const [base,y,k,w] of [[32.3,27.8,.75,4.55],[33,31.7,.5,4.8],[33.5,36,.36,5.1],[33.5,40.5,.27,5.1],[32.9,44.8,.16,5.2],[31.6,48.7,.06,5.25],[30.75,52.5,0,5.15]]){
        const g=base+bend*k;
        line("M"+(g-w/2)+" "+y+" q2.05 1.05 "+w+" .16","#684b38",.81);
        line("M"+(g-w/2+.28)+" "+(y+.91)+" q1.9 .69 "+(w-.55)+" -.1","#ca9b60",.62);
      }
      at(neck,cy,f===2?-.13:f===3?.18:-.03,1,1,()=>{
        const frond=(a,len,width,front)=>{
          at(0,0,a,len/28,width/15,()=>{
            fill("M0 1.5 C6 -7 13 -10.5 20 -9 Q25 -8 28 -4.2 Q25 -5 23 -4.7 L26 -.25 L22 -1.65 L22 2.5 L18 -.1 L18 4.1 L14 1.5 L13.2 5.05 L10 2.9 L8.8 5.35 L6 3.4 L2 4.1Z",front?"#173e33":"#153330");
            fill("M.65 1.2 C8 -7.6 18 -11 26.2 -4.7 Q19.5 -7 14.2 -4.55 Q7.2 -1.8 .65 1.2Z",
              light(2,0,22,-8,front?"#45652c":"#273a20",front?"#d6b043":"#7a8633",front?"#e1bd4f":"#b2a24b"));
            fill("M5 1.55 Q12 -1.8 22 -4 L24.2 -1.05 L20.9 -1.9 L21.1 1.35 L17.3 -1 L17.05 3 L13.85 1 L12.6 4.25 L9.7 2.35 L8.5 4.55Z",front?"#4b622d":"#304e2b");
            brush("M4 -.6 Q12 -7.5 22 -6.3 L18 -5.35 Q13.5 -5.55 9 -2.8Z",front?"#f9d56c":"#cbab50",.49);
            line("M1.15 1.25 Q13.2 -6.1 24.4 -4.55",front?"#e9c55a":"#c0a146",.77);
            line("M9.4 -2.25 L11.25 2.15 M13.65 -3.68 L15.9 .55 M18 -4.5 L20.35 -1.2",front?"#81a664":"#4d835e",.55);
          });
        };
        const counter=f===2?-.17:f===3?.17:0;
        const fronds=[[-3.13,f===2?24:29,10,0],[-2.48,f===2?22:26,11,1],[-1.76,19,9,0],[-1.03,23,10,1],[-.51,26,11,1],[-.04,29,10,1],[.55,26,10,0],[2.44,18,10,0]];
        for(let i=0;i<fronds.length;i++){
          const [a,l,w,s]=fronds[i];
          const delta=(i%2?.42:-.30)*counter;
          frond(a+delta,l+((i===4&&f===3)?2:0),w,s);
        }
        function fruit(x,y,rx,ry,ripe,lean){
          oval(x,y,rx,ry,"#1d352b",lean);
          oval(x-.3,y-.35,rx-.65,ry-.65,ripe?
            light(x-3.8,y-5,x+4,y+5,"#e3a55e","#bc7440","#8d5938","#644030"):
            light(x-4.5,y-6,x+4.5,y+5,"#e0d87d","#bdad3b","#788a31","#42572a"),lean);
          brush("M"+(x-3.6)+" "+(y-2)+" q .7 -3.5 4.2 -3.1 q -1.4 1.3 -1.75 2.8 q -1.8 .1 -2.45 1.9Z",ripe?"#ffe2a4":"#f1dc81",.52);
          line("M"+(x-2.1)+" "+(y-3)+" q-1.3 1.55 -1.25 3.25",ripe?"#e5b273":"#dfdc88",.76);
        }
        // Little contrasting secondary nuts give the center kurumba the full face plane.
        if(f!==3)fruit(-7,7,4.45,5.7,false,-.42);
        fruit(8.1,8.1,4.85,5.75,true,.28);
        if(f===2)fruit(-11,1.9,4.25,4.9,false,-.2);
        if(f===3)fruit(13.4,2.5,3.4,3.95,false,.44);
        fruit(.3,7.8,8.75,8.3,false,-.15);
        fill("M-5.5 2.45 Q-.4 -.7 5.6 2.2 Q4.1 4.1 1.7 3.55 Q-1.5 3.02 -5.5 2.45Z","#588558");
        const x1=f===3?-1.3:-2, x2=x1+6.25, eyeY=f===2?7.25:6.65;
        inkEyes(x1,eyeY,x2-x1,1.24,"#20251c");
        if(f===2){
          line("M-3.8 4.45 L-.95 5.2 M2.9 5.15 L5.7 4.36","#3b542d",.91);
        } else {
          line("M2.75 4.2 Q4.45 3.4 5.95 4.15","#718944",.82);
        }
        if(f===3)oval(2.15,10.55,1.85,1.42,"#38523a",-.19);
        else line("M.05 10.75 Q2.85 11.8 5.5 9.75","#3a5235",.94);
      });
    });
  }

  function livelyKashikeyo(f) {
    return lacquerPlant(62,62,31,57,({fill,line,oval,light,at,c,inkEyes,brush})=>{
      const braced=f===3, battered=f===2;
      // Planted heels don't follow the shoulder's shove.
      const roots=[
        ["M23 40 Q22 49 13 55 L7 58 Q14 60 22 55 Q29 50 29 43Z","M11 57 Q23 52 26 45"],
        ["M29 44 Q27 54 21 58 L26 59 Q34 55 35 46Z","M25 58 Q32 52 32 46"],
        ["M34 43 Q36 53 37 59 L43 59 Q44 54 40 44Z","M39 57 L37 47"],
        ["M41 41 Q44 49 52 55 L58 58 Q51 59 46 55 Q38 50 37 45Z","M54 57 Q46 51 42 45"]
      ];
      for(const [d,r] of roots){
        fill(d,light(18,45,49,58,"#715445","#9b7441","#3c3029"));
        line(r,"#d0aa67",.95);
      }
      at(braced?33.5:battered?31:32,braced?37:battered?37.5:35,braced?.115:battered?-.085:0,braced?1.085:1.05,braced?.83:.95,()=>{
        // Spines curve out from under the fruit, rather than decorating its rim.
        const sword=(x,y,a,len,w,lit)=>{
          at(x,y,a,len/24,w/8,()=>{
            fill("M-2 3 C3 -4 11 -6 24 -3 L20 -1 L21 0 L17 .35 L18 1.4 L14 1.7 L15 2.8 L10 3 Q4 6 -2 3Z","#20342a");
            fill("M1 2 C6 -4 15 -5 23 -3 Q15 -2 10 1 L5 3Z",light(2,3,22,-4,"#314e36",lit?"#b5b963":"#819452"));
            fill("M4 2 Q14 -1 22 -3 L16 1 L16 1.8 L12 2.5 L12 3 Q7 4 4 2Z","#46724a");
            line("M2 2 Q12 -1.2 21 -3","#c8bf79",.52);
          });
        };
        for(const [x,y,a,l,w,lit] of [[-9,-7,-2.99,17,10,0],[-7,-9,-2.52,19,10,1],[-5,-12,-2.12,22,9,1],[-2,-12,-1.62,24,9,1],[2,-11,-1.23,21,8,1],[6,-10,-.84,23,10,0],[10,-7,-.46,19,9,1],[11,1,-.12,17,9,0]]) {
          sword(x,y,a+(braced && x>3?.27:0)+(battered && x<-3?-.2:0),l,w,lit);
        }
        const outside="M-22 -2 L-20 -9 Q-16 -13 -11 -14 L-8 -17 L-2 -16 L3 -17 L8 -14 L12 -15 L19 -11 L20 -7 L23 -2 L22 6 L20 10 L14 13 L12 16 L4 17 L0 18 L-7 17 L-14 14 L-18 13 L-21 7Z";
        fill(outside,"#432823");
        const shell="M-20 -2 L-18 -9 Q-15 -12 -11 -12.5 L-7 -15 L-1 -14 L3 -15 L8 -12.5 L12 -13 L17 -10 L19 -6 L21 -1 L20 6 L18 9 L13 11.5 L11 14 L4 15 L0 16 L-6 15 L-13 12.5 L-17 11 L-19 6Z";
        fill(shell,light(-13,-14,13,15,"#ffcb65","#d87d31","#a8473c","#602c3b"));

        // Wrap the ember-orange keys over crown and perimeter; bare front plate keeps the look legible.
        const keys=[[-15,-7,4.5,3.6,-.28],[-9,-11,5.2,3.3,-.15],[-2,-12.5,5.3,3.0,.05],[5.5,-11.5,5.7,3.35,.12],[12.5,-9,5.5,3.6,.32],[17,-4,4.1,4.15,.52],[18.2,3.6,3.9,4.1,.33],[14.8,9.4,4.7,3.8,.28],[7.5,13.1,5.15,3.65,.2],[.6,13.7,5.5,3.5,.12],[-7,12.2,5,3.8,-.2],[-13.6,9.2,4.4,3.75,-.37],[-17.7,3.7,4.05,4.1,-.47],[-17.8,-1.8,3.75,3.7,-.29]];
        c.save();c.clip(new Path2D(shell));
        for(let i=0;i<keys.length;i++){
          const [x,y,w,h,a]=keys[i];
          at(x,y,a,w/4.8,h/4,()=>{
            fill("M-4.5 -1 L-2.1 -3.65 L1.8 -4 L4.7 -1.1 L4.1 1.8 L.6 3.65 L-3 2.75Z",battered&&i%5===1?"#75492f":"#945028");
            fill("M-3.8 -1.1 L-2 -3.05 L1.5 -3.4 L4 -1.25 L1.7 .55 L-1.85 .5Z",
              light(-1.5,-3,2,1,i<6?"#ffde8b":"#eeb561",i<6?"#ffc061":"#dc7e36","#bc5e2d"));
            fill("M1.6 .5 L4.05 -1.2 L3.45 1.6 L.55 3 L-.4 1Z","#bb6330");
            brush("M-3.6 -1.35 L-2.1 -2.98 L1.4 -3.3 L2.8 -2.58 L.8 -1.73 L-1.85 -1.8Z",i<6?"#fff0ac":"#fac375",.48);
            line("M-2.9 -1.45 L-1.8 -2.5 L.25 -2.55","#ffe0a0",.48);
          });
        }
        c.restore();
        fill("M-10.8 -7.2 L-3.5 -8.6 Q3 -9.2 10.9 -6.3 L13.7 -2.3 L11.8 5.7 L6.2 9.5 L-4.8 10 L-11.9 6.8 L-13 1.4Z","#a75b2e");
        fill("M-10.4 -6 Q-4.5 -8 1.6 -7.7 L10.2 -5.7 L12.15 -2.05 L10.8 4.9 L5.85 8.25 L-4.4 8.5 L-10.7 5.8 L-11.8 1.25Z",light(-9,-7,9,9,"#ffce77","#dea05b","#b26443"));
        line("M-9.8 -4.2 Q-6.7 -6 -2.3 -5.9","#ffdf8c",.67);
        line("M-9.65 4.9 L-4.4 7.45 L2 7.25 M5.85 7 L9.9 4.4","#a9552b",.64);
        if(f===1||battered){
          line("M-18 -2.3 L-14.5 -.2 L-15.2 3.5 L-11.6 4.6","#64372c",1.13);
          line("M-18.3 -1.48 L-15.43 .21 L-16.1 2.8","#f4ae65",.62);
        }
        if(battered){
          line("M16 -8 L10.2 -4.7 L11.8 -.9 L8.2 2.7 L9.1 5.7","#704029",1.23);
          fill("M-20 4 L-15.9 7.1 L-17.9 8.4Z","#503529");
        }
        brush("M-10 -.4 Q-8.05 -3.3 -6.3 -4.2 L-8.2 -1.2 L-8.7 1.5 L-7.4 4.4 Q-10.7 2.9 -10 -.4Z","#ffda88",.46);
        brush("M-6.8 6.2 Q.2 8.1 7.8 5.4 L5.2 7.7 L-4.5 8.25Z","#ad4928",.34);
        const eyeY=braced?.65:.35;
        inkEyes(-4.3,eyeY,8.9,braced?1.6:1.45,"#352221");
        line(braced?"M-7.55 -3.8 L-3.25 -2 M3.15 -2.25 L7.5 -4.3":"M-8 -4.95 L-2.85 -2.55 M3.05 -2.65 L7.45 -4.25","#613928",1.05);
        line(braced?"M-1.85 5.2 Q.15 3.75 2.4 4.7":"M-2.3 4.9 Q-.7 4.2 1.9 4.6","#7e432a",.83);
      });
    });
  }

  function livelyBilamagu(f) {
    return lacquerPlant(54,63,27,58,({fill,line,oval,light,at,leaf,inkEyes,brush})=>{
      const throwing=f===2, sway=f===1?-1.55:throwing?4.1:0;
      // Foot and trunk remain one low sweep; the canopy and the facing nose cant forward together.
      fill("M22 58 L24 54 Q30 50 28 44 L25 35 Q22 30 24 24 L22 20 L24 15 L28 16 L28 21 Q35 21 39 16 L42 17 Q39 24 34 27 Q33 32 36 39 Q38 48 36 53 L43 56 L46 58 L39 60 L35 57 L32 59 L29 57 L25 59Z","#562b26");
      fill("M25 57 Q32 51 29.5 43 L26.5 34 Q24 30 26 24 L25 20 L26 18 L27 22 Q33 24 39 18 Q36 24 32 27 Q31 33 34 39 Q37 50 34 54 Q37 57 41 57 L39 58 L34 55 L31 57 Z",light(25,21,38,56,"#ebac60","#ba763a","#71402f"));
      line("M29 49 Q33 44 29.7 37 M26 34 Q25 29 28 27 M26 56 L29 54 M35 55 L36 54","#84442e",.92);
      brush("M28 29 Q26.5 32 29.1 36.7 L31.2 44.3 L30 45.8 L27.6 36.6 Q25.3 32.5 28 29Z","#e7b473",.43);
      line("M32 50 Q34 46 32 42 M28.5 32 Q27.5 29 30 28","#f1b76f",.74);
      at(31+sway,throwing?21.5:20,throwing?.19:-.04*Math.abs(sway),throwing?.92:1,1,()=>{
        line("M-4 8 Q-11 -1 -21 -3 M1 2 Q-3 -6 -7 -11 M0 6 Q11 -3 23 -5 M2 3 Q8 -5 12 -10","#445938",1.76);
        const leaves=[[-10,-2,-2.86,18,8,1],[-12,-1,2.92,16,8,0],[-10,-4,-2.0,13,7,2],[-4,-7,-2.05,11,6,0],[-1,-7,-1.48,15,8,1],[7,-5,-.95,15,9,0],[10,-2,-.38,17,8,1],[11,-1,.64,14,6,1],[-7,1,2.4,11,6,2],[4,-1,-.16,10,7,1]];
        for(const [x,y,a,l,w,tone] of leaves)leaf(x,y,a+(throwing?(x>0?.33:-.23):0),l,w,tone);
      });
      // Five lengthwise ribs separate bilimbi pods from round limes.
      function fruit(x,y,a,s,bright){
        at(x,y,a,s,s,()=>{
          line("M0 -5.3 Q-.7 -7.7 1.6 -8.85","#6b6942",.9);
          fill("M-.2 -6.1 Q4.3 -6 4.65 -1.7 L4.05 6.3 Q3.3 10.3 .05 10.5 Q-3.85 10 -4.6 6.1 L-4.6 -2 Q-4.2 -5.5 -.2 -6.1Z","#444626");
          fill("M-.4 -5.25 Q3.44 -5.28 3.8 -1.35 L3.34 6.1 Q2.7 9.7 0 9.45 Q-3.35 9.35 -3.74 5.85 L-3.74 -1.8 Q-3.38 -5 -.4 -5.25Z",
            light(-3,-2,3,4,bright?"#ffee73":"#d8d85e",bright?"#bab947":"#9ea93c","#4b6530"));
          fill("M.6 -4 L2.6 -4.05 Q3.25 -1.5 2.7 7.1 L1.42 8.6 Q2 3.2 .6 -4Z","#72882b");
          brush("M-3.1 -1.8 Q-2.3 -5 -.4 -4.8 L.2 -3.6 Q-1.6 -3 -1.7 .3 L-2.68 4.7 Q-3 2.1 -3.1 -1.8Z",bright?"#fff6b8":"#e6e692",.62);
          brush("M1.15 -3 Q2.8 -1.15 2.45 5.75 L1.34 8.1 L1.65 3Z","#47552a",.5);
          line("M-1.6 -3.3 Q-2.65 2.65 -1.8 6.6","#e5d965",.69);
          oval(-1.35,-2,.45,.9,bright?"#ffebac":"#d1d875",.04);
        });
      }
      // Fruit and burgundy blossom clusters are attached to bare wood, not shuffled into the crown.
      const pods=[[25.1,33,-.7,.79,0],[23.9,41.5,-.51,1.02,1],[27.6,49.1,-.26,.74,0],[36.1,42.5,.14,.97,0],[41,46.7,.29,.85,1],[36.2,37.7,.51,.68,0]];
      for(let i=0;i<pods.length;i++){
        const [x,y,a,s,bright]=pods[i];
        fruit(x+(throwing&&i===5?6.2:i>2?sway*.4:0),y-(throwing&&i===5?7.3:0),a+(throwing&&i===5?.66:0),s,bright);
      }
      for(const [x,y] of [[27.2,26.3],[24.5,29.5],[35.65,50.8]]){
        for(let j=0;j<5;j++){const a=j*Math.PI*2/5;oval(x+Math.cos(a)*1.29,y+Math.sin(a)*1.29,1.26,.55,j<3?"#df6551":"#703741",a);}
        oval(x,y,.61,.62,"#ebba70");
      }
      // A crooked knot supplies an actual cheek plane for the sour squint.
      at(31.55+sway*.55,32.4,throwing?.12:-.1,1,1,()=>{
        fill("M-5.1 -3.2 Q-2.9 -6.1 1.9 -5.7 Q5.8 -5.1 6.7 -1.45 L4.8 2.2 Q1.85 4.8 -2.8 4.2 L-5.8 1.8Z","#9a673e");
        fill("M-4.6 -3.05 Q-1.4 -5.4 2.65 -4.8 Q5.25 -3.9 5.5 -1.5 Q3.6 2.5 .5 2.78 Q-2.5 3.5 -4.85 .96Z",light(-4,-4,5,4,"#ffc378","#d89050","#bc6d40"));
        inkEyes(-2.55,-.7,5.8,throwing?.99:1.18,"#402c24");
        line(f===1?"M-4.35 -3.1 Q-3.6 -4.05 -2.25 -3.85 M2 -3.35 L4.75 -3.85":throwing?"M-4.1 -3.65 L-2.35 -2.9 M2.25 -2.7 L4.85 -3.6":"M-4.75 -4.25 L-2.05 -3.05 M2 -3.25 Q3.2 -5 5 -4.1","#754b31",.81);
        line(throwing?"M.58 1.69 L1.65 1.57 M1.4 1.23 L1.67 1.56 L1.43 1.94":"M.05 1.6 Q1.03 2.55 2.48 1.7","#875033",.71);
      });
    });
  }

  function livelyBanbukeyo(f) {
    return lacquerPlant(69,77,33,71,({fill,line,oval,light,at,inkEyes,brush})=>{
      const toss=f===2, lean=toss?-.17:f===1?.052:0;
      // Stout Addu tree, loose skirt of roots, and a softly lit bark knot.
      fill("M15 58 Q23 54 24 48 Q24 39 22 32 L16 25 L22 21 L29 29 Q34 25 40 21 L47 23 Q40 28 38 33 Q41 41 36 49 Q34 55 47 58 L42 60 L34 58 L29 61 L25 58 L19 60Z","#30261e");
      fill("M18 58 Q26 52 26 44 Q27 35 24 31 L21 27 L30 31 Q34 30 42 25 Q36 31 36 36 Q38 44 33 50 Q31 55 42 58 L35 58 L30 59 L26 57 L21 59Z",
        light(20,35,38,54,"#feb975","#be7445","#854a37","#49342c"));
      brush("M27.5 42 Q30 43 28.6 49.5 L24.4 56 Q27.6 48.7 27.5 42Z","#e6ac6a",.56);
      brush("M34.2 41 Q34.3 48 32.8 51.6 Q33.8 55 38.3 57.6 L35 57.8 Q30.5 54.5 31.2 51.2Z","#704036",.48);
      line("M26 51 Q31 47 29 40 M32 54 Q34 56 37 57 M23 56 L26 53","#674631",1.25);

      function broadLeaf(x,y,a,len,w,near){
        at(x,y,a,len/24,w/14,()=>{
          fill("M0 1 Q6 -1 5 -5 Q4 -9 8 -9 Q11 -9 11 -5 Q13 -10 16 -11 Q19 -11 18 -7 Q22 -10 24 -7 Q26 -5 23 -3 Q27 -3 27 -1 Q25 2 21 2 Q25 5 22 7 Q18 8 15 4 Q17 9 13 10 Q9 10 8 6 Q8 9 5 7 Q2 4 0 2Z","#162f29");
          fill("M1 1 Q6 -2 6 -5 Q5 -8 8 -8 Q10 -8 11 -4 Q13 -10 16 -10 Q18 -10 17 -6 Q22 -9 23 -7 Q25 -5 22 -3 Q26 -3 26 -1 Q15 2 1 1Z",
            near?light(0,4,24,-6,"#526b33","#b2a339","#d9bb52"):light(0,3,23,-5,"#304b2a","#607b37","#a2a346"));
          fill("M1 2 Q15 2 25 -.6 Q24 1 20 1.3 Q23 5 21 6 Q18 7 15 3 Q16 9 13 9 Q10 9 8 5 Q8 8 5 6 Q2 4 1 2Z",near?"#4e692c":"#344e28");
          brush("M7 -4 Q8 -7 9 -6 L10 -2 L13 -4 L16 -8 L16 -5 L14 -1 L11 .15 L10 -2Z",near?"#d5ca73":"#83a970",.48);
          line("M2 1 Q14 1 24 -1 M7 1 L8 -5 M11 .5 L13 6 M15 .4 L17 -5 M19 .2 L21 4",near?"#d9ba56":"#a8ad6c",.58);
          if(near)line("M14 -8 Q17 -11 17 -7 M21 -8 Q23 -8 24 -6","#e8c66d",.54);
        });
      }
      // A continuous dark cedar-green canopy closes the distracting sky/soil hole.
      fill("M11 29 Q9 25 14 20 L20 15 Q24 10 31 13 Q37 9 43 13 Q47 14 49 19 L56 24 Q57 30 51 33 Q44 33 42 38 L31 35 L24 38 Q18 34 11 29Z","#2b4928");
      fill("M14 27 Q15 21 24 18 Q29 15 35 17 Q42 15 49 21 L54 26 Q48 31 42 31 L33 34 Q27 30 20 33Z",light(17,18,48,31,"#69853a","#486329","#2a432a"));
      brush("M16 28 Q23 26 26 21 Q29 24 26 29 Q23 31 20 32Z","#9db46c",.46);
      // Unequally sized, genuinely lobed leaves preserve the recognisable breadfruit crown.
      for(const [x,y,a,l,w,n] of [[22,25,2.65,16,9,0],[24,23,3.02,20,12,0],[22,20,-2.72,18,9,1],
        [27,18,-2.20,23,12,1],[29,18,-1.62,21.8,13,1],[33,18,-.91,19,11,1],
        [36,20,toss?-.69:-.36,23,13,1],[39,22,.20,19,12,0],[32,22,.60,17,10,0],
        [29,22,2.36,15,10,1]])broadLeaf(x,y+2.8,a+lean,l,w,n);

      function fruit(x,y,s,a,raised){
        at(x,y,a,s,s,()=>{
          line("M.9 -7 Q-2 -10 1 -12","#677e42",1.55);
          fill("M-1 -9 C5 -10 8 -5 8 0 C9 6 5 10 0 10 C-5 11 -9 7 -9 1 C-9 -4 -6 -9 -1 -9Z","#24402e");
          fill("M-1 -8 C4 -9 7 -5 7 0 C8 5 5 8 0 9 C-5 10 -8 6 -8 1 C-8 -4 -5 -8 -1 -8Z",
            light(-6,-7,6,6,raised?"#f7d878":"#f1ce57","#b4aa39","#718337","#385a2e"));
          brush("M-6 -2 Q-5 -7 -1.6 -7.2 L1.9 -6 Q-.6 -6.2 -2.9 -3.9 L-4.7 .2Z","#f2d982",.52);
          for(const [xx,yy] of [[-3.5,-5],[-.2,-5.4],[3,-4.5],[-5.2,-2],[-2,-2.1],[1.3,-2],[4.5,-1.6],[-5.4,1],[-2.2,1],[1,1],[4.2,1.5],[-4,4.2],[-.9,4.3],[2.3,4.7],[-1,7]]){
            oval(xx,yy,1.02,.82,"#8f8836",-.15);
            line("M"+(xx-.7)+" "+(yy-.2)+" q.25-.7 .91-.7","#ead17a",.52);
          }
        });
      }
      fruit(19.8,35.4,.76,.18,false);
      if(toss) fruit(47,9.5,.92,-.21,true);
      else fruit(f===1?45:46,f===1?34.8:35.6,1,.15,true);

      // No separate cartoon mask: the gold face follows the grain of the timber.
      fill("M26 34 C27 31 33 31 36 34 Q39 38 36 44 Q33 47 29 45 Q25 43 25 38Z",
        light(26,34,37,45,"#efad61","#c98a4e","#9c603d"));
      line("M26.7 35.2 Q30 32.6 34.4 33.8","#f6cc85",.64);
      inkEyes(29.2,f===1?38.8:38.45,6.4,1.19,"#34251c");
      line(toss?"M26.5 35.8 Q28 34.8 30 35.2 M33 35.4 Q35 34.3 36.6 35.5":
        "M27 36.3 Q28.55 34.3 30.9 35.3 M33.4 36.6 Q35 35.6 37.05 36.1","#67412f",1.02);
      oval(27,40.5,1.3,.54,"#c56e49");oval(36.2,40.3,1.2,.54,"#c56e49");
      if(toss)fill("M29.5 41.1 Q32 40 34.4 41.2 Q33.2 44.5 30.8 43.3Z","#583424");
      else line("M30.3 41.15 Q32.7 43.8 35.85 40.4","#68422b",.86);

      // The pale tern is a clean side profile; when fruit flies its wing opens upward.
      line("M37 30 Q45 23 52 24","#66452d",1.5);
      at(toss?53:52,toss?20.7:23.1,toss?-.16:0,1,1,()=>{
        if(toss){
          fill("M-3 -2 Q-9 -8 -8 -13 Q-3 -10 1 -6 L4 -3Z","#465952");
          fill("M-4 -3 Q-8 -8 -7.4 -11.5 Q-3 -9 1 -6 L3 -3Z","#ecebd5");
        }
        fill("M-8 0 L-4 -1 Q-2 -5 3 -6 Q4 -9 7 -8 Q9 -7 9 -5 L13 -4 L8 -3 Q6 1 2 1 L-1 4 L-2 1 L-8 2Z","#3d514d");
        fill("M-7 .7 L-2 -1 Q2 -5 5 -5 Q4 -8 7 -7 Q9 -6 8 -4 Q5 -.2 2 0 L-.8 2.3 L-1 .4Z","#fff2d6");
        fill("M-2 -.4 Q1 -4 5 -4 Q4 -.9 1 .2Z","#b1c5b4");
        oval(7,-5.9,.61,.61,"#282c26");
      });
    });
  }

  function livelyDhunburi(f) {
    return lacquerPlant(55,54,27,49,({fill,line,oval,light,at,inkEyes,brush})=>{
      const hot=["#f9af3c","#ffc45c","#ffe597"][f], hotter=["#bb6235","#f58328","#ffac32"][f];
      // A folded ember bundle, dark teal outside and toasted gold inside. No floating VFX.
      fill("M11 54 Q15 48 21 46 L25 37 L36 37 L45 46 Q52 48 54 53 Q47 59 31 58 Q17 60 11 54Z","#32271e");
      fill("M8 52 Q13 46 26 46 Q28 49 30 54 Q17 57 8 52Z",light(8,49,29,54,"#d7ad63","#8d753f","#4e4632"));
      fill("M35 54 Q44 47 56 50 Q51 57 35 56Z",light(44,47,54,55,"#d5ad67","#856d41","#58472e"));
      line("M12 52 Q19 51 25 52 M42 53 Q47 52 53 51","#e5bc6d",.77);
      function folded(x,y,a,sx,sy,kind){
        at(x,y,a,sx,sy,()=>{
          fill("M-1 2 Q-9 -3 -10 -12 Q-12 -22 -7 -33 Q-6 -28 0 -25 Q9 -20 10 -10 Q9 -1 4 3Z","#203b30");
          fill("M0 1 Q-8 -3 -9 -12 Q-10 -21 -7 -30 Q-5 -26 0 -24 Q7 -20 9 -11 Q8 -2 4 2Z",
            kind===0?light(-9,-24,9,-2,"#cbc356","#9d9a42","#597140","#2e4f35"):
              kind===1?light(-7,-28,9,0,"#fac857","#b1a246","#7e8135","#424b2b"):
               light(-7,-27,8,1,"#efad50","#b5783e","#905932","#60402b"));
          fill("M-7 -29 Q-6 -22 -2 -18 Q3 -13 4 1 Q8 -2 9 -11 Q7 -20 0 -24 Q-5 -26 -7 -29Z",
            kind===0?"#377f64":kind===1?"#6d8e4c":"#936539");
          brush("M-7.5 -24 Q-7.3 -20 -4.7 -18 L-2.15 -13.4 L-4.65 -14.5 Q-7.65 -18.6 -7.5 -24Z",kind===0?"#ead474":"#ffde83",.52);
          brush("M1.4 -14.3 L6.7 -12.4 Q6.9 -8 5 -3 L4.55 -7.95Z","#263f40",.24);
          line("M-6 -27 Q-5 -21 -1 -17 Q3 -11 3 0",kind===0?"#d2bc75":"#edcf84",.83);
          line("M-6 -13 L-2 -16 L3 -14 M-3 -6 L2 -10 L7 -9",kind===0?"#549477":"#b9ac60",.56);
        });
      }
      folded(28.4,46,-.82-f*.04,.94,.86,0);
      folded(31,45,-.13+f*.26,.89,1.20,1);
      folded(41,46,.76+f*.10,1.05,.82,2);
      // Broad warm ember seam opens under pressure. The little face stays on the same plane.
      at(31.6,47,f===0?-.08:f===2?.075:0,1+.072*f,1+.085*f,()=>{
        fill("M-13 4 Q-16 0 -12 -5 L-8 -9 L-7 -15 L-3 -12 L1 -15 L4 -10 L9 -12 L10 -7 L14 -5 Q18 0 13 5 Q10 10 1 10 Q-8 10 -13 4Z","#4b2c23");
        fill("M-12 2 Q-14 0 -11 -4 L-7 -7 L-6 -12 L-2 -9 L1 -12 L4 -8 L8 -10 L9 -5 L12 -4 Q15 0 12 4 Q9 9 1 9 Q-7 9 -12 2Z",
          light(-8,-12,10,8,hot,hotter,"#944336","#6e282b"));
        fill("M-11 -4 L-7 -7 L-6 -12 L-2 -9 L1 -12 L3 -9 L1 -7 L-2 -7 L-5 -5Z",hot);
        brush("M-10.6 -3.5 L-7.3 -6.2 L-8.1 -.95 L-9.9 1.8 L-11.4 .1Z","#ffc170",.52);
        brush("M-8.4 4.1 Q.2 7.95 10.6 3.1 L8 6.75 Q1.2 9.65 -5.35 6.2Z","#7e352e",.41);
        inkEyes(-4.3,-2.8,8.2,f===2?1.27:1.13,"#3c241c");
        if(f===2){
          line("M-7.2 -6.1 L-3.8 -4.7 M3.7 -4.7 L7.2 -6.4","#723d27",1.05);
          fill("M-2 .1 Q.3 -.8 2.6 .6 L1.7 2.5 L-1 2.5Z","#512d21");
        }else{
          line(f===0?"M-7.4 -4.7 Q-5.6 -5.95 -3.6 -6.9 M3.1 -7.1 Q5.45 -6.75 7.6 -4.8":
            "M-7 -5.8 L-3.8 -5 M3.7 -5.1 L7.2 -5.9","#7c4631",.9);
          line(f===0?"M-1.9 .65 Q.2 -1 2 .7":"M-1.7 .85 L2 .2","#633d29",.76);
        }
      });
      // Twine and a knot sell the ward even on the small seed card.
      line("M17 51 Q30 55 46 50 M18 52 Q31 56 46 51","#563e28",2.15);
      line("M17 50.8 Q31 54.7 46 49.8 M18.5 52.4 Q31 55.5 45.5 51.4","#e1ba78",.82);
      line("M38 52 Q37 48 34 49 Q32 51 38 52 Q42 46 44 48 Q45 51 38 52 L41 55 M38 52 L36 55","#e8c382",1.06);
      if(f>0){
        fill("M31 35 Q28 30 33 26 Q36 23 36 17 Q40 24 39 28 Q43 28 44 31 Q44 35 40 37Z",hotter);
        fill(f===2?"M33 35 Q32 30 36 27 Q38 25 37 21 Q41 28 39 31 Q43 32 40 36Z":
           "M33 35 Q32 32 35 30 Q36 29 37 26 Q40 31 39 35Z",hot);
      }
    });
  }


  function buildBonnetMirus(frame) {
    // Low flared skirt and uneven spurs, not a tomato sphere or upright bell pepper.
    // Based on Scotch bonnet shape references; every contour is independently drawn.
    const w = 64, h = 57, ax = 31, ay = 53;
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const c = canvas.getContext("2d");
    const fill = (d, color) => { c.fillStyle = color; c.fill(new Path2D(d)); };
    const stroke = (d, color, width) => {
      c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round";
      c.lineJoin = "round"; c.stroke(new Path2D(d));
    };
    const ramp = (x0,y0,x1,y1,stops) => {
      const ramp = c.createLinearGradient(x0,y0,x1,y1);
      for (const [offset,color] of stops) ramp.addColorStop(offset,color);
      return ramp;
    };
    const fire = frame === 2;

    // Two small rooted bracts give the pod a foot without making it a bush.
    fill("M31 50 Q23 45 15 51 Q20 55 29 53 L32 54 Q37 54 44 52 Q40 47 35 49Z","#222a20");
    fill("M28 52 Q21 48 16 51 Q22 53 28 52Z","#53603b");
    fill("M34 52 Q37 50 42 51 L36 53Z","#54623a");

    c.save();
    c.translate(ax, ay);
    if (fire) c.transform(1.045, 0, -.078, .91, 0, 0);
    else if (frame === 1) c.transform(.99, 0, .025, 1.016, 0, 0);
    c.translate(-ax, -ay);

    const outer = "M31 20 C25 18 20 15 15 19 C10 21 10 25 7 27 C3 31 3 39 9 41 C12 42 17 39 19 42 C21 47 23 51 28 50 C32 50 34 47 37 47 C43 49 46 46 48 43 C51 41 57 43 59 38 C62 32 55 28 52 26 C47 24 52 21 45 19 C41 17 36 20 31 20Z";
    fill(outer,"#351915");
    const body = "M30 21 C24 19 20 17 16 20 C12 21 12 26 8 28 C5 32 5 38 10 39 C14 41 17 37 21 41 C23 45 24 49 28 48 C32 49 34 44 38 45 C43 48 45 44 47 41 C51 39 56 42 58 37 C60 33 54 30 51 28 C47 26 49 22 45 21 C41 19 35 21 30 21Z";
    fill(body,ramp(16,19,42,50,fire ?
      [[0,"#ffb54d"],[.36,"#f56a2e"],[.70,"#c33928"],[1,"#722329"]] :
      [[0,"#ffaf54"],[.36,"#ee6239"],[.72,"#a93438"],[1,"#772642"]]));

    // Broad bonnet lip and a high, crumpled shoulder, lit from the veranda side.
    fill("M7 33 C10 30 13 30 17 28 C21 26 23 27 26 27 C20 25 18 25 17 22 C20 18 25 20 29 22 C30 24 29 27 34 28 C42 30 46 28 51 29 L56 33 C53 33 48 33 43 34 C38 35 35 34 31 33 C27 31 25 30 22 31 C16 34 11 35 7 33Z",
      ramp(12,20,51,35,[[0,fire?"#ffb955":"#ffb057"],[.45,fire?"#f7832e":"#e86934"],[1,"#bc3d2a"]]));
    fill("M35 22 Q40 19 45 22 Q47 23 47 25 Q42 27 39 26 Q36 26 35 22Z","#aa462c");
    fill("M39 22 Q43 20.5 46 23 L42 23.4 Q39 24 39 22Z",fire?"#f6ad4d":"#d17b44");

    // The low flared hem tucks under into three distinct, deliberately unequal lobes.
    fill("M7 35 C13 37 17 32 22 32 C25 31 28 33 31 35 C35 39 39 36 43 36 C49 34 55 34 57 36 C57 39 51 38 48 40 C44 41 46 45 41 45 C38 45 37 43 34 45 C31 44 31 42 30 40 C26 36 26 36 22 37 C21 39 22 42 24 45 C21 44 20 39 17 39 C13 38 10 41 7 35Z","#632333");
    fill("M20 35 C23 33 26 34 28 36 Q30 38 31 43 Q30 47 27 47 Q24 47 23 43 Q21 39 20 35Z",
      ramp(24,33,29,49,[[0,fire?"#ff9a38":"#dc6935"],[.55,fire?"#eb5c24":"#b63d28"],[1,"#762522"]]));
    fill("M34 37 Q38 40 44 36 Q49 34 52 36 Q48 38 45 40 Q43 44 40 44 Q37 42 34 37Z",fire?"#cc4929":"#a93239");
    fill("M8 34 Q15 34 18 31 Q17 35 12 37 Q9 38 8 34Z",fire?"#eb782b":"#bc5431");

    // Broken opaque brush strokes follow the ribs, not the face.
    c.save(); c.clip(new Path2D(body));
    c.globalAlpha=.62;
    fill("M9 32 Q14 27 21 26 L24 25 Q21 29 17 29.5 L11 33.6Z",fire?"#ffe292":"#ffc979");
    fill("M12.5 34.4 L19.2 30.8 L22.8 30.45 Q18.7 33.3 15.8 34.3Z","#f7a355");
    fill("M22 36.4 Q25.3 35.25 27.2 39.9 L27.9 44.75 Q26.1 44.7 25.5 42.1Z",fire?"#ffd072":"#f29855");
    fill("M32.4 38.5 L36.7 42 L40.1 43.9 L41.2 45.25 Q35.4 46.1 32.4 38.5Z","#5e2230");
    c.restore();
    // Sparse pin highlights on the folds, not glossy blobs or a cartoon face.
    stroke("M13 27 Q15 25 18 25 M11 31 Q14 30 16 29",fire?"#ffe0a1":"#ffd291",.85);
    stroke("M20 21 Q22 20 25 21 M39 30 Q42 30 44 29",fire?"#ffd67e":"#ef9e57",.62);
    stroke("M24 37 Q26 39 26 42",fire?"#ffc66e":"#e58b4b",.65);
    stroke("M16 38 Q19 37 20 39 M38 44 Q41 46 43 43", "#4c201c",.76);
    for (const [x,y,r] of [[18,23,.42],[22,24,.34],[19,29,.32],[27,29,.38],[31,32,.36],[43,27,.37],[47,32,.40],[26,40,.37],[12,33,.27]]) {
      c.fillStyle="#f7b574";c.globalAlpha=.54;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    }
    c.globalAlpha=1;

    // A small inward tilt gives attitude without enlarging the face.
    stroke(fire ? "M31.7 24.5 L35.9 26.8 M40.5 26.8 L44.2 24.3" : "M31.5 24.5 L35.9 26.45 M40.6 26.05 L44.3 23.95", "#49231d", 1.1);
    // Keep the eyes as flat ink dots. They move with the pod.
    c.fillStyle = "#341a19";
    for (const x of [34.4, 42.1]) {
      c.beginPath();
      c.arc(x, 28.9, 1.23, 0, Math.PI * 2);
      c.fill();
    }

    c.fillStyle = "rgba(255,246,224,.94)";
    for (const x of [34.4, 42.1]) {
      c.beginPath();
      c.ellipse(x-.34, 28.5, .48, .46, 0, 0, Math.PI*2);
      c.fill();
    }

    // Bent stem sunk into a small dark calyx; no generic green tomato star.
    fill("M25 22 C25 20 27 18 30 18 Q32 17 34 18 Q37 18 40 21 L35 21 Q33 24 29 22 L26 24Z","#263a29");
    fill("M28 20 Q31 18 34 19 Q33 20 30 21 L27 22Z","#657044");
    fill("M30 20 C29 16 31 12 30 9 Q29 6 23 6 Q20 5 22 3 C28 2 34 4 35 9 C36 13 32 17 33 20Z","#253b29");
    fill("M30 17 C31 13 33 10 31 7 Q29 5 23 5 L23 3.8 Q29 3 32 6 Q35 9 32 14 L32 18Z","#879052");
    stroke("M25 4.1 Q29 4 31 6.4","#b3a963",.62);
    c.restore();

    const surface = {
      makeTintedCanvas(r,g,b,alpha) {
        const tinted = document.createElement("canvas");
        tinted.width = w; tinted.height = h;
        const x = tinted.getContext("2d");
        x.drawImage(canvas,0,0);
        x.globalCompositeOperation = "source-atop";
        x.fillStyle = "rgba(" + [r,g,b,alpha].join(",") + ")";
        x.fillRect(0,0,w,h);
        return tinted;
      }
    };
    return { canvas, surface, w, h, ax, ay };
  }


  function buildBanbukeyo(frame) {
    /* Addu Breadfruit Matriarch + perched white Dhon Dheeni tern! 62x70, anchor (30, 64)
       frame: 0 idleA, 1 idleB, 2 mortar lob! */
    return makeSprite(62, 70, 30, 64, "#152617", function (s) {
      const lift = frame === 2 ? -4 : frame === 1 ? -1 : 0;

      /* Stout trunk & root flare */
      s.shadedEllipse(30, 63, 10, 4.0, PAL.trunkPalm);
      s.capsule(30, 63, 30, 34, 6.0, 4.8, PAL.trunkPalm);

      /* Massive deeply-lobed Addu breadfruit canopy leaves */
      const cy = 27 + lift * 0.4;
      const lobes = [
        [11, cy + 4, 9, 6], [49, cy + 4, 9, 6],
        [14, cy - 8, 9, 7], [46, cy - 8, 9, 7],
        [24, cy - 13, 10, 7], [37, cy - 13, 10, 7],
        [30, cy - 3, 15, 11]
      ];
      for (let i = 0; i < lobes.length; i++) {
        s.shadedEllipse(lobes[i][0], lobes[i][1], lobes[i][2], lobes[i][3], i < 4 ? PAL.leafDark : PAL.leafLush);
      }
      /* Bright chartreuse central leaf veins */
      s.line(30, cy + 2, 12, cy - 6, "#b6e66c", 0);
      s.line(30, cy + 2, 48, cy - 6, "#b6e66c", 0);
      s.line(30, cy - 2, 24, cy - 16, "#b6e66c", 0);
      s.line(30, cy - 2, 37, cy - 16, "#b6e66c", 0);

      /* Hefty pebbled chartreuse breadfruit cannonballs cradled in her canopy */
      const drawFruit = function (fx, fy, r) {
        s.shadedEllipse(fx, fy, r, r * 1.08, PAL.breadfruit);
        s.px(fx - 2, fy - 2, "#355c28");
        s.px(fx + 2, fy - 1, "#355c28");
        s.px(fx, fy + 2, "#355c28");
        s.px(fx - 2, fy + 2, "#e5f5a6");
      };
      drawFruit(17, 36 + lift * 0.3, 6.2);
      if (frame === 2) {
        /* Launching breadfruit high upward! */
        drawFruit(41, 14, 6.8);
      } else {
        drawFruit(43, 35, 6.4);
      }

      /* Warm wise grandmotherly face nestled on the trunk-crown */
      s.shadedEllipse(30, 32 + lift * 0.2, 8.5, 7.2, PAL.leafLush);
      s.drawEyes(31, 31 + lift * 0.2, 7.5, 1, frame === 2 ? "happy" : "normal", "#142113");
      s.line(28, 35.5 + lift * 0.2, 31, 36.8 + lift * 0.2, "#172b15", 0.5);
      s.line(31, 36.8 + lift * 0.2, 34, 35.2 + lift * 0.2, "#172b15", 0.5);

      /* Addu Atoll Easter Egg: Pure-white Dhon Dheeni (White Tern) perched on top! */
      const tx = 24;
      const ty = 13 + (frame === 2 ? -3 : lift * 0.4);
      s.shadedEllipse(tx, ty, 4.5, 3.0, PAL.pearl);
      s.shadedEllipse(tx + 3.5, ty - 2, 2.4, 2.2, PAL.pearl);
      s.px(tx + 4.3, ty - 2.3, "#141824"); /* tiny dark eye */
      s.line(tx + 5.8, ty - 2, tx + 8, ty - 1.5, "#1f2a38", 0); /* sleek dark beak */
      if (frame === 2) {
        /* Fluttering white wings! */
        s.poly([[tx - 1, ty - 1], [tx - 7, ty - 6], [tx + 1, ty - 3]], "#ffffff");
        s.poly([[tx + 1, ty - 1], [tx + 7, ty - 6], [tx + 3, ty - 2]], "#dbe6ed");
      } else {
        s.poly([[tx - 4, ty], [tx - 9, ty + 2], [tx - 3, ty + 2]], "#dbe6ed");
      }
    });
  }

  function buildDhunburi(frame) {
    /* Crackling Dhunburi Fire-Popper Ward! 48x50, anchor (24, 44)
       frame: 0 lit, 1 swelling hot, 2 white-hot about to pop! */
    return makeSprite(48, 50, 24, 44, "#2e100b", function (s) {
      const swell = frame === 2 ? 3.5 : frame === 1 ? 1.8 : 0;
      const cy = 27 - swell * 0.4;

      /* Glowing twilight coal ring underneath */
      s.shadedEllipse(24, 42, 13 + swell, 4.5, PAL.orangeHot);

      /* Broad glossy Dhunburi coastal leaves bundled with coir rope */
      const lRamp = frame === 2 ? PAL.goldSun : frame === 1 ? PAL.orangeHot : PAL.leafLush;
      s.poly([[24, cy + 6], [6 - swell, cy - 6], [11 - swell, cy + 10], [22, cy + 12]], lRamp);
      s.poly([[24, cy + 6], [42 + swell, cy - 6], [37 + swell, cy + 10], [26, cy + 12]], lRamp);
      s.poly([[24, cy - 10 - swell], [14, cy + 4], [34, cy + 4]], frame === 0 ? PAL.leafDark : lRamp);

      /* Central crackling ember core */
      const coreRamp = frame === 2 ? ["#f58220", "#ffd447", "#fff5a8", "#ffffff"] : PAL.orangeHot;
      s.shadedEllipse(24, cy + 2, 10.5 + swell, 10.2 + swell * 0.8, coreRamp);
      /* Coir tie band */
      s.rect(16, cy + 8, 16, 2, "#8f6234");

      /* Crackling sparks jumping off */
      const sparks = [[11, 13], [37, 12], [9, 25], [39, 24], [24, 7]];
      for (let i = 0; i < sparks.length; i++) {
        if (frame > 0 || i % 2 === 0) {
          s.disc(sparks[i][0], sparks[i][1] - swell, frame === 2 ? 1.8 : 1.2, i % 2 ? "#fff6b0" : "#ff8829");
        }
      }

      /* Intense gleeful explosive eyes! */
      s.drawEyes(24, cy + 1, 7.5, 0, frame === 2 ? "wide" : "fierce", "#2b0905");
      s.ellipse(24, cy + 6.5, 3.2 + frame * 0.6, 2.2 + frame * 0.5, "#3b0a05");
      s.rect(22, cy + 5.5, 4, 1, "#fff8d6");
    });
  }

  /* ========================================================================
     2. AUTHENTIC MALDIVIAN FOLKLORE SPIRITS (Facing LEFT toward the house!)
     ======================================================================== */

  function buildKudaFureytha(frame) {
    /* Nimble kelp-haired reef imp! 42x50, anchor (21, 45)
       frame: 0 walkA, 1 walkB, 2 bonk/chomp */
    return makeSprite(42, 50, 21, 45, "#111829", function (s) {
      const step = frame === 0 ? -2.5 : frame === 1 ? 2.5 : -1;
      const lean = frame === 2 ? -3 : 0;

      /* Feet & legs */
      s.capsule(19 + step, 36, 17 + step * 1.4, 44, 2.4, 2.0, PAL.spiritTeal);
      s.capsule(24 - step, 36, 26 - step * 1.3, 44, 2.4, 2.0, PAL.spiritTeal);

      /* Woven coir waistcloth (feyli) & stocky reef torso */
      s.shadedEllipse(21 + lean, 30, 7.8, 8.2, PAL.spiritTeal, -0.3, -0.5);
      s.rect(14 + lean, 32, 14, 5, "#876542");
      s.line(14 + lean, 34, 28 + lean, 34, "#c99f68", 0);

      /* Reaching clawed arm */
      const ax = frame === 2 ? 6 : 11;
      s.capsule(17 + lean, 28, ax, 29 + (frame === 2 ? 2 : 0), 2.3, 1.9, PAL.spiritTeal);

      /* Mischievous oversized head + wild dark kelp hair */
      const hx = 20 + lean;
      const hy = 18;
      s.shadedEllipse(hx, hy, 8.8, 8.2, PAL.spiritTeal);
      /* Kelp hair tufts */
      s.poly([[hx - 8, hy - 3], [hx - 3, hy - 12], [hx + 3, hy - 9], [hx + 9, hy - 12], [hx + 10, hy - 2]], PAL.leafDark);
      /* Glowing amber mischievous eyes (looking left!) */
      s.ellipse(hx - 4, hy - 1, 2.3, 2.1, "#ffe45e");
      s.ellipse(hx + 1.5, hy - 1, 2.3, 2.1, "#ffe45e");
      s.px(hx - 5, hy - 1, "#141326");
      s.px(hx + 0.5, hy - 1, "#141326");
      /* Cheeky zig-zag toothy grin */
      s.rect(hx - 6, hy + 3, 8, 3, "#141824");
      s.px(hx - 5, hy + 3, "#fffdf5");
      s.px(hx - 3, hy + 5, "#fffdf5");
      s.px(hx - 1, hy + 3, "#fffdf5");
      s.px(hx + 1, hy + 5, "#fffdf5");
    });
  }

  function buildSanthiMariyambu(frame, hasSack) {
    /* Iconic hunched grandmother with bulging woven dhaiygoani tooth-sack! 54x58, anchor (24, 53)
       frame: 0 walkA, 1 walkB, 2 shush/rattle attack; hasSack: true/false */
    return makeSprite(54, 58, 24, 53, "#151226", function (s) {
      const step = frame === 0 ? -2.2 : frame === 1 ? 2.2 : 0;
      const hunch = frame === 2 ? -3.5 : 0;

      /* Shuffling feet under dark traditional island wrap */
      s.capsule(19 + step, 45, 16 + step * 1.4, 52, 2.3, 1.8, PAL.spiritSkin);
      s.capsule(26 - step, 45, 28 - step * 1.2, 52, 2.3, 1.8, PAL.spiritSkin);

      /* Bulging woven hemp DHAIYGOANI (tooth sack!) slung over her back */
      if (hasSack) {
        const sx = 35 + hunch * 0.5;
        const sy = 28 + (frame === 2 ? -2 : 0);
        s.shadedEllipse(sx, sy, 11.5, 12.8, PAL.hempSack, -0.35, -0.5);
        /* Woven burlap cross-hatch pixels */
        for (let r = -6; r <= 7; r += 4) {
          s.line(sx - 7, sy + r, sx + 7, sy + r, "#664d32", 0);
        }
        /* Tied neck of sack & gleaming pearly teeth spilling out the top! */
        s.rect(sx - 5, sy - 12, 9, 3, "#783226");
        const teeth = [[sx - 4, sy - 14], [sx, sy - 15], [sx + 4, sy - 14], [sx - 2, sy - 12], [sx + 2, sy - 12]];
        for (let i = 0; i < teeth.length; i++) {
          s.disc(teeth[i][0], teeth[i][1], 2.1, "#f7fcff");
          s.px(teeth[i][0] + 1, teeth[i][1] + 1, "#a7bcc9");
        }
      } else {
        /* Empty deflated sack flap when armor broken (keeps full walk & attack!) */
        s.poly([[29 + hunch * 0.4, 25], [38 + hunch * 0.4, 30], [35, 39], [28, 35]], PAL.hempSack);
      }

      /* Hunched traditional dark indigo-plum libaas / feyli shawl */
      s.poly([
        [15 + hunch, 24], [28 + hunch, 22], [32, 47], [12, 47]
      ], PAL.spiritPlum, [-0.4, -0.7]);
      /* Subtle crimson border hem */
      s.line(12, 46, 32, 46, "#a63038", 1.0);

      /* Reached bony hand gripping sack strap or shushing finger! */
      if (frame === 2) {
        s.capsule(18 + hunch, 28, 8, 25, 2.0, 1.6, PAL.spiritSkin);
        /* Stern shushing spark */
        s.disc(6, 22, 1.5, "#f5fafd");
      } else {
        s.capsule(22 + hunch, 28, 28, 20, 2.0, 1.7, PAL.spiritSkin);
      }

      /* Hunched head, silver-streaked wild hair & intense moonlit gaze */
      const hx = 17 + hunch;
      const hy = 18;
      s.shadedEllipse(hx + 2, hy - 1, 9.2, 8.8, ["#4d5163", "#797e91", "#aeb4c4", "#dde3ed"]);
      s.shadedEllipse(hx - 1, hy + 1, 7.2, 7.2, PAL.spiritSkin);
      /* Wild silver hair locks */
      s.line(hx + 6, hy - 5, hx + 12, hy + 3, "#aeb4c4", 1.1);
      s.line(hx + 4, hy - 8, hx + 10, hy - 6, "#dde3ed", 0.9);
      /* Glowing pale moonlit eyes looking left */
      s.ellipse(hx - 4.5, hy, 2.1, 2.1, "#e8f8ff");
      s.ellipse(hx + 0.5, hy, 2.1, 2.1, "#e8f8ff");
      s.px(hx - 5.2, hy, "#151226");
      s.px(hx - 0.2, hy, "#151226");
      /* Stern hooked nose & mouth */
      s.px(hx - 7.5, hy + 2, "#87a4c2");
      s.line(hx - 5, hy + 5, hx, hy + 5, "#1f182e", 0.5);
    });
  }

  function buildKashiHandi(frame) {
    /* Swift crimson-shawled sea-handi with clicking bone heel-spurs! 54x68, anchor (26, 63)
       frame: 0 glideA, 1 glideB, 2 dramatic vault leap, 3 swipe */
    return makeSprite(54, 68, 26, 63, "#1a0e1d", function (s) {
      const oy = 8;
      const lift = (frame === 2 ? -8 : frame === 1 ? -2 : 0) + oy;
      const lean = frame === 2 ? -4 : frame === 3 ? -4 : -2;

      /* Flowing windblown obsidian hair streaming behind right */
      s.poly([
        [21 + lean, 12 + lift], [36, 9 + lift], [48, 17 + lift], [42, 24 + lift], [25, 22 + lift]
      ], PAL.spiritDark);

      /* Legs + iconic GLEAMING HEEL SPURS (Kashi!) */
      const legA = frame === 2 ? -6 : frame === 0 ? -4 : 3;
      const legB = frame === 2 ? 7 : frame === 0 ? 4 : -4;
      s.capsule(23 + lean, 38 + lift, 20 + legA, 52 + lift, 2.2, 1.7, PAL.spiritSkin);
      s.capsule(26 + lean, 38 + lift, 28 + legB, 52 + lift, 2.2, 1.7, PAL.spiritSkin);
      /* Bright ivory-white heel spurs projecting backward from heels! */
      s.line(21 + legA, 52 + lift, 27 + legA, 50 + lift, "#ffffff", 0.9);
      s.line(29 + legB, 52 + lift, 35 + legB, 50 + lift, "#ffffff", 0.9);
      if (frame === 1 || frame === 2) {
        /* Clicking metallic spark at spurs */
        s.px(29 + legA, 49 + lift, "#ffe46b");
        s.px(36 + legB, 49 + lift, "#ffe46b");
      }

      /* Flowing crimson libaas-inspired shawl & gown */
      s.poly([
        [19 + lean, 21 + lift], [30 + lean, 22 + lift], [40, 40 + lift], [15 + lean, 42 + lift]
      ], PAL.crimson, [-0.5, -0.7]);
      /* Gold embroidered neckline trim (kasabu nod!) */
      s.line(18 + lean, 23 + lift, 27 + lean, 24 + lift, "#f0c14b", 0.7);
      /* Flowing crimson scarf ribbon */
      s.capsule(28 + lean, 24 + lift, 45, 29 + lift * 0.6 + oy * 0.4, 2.8, 1.5, PAL.crimson);

      /* Reaching arm */
      s.capsule(19 + lean, 26 + lift, 9 + (frame === 3 ? -3 : 0), 27 + lift, 2.0, 1.6, PAL.spiritSkin);

      /* Pale eerie head */
      const hx = 20 + lean;
      const hy = 16 + lift;
      s.shadedEllipse(hx, hy, 7.0, 7.2, PAL.pearl);
      s.poly([[hx - 5, hy - 5], [hx + 6, hy - 8], [hx + 9, hy + 2], [hx + 3, hy - 2]], PAL.spiritDark);
      /* Sharp glowing crimson-gold eyes */
      s.rect(hx - 5, hy - 1, 2, 2, "#ff4d5a");
      s.rect(hx, hy - 1, 2, 2, "#ff4d5a");
      s.px(hx - 5, hy - 1, "#fff2a6");
      s.px(hx, hy - 1, "#fff2a6");
    });
  }

  function buildVigani(frame) {
    /* Sleek straight-line phantom crowned with amber avahtehi flame! 54x58, anchor (26, 52)
       frame: 0 glideA, 1 glideB, 2 straight-line charge dash!, 3 strike */
    return makeSprite(54, 58, 26, 52, "#0d0f1f", function (s) {
      const hover = frame === 1 ? -2 : 0;
      const dash = frame === 2 ? -6 : frame === 3 ? -3 : 0;

      /* Swirling misty dark indigo lower body */
      s.poly([
        [18 + dash, 24 + hover], [32 + dash * 0.5, 22 + hover], [44, 48], [30, 52], [17 + dash, 49]
      ], PAL.spiritDark, [-0.5, -0.6]);

      /* Speed mist streaks ONLY during dash frame 2! */
      if (frame === 2) {
        s.line(32, 26, 48, 26, "#58628c", 1.0);
        s.line(34, 34, 49, 34, "#8593bd", 0.9);
        s.line(30, 42, 46, 42, "#f0b429", 0.7);
      }

      /* Pointed phantom hood & shoulders */
      s.shadedEllipse(23 + dash, 22 + hover, 9.0, 9.5, PAL.spiritDark);
      s.capsule(20 + dash, 27 + hover, 9 + dash * 0.6 + (frame === 3 ? -3 : 0), 29 + hover, 2.5, 1.8, PAL.spiritDark);

      /* Flickering amber AVAHTEHI spirit flame crowning the head */
      const fx = 22 + dash;
      const fy = 10 + hover;
      s.poly([[fx - 5, fy + 4], [fx - 1, fy - (frame === 1 ? 6 : 7)], [fx + 6, fy + 3]], PAL.orangeHot);
      s.poly([[fx - 2, fy + 3], [fx, fy - 4], [fx + 3, fy + 3]], PAL.goldSun);
      s.px(fx, fy - 1, "#ffffff");

      /* Fierce narrow glowing amber eyes */
      s.line(16 + dash, 20 + hover, 20 + dash, 22 + hover, "#ffe055", 0.9);
      s.line(23 + dash, 22 + hover, 26 + dash, 20 + hover, "#ffe055", 0.9);
    });
  }

  function buildFoolhuDhiguHandi(frame) {
    /* Tall eerie pale-indigo spirit with endless coiled glowing spectral cord! 60x64, anchor (26, 58)
       frame: 0 walkA, 1 walkB, 2 reach/lash forward, 3 chili-panic recoil! */
    return makeSprite(60, 64, 26, 58, "#151129", function (s) {
      const step = frame === 0 ? -2.2 : frame === 1 ? 2.2 : 0;
      const tilt = frame === 3 ? 5 : frame === 2 ? -5 : 0;

      /* Endless coiled glowing indigo-violet spectral cord trailing behind her */
      const cordRamp = ["#4e2c8a", "#7f4fd1", "#b482ff", "#e8d1ff"];
      s.capsule(30 + tilt, 39, 44, 43, 2.6, 2.2, cordRamp);
      s.capsule(44, 43, 52, 37, 2.2, 2.0, cordRamp);
      s.capsule(43, 45, 53, 51, 2.1, 1.8, cordRamp);

      /* Slender legs */
      s.capsule(22 + step, 45, 20 + step * 1.4, 57, 2.1, 1.7, PAL.spiritSkin);
      s.capsule(27 - step, 45, 29 - step * 1.3, 57, 2.1, 1.7, PAL.spiritSkin);

      /* Tall tattered twilight wrap */
      s.poly([
        [19 + tilt, 21], [31 + tilt, 22], [33, 50], [16 + tilt * 0.5, 50]
      ], PAL.spiritDark, [-0.4, -0.6]);

      /* Coiled glowing sash wrapped around waist */
      s.capsule(17 + tilt, 37, 32 + tilt, 39, 3.0, 2.8, cordRamp);
      s.line(18 + tilt, 36, 31 + tilt, 38, "#f0e3ff", 0);

      /* Weathered gourd/shell bowl & reaching arm */
      if (frame === 2) {
        /* Whipping glowing cord forward toward defenders! */
        s.capsule(18 + tilt, 36, 4, 33, 2.8, 2.0, cordRamp);
        s.disc(5, 33, 2.6, "#e8d1ff");
      } else if (frame === 3) {
        /* Flailing arms in chili-spice panic! */
        s.capsule(20 + tilt, 26, 10 + tilt, 19, 2.0, 1.6, PAL.spiritSkin);
        s.capsule(30 + tilt, 26, 40 + tilt, 18, 2.0, 1.6, PAL.spiritSkin);
      } else {
        s.capsule(19 + tilt, 28, 12 + tilt, 31, 2.0, 1.7, PAL.spiritSkin);
        s.shadedEllipse(10 + tilt, 32, 3.6, 2.8, PAL.hempSack);
      }

      /* Wild long tousled dark hair & pale haunting face */
      const hx = 23 + tilt;
      const hy = 15;
      s.shadedEllipse(hx + 3, hy + 2, 10.2, 11.2, PAL.spiritDark);
      s.shadedEllipse(hx - 1, hy + 1, 7.2, 7.6, PAL.spiritSkin);
      /* Wild strands */
      s.line(hx + 8, hy - 4, hx + 14, hy + 10, "#242740", 1.3);
      s.line(hx - 7, hy - 3, hx - 10, hy + 6, "#242740", 0.9);

      /* Piercing glowing violet-white eyes */
      const ew = frame === 3 ? 2.8 : 2.1;
      s.ellipse(hx - 4.5, hy, ew, ew, "#f2e6ff");
      s.ellipse(hx + 0.8, hy, ew, ew, "#f2e6ff");
      s.px(hx - 5, hy, "#280f45");
      s.px(hx + 0.3, hy, "#280f45");
      if (frame === 3) {
        s.ellipse(hx - 2, hy + 5, 2.6, 2.2, "#300d2e");
      } else {
        s.line(hx - 5, hy + 4.5, hx + 1, hy + 4.5, "#1f1a33", 0.5);
      }
    });
  }

  function buildSafaruKaiydha(frame) {
    /* Sea-mist matriarch with coconut-shell dhaani dipper & stone mortar! 64x70, anchor (31, 64)
       frame: 0 hoverA, 1 hoverB, 2 summon troupe swirl, 3 dipper swing attack */
    return makeSprite(64, 70, 31, 64, "#101b29", function (s) {
      const ox = 3;
      const oy = 4;
      const hover = (frame === 1 ? -2 : frame === 2 ? -3 : 0) + oy;
      const lunge = frame === 3 ? -3 : 0;

      /* Churning pale turquoise sea-mist skirt at ground */
      s.shadedEllipse(29 + ox, 57 + oy, 16, 5.2, PAL.spiritTeal);
      s.disc(16 + ox, 56 + oy, 3.2, "#9ce0da");
      s.disc(42 + ox, 56 + oy, 3.0, "#9ce0da");

      /* Regally layered sea-teal & twilight-plum Maldivian robes */
      s.poly([
        [20 + ox + lunge, 21 + hover], [38 + ox + lunge, 21 + hover], [44 + ox, 56 + oy], [14 + ox, 56 + oy]
      ], PAL.spiritTeal, [-0.4, -0.6]);
      s.poly([
        [22 + ox + lunge, 23 + hover], [35 + ox + lunge, 23 + hover], [38 + ox, 49 + oy], [19 + ox, 49 + oy]
      ], PAL.spiritPlum, [-0.3, -0.7]);
      /* Seafoam silver-gold shoulder shawl */
      s.line(18 + ox + lunge, 24 + hover, 40 + ox + lunge, 24 + hover, "#b8f2eb", 1.2);
      s.line(19 + ox + lunge, 26 + hover, 39 + ox + lunge, 26 + hover, "#f0c85a", 0);

      /* Iconic long-handled coconut-shell DHAANI water dipper! */
      if (frame === 2) {
        /* Raised high summoning her mischievous troupe! */
        s.line(15 + ox, 34 + hover, 8 + ox, 11 + hover, "#c9a87a", 1.1);
        s.shadedEllipse(8 + ox, 10 + hover, 4.8, 3.8, PAL.kaashi);
        /* Emerald summoning mist sparkles */
        s.disc(8 + ox, 5 + hover, 2.0, "#9ef7d4");
        s.disc(15 + ox, 8 + hover, 1.5, "#7ce8c2");
        s.disc(4 + ox, 14 + hover, 1.5, "#7ce8c2");
      } else if (frame === 3) {
        /* Swinging her coconut-shell dhaani forward! */
        s.line(18 + ox + lunge, 32 + hover, 3 + ox, 37 + hover, "#c9a87a", 1.2);
        s.shadedEllipse(3 + ox, 38 + hover, 4.6, 3.6, PAL.kaashi);
        s.disc(2 + ox, 34 + hover, 1.8, "#9ef7d4");
      } else {
        s.line(16 + ox, 33 + hover, 6 + ox, 24 + hover, "#c9a87a", 1.1);
        s.shadedEllipse(6 + ox, 23 + hover, 4.4, 3.4, PAL.kaashi);
      }

      /* Dark basalt grinding-stone (mirusdhai) tucked under other arm */
      s.shadedEllipse(41 + ox + lunge, 35 + hover, 5.0, 3.8, ["#262930", "#454a54", "#6b7280", "#9ba3b0"]);

      /* Hooded sea-mist head & dramatic veil */
      const hx = 28 + ox + lunge;
      const hy = 15 + hover;
      s.shadedEllipse(hx + 2, hy, 10.5, 10.0, PAL.spiritTeal);
      s.shadedEllipse(hx - 1, hy + 1, 7.6, 7.6, PAL.spiritSkin);
      /* Crown of tiny coral shells */
      s.px(hx - 3, hy - 7, "#fff4cf");
      s.px(hx, hy - 8, "#9ef7d4");
      s.px(hx + 3, hy - 7, "#fff4cf");
      /* Luminous sea-green eyes */
      s.rect(hx - 5, hy, 2, 2, "#8cffda");
      s.rect(hx + 1, hy, 2, 2, "#8cffda");
      s.px(hx - 5, hy, "#ffffff");
      s.px(hx + 1, hy, "#ffffff");
    });
  }

  function buildBoduFureytha(frame, hasArmor) {
    /* Towering One-Eyed Reef Giant in Hirigaa Coral Armor! 70x78, anchor (35, 72)
       frame: 0 walkA, 1 walkB, 2 timber smash!; hasArmor: true/false */
    return makeSprite(70, 78, 35, 72, "#101624", function (s) {
      const step = frame === 0 ? -3 : frame === 1 ? 3 : 0;
      const smash = frame === 2 ? -6 : 0;

      /* Heavy stomping reef-giant legs */
      s.capsule(28 + step, 53, 25 + step * 1.4, 70, 5.2, 4.6, PAL.spiritTeal);
      s.capsule(42 - step, 53, 45 - step * 1.3, 70, 5.2, 4.6, PAL.spiritTeal);

      /* Massive hunched hull-like torso */
      s.shadedEllipse(35 + smash * 0.4, 38, 17.5, 19.0, PAL.spiritTeal, -0.35, -0.5);
      /* Woven coir waist sash */
      s.rect(20 + smash * 0.4, 48, 30, 6, "#6e4e2e");
      s.line(20 + smash * 0.4, 51, 50 + smash * 0.4, 51, "#c49a62", 0.8);

      /* Jagged pale HIRIGAA CORAL ARMOR plates (present ONLY when hasArmor is true!) */
      if (hasArmor) {
        s.poly([[18 + smash * 0.3, 25], [30 + smash * 0.3, 18], [33 + smash * 0.3, 35], [16 + smash * 0.3, 39]], PAL.coralRock, [-0.5, -0.7]);
        s.poly([[39 + smash * 0.3, 20], [54 + smash * 0.3, 24], [52 + smash * 0.3, 41], [38 + smash * 0.3, 37]], PAL.coralRock, [0.3, -0.7]);
        s.shadedEllipse(24 + smash * 0.3, 22, 6.5, 5.2, PAL.coralRock);
        s.shadedEllipse(47 + smash * 0.3, 23, 6.2, 5.0, PAL.coralRock);
        /* Coral pitting pixels */
        s.px(23 + smash * 0.3, 26, "#6c7273");
        s.px(27 + smash * 0.3, 30, "#6c7273");
        s.px(45 + smash * 0.3, 29, "#6c7273");
      } else {
        /* Residual cracked coral shards when armor shattered */
        s.poly([[20 + smash * 0.3, 26], [26 + smash * 0.3, 23], [27 + smash * 0.3, 30]], PAL.coralRock);
      }

      /* Heavy weathered DHONI TIMBER PLANK club! */
      if (frame === 2) {
        /* Slamming timber down leftwards! */
        s.capsule(24, 34, 6, 62, 4.4, 5.2, PAL.woodTeak);
        s.line(18, 42, 9, 57, "#b53928", 1.1); /* painted red dhoni stripe */
      } else {
        /* Hefted over shoulder */
        s.capsule(22, 34, 9, 12, 4.0, 5.0, PAL.woodTeak);
        s.line(17, 25, 11, 14, "#b53928", 1.0);
      }

      /* Giant head with dripping dark seaweed bangs & SINGLE GLOWING AMBER EYE! */
      const hx = 33 + smash * 0.6;
      const hy = 20;
      s.shadedEllipse(hx, hy, 12.2, 11.0, PAL.spiritTeal);
      /* Seaweed dreadlock bangs */
      s.poly([[hx - 12, hy - 5], [hx - 5, hy - 14], [hx + 6, hy - 14], [hx + 13, hy - 3], [hx + 8, hy + 2], [hx - 8, hy + 1]], PAL.leafDark);
      /* Signature ONE HUGE GLOWING AMBER EYE! */
      s.shadedEllipse(hx - 2, hy + 1, 5.2, 4.6, PAL.goldSun);
      s.disc(hx - 3.5, hy + 1, 2.2, "#290d07");
      s.px(hx - 4.2, hy, "#ffffff");
      /* Tusky jaw */
      s.rect(hx - 8, hy + 7, 13, 3, "#141d26");
      s.rect(hx - 7, hy + 6, 2, 3, "#f7f3e3");
      s.rect(hx + 2, hy + 6, 2, 3, "#f7f3e3");
    });
  }

  /* ========================================================================
     3. PROJECTILES, IRU PICKUPS, GAADIYAA HANDCART & ISLAND PROPS
     ======================================================================== */

  function buildProjectiles() {
    return {
      kurumba: makeSprite(14, 14, 7, 7, "#132917", function (s) {
        s.shadedEllipse(7, 7, 5.2, 5.0, PAL.kurumba);
        s.px(5, 5, "#f0ffd4");
        s.rect(6, 2, 2, 2, "#245732");
      }),
      kaashi: makeSprite(18, 18, 9, 9, "#261209", function (s) {
        s.shadedEllipse(9, 9, 6.8, 6.5, PAL.kaashi);
        /* 3 classic coconut eyes & fibrous ridges */
        s.px(7, 8, "#3e2011");
        s.px(10, 8, "#3e2011");
        s.px(8, 11, "#3e2011");
        s.line(5, 6, 7, 13, "#dfa564", 0);
      }),
      bilamagu: makeSprite(16, 12, 8, 6, "#1f3811", function (s) {
        s.capsule(4, 6, 12, 6, 3.4, 3.2, PAL.sourLime);
        s.line(5, 4, 11, 4, "#f0ffba", 0);
      }),
      mirus: makeSprite(18, 14, 9, 7, "#450d0c", function (s) {
        s.poly([[2, 7], [7, 2], [13, 4], [16, 7], [13, 10], [7, 12]], PAL.orangeHot);
        s.shadedEllipse(10, 7, 4.8, 4.2, PAL.chiliRed);
        s.disc(11, 7, 2.0, "#ffe46b");
      }),
      banbukeyo: makeSprite(20, 20, 10, 10, "#1c3318", function (s) {
        s.shadedEllipse(10, 10, 7.6, 7.8, PAL.breadfruit);
        s.px(7, 7, "#355c28");
        s.px(12, 8, "#355c28");
        s.px(9, 13, "#355c28");
        s.px(13, 12, "#355c28");
        s.px(7, 11, "#e5f5a6");
      })
    };
  }

  function buildIruOrb(frame) {
    return makeSprite(26, 26, 13, 13, "#6b320d", function (s) {
      const rot = frame === 1 ? 0.35 : 0;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + rot;
        s.line(13 + Math.cos(ang) * 7, 13 + Math.sin(ang) * 7, 13 + Math.cos(ang) * 11, 13 + Math.sin(ang) * 11, "#ffe566", 1.1);
      }
      s.shadedEllipse(13, 13, 7.6, 7.6, PAL.goldSun);
      s.disc(11, 11, 2.2, "#ffffff");
    });
  }

  function buildGaadiyaa(frame) {
    /* Empty Fuvahmulah Gaadiyaa v2 portrait sprite (matches live 3D cart in world3d.js):
       thin open 4-slat wooden platform between two large thin 6-spoke iron wheels
       on one common axle + separate tapering front steering pole with single joint.
       Used ONLY on dark lacquer HUD/Title/Help/Almanac canvases, so iron rims use
       readable brushed-steel contrast against dark lacquer panels. */
    return makeSprite(68, 42, 21, 31, null, function (s) {
      function drawThinIronWheel(cx, cy, rx, ry, spokeCount, angleOffset, isFar) {
        const rimDark = isFar ? "#4a5a6a" : "#6a7d8f";
        const rimMid  = isFar ? "#6d8094" : "#95a8ba";
        const rimLit  = isFar ? "#9bb0c4" : "#d0dfe9";
        const spDark  = isFar ? "#506172" : "#6e8194";
        const spLit   = isFar ? "#7c90a3" : "#a5b8c9";

        for (let i = 0; i < spokeCount; i++) {
          const ang = angleOffset + (i * Math.PI * 2) / spokeCount;
          const ex = cx + Math.cos(ang) * (rx - 1.2);
          const ey = cy + Math.sin(ang) * (ry - 1.2);
          s.line(cx, cy, ex, ey, Math.sin(ang) < 0 ? spLit : spDark, 0);
        }

        const thick = isFar ? 1.5 : 1.75;
        const x0 = Math.max(0, Math.floor(cx - rx - 1));
        const x1 = Math.min(s.w - 1, Math.ceil(cx + rx + 1));
        const y0 = Math.max(0, Math.floor(cy - ry - 1));
        const y1 = Math.min(s.h - 1, Math.ceil(cy + ry + 1));
        for (let py = y0; py <= y1; py++) {
          const ny = (py - cy) / ry;
          for (let px = x0; px <= x1; px++) {
            const nx = (px - cx) / rx;
            const dOuter = Math.hypot(nx, ny);
            const dInner = Math.hypot((px - cx) / (rx - thick), (py - cy) / (ry - thick));
            if (dOuter <= 1.03 && dInner >= 0.94) {
              const lit = -nx * 0.55 - ny * 0.72;
              s.px(px, py, lit > 0.30 ? rimLit : lit > -0.20 ? rimMid : rimDark);
            }
          }
        }
        s.disc(cx, cy, isFar ? 1.6 : 2.1, rimDark);
        s.px(Math.round(cx), Math.round(cy), rimLit);
      }

      const a0 = (frame === 1 ? Math.PI / 6 : 0) + 0.28;
      const farCx = 21, farCy = 13, farRx = 10.6, farRy = 9.0;
      const nearCx = 18, nearCy = 29, nearRx = 11.4, nearRy = 9.6;

      /* 1. Far thin spoked wheel */
      drawThinIronWheel(farCx, farCy, farRx, farRy, 6, a0 + 0.16, true);

      /* 2. Common straight axle connecting far hub to near hub */
      s.line(farCx, farCy, nearCx, nearCy, "#7d90a3", 0.8);

      /* 3. Thin open platform: two slim side beams + 4 separate broad wooden slats with 1px open gaps */
      s.line(5, 15, 38, 15, "#93643e", 0);
      const slatYs = [16, 19, 22, 25];
      const slatCols = ["#b8885a", "#c59666", "#b58456", "#c89a6b"];
      for (let i = 0; i < slatYs.length; i++) {
        const py = slatYs[i];
        const lx = Math.round(5 - (py - 15) * 0.23);
        const rx = Math.round(38 - (py - 15) * 0.23);
        s.line(lx, py, rx, py, slatCols[i], 0);
        s.line(lx, py + 1, rx, py + 1, "#9a6c43", 0);
      }
      /* Restrained near structural side beam (slim 2px rail, no chest skirt) */
      s.line(2, 27, 35, 27, "#d4a87a", 0);
      s.line(2, 28, 35, 28, "#6e4427", 0);

      /* 4. Single readable joint + separate long straight tapering tiller (~5 ft) */
      s.rect(36, 19, 4, 5, "#6b4326");
      s.rect(37, 20, 2, 2, "#c69666");
      s.line(40, 21, 65, 18, "#b07e50", 0.7);
      s.line(40, 20, 65, 17, "#e2b98a", 0);
      s.line(40, 22, 65, 19, "#5e3820", 0);

      /* 5. Near thin spoked wheel */
      drawThinIronWheel(nearCx, nearCy, nearRx, nearRy, 6, a0, false);
    });
  }

  function buildWorldProps() {
    /* Octagonal Hirigaa coral-stone well (Ahkan Valhu) with Dhaani dipper */
    const valhu = makeSprite(50, 48, 25, 42, "#242c30", function (s) {
      /* Coral curb cylinder */
      s.poly([[8, 25], [42, 25], [44, 41], [35, 45], [15, 45], [6, 41]], PAL.coralRock, [-0.4, -0.5]);
      /* Interlocking hirigaa stone seams & damp moss */
      s.line(18, 27, 17, 44, "#7c827d", 0);
      s.line(32, 27, 33, 44, "#7c827d", 0);
      s.line(8, 35, 42, 35, "#7c827d", 0);
      s.rect(10, 40, 8, 3, "#5a7a48");
      s.rect(31, 41, 7, 2, "#5a7a48");
      /* Top coral rim & shimmering dark-teal well water */
      s.shadedEllipse(25, 24, 18, 7.2, PAL.coralRock);
      s.ellipse(25, 24, 13.5, 4.6, "#144957");
      s.ellipse(24, 24, 9.5, 2.8, "#287c8c");
      s.line(20, 23, 27, 23, "#9ef0e4", 0);
      /* Diagonal wooden Dhaani dipper pole & coconut shell scoop! */
      s.line(16, 25, 42, 6, "#bfa47c", 1.2);
      s.shadedEllipse(16, 24, 4.2, 3.2, PAL.kaashi);
    });

    /* Dark basalt Mirusdhai / Dhaigandu grinding stone & roller */
    const dhaigandu = makeSprite(30, 20, 15, 16, "#191c21", function (s) {
      s.poly([[4, 11], [25, 10], [28, 16], [6, 17]], ["#2c3038", "#484e59", "#697180"]);
      s.capsule(9, 10, 22, 11, 2.3, 2.3, ["#353a42", "#59606e", "#8790a0"]);
      /* Pinch of crushed red chili spice */
      s.disc(14, 13, 1.5, "#d93b2b");
    });

    /* Woven Thundu Kunaa drying mat with split white Kaashi coconuts */
    const kaashiMat = makeSprite(44, 24, 22, 18, "#2b2016", function (s) {
      s.poly([[6, 8], [39, 8], [42, 20], [3, 20]], PAL.thatch);
      /* Authentic crimson & charcoal woven mat borders */
      s.line(6, 10, 39, 10, "#a63026", 1);
      s.line(4, 18, 41, 18, "#a63026", 1);
      s.line(7, 11, 38, 11, "#26201e", 0);
      /* Split ivory drying kaashi halves */
      const nuts = [[14, 14], [22, 13], [31, 14], [26, 16]];
      for (let i = 0; i < nuts.length; i++) {
        s.ellipse(nuts[i][0], nuts[i][1], 3.8, 2.6, "#4d2b16");
        s.ellipse(nuts[i][0], nuts[i][1] - 0.5, 2.8, 1.8, "#f7f3e6");
        s.ellipse(nuts[i][0], nuts[i][1] - 0.5, 1.4, 0.9, "#d6ccb8");
      }
    });

    /* Traditional woven-coir Joli lounger seat */
    const joli = makeSprite(34, 30, 17, 27, "#241811", function (s) {
      s.line(7, 26, 10, 10, "#5e3b24", 1.2);
      s.line(27, 26, 24, 12, "#5e3b24", 1.2);
      s.line(8, 22, 26, 22, "#5e3b24", 1.1);
      s.poly([[9, 10], [25, 12], [23, 22], [10, 21]], PAL.hempSack);
      /* Diamond coir-rope criss-cross */
      s.line(10, 12, 22, 20, "#6e4e2e", 0);
      s.line(14, 11, 24, 18, "#6e4e2e", 0);
      s.line(23, 13, 12, 20, "#6e4e2e", 0);
    });

    /* Terracotta Gulhi + gleaming brass Bandhiyaa water pots */
    const pots = makeSprite(30, 26, 15, 23, "#261610", function (s) {
      /* Gulhi clay pot */
      s.shadedEllipse(10, 17, 6.8, 6.2, PAL.redOchre);
      s.rect(7, 9, 6, 3, "#82241d");
      s.line(7, 10, 13, 10, "#f4926c", 0);
      /* Brass Bandhiyaa pitcher */
      s.shadedEllipse(22, 18, 5.2, 5.2, PAL.brass);
      s.rect(20, 10, 4, 4, "#c9922c");
      s.ellipse(22, 10, 3.2, 1.2, "#efc44d");
      s.px(20, 16, "#ffffff");
    });

    /* Shaded wooden Holhuashi sitting platform by the beach */
    const holhuashi = makeSprite(78, 62, 39, 57, "#241911", function (s) {
      /* Palm-trunk posts */
      s.capsule(16, 56, 16, 22, 2.4, 2.1, PAL.woodTeak);
      s.capsule(62, 56, 62, 22, 2.4, 2.1, PAL.woodTeak);
      s.capsule(24, 52, 24, 24, 1.8, 1.8, PAL.trunkPalm);
      s.capsule(54, 52, 54, 24, 1.8, 1.8, PAL.trunkPalm);
      /* Slatted sitting deck & backrest */
      s.poly([[12, 43], [66, 43], [68, 49], [10, 49]], PAL.woodTeak);
      s.line(12, 45, 66, 45, "#cfa06e", 0);
      s.line(11, 47, 67, 47, "#331e12", 0);
      s.rect(14, 38, 50, 3, "#7e4f2e");
      /* Pitched woven fann thatch roof */
      s.poly([[4, 25], [22, 9], [56, 9], [74, 25]], PAL.thatch, [-0.2, -0.9]);
      for (let y = 13; y <= 23; y += 3) {
        s.line(10 + (24 - y) * 0.7, y, 68 - (24 - y) * 0.7, y, "#5c4328", 0);
      }
      /* Shaggy eave fringe */
      for (let x = 6; x <= 72; x += 3) {
        s.px(x, 25, "#4b3721");
        s.px(x + 1, 26, "#a3804e");
      }
    });

    /* Sleek Maldivian Dhoni Sailboat with high crescent bow & lateen sail! */
    const dhoni = makeSprite(70, 50, 35, 45, "#172536", function (s) {
      /* Mast & sweeping lateen yard */
      s.line(35, 40, 35, 10, "#5c3b20", 1.1);
      s.line(12, 25, 58, 4, "#6e4726", 1.0);
      /* Billowing cream lateen sail (riyaa) */
      s.poly([[14, 25], [56, 6], [42, 34], [24, 34]], ["#b8ad95", "#ddd3be", "#f2ead6", "#fffcf2"], [-0.5, -0.6]);
      /* Signature double-ended curved crescent bow hull */
      s.poly([
        [6, 32], [11, 37], [58, 37], [65, 34], [60, 43], [14, 43]
      ], ["#b8bcc2", "#e3e5e8", "#f7f8fa"]);
      /* Classic crimson & turquoise maritime stripes */
      s.line(11, 39, 61, 39, "#c43828", 1.1);
      s.line(13, 41, 59, 41, "#1e8896", 0.8);
      /* Iconic soaring crescent prow tip */
      s.line(6, 32, 3, 25, "#e3e5e8", 1.2);
      s.px(3, 24, "#c43828");
    });

    /* Towering lush coastal background Dhivehi Ruh palms! (Padded 118x130 so zero frond clipping!) */
    const makeBgPalm = function (leanDir) {
      return makeSprite(118, 130, 59, 126, "#13261a", function (s) {
        const bx = 59;
        const tx = 59 + leanDir * 14;
        const ty = 42;
        const mx = 59 + leanDir * 4;
        const my = 84;
        s.capsule(bx, 125, mx, my, 5.4, 4.2, PAL.trunkPalm);
        s.capsule(mx, my, tx, ty, 4.2, 3.6, PAL.trunkPalm);
        for (let i = 1; i <= 11; i++) {
          const t = i / 12, it = 1 - t;
          const rx = it * it * bx + 2 * it * t * mx + t * t * tx;
          const ry = it * it * 125 + 2 * it * t * my + t * t * ty;
          s.line(rx - 3.5, ry, rx + 3.5, ry - 0.8, "#523f31", 0);
        }
        /* Hanging coconuts */
        s.shadedEllipse(tx - 4, ty + 6, 3.5, 3.8, PAL.kurumba);
        s.shadedEllipse(tx + 4, ty + 6, 3.5, 3.8, PAL.kaashi);
        s.shadedEllipse(tx, ty + 8, 3.4, 3.6, PAL.kurumba);
        /* 8 lush sweeping fronds! */
        s.palmFrond(tx, ty, tx - 22, ty - 14, tx - 39, ty + 4, 11, PAL.leafDark, 0);
        s.palmFrond(tx, ty, tx + 22, ty - 14, tx + 39, ty + 4, 11, PAL.leafDark, 0);
        s.palmFrond(tx, ty, tx - 14, ty - 26, tx - 32, ty - 16, 10, PAL.leafLush, 1);
        s.palmFrond(tx, ty, tx + 14, ty - 26, tx + 32, ty - 16, 10, PAL.leafLush, 1);
        s.palmFrond(tx, ty, tx - 3, ty - 28, tx - 16, ty - 28, 9, PAL.leafLush, 1);
        s.palmFrond(tx, ty, tx + 4, ty - 28, tx + 18, ty - 26, 9, PAL.leafLush, 1);
        s.palmFrond(tx, ty + 2, tx - 16, ty + 4, tx - 28, ty + 22, 9, PAL.leafLush, -1);
        s.palmFrond(tx, ty + 2, tx + 16, ty + 4, tx + 28, ty + 22, 9, PAL.leafLush, -1);
      });
    };

    /* Coastal beach scrub: Magoo shrub & Hirundhu flowering tree */
    const magoo = makeSprite(44, 28, 22, 25, "#152b17", function (s) {
      s.shadedEllipse(14, 18, 10, 7, PAL.leafLush);
      s.shadedEllipse(30, 18, 10, 7, PAL.leafLush);
      s.shadedEllipse(22, 13, 12, 8, PAL.leafLush);
      /* Pearly white Magoo berries & half-blossoms */
      const dots = [[13, 13], [21, 9], [30, 14], [17, 18], [26, 17]];
      for (let i = 0; i < dots.length; i++) s.disc(dots[i][0], dots[i][1], 1.3, "#f7fff5");
    });

    const hirundhu = makeSprite(56, 52, 28, 48, "#142619", function (s) {
      s.capsule(28, 48, 26, 26, 3.6, 2.8, PAL.barkWarm);
      s.capsule(26, 32, 16, 22, 2.2, 1.6, PAL.barkWarm);
      s.capsule(27, 32, 39, 22, 2.2, 1.6, PAL.barkWarm);
      s.shadedEllipse(15, 19, 11, 8, PAL.leafDark);
      s.shadedEllipse(40, 19, 11, 8, PAL.leafDark);
      s.shadedEllipse(28, 14, 14, 10, PAL.leafLush);
      /* Iconic yellow-with-maroon-center Hirundhu blossoms! */
      const bl = [[16, 17], [26, 11], [38, 16], [22, 22], [33, 21]];
      for (let i = 0; i < bl.length; i++) {
        s.disc(bl[i][0], bl[i][1], 2.2, "#f5d245");
        s.px(bl[i][0], bl[i][1], "#6e1f2a");
      }
    });

    /* Pure-white Addu Dhon Dheeni terns (2 wingbeat frames) */
    const tern0 = makeSprite(18, 10, 9, 5, "#264059", function (s) {
      s.line(2, 3, 8, 6, "#ffffff", 0.7);
      s.line(8, 6, 16, 3, "#ffffff", 0.7);
      s.line(7, 6, 11, 6, "#dbe6ed", 0.6);
    });
    const tern1 = makeSprite(18, 10, 9, 5, "#264059", function (s) {
      s.line(2, 7, 8, 4, "#ffffff", 0.7);
      s.line(8, 4, 16, 7, "#ffffff", 0.7);
      s.line(7, 4, 11, 4, "#dbe6ed", 0.6);
    });

    /* Iloshi Fathi coconut-midrib broom & Udhali hoe icons (bold, crisp for compact mobile HUD) */
    const broom = makeSprite(34, 34, 17, 17, "#24170e", function (s) {
      s.capsule(6, 29, 21, 13, 2.0, 2.2, PAL.woodTeak);
      s.poly([[16, 15], [27, 3], [32, 13], [21, 21]], PAL.thatch, [-0.2, -0.7]);
      s.line(19, 14, 28, 6, "#6e4e2a", 0);
      s.line(20, 16, 30, 10, "#6e4e2a", 0);
      s.line(21, 18, 29, 14, "#6e4e2a", 0);
      s.line(18, 13, 25, 5, "#f5e2b5", 0);
      s.poly([[15, 14], [20, 11], [23, 15], [18, 19]], PAL.redOchre);
      s.line(17, 15, 21, 13, "#f2c64d", 0);
    });

    const udhali = makeSprite(34, 34, 17, 17, "#1e1510", function (s) {
      s.capsule(10, 26, 28, 6, 2.1, 2.0, PAL.woodTeak);
      s.poly([[4, 19], [16, 28], [10, 32], [3, 26]], PAL.iron, [-0.4, -0.7]);
      s.line(5, 22, 12, 28, "#dbe8f0", 0);
      s.rect(10, 22, 4, 4, "#3a4650");
      s.px(6, 24, "#ffffff");
    });

    return {
      valhu: valhu,
      dhaigandu: dhaigandu,
      kaashiMat: kaashiMat,
      joli: joli,
      pots: pots,
      holhuashi: holhuashi,
      dhoni: dhoni,
      bgPalmLeft: makeBgPalm(1),
      bgPalmRight: makeBgPalm(-1),
      magoo: magoo,
      hirundhu: hirundhu,
      tern: [tern0, tern1],
      broom: broom,
      udhali: udhali
    };
  }

  /* ========================================================================
     4. MASTER SPRITE ATLAS BUILDER (Runs once instantaneously at startup)
     ======================================================================== */

  // Directional dry pigment, drawn at 3x then shrunk into the original animation atlas.
  function paintKey(w,h,ax,ay,fn) {
    const scale=3, hi=document.createElement("canvas");
    hi.width=w*scale;hi.height=h*scale;
    const c=hi.getContext("2d");c.scale(scale,scale);
    const fill=(d,col)=>{c.fillStyle=col;c.fill(new Path2D(d));};
    const line=(d,col,width=1)=>{c.strokeStyle=col;c.lineWidth=width;c.lineCap="round";c.lineJoin="round";c.stroke(new Path2D(d));};
    const oval=(x,y,rx,ry,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
    const ramp=(x0,y0,x1,y1,...cols)=>{
      const g=c.createLinearGradient(x0,y0,x1,y1);cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g;
    };
    const inShape=(d,act)=>{c.save();c.clip(new Path2D(d));act();c.restore();};
    const eyes=(x,y,gap,tilt=0)=>{
      oval(x,y,1.42,1.44,"#26131c");oval(x+gap,y+tilt,1.35,1.42,"#26131c");
      oval(x-.34,y-.43,.43,.43,"#fff5ce");oval(x+gap-.33,y+tilt-.42,.39,.42,"#fff5ce");
    };
    // Marks follow a specified surface direction and stay inside the material.
    const grain=(d,seed,box,count,vx,vy,light,shade)=>{
      let n=seed;const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
      inShape(d,()=>{for(let i=0;i<count;i++){
        const x=box[0]+rand()*box[2],y=box[1]+rand()*box[3],t=.16+rand()*.88;
        const col=i%5<3?light:shade;
        c.globalAlpha=.30+rand()*.58;
        fill("M"+x+" "+y+" q"+(vx*t*.48)+" "+(vy*t*.32)+" "+(vx*t)+" "+(vy*t)+" l"+(-vx*t*.55+.43)+" "+(-vy*t*.48+.23)+"Z",col);
      }});
    };
    fn({c,fill,line,oval,ramp,inShape,eyes,grain});
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
    const out=canvas.getContext("2d");out.imageSmoothingQuality="high";out.drawImage(hi,0,0,w,h);
    const surface={makeTintedCanvas(r,g,b,a){
      const t=document.createElement("canvas");t.width=w;t.height=h;const k=t.getContext("2d");
      k.drawImage(canvas,0,0);k.globalCompositeOperation="source-atop";k.fillStyle="rgba("+[r,g,b,a].join(",")+")";k.fillRect(0,0,w,h);return t;
    }};
    return {canvas,surface,w,h,ax,ay,artCanvas:hi};
  }

  function keyMirus(f) {
    return paintKey(64,57,31,53,({c,fill,line,ramp,inShape,eyes,grain})=>{
      const fire=f===2;
      c.translate(31,52);
      c.transform(fire?1.045:f===1?.973:1,0,fire?-.08:f===1?.045:0,fire?.91:f===1?.985:1,0,0);
      c.translate(-31,-52);
      // Bonnet shoulder, creased side walls, irregular skirt rim: one fruit all the way down.
      const body="M5 38 C4 31 9 26 12 21 Q18 15 24 18 Q27 14 33 18 Q39 14 44 19 Q52 18 56 24 C57 28 61 32 60 40 Q58 45 51 44 Q48 50 41 47 Q34 52 28 50 Q24 53 18 49 Q15 46 12 47 Q5 44 5 38Z";
      fill(body,ramp(14,20,46,48,"#ffac24","#ef5a1e","#be2c34","#69233a"));
      inShape(body,()=>{
        fill("M4 39 Q13 38 19 43 Q26 40 29 45 Q34 40 40 44 Q45 42 51 42 Q56 40 61 36 L62 46 L49 54 L19 54Z",ramp(9,39,50,49,"#e66022","#a62630","#601c38"));
        const a="M7 41 C7 32 12 23 18 20 Q23 18 26 21 Q17 23 16 31 Q14 37 17 45 Q10 46 7 41Z";
        const b="M17 40 Q15 34 19 29 Q24 19 30 19 Q35 20 34 24 Q28 26 28 34 Q25 38 28 46 Q22 49 17 40Z";
        const d="M31 25 Q30 21 36 18 Q41 19 44 24 Q49 21 53 25 Q57 33 56 38 Q53 43 48 43 Q43 47 39 44 Q32 46 30 41 Q25 36 31 25Z";
        fill(a,ramp(10,24,18,43,"#ffcf51","#ff8122","#dd4b24"));
        fill(b,ramp(20,23,26,43,"#ffbb28","#ff7720","#d73e23"));
        fill(d,ramp(35,21,52,45,fire?"#ffbd47":"#ff9631","#f36121","#da4127","#952339"));
        fill("M35 23 Q39 22 41 26 L42 30 Q39 29 37 26Z","#f47623");
        fill("M42 41 Q48 36 52 36 Q50 41 46 44Z","#f76b30");
        fill("M25 46 Q27 40 31 43 Q36 44 38 46 Q34 51 28 50Z","#d6402b");
        grain(a,19,[7,18,20,28],33,-2,5,"#fff0a0","#e35019");
        grain(b,223,[15,18,20,28],37,-3,6,"#ffe776","#c93527");
        grain(d,41,[28,19,29,25],33,-2,4,"#ffd35c","#ab2a34");
        line("M10 29 Q13 24 16 23 M20 29 Q23 24 26 23 M33 23 Q36 20 39 22","#ffe48a",1.04);
        line("M18 42 Q21 46 24 46 M34 45 Q36 46 39 44","#fa852e",.88);
        line("M7 42 Q11 46 16 45 M39 46 Q43 49 47 44","#6b2538",.71);
      });
      const stem="M26 22 Q32 17 30 10 Q29 7 23 9 Q18 8 20 5 Q23 1 30 5 Q37 9 36 15 Q37 20 42 21 Q38 24 33 22 Q29 25 26 22Z";
      fill(stem,ramp(22,5,40,22,"#e8ae47","#8e783b","#465029","#292e22"));
      grain(stem,57,[20,3,22,21],26,2,3,"#e9c66b","#322e27");
      line("M23 5 Q29 4 32 8 M32 13 Q33 18 30 21","#e7ac46",.90);
      line(fire?"M33 29 Q36 30 39 34 M45 33 L50 28":"M32.5 27.8 Q36.2 29.5 39 33 M45 33 L50.8 27.3","#431b25",1.8);
      eyes(38.5,34.7,8,.18);
      line("M41 40 Q43.3 37.8 46.2 39.9","#811f2b",1.02);
    });
  }

  function keyKashikeyo(f) {
    return paintKey(62,62,31,57,({c,fill,line,oval,ramp,eyes,grain})=>{
      // Six long serrated screw-pine blades, deliberately uneven in length and angle.
      const fronds=[
        ["M30 35 Q23 16 9 13 L6 14 L8 15 L7 17 L10 18 L9 20 L12 21 L11 23 L16 25 L20 42 Q18 26 18 22 Q24 27 30 35Z","M28 34 Q20 18 9 14"],
        ["M28 32 C22 22 20 12 24 6 L28 3 L27 9 L29 8 L28 13 L30 12 L29 17 L31 16 L31 21 Q33 26 33 33Z","M30 32 Q25 16 27 7"],
        ["M31 34 Q34 16 49 7 L56 5 L51 9 L53 9 L48 13 L49 14 L45 16 L46 18 L42 19 Q38 24 37 32Z","M34 33 Q39 17 52 8"],
        ["M34 32 C40 21 54 17 59 22 L59 27 L57 26 L57 30 L54 28 L55 34 L52 32 L52 37 Q48 26 43 26 Q38 27 35 34Z","M35 32 Q49 19 57 22"],
        ["M25 33 Q18 24 7 28 L3 34 L6 32 L6 34 L9 32 L10 34 L13 32 L15 35 L17 33 Q23 32 27 35Z","M25 33 Q15 26 5 31"],
        ["M27 35 Q26 19 32 10 L36 6 L35 12 L37 11 L35 16 L37 15 L35 20 L36 20 Q34 29 32 34Z","M30 33 Q30 18 35 9"]
      ];
      c.save();
      if(f===1){c.translate(31,54);c.rotate(-.029);c.translate(-31,-54);} if(f===3){c.translate(30,51);c.transform(1.025,0,.017,.89,0,0);c.translate(-30,-51);}
      const [h0,h1]=f===2?["#fbb047","#d47334"]:["#ffd066","#ea9f33"];
      for(let i=0;i<fronds.length;i++){
        const [blade,mid]=fronds[i];
        fill(blade,ramp(11,11,48,33,i%2?"#a7a84d":"#c6aa51","#617d44","#27472e","#173633"));
        grain(blade,130+i,[5,3,54,38],26,i<2?3.8:-3.1,2.9,"#eada70","#213b32");
        line(mid,i%2?"#d8bd65":"#efce66",i===3?.67:.87);
      }
      const body="M9 41 L11 34 L16 29 L23 26 L27 27 L33 25 L38 27 L43 26 L49 31 L53 36 L54 42 L51 48 L46 52 L42 54 L34 55 L28 54 L23 55 L17 52 L12 48Z";
      fill(body,ramp(14,28,49,52,"#cf641d","#e65d1d","#a22a2f","#6f2431"));
      const keys=[
        [15,36,5.1,4.4,-.2],[20,30,5.1,4.1,.24],[28,29,5.6,4.65,-.18],[36,28.6,5.75,4.50,.22],[44,31,5.6,4.4,.31],[50,36,4.3,4.3,.37],
        [13,42,4.1,4.36,-.32],[20,38,6,5,.1],[27,36.4,5.3,5.5,-.19],[35,35.35,5.4,5.3,.13],[43,37,6,5.1,.36],[51,43,4.1,4.6,-.10],
        [16.8,48,4.7,4.4,.14],[23.4,45.9,5.7,5.5,-.17],[31.2,44.25,5.6,5.8,.23],[39.6,44,5.6,5.6,-.19],[46.4,48,4.6,4.65,.18],
        [23,51.2,4.8,3.2,.17],[30.4,51,5.2,3.6,-.12],[38,51,5.2,3.7,.21]
      ];
      for(let i=0;i<keys.length;i++){
        const [x,y,rx,ry,a]=keys[i];c.save();c.translate(x,y);c.rotate(a);c.scale(rx/5,ry/5);
        const d="M-5 -1.15 L-3.2 -4.3 L.6 -5 L4.2 -2.95 L5 .9 L3.4 3.75 L.05 5 L-3.65 3.5Z";
        fill(d,ramp(-3,-4,4,5,i<6?h0:i<12?"#ff9d32":"#fb692d",i<6?h1:i<12?"#f47820":"#e54125","#ac3034"));
        fill("M-4.45 -1.05 L-3.05 -3.87 L.55 -4.62 L2.8 -3.27 L.95 -2.54 L-1.38 -2.8 L-2.67 -.6Z",i<6?"#ffdf82":"#ffc04c");
        fill("M4.13 -2.65 L4.7 .80 L3.09 3.45 L.07 4.63 L-.2 2.9 L1.78 1.3Z",i<7?"#d55c20":"#b8362e");
        grain(d,45+i,[-4,-4,8,8],9,-.56,1.7,"#ffe480","#9a2d27");
        if(![14,15].includes(i)){
          line("M-.95 -.65 L-.23 -1.5 M.92 -.42 L1.65 -1.5 M.3 .8 L1.03 1.4","#a23b22",.46);
        }
        c.restore();
      }
      // Eyes and brows sit on two intact fruit keys, not on a face plate.
      line(f===3?"M28.3 38.1 L33.6 41.3 M39.1 41.1 L46 36.4":"M28.7 37 L33.6 40.6 M39.45 40.5 L45.5 36.8","#4c2122",1.83);
      eyes(33.3,42,7.8,.1);
      line("M35.1 47 Q38.1 48.3 40 46.5","#7d2b25",1.12);
      if(f===2)line("M16 37 L20 39 L18.7 42 L21.8 45","#6f2429",.95);
      c.restore();
    });
  }

  function paintedFruitFrame(type,f){
    const spec=type==="mirus"
      ? { w:64,h:57,ax:31,ay:53,src:[1319,22,757,676],dw:56,dh:45,x:28,ground:.987 }
      : { w:62,h:62,ax:31,ay:57,src:[33,0,1049,724],dw:56,dh:50,x:28,ground:.966 };
    const {w,h,ax,ay,src,dw,dh,x,ground}=spec;
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
    const c=canvas.getContext("2d");c.imageSmoothingQuality="high";
    c.translate(ax,ay);
    if(type==="mirus")c.transform(f===2?1.035:1,0,f===2?-.052:f===1?.035:0,f===2?.929:f===1?.986:1,0,0);
    else c.transform(f===3?1.034:1,0,f===3?.03:f===1?-.035:0,f===3?.865:f===2?.976:1,0,0);
    if(type==="kashikeyo"&&f===2)c.filter="brightness(.89) saturate(.91)";
    c.drawImage(paintedFruitAtlas,...src,-x,-dh*ground,dw,dh);
    const surface={makeTintedCanvas(r,g,b,a){
      const t=document.createElement("canvas");t.width=w;t.height=h;const k=t.getContext("2d");
      k.drawImage(canvas,0,0);k.globalCompositeOperation="source-atop";
      k.fillStyle="rgba("+[r,g,b,a].join(",")+")";k.fillRect(0,0,w,h);return t;
    }};
    return {canvas,surface,w,h,ax,ay};
  }
  let paintedFruitAtlas=null;
  AG.loadPaintedFruitAtlas=async function(){
    await loadSourceRoster();
    if(!AG.paintedFruitSource) return false;
    const img=new Image();img.src=AG.paintedFruitSource;
    try{await img.decode();}catch{console.warn("Painted fruit unavailable; using built-in fruit art.");return false;}
    if(img.naturalWidth!==2172||img.naturalHeight!==724)return false;
    paintedFruitAtlas=img;return true;
  };

  const designSpecs={
    mirihi:{shape:[49,52,24,47],max:[43,43],poses:[[1,1,0,0,0],[.99,.99,-.045,0,0],[1.03,1.019,.028,0,-.1]]},
    ruh:{shape:[78,84,37,78],max:[64,72],poses:[[1,1,0,0,0],[1,.99,.027,0,0],[.99,.95,.061,0,0],[1.01,1.016,-.061,0,0]]},
    bilamagu:{shape:[54,63,27,58],max:[44,53],poses:[[1,1,0,0,0],[1,.987,.044,0,0],[1.023,1.008,-.068,0,0]]},
    banbukeyo:{shape:[69,77,33,71],max:[59,65],poses:[[1,1,0,0,0],[1,.993,.026,0,0],[1.026,1.028,-.041,0,0]]},
    dhunburi:{shape:[55,54,27,49],max:[46,44],poses:[[1,1,0,0,0],[1.013,.991,.035,0,0],[1.039,.964,-.04,0,0]]}
  };
  const sourceRoster=new Map();
  async function loadSourceRoster(){
    await Promise.all(Object.entries(AG.sourceRosterData||{}).map(async ([id,entry])=>{
      if(!Object.hasOwn(designSpecs,id))return;
      const img=new Image();img.src=entry.url;
      try{await img.decode();}catch{console.warn("Could not decode painted plant: "+id);return;}
      const [sx,sy,sw,sh]=entry.rect;
      if(sx<0||sy<0||sw<=0||sh<=0||sx+sw>img.naturalWidth||sy+sh>img.naturalHeight)return;
      sourceRoster.set(id,{img,rect:entry.rect});
    }));
  }
  function sourcePlant(id,f){
    const {shape,max,poses}=designSpecs[id],{img,rect}=sourceRoster.get(id);
    const [w,h,ax,ay]=shape,[sx,sy,sw,sh]=rect,[px,py,shear,x,y]=poses[f];
    const scale=Math.min(max[0]/sw,max[1]/sh),dw=sw*scale,dh=sh*scale;
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
    const c=canvas.getContext("2d");c.imageSmoothingQuality="high";
    c.translate(ax+x,ay+y);
    c.transform(px,0,shear,py,0,0);
    if(id==="mirihi"&&f===2)c.filter="brightness(1.085) saturate(1.08)";
    if(id==="dhunburi"&&f>0)c.filter=f===2?"brightness(1.14) saturate(1.28)":"brightness(1.075) saturate(1.14)";
    c.drawImage(img,sx,sy,sw,sh,-dw/2,-dh+1,dw,dh);
    if(id==="dhunburi"&&f>0){
      c.filter="none";c.globalCompositeOperation="source-atop";
      const cx=dw*.12,cy=-dh*.29,rad=dw*.45;
      const light=c.createRadialGradient(cx,cy,0,cx,cy,rad);
      light.addColorStop(0,f===2?"rgba(255,166,50,.86)":"rgba(255,149,39,.45)");
      light.addColorStop(.42,f===2?"rgba(241,97,20,.44)":"rgba(250,102,31,.18)");
      light.addColorStop(1,"rgba(220,64,14,0)");
      c.fillStyle=light;c.fillRect(cx-rad,cy-rad,rad*2,rad*2);
    }
    const surface={makeTintedCanvas(r,g,b,a){
      const t=document.createElement("canvas");t.width=w;t.height=h;const ctx=t.getContext("2d");
      ctx.drawImage(canvas,0,0);ctx.globalCompositeOperation="source-atop";
      ctx.fillStyle="rgba("+[r,g,b,a].join(",")+")";ctx.fillRect(0,0,w,h);return t;
    }};
    return {canvas,surface,w,h,ax,ay};
  }
  const sourceOr=(id,builders)=>sourceRoster.has(id)?builders.map((_,index)=>sourcePlant(id,index)):builders.map(make=>make());

  AG.buildSprites = function () {
    /* Plants that have a rig draw from it, so their old painted-atlas frames are never shown.
       Keep the frame count (rig.js swaps in one static frame per slot) and skip the build. */
    const rigged = id => !!(AG.RIGS && AG.RIGS[id]);
    const slots = (id, n, build) => rigged(id) ? new Array(n).fill(null) : build();
    const plants = {
      mirihi:    slots("mirihi", 3, () => sourceOr("mirihi",[()=>livelyMirihi(0), ()=>livelyMirihi(1), ()=>livelyMirihi(2)])),
      ruh:       slots("ruh", 4, () => sourceOr("ruh",[()=>livelyRuh(0), ()=>livelyRuh(1), ()=>livelyRuh(2), ()=>livelyRuh(3)])),
      kashikeyo: slots("kashikeyo", 4, () => paintedFruitAtlas ? [0,1,2,3].map(f=>paintedFruitFrame("kashikeyo",f)) : [keyKashikeyo(0), keyKashikeyo(1), keyKashikeyo(2), keyKashikeyo(3)]),
      bilamagu:  slots("bilamagu", 3, () => sourceOr("bilamagu",[()=>livelyBilamagu(0), ()=>livelyBilamagu(1), ()=>livelyBilamagu(2)])),
      mirus:     slots("mirus", 3, () => paintedFruitAtlas ? [0,1,2].map(f=>paintedFruitFrame("mirus",f)) : [keyMirus(0), keyMirus(1), keyMirus(2)]),
      banbukeyo: slots("banbukeyo", 3, () => sourceOr("banbukeyo",[()=>livelyBanbukeyo(0), ()=>livelyBanbukeyo(1), ()=>livelyBanbukeyo(2)])),
      dhunburi:  slots("dhunburi", 3, () => sourceOr("dhunburi",[()=>livelyDhunburi(0), ()=>livelyDhunburi(1), ()=>livelyDhunburi(2)])),
      /* Kaashi only has its painted rig (src/rigs/kaashi.js); the Kashikeyo keys stand in if it fails to load. */
      kaashi:    slots("kaashi", 3, () => [keyKashikeyo(0), keyKashikeyo(1), keyKashikeyo(2)])
    };
    /* Add hit flash tint to every plant frame */
    Object.keys(plants).forEach(function (k) {
      plants[k].forEach(function (sp) {
        if (!sp) return;
        sp.flash = sp.surface.makeTintedCanvas(255, 250, 225, 0.55);
      });
    });

    const spirits = {
      kuda_fureytha:     [0, 1, 2].map(function (f) { return addCombatTints(buildKudaFureytha(f)); }),
      /* 0..2 with tooth-sack, 3..5 sack burst (full walk & attack!) */
      santhi_mariyambu:  [0, 1, 2].map(function (f) { return addCombatTints(buildSanthiMariyambu(f, true)); })
        .concat([0, 1, 2].map(function (f) { return addCombatTints(buildSanthiMariyambu(f, false)); })),
      kashi_handi:       [0, 1, 2, 3].map(function (f) { return addCombatTints(buildKashiHandi(f)); }),
      /* 0: glideA, 1: glideB, 2: straight-line dash, 3: strike */
      vigani:            [0, 1, 2, 3].map(function (f) { return addCombatTints(buildVigani(f)); }),
      foolhu_dhigu_handi:[0, 1, 2, 3].map(function (f) { return addCombatTints(buildFoolhuDhiguHandi(f)); }),
      safaru_kaiydha:    [0, 1, 2, 3].map(function (f) { return addCombatTints(buildSafaruKaiydha(f)); }),
      /* 0..2 armored coral crust, 3..5 armor cracked off (full walk & smash!) */
      bodu_fureytha:     [0, 1, 2].map(function (f) { return addCombatTints(buildBoduFureytha(f, true)); })
        .concat([0, 1, 2].map(function (f) { return addCombatTints(buildBoduFureytha(f, false)); }))
    };

    const atlas = {
      plants: plants,
      spirits: spirits,
      proj: buildProjectiles(),
      iru: [buildIruOrb(0), buildIruOrb(1)],
      gaadiyaa: [buildGaadiyaa(0), buildGaadiyaa(1)],
      props: buildWorldProps()
    };

    AG.Sprites = atlas;
    return atlas;
  };
})(window);
