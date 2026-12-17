/* A single, optional sight gag on the beach. Use the game's clock, character
   rigs and attack timing. Nothing on the title enters the live garden. */
(function (AG) {
  "use strict";
  const ctx = document.getElementById("landing-cast").getContext("2d");
  const lead = AG.Motion.profile("kuda_fureytha").lead;
  let impact = -Infinity, last = -Infinity, sounding = false, still = false;

  AG.nudgeLanding = function (time) {
    if (time - impact < .55) return;
    impact = time + lead;
    sounding = true;
  };

  function shadow(x,y,w,h) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(w,h);
    const g = ctx.createRadialGradient(0,0,.05,0,0,1);
    g.addColorStop(0,"#5b281fb8");
    g.addColorStop(.62,"#71351d66");
    g.addColorStop(1,"#a6522000");
    ctx.fillStyle = g;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }

  function sparks(age) {
    const u = age / .31;
    if (u < 0 || u >= 1) return;
    ctx.save();
    ctx.translate(309,122);
    ctx.globalAlpha = 1 - u*u;
    ctx.lineJoin = "round";
    ctx.fillStyle = "#fff791";
    ctx.strokeStyle = "#9b4415";
    ctx.lineWidth = 2.5;
    for (const angle of [-1.05,-.44,.24,.85]) {
      ctx.save();
      ctx.rotate(angle);
      ctx.translate(0,-13 - 45*(2*u-u*u));
      ctx.scale(1-u*.75,1-u*.75);
      ctx.beginPath();
      ctx.moveTo(0,7);
      ctx.lineTo(-5,-10);
      ctx.lineTo(2,-7);
      ctx.lineTo(5,-18);
      ctx.lineTo(6,-2);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  AG.drawLanding = function (time, quiet) {
    if (quiet && still) return;
    if (!quiet && !still && time >= last && time-last < 1/30) return;
    still = quiet;
    last = time;
    if (quiet) { impact = -Infinity; sounding = false; }
    const t = quiet ? .8 : time;
    const age = time - impact;
    if (sounding && age >= 0) {
      sounding = false;
      AG.Audio.playCoconutHit(false);
    }
    const spring = age >= 0 && age < .5 ? Math.exp(-9*age)*Math.sin(26*age) : 0;
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,530,240);
    shadow(132,193,105,20);
    shadow(265,212,70,15);
    shadow(396,192,101,24);
    AG.drawRigPreview(ctx,"mirihi",132,193,4.1,{bobPhase:1.1},t,quiet);
    AG.drawSpiritPreview(ctx,"kuda_fureytha",405,195,4.48,{
      wx:0, walkDist:0, gaitSpeed:0, animSeed:1.1,
      contactIn:Math.max(0,-age),
      attackAnim:age < 0 ? 0 : Math.max(0,AG.Motion.release-age*1.9),
      hitFlash:age < .04 ? 0 : Math.max(0,.14-age)
    },t,quiet);
    ctx.save();
    ctx.translate(265,210);
    ctx.rotate(-.085*spring);
    ctx.scale(1+.09*spring,1-.09*spring);
    AG.drawRigPreview(ctx,"kaashi",0,0,3.15,{bobPhase:2.9},t,quiet);
    ctx.restore();
    sparks(age);
  };
})(window.AtollGarden);
