/* Rig registry: plugs every registered rig into the game.
   - world3d.js draws a plant with its rig when AG.RIGS[type] exists.
   - Seed cards and the placement ghost get a still frame from the rig.
   Load order: rig-kit.js, rigs/*.js, then this file. */
(function (global) {
  "use strict";
  const AG = global.AtollGarden || (global.AtollGarden = {});

  function staticFrame(def) {
    const b = def.box, c = document.createElement("canvas");
    c.width = b.w; c.height = b.h;
    def.draw(c.getContext("2d"), b.ax, b.ay, 1, { animState: "idle", bobPhase: 0, hitFlash: 0 }, 0.4);
    return { canvas: c, w: b.w, h: b.h, ax: b.ax, ay: b.ay, flash: c, surface: null };
  }

  const origBuild = AG.buildSprites;
  if (typeof origBuild === "function") {
    AG.buildSprites = function () {
      const atlas = origBuild.apply(this, arguments);
      Object.keys(AG.RIGS || {}).forEach(id => {
        if (!atlas.plants[id]) return;
        const f = staticFrame(AG.RIGS[id]);
        atlas.plants[id] = atlas.plants[id].map(() => f);
      });
      return atlas;
    };
  }

  AG.drawRigPreview = function (ctx, id, x, y, scale, pose, t) {
    const pl = Object.assign({ animState: "idle", bobPhase: 0, hitFlash: 0 }, pose || {});
    AG.RIGS[id].draw(ctx, x, y, scale, pl, t || 0);
  };
})(window);
