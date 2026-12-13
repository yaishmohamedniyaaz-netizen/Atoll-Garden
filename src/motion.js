/* Shared visual timing. Simulation owns every deadline and outcome.
   No DOM, clocks, random numbers, mutation of combat state or per-frame history. */
(function (AG) {
  "use strict";
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => { const u = clamp(x); return u * u * (3 - 2 * u); };
  const release = 0.28;
  const base = Object.freeze({ weight: 1, lead: 0.15, fall: 0.59, bounce: 1 });
  // Weight damps recoil; lead is seconds before contact. Bounce affects the live idle clock.
  const profiles = {
    mirihi: { bounce: 1.5, cue: "bloom", prepare: 0.32 }, ruh: { weight: 1.2, bounce: 0.8 },
    bilamagu: { bounce: 1.2, cue: "flick" }, kashikeyo: { weight: 1.35, bounce: 0.55 },
    kaashi: { weight: 1.7, bounce: 0.4 }, banbukeyo: { weight: 1.5, bounce: 0.65 },
    dhunburi: { bounce: 1.35 }, mirus: { bounce: 1.5 },
    kuda_fureytha: { weight: 0.85, lead: 0.12, fall: 0.49 },
    santhi_mariyambu: { weight: 1.2, lead: 0.19 },
    kashi_handi: { weight: 0.9, lead: 0.11, fall: 0.51 },
    vigani: { lead: 0.14, fall: 0.55 },
    foolhu_dhigu_handi: { weight: 1.25, lead: 0.21, fall: 0.72 },
    safaru_kaiydha: { weight: 1.8, lead: 0.23, fall: 0.8 },
    bodu_fureytha: { weight: 2, lead: 0.24, fall: 0.82 }
  };
  for (const id of Object.keys(profiles)) profiles[id] = Object.freeze({ ...base, ...profiles[id] });
  const profile = id => profiles[id] || base;

  function phase(id, t, seed, rate) {
    const a = t * 1.7 * rate + seed * 2.3;
    // Vary spacing within the same loop, so cached and detailed poses sample the same phase.
    return a + profile(id).bounce * (0.19 * Math.sin(a) + 0.075 * Math.sin(a * 0.53 + seed));
  }

  function contact(e, spec) {
    if (e.dying || e.stunTimer > 0) return 0;
    if (e.attackAnim > 0) {
      const u = 1 - clamp(e.attackAnim / release);
      return 1 - smooth((u - 0.1) / 0.9);
    }
    if (!(e.contactIn > 0)) return 0;
    const u = clamp(1 - e.contactIn / spec.lead);
    return u < 0.55 ? -0.23 * smooth(u / 0.55) : -0.23 + 1.23 * smooth((u - 0.55) / 0.45);
  }

  function hit(e, opts, damage) {
    if (opts.burnTick) return; // burn ticks do not restart the physical hit
    e.hitFlash = 0.16;
    e.hitPower = opts.isChili || opts.isDhunburi ? 1.45 :
      opts.slowDuration ? 0.6 : Math.min(1.4, 0.56 + damage / 115);
  }

  function ghost(e, ash) {
    // Snapshot the last stride. Omitting walkDist selects the gallery's walking clock.
    return { type: e.type, wx: e.wx, wz: e.wz, animSeed: e.animSeed, armor: e.armor,
      maxArmor: e.maxArmor, hasVaulted: e.hasVaulted, speed: e.speed, walkDist: e.walkDist || 0, gaitSpeed: e.gaitSpeed || 0,
      dying: 0.001, ash, duration: ash ? 1.65 + 0.24 * (0.5 + 0.5 * Math.sin(e.wx * 2.2 + (e.animSeed || 0))) : profile(e.type).fall };
  }

  function defeat(m, e, quiet) {
    const d = e.dying;
    if (!d) return;
    m.alpha = 1 - smooth((d - 0.68) / 0.32);
    if (quiet || e.ash) return;
    const fall = smooth((d - 0.13) / 0.53);
    const kick = Math.sin(Math.PI * clamp(d / 0.48));
    const land = Math.sin(Math.PI * clamp((d - 0.55) / 0.25));
    const body = m.body;
    body.angle += 0.21 * kick + 0.89 * fall;
    body.y += 3 * fall - 3.5 * kick;
    body.sy -= 0.28 * fall + 0.14 * land;
    body.sx += 0.1 * land;
    body.x += 5 * fall + 3 * kick;
  }

  // Release-driven producers/shooters are already firing when animTimer starts.
  function action(id, p) {
    const cue = profile(id).cue;
    if (cue === "flick") return (1 - p) ** 2 * Math.cos(6 * p);
    if (cue === "bloom") return p < 0.1 ? -0.54 + 1.54 * smooth(p / 0.1) : 1 - smooth((p - 0.1) / 0.9);
    return null;
  }
  function prepare(id, pl, quiet) {
    if (quiet || pl.paintRest || pl.animTimer > 0 || !(pl.cooldown > 0)) return 0;
    const lead = profile(id).prepare;
    if (lead) return -0.54 * smooth(1 - pl.cooldown / lead);
    return 0;
  }
  AG.Motion = { clamp, smooth, release, profile, phase, contact, hit, ghost, defeat, action, prepare };
})(window.AtollGarden);
