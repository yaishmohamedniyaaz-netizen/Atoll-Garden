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
    /* Traditional Maldivian Gaadiyaa island wagon (Fuvahmulah/island anatomy):
       flat wooden plank load bed aligned between two large spoked iron wheels,
       loaded with kaashi & kurumba coconuts, and a long front steering tiller bar.
       56x40, anchor (24, 36) */
    return makeSprite(56, 40, 24, 36, "#1c130d", function (s) {
      function drawIronWheel(cx, cy, rOuter, rInner, spokeCount, angleOffset, isFar) {
        const ramp = isFar ? ["#1b2228", "#2d3740", "#495763"] : PAL.iron;
        /* Radial forged-iron spokes (open transparent gaps between spokes!) */
        for (let i = 0; i < spokeCount; i++) {
          const ang = angleOffset + (i * Math.PI * 2) / spokeCount;
          const ex = cx + Math.cos(ang) * (rInner + 0.5);
          const ey = cy + Math.sin(ang) * (rInner + 0.5);
          const spCol = isFar ? "#2d3740" : (Math.sin(ang) < 0 ? "#738694" : "#3a4652");
          s.line(cx, cy, ex, ey, spCol, 0);
        }
        /* Hollow circular wrought-iron outer tire & rim */
        const x0 = Math.max(1, Math.floor(cx - rOuter));
        const x1 = Math.min(s.w - 2, Math.ceil(cx + rOuter));
        const y0 = Math.max(1, Math.floor(cy - rOuter));
        const y1 = Math.min(s.h - 2, Math.ceil(cy + rOuter));
        for (let py = y0; py <= y1; py++) {
          const dy = py - cy;
          for (let px = x0; px <= x1; px++) {
            const dx = px - cx;
            const d = Math.hypot(dx, dy);
            if (d <= rOuter && d >= rInner) {
              const lit = (-dx * 0.55 - dy * 0.72) / Math.max(1, rOuter);
              const t = Math.max(0, Math.min(1, 0.48 + lit * 0.48));
              s.rampPx(px, py, t, ramp);
            }
          }
        }
        /* Central forged-iron axle hub */
        s.shadedEllipse(cx, cy, isFar ? 2.0 : 2.6, isFar ? 2.0 : 2.6, ramp);
        if (!isFar) {
          s.px(cx - 1, cy - 1, "#d9e6ee");
          s.px(cx, cy, "#e8c47a");
        }
      }

      const a0 = frame === 1 ? Math.PI / 8 : 0;

      /* 1. Far-side large iron spoked wheel peeking cleanly behind bed (3/4 depth) */
      drawIronWheel(16, 23, 8.0, 6.2, 6, a0 + 0.25, true);

      /* 2. Iron axle bar connecting the two wheel hubs beneath wooden platform */
      s.line(16, 23, 24, 26, "#2c363e", 1.2);

      /* 3. Long front wooden steering bar (tiller) jutting forward down the lane */
      s.rect(32, 22, 5, 4, "#3a4650");
      s.px(34, 23, "#9eb0bd");
      s.capsule(35, 23, 51, 15, 1.45, 1.15, PAL.woodTeak);
      /* T-bar steering grip at front tip */
      s.line(49, 13, 53, 17, "#4d2c19", 1.0);
      s.line(49, 13, 52, 16, "#cfa06e", 0);

      /* 4. Flat wooden plank load bed aligned with wheel centers */
      s.rect(6, 17, 29, 2, "#55331e");
      s.line(6, 17, 34, 17, "#a97246", 0);
      s.poly([[5, 19], [34, 19], [36, 23], [7, 23]], PAL.woodTeak, [-0.2, -0.8]);
      s.line(6, 20, 34, 20, "#3d2213", 0);
      s.line(7, 21, 35, 21, "#cfa06e", 0);

      /* 5. Island cargo piled on bed: russet Kaashi coconuts + green Kurumba + coir lashings */
      s.shadedEllipse(13, 16, 4.3, 3.8, PAL.kaashi);
      s.shadedEllipse(21, 16, 4.6, 4.0, PAL.kaashi);
      s.shadedEllipse(28, 16, 4.4, 3.9, PAL.kaashi);
      s.shadedEllipse(17, 11, 4.2, 3.8, PAL.kaashi);
      s.shadedEllipse(25, 12, 4.1, 3.8, PAL.kurumba);
      s.px(23, 10, "#e8ffbd");
      s.line(10, 21, 18, 12, "#d4b483", 0);
      s.line(21, 21, 29, 13, "#d4b483", 0);

      /* 6. Heavy side timber beam, rear push rail, stakes & lacquer stripe */
      s.poly([[6, 22], [36, 22], [36, 26], [6, 26]], PAL.woodTeak);
      s.line(8, 24, 34, 24, "#b53928", 0);
      s.px(11, 24, "#e8b43c");
      s.px(29, 24, "#e8b43c");
      s.px(32, 24, "#e8b43c");
      s.rect(5, 14, 2, 11, "#7e4f2e");
      s.px(5, 14, "#cfa06e");
      s.rect(3, 15, 2, 3, "#55331e");
      s.rect(33, 15, 2, 10, "#7e4f2e");
      s.px(33, 15, "#cfa06e");

      /* 7. Hero near-side large spoked iron wheel mounted squarely beside bed */
      drawIronWheel(24, 26, 9.0, 7.0, 8, a0, false);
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
  AG.buildSprites = function () {
    const plants = {
      mirihi:    [buildMirihi(0), buildMirihi(1), buildMirihi(2)],
      ruh:       [buildDhivehiRuh(0), buildDhivehiRuh(1), buildDhivehiRuh(2), buildDhivehiRuh(3)],
      kashikeyo: [buildKashikeyo(0), buildKashikeyo(1), buildKashikeyo(2), buildKashikeyo(3)],
      bilamagu:  [buildBilamagu(0), buildBilamagu(1), buildBilamagu(2)],
      mirus:     [buildGitheyoMirus(0), buildGitheyoMirus(1), buildGitheyoMirus(2)],
      banbukeyo: [buildBanbukeyo(0), buildBanbukeyo(1), buildBanbukeyo(2)],
      dhunburi:  [buildDhunburi(0), buildDhunburi(1), buildDhunburi(2)]
    };
    /* Add hit flash tint to every plant frame */
    Object.keys(plants).forEach(function (k) {
      plants[k].forEach(function (sp) {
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

    if (AG.applyInkCharacters) AG.applyInkCharacters(plants, spirits);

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
