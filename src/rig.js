/* Rig registry: plugs every registered rig into the game.
   - world3d.js draws a plant with its rig when AG.RIGS[type] exists.
   - Portraits and placement ghosts draw directly from the rig.
   - The atlas keeps stills and hit flashes for sprite consumers.
   Load order: rig-kit.js, rigs/*.js, then this file. */
(function (global) {
  "use strict";
  const AG = global.AtollGarden || (global.AtollGarden = {});

  function staticFrame(id) {
    const b = AG.RIGS[id].box, c = document.createElement("canvas");
    c.width = b.w; c.height = b.h;
    AG.drawRigPreview(c.getContext("2d"), id, b.ax, b.ay, 1, null, 0.4);
    const flash = document.createElement("canvas");
    flash.width = b.w; flash.height = b.h;
    const fx = flash.getContext("2d");
    fx.drawImage(c, 0, 0);
    fx.globalCompositeOperation = "source-atop";
    fx.fillStyle = "rgba(255,255,255," + AG.RigKit.HIT_TINT + ")";
    fx.fillRect(0, 0, b.w, b.h);
    return { canvas: c, w: b.w, h: b.h, ax: b.ax, ay: b.ay, flash, surface: null };
  }

  const origBuild = AG.buildSprites;
  if (typeof origBuild === "function") {
    AG.buildSprites = function () {
      const atlas = origBuild.apply(this, arguments);
      Object.keys(AG.RIGS || {}).forEach(id => {
        if (!atlas.plants[id]) return;
        const f = staticFrame(id);
        atlas.plants[id] = atlas.plants[id].map(() => f);
      });
      return atlas;
    };
  }

  AG.drawRigPreview = function (ctx, id, x, y, scale, pose, t = 0, quiet = false) {
    const def = AG.PLANT_DEFS?.[id];
    const hp = def?.hp ?? 1;
    const pl = Object.assign({
      animState: "idle", animTimer: 0, windupTimer: 0, burstLeft: 0,
      bobPhase: 0, hitFlash: 0, hp, maxHp: hp, fuseTimer: def?.fuseTime ?? 0
    }, pose);
    AG.RIGS[id].draw(ctx, x, y, scale, pl, t, quiet);
  };
})(window);
