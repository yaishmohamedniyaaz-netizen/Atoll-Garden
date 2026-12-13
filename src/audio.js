/* ==========================================================================
   Faiypilaaveli vs Handithah — Procedural Maldivian Sound & Bodu Beru Web Audio Engine
   Zero external audio assets; unlocks cleanly on user interaction.
   ========================================================================== */

(function (global) {
  "use strict";

  const AG = (global.AtollGarden = global.AtollGarden || {});

  const AudioEngine = {
    ctx: null,
    enabled: true,
    unlocked: false,
    lastPlayed: Object.create(null),

    ensure: function () {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        try {
          this.ctx = new AC();
        } catch (_err) {
          return null;
        }
      }
      if (this.ctx && !this.bus) this.buildBus(this.ctx);
      /* iOS also reports "interrupted" after a call or the app switcher: resume any non-running state. */
      if (this.ctx && this.ctx.state !== "running" && this.ctx.state !== "closed") {
        this.ctx.resume().catch(function () {});
      }
      this.unlocked = true;
      return this.ctx;
    },

    /* iPhone: Web Audio follows the ring/silent switch unless the page asks for media playback.
       audioSession (Safari 16.4+) does that directly; on older iOS a silent looping <audio>
       element moves the page into the playback category. Both must start from a tap. */
    primed: false,
    primeMobile: function () {
      const ac = this.ctx;
      try {
        if (global.navigator && global.navigator.audioSession) global.navigator.audioSession.type = "playback";
      } catch (_err) {}
      if (ac) {
        try {
          const buf = ac.createBuffer(1, 1, 22050);
          const src = ac.createBufferSource();
          src.buffer = buf; src.connect(ac.destination); src.start(0);
        } catch (_err) {}
      }
      if (!this.keepAlive && global.Audio) {
        try {
          const rate = 8000, n = 800, b = new ArrayBuffer(44 + n), v = new DataView(b);
          const w = function (o, str) { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
          w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVE"); w(12, "fmt ");
          v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
          v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
          w(36, "data"); v.setUint32(40, n, true);
          for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
          let bin = ""; const u = new Uint8Array(b);
          for (let i = 0; i < u.length; i++) bin += String.fromCharCode(u[i]);
          const el = new global.Audio("data:audio/wav;base64," + global.btoa(bin));
          el.loop = true; el.volume = 0.01; el.setAttribute("playsinline", "");
          this.keepAlive = el;
        } catch (_err) {}
      }
      if (this.keepAlive && this.keepAlive.paused) {
        const p = this.keepAlive.play();
        if (p && p.catch) p.catch(function () {});
      }
      this.primed = true;
    },
    keepAlive: null,

    /* Full-range master bus: everything feeds a gentle glue compressor; a short coral-courtyard
       reverb gives hits a room, and a sub-bass shelf lets drums thump on phones with decent speakers. */
    bus: null,
    buildBus: function (ac) {
      try {
        const comp = ac.createDynamicsCompressor();
        comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 3.2;
        comp.attack.value = 0.004; comp.release.value = 0.22;
        const master = ac.createGain(); master.gain.value = 0.95;
        const lowShelf = ac.createBiquadFilter(); lowShelf.type = "lowshelf"; lowShelf.frequency.value = 110; lowShelf.gain.value = this.classicMix ? 4 : 0;
        const air = ac.createBiquadFilter(); air.type = "highshelf"; air.frequency.value = 7000; air.gain.value = this.classicMix ? 3 : 1;
        const dry = ac.createGain(); dry.gain.value = 1;
        const verb = ac.createConvolver();
        const len = Math.floor(ac.sampleRate * 1.25);
        const ir = ac.createBuffer(2, len, ac.sampleRate);
        for (let c = 0; c < 2; c++) {
          const d = ir.getChannelData(c);
          for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
        }
        verb.buffer = ir;
        const wet = ac.createGain(); wet.gain.value = this.classicMix ? .16 : .085;
        dry.connect(lowShelf); lowShelf.connect(air); air.connect(comp);
        dry.connect(verb); verb.connect(wet); wet.connect(comp);
        comp.connect(master); master.connect(ac.destination);
        this.bus = dry;
        this.master = master;
      } catch (_err) {
        this.bus = ac.destination;
      }
    },
    out: function () {
      return this.bus || (this.ctx && this.ctx.destination);
    },

    canPlay: function (key, minGap) {
      if (!this.enabled || !this.unlocked) return false;
      const ac = this.ensure();
      if (!ac) return false;
      const now = ac.currentTime;
      const prev = this.lastPlayed[key];
      if (prev !== undefined && now - prev < minGap) return false;
      this.lastPlayed[key] = now;
      /* fresh pitch for this one sound; reset after it is scheduled so music stays in tune */
      this.pv = 0.95 + Math.random() * 0.1;
      const self = this;
      Promise.resolve().then(function () { self.pv = 1; });
      return true;
    },

    unlock: function () {
      if (!this.ensure()) return;
      this.primeMobile();
    },

    toggle: function () {
      this.enabled = !this.enabled;
      if (this.enabled) {
        this.ensure();
        this.playIruCollect();
      } else {
        this.stopAmbience();
        if (this.keepAlive) this.keepAlive.pause();
      }
      return this.enabled;
    },

    pv: 1,
    tone: function (f0, f1, dur, type, vol, delay) {
      const ac = this.ensure();
      if (!ac) return;
      f0 *= this.pv; if (f1) f1 *= this.pv;
      const now = ac.currentTime + (delay || 0);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(f0, now);
      if (f1 && f1 !== f0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(25, f1), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol || 0.08, now + Math.min(0.015, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.out());
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },

    noiseBurst: function (dur, bandFreq, qVal, vol, delay, ftype) {
      const ac = this.ensure();
      if (!ac) return;
      const now = ac.currentTime + (delay || 0);
      try {
        const len = Math.max(64, Math.floor(ac.sampleRate * dur));
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        const src = ac.createBufferSource();
        src.buffer = buf;
        const filt = ac.createBiquadFilter();
        filt.type = ftype || "bandpass";
        filt.frequency.setValueAtTime((bandFreq || 800) * this.pv, now);
        filt.Q.setValueAtTime(qVal || 1.4, now);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol || 0.1, now + Math.min(0.02, dur * 0.2));
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(filt);
        filt.connect(g);
        g.connect(this.out());
        src.start(now);
        src.stop(now + dur + 0.02);
      } catch (_err) {}
    },

    /* Warm low-mid Bodu Beru coconut-wood hand drum hit */
    boduBeruBeat: function (pitch, vol, delay) {
      const p = pitch || 105;
      this.tone(p * 1.45, p * 0.68, 0.19, "sine", vol || 0.11, delay);
      this.tone(p * 2.1, p * 0.9, 0.07, "triangle", (vol || 0.11) * 0.45, delay);
      this.tone(p * 0.62, p * 0.4, 0.24, "sine", (vol || 0.11) * 0.7, delay);
      this.noiseBurst(0.025, 3200, 0.9, (vol || 0.11) * 0.35, delay);
    },

    /* Formant "voice": a buzzy saw through vowel filters, gliding from one vowel to
       another with a wobble. Gives the spirits PvZ-style groans and moans. */
    voice: function (f0, f1, dur, vowelA, vowelB, vol, delay, wobble) {
      const ac = this.ensure();
      if (!ac) return;
      const now = ac.currentTime + (delay || 0);
      try {
        const osc = ac.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(f0 * this.pv, now);
        osc.frequency.linearRampToValueAtTime(f1 * this.pv, now + dur);
        const lfo = ac.createOscillator(); lfo.frequency.value = wobble || 5.5;
        const lg = ac.createGain(); lg.gain.value = f0 * 0.035;
        lfo.connect(lg); lg.connect(osc.frequency);
        const env = ac.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(vol, now + dur * 0.25);
        env.gain.setValueAtTime(vol, now + dur * 0.6);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        for (let k = 0; k < 3; k++) {
          const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 7 + k * 2;
          bp.frequency.setValueAtTime(vowelA[k], now);
          bp.frequency.linearRampToValueAtTime(vowelB[k], now + dur);
          const g = ac.createGain(); g.gain.value = [1, 0.55, 0.25][k];
          osc.connect(bp); bp.connect(g); g.connect(env);
        }
        env.connect(this.out());
        osc.start(now); lfo.start(now);
        osc.stop(now + dur + 0.05); lfo.stop(now + dur + 0.05);
      } catch (_err) {}
    },

    /* Deep sub thud for heavy impacts (felt more than heard). */
    sub: function (f, dur, vol, delay) {
      this.tone(f || 62, (f || 62) * 0.55, dur || 0.3, "sine", vol || 0.14, delay);
    },
    /* Sparkly high air for magic and pickups. */
    shimmer: function (vol, delay) {
      this.noiseBurst(0.18, 9000, 0.7, vol || 0.03, delay, "highpass");
    },

    playPlant: function () {
      if (!this.canPlay("plant", 0.06)) return;
      if (this.refined) {
        this.noiseBurst(.095, 1450, .75, .064, 0);
        this.noiseBurst(.13, 2600, .83, .038, .052);
      } else this.boduBeruBeat(92, 0.085, 0);
      this.tone(175, 118, 0.09, "triangle", 0.085, 0);
      this.tone(360, 560, 0.09, "sine", 0.055, 0.03);
      if (!this.refined) this.sub(70, 0.22, 0.12, 0);
      this.noiseBurst(0.14, 600, 0.9, 0.07, 0.01, "lowpass");
    },

    playUproot: function () {
      if (!this.canPlay("uproot", 0.06)) return;
      /* hoe bites the sand, roots tear, a soft pop as the plant comes free */
      this.noiseBurst(0.07, 1800, 1.4, 0.08, 0);
      this.tone(240, 120, 0.11, "triangle", 0.07, 0.02);
      this.noiseBurst(0.18, 520, 0.8, 0.07, 0.05, "lowpass");
      this.tone(380, 760, 0.07, "sine", 0.04, 0.17);
    },

    playCoconutThrow: function (heavy) {
      if (!this.canPlay("coco", 0.14)) return;
      /* fwip of the lob plus a little air */
      this.tone(heavy ? 220 : 320, heavy ? 130 : 440, 0.09, "triangle", heavy ? 0.07 : 0.045, 0);
      this.noiseBurst(0.12, heavy ? 900 : 1500, 0.9, heavy ? 0.05 : 0.035, 0);
    },

    playCoconutHit: function (heavy) {
      if (!this.canPlay("cocohit", 0.09)) return;
      /* Crisp hollow woody coconut THOCK! */
      this.tone(heavy ? 180 : 280, heavy ? 74 : 115, 0.11, "triangle", heavy ? 0.11 : 0.065, 0);
      this.tone(heavy ? 480 : 620, 210, 0.045, "sine", 0.04, 0);
      this.noiseBurst(0.05, heavy ? 1400 : 2200, 1.6, heavy ? 0.06 : 0.04, 0);
      if (this.refined) {
        this.noiseBurst(heavy ? .135 : .095, 880, .9, .047, .016);
        this.tone(heavy ? 260 : 350, heavy ? 420 : 560, .055, "sine", .026, .024);
      } else if (heavy) this.sub(58, 0.2, 0.1, 0);
    },

    playSourSplash: function () {
      if (!this.canPlay("sour", 0.16)) return;
      /* wet squelch of sour lime juice */
      this.noiseBurst(0.1, 1100, 2.2, 0.06, 0);
      this.tone(420, 740, 0.08, "sine", 0.045, 0);
      this.tone(580, 310, 0.11, "triangle", 0.045, 0.04);
      this.noiseBurst(0.06, 3200, 3, 0.025, 0.05);
    },

    playChiliBlast: function () {
      if (!this.canPlay("chili", 0.14)) return;
      this.noiseBurst(0.11, 1300, 1.5, 0.075, 0);
      this.tone(360, 180, 0.09, "sawtooth", 0.03, 0);
      if (this.refined) {
        // Keep the chili ignition. Sweep upward through the noise bands instead
        // of firing the separate Dhunburi explosion at the same instant.
        this.tone(205, 87, .22, "triangle", .108, .008);
        for (let i = 0; i < 5; i++) {
          this.noiseBurst(.52, 380 + 260*i, .74, .14 - .014*i, .067*i);
          this.noiseBurst(.048, 2300 + 370*i, 1.3, .042 - .005*i, .21 + .121*i);
        }
      }
    },

    playBreadfruitLob: function () {
      if (!this.canPlay("lob", 0.18)) return;
      this.tone(200, 350, 0.13, "sine", 0.045, 0);
      this.noiseBurst(0.2, 700, 0.7, 0.05, 0, "lowpass");
    },

    playBreadfruitSmash: function () {
      if (!this.canPlay("smash", 0.12)) return;
      this.boduBeruBeat(92, 0.11, 0);
      this.noiseBurst(0.12, 420, 1.2, 0.07, 0);
    },

    playKashikeyoThump: function () {
      if (!this.canPlay("thump", 0.18)) return;
      this.boduBeruBeat(116, 0.09, 0);
    },

    playKashiSpit: function () {
      if (!this.canPlay("spit", 0.12)) return;
      /* a short "ptoo": lips popping open, then the kashi cutting the air */
      this.tone(170, 95, 0.07, "sine", 0.07, 0);
      this.noiseBurst(0.05, 1900, 1.3, 0.05, 0);
      this.tone(480, 820, 0.08, "triangle", 0.03, 0.02);
    },

    playKashiHit: function () {
      if (!this.canPlay("kashihit", 0.08)) return;
      /* the hard woody tip knocking into a spirit */
      this.tone(380, 190, 0.07, "triangle", 0.06, 0);
      this.noiseBurst(0.05, 2600, 1.5, 0.04, 0);
    },

    playReefPop: function () {
      if (!this.canPlay("reefPop", 0.08)) return;
      this.boduBeruBeat(95, 0.17, 0);
      this.noiseBurst(0.23, 1150, 0.8, 0.13, 0);
      this.tone(230, 54, 0.17, "triangle", 0.11, 0);
      this.tone(480, 970, 0.13, "sine", 0.036, 0.07);
      if (this.refined) {
        for (const [at,level] of [[.61,.038],[.84,.021]]) {
          this.tone(1080, 855, .073, "sine", level, at);
          this.noiseBurst(.032, 3200, 1.2, level, at);
        }
      }
    },

    playDhunburiPop: function () {
      if (!this.canPlay("dhunburi", 0.1)) return;
      /* Dramatic crackling Dhunburi leaf fire-popping burst! */
      this.boduBeruBeat(78, 0.18, 0);
      this.noiseBurst(0.32, 950, 0.8, 0.16, 0);
      this.noiseBurst(0.14, 2400, 1.4, 0.11, 0.06);
      this.noiseBurst(0.12, 1800, 1.6, 0.09, 0.13);
      this.tone(520, 110, 0.24, "sawtooth", 0.06, 0.01);
      this.sub(48, 0.55, 0.2, 0);
      this.noiseBurst(0.9, 300, 0.6, 0.08, 0.05, "lowpass");
    },

    playIruCollect: function () {
      if (!this.canPlay("iru", 0.05)) return;
      this.tone(659, 880, 0.11, "sine", 0.065, 0);
      this.tone(880, 1318, 0.13, "sine", 0.05, 0.055);
      this.tone(1760, 2637, 0.16, "sine", 0.018, 0.1);
      this.shimmer(0.03, 0.02);
    },

    playIruBankPop: function () {
      if (!this.canPlay("irupop", 0.06)) return;
      this.tone(988, 1318, 0.09, "sine", 0.045, 0);
    },

    playCardReady: function () {
      if (!this.canPlay("cardready", 0.18)) return;
      /* tiny two-note wooden chime when a packet is ready again */
      this.tone(587, 587, 0.09, "triangle", 0.03, 0);
      this.tone(880, 880, 0.12, "sine", 0.026, 0.06);
    },

    playBroomSweep: function () {
      if (!this.canPlay("broom", 0.15)) return;
      this.noiseBurst(0.45, 920, 1.3, 0.13, 0);
      this.tone(360, 620, 0.22, "sine", 0.04, 0.04);
      this.noiseBurst(0.6, 2600, 0.8, 0.06, 0.08, "highpass");
      this.sub(80, 0.3, 0.08, 0);
    },

    playSpurClack: function () {
      if (!this.canPlay("spur", 0.25)) return;
      /* Playful Kashi-Handi clicking heel-spurs! */
      this.tone(1180, 740, 0.035, "square", 0.028, 0);
      this.tone(1320, 820, 0.035, "square", 0.025, 0.09);
    },

    playSackRattle: function () {
      if (!this.canPlay("rattle", 0.25)) return;
      /* Santhi Mariyambu pearly tooth-sack clatter */
      /* burlap drag and a dry clatter of teeth inside */
      this.noiseBurst(0.35, 700, 0.7, 0.06, 0, "lowpass");
      this.tone(920, 680, 0.04, "triangle", 0.035, 0.05);
      this.tone(1080, 790, 0.04, "triangle", 0.03, 0.11);
      this.tone(860, 620, 0.04, "triangle", 0.03, 0.17);
      this.noiseBurst(0.04, 4200, 3, 0.02, 0.2);
    },

    playGaadiyaaRoll: function () {
      if (!this.canPlay("gaadiyaa", 0.1)) return;
      for (let i = 0; i < 6; i++) {
        this.boduBeruBeat(135 + (i % 2) * 28, 0.09, i * 0.09);
      }
      this.noiseBurst(0.55, 520, 1.2, 0.09, 0);
      this.sub(55, 0.7, 0.14, 0);
    },

    playWaveBanner: function (huge) {
      if (!this.canPlay("wave", 0.3)) return;
      /* Authentic energetic Bodu Beru pulse announcing approaching spirits! */
      if (this.refined && huge) {
        this.boduBeruBeat(142, .084, 0);
        this.boduBeruBeat(165, .069, .14);
        return;
      }
      this.boduBeruBeat(98, 0.13, 0);
      this.boduBeruBeat(128, 0.11, 0.14);
      this.boduBeruBeat(98, 0.14, 0.28);
      if (huge) {
        this.boduBeruBeat(142, 0.14, 0.40);
        this.boduBeruBeat(88, 0.17, 0.54);
        this.tone(330, 294, 0.36, "triangle", 0.06, 0.15);
        this.tone(110, 98, 1.4, "sawtooth", 0.05, 0.2);   /* low conch-horn drone */
        this.tone(165, 147, 1.4, "sawtooth", 0.035, 0.2);
        this.sub(45, 0.9, 0.2, 0.54);
      }
    },

    /* ---- Level intro & wave warnings ---- */
    /* low conch swell as the camera leaves the garden */
    playIntroSting: function () {
      if (!this.canPlay("introSting", 1)) return;
      this.tone(98, 110, 1.6, "sawtooth", 0.035, 0.1);
      this.tone(147, 165, 1.6, "triangle", 0.03, 0.1);
      this.boduBeruBeat(84, 0.1, 0.05);
    },
    /* soft wind whoosh for each camera slide */
    playIntroWhoosh: function () {
      if (!this.canPlay("introWhoosh", 0.4)) return;
      this.noiseBurst(1.1, 520, 0.6, 0.05, 0, "lowpass");
      this.noiseBurst(0.8, 1400, 0.9, 0.025, 0.15);
    },
    /* Ready… (0) / Set… (1): two rising drum calls */
    playReadyCall: function (step) {
      const p = step ? 132 : 104;
      this.boduBeruBeat(p, 0.16, 0);
      this.tone(p * 3, p * 3.3, 0.22, "triangle", 0.05, 0.01);
    },
    /* PLANT!: a big drum roll-off with a bright chord and sparkle */
    playPlantCall: function () {
      this.boduBeruBeat(150, 0.18, 0);
      this.boduBeruBeat(110, 0.16, 0.08);
      this.boduBeruBeat(84, 0.2, 0.16);
      this.tone(523, 523, 0.5, "triangle", 0.06, 0.02);
      this.tone(659, 659, 0.5, "triangle", 0.05, 0.05);
      this.tone(784, 784, 0.6, "triangle", 0.045, 0.08);
      this.sub(55, 0.5, 0.2, 0.16);
      this.shimmer(0.05, 0.1);
    },
    /* huge wave: a rising-falling conch siren over the drums */
    playHugeWaveSiren: function () {
      if (!this.canPlay("siren", 2)) return;
      for (let i = 0; i < 2; i++) {
        const d = 0.2 + i * 0.9;
        this.tone(220, 440, 0.45, "sawtooth", 0.045, d);
        this.tone(440, 220, 0.45, "sawtooth", 0.045, d + 0.45);
      }
    },
    /* final wave: three heavy hits and a long low horn */
    playFinalWave: function () {
      this.boduBeruBeat(80, 0.2, 0);
      this.boduBeruBeat(80, 0.2, 0.32);
      this.boduBeruBeat(64, 0.24, 0.64);
      this.tone(82, 73, 2.0, "sawtooth", 0.05, 0.64);
      if (!this.refined) this.sub(41, 1.2, 0.24, 0.64);
    },

    /* PvZ-style groans. Each spirit has its own voice: Kuda moans, Foolhu growls,
       Santhi wails like an old woman, Bodu bellows, Kashi cackles. */
    playSpiritMoan: function (type) {
      if (!this.canPlay("moan", 1.2)) return;
      const OH = [520, 900, 2400], OO = [320, 760, 2250], AH = [760, 1150, 2500], EE = [300, 2100, 2900], UH = [600, 1050, 2400];
      if (type === "foolhu_dhigu_handi") { this.voice(78, 62, 1.0, AH, UH, 0.07, 0, 3.5); this.noiseBurst(0.6, 300, 1, 0.03, 0.05, "lowpass"); }
      else if (type === "santhi_mariyambu") { this.voice(230, 170, 1.3, EE, OO, 0.05, 0, 6.5); }
      else if (type === "bodu_fureytha") { this.voice(62, 50, 1.4, OH, UH, 0.09, 0, 2.5); this.sub(45, 0.8, 0.1, 0.1); }
      else if (type === "kashi_handi") { for (let i = 0; i < 3; i++) this.voice(210 + i * 14, 180, 0.16, AH, EE, 0.045, i * 0.15, 9); }
      else if (type === "vigani") { this.voice(150, 95, 1.1, OO, OH, 0.055, 0, 4); }
      else { this.voice(115, 88, 1.0, OH, OO, 0.06, 0, 4.5); }
    },

    /* Santhi's entrance (Dec 11): an old witch's cackle. Quick nasal "ah-ha-ha-ha" syllables,
       each with a breathy h and a little pitch drop, sliding down, then a long shaky "heeee"
       that rises. As a boss it is longer and echoes. */
    playWitchCackle: function (big) {
      if (!this.canPlay("cackle", 2.5)) return;
      const AH = [820, 1500, 2900], EH = [600, 1900, 2700], EE = [380, 2300, 3100], NA = [700, 1250, 2600];
      const n = big ? 11 : 8;
      const run = function (self, vol, at) {
        let t = at;
        for (let i = 0; i < n; i++) {
          const k = i / (n - 1);
          const f = 690 - 230 * k + (i % 2 ? 26 : -14);       /* sliding down, wobbling between syllables */
          const d = 0.085 + (i === 0 ? 0.05 : 0);
          self.noiseBurst(0.035, 3400, 1.1, vol * 0.5, t);  /* the "h" (bandpass: a highpass here clicked) */
          self.voice(f * 1.06, f * 0.9, d, i % 3 === 1 ? EH : AH, NA, vol, t + 0.012, 13);
          t += 0.112 + (i > n - 3 ? 0.02 : 0);
        }
        /* the long rising shriek at the end */
        self.noiseBurst(0.05, 3800, 1.1, vol * 0.45, t + 0.02);
        self.voice(470, 820, big ? 0.85 : 0.62, EH, EE, vol * 1.05, t + 0.04, 9);
        self.voice(940, 1640, big ? 0.85 : 0.62, EE, EE, vol * 0.22, t + 0.04, 9);
        return t;
      };
      const end = run(this, 0.2, 0);
      if (big) {
        /* echo off the reef */
        run(this, 0.06, 0.21);
        this.tone(98, 82, end + 0.9, "sawtooth", 0.018, 0);
      }
    },

    /* One huge drum hit that echoes away (Dec 11): plays just after the "huge wave" words
       and a boss's name land. Each echo is quieter and duller, like the hit bouncing off the reef. */
    playBigDrumEcho: function (delay) {
      if (!this.canPlay("bigdrum", 1.5)) return;
      const d0 = delay || 0;
      const echoes = this.refined ? [.62, .23, .08] : [1, 0.42, 0.2, 0.09];
      for (let i = 0; i < echoes.length; i++) {
        const at = d0 + i * 0.34, v = echoes[i];
        this.tone(78, 34, 0.9, "sine", 0.34 * v, at);           /* the deep body of the drum */
        this.tone(118, 52, 0.28, "triangle", 0.14 * v, at);     /* the skin slap */
        this.noiseBurst(0.12, 260 - i * 50, 0.9, 0.12 * v, at, "lowpass");
        if (i === 0) this.noiseBurst(0.05, 1800, 1.0, 0.06, at);
      }
      if (!this.refined) this.sub(36, 1.6, 0.22, d0);
    },

    /* A boss walks in: a low horn and a growl in its own voice. */
    playBossRoar: function (type) {
      if (!this.canPlay("bossroar", 2)) return;
      /* the big echoing drum (playBigDrumEcho) carries the hit; this is the low horn and the growl */
      this.tone(73, 65, 1.6, "sawtooth", 0.05, 0.1);
      const OH = [520, 900, 2400], UH = [600, 1050, 2400], AH = [760, 1150, 2500];
      if (type === "safaru_kaiydha") {
        this.voice(96, 70, 1.8, OH, UH, 0.085, 0.3, 3);
        this.voice(192, 140, 1.8, AH, OH, 0.03, 0.3, 3);
        this.noiseBurst(1.4, 600, 0.8, 0.05, 0.3, "lowpass");
      } else {
        this.voice(82, 60, 1.4, AH, UH, 0.085, 0.3, 4);
        this.noiseBurst(0.9, 320, 1, 0.04, 0.35, "lowpass");
      }
    },

    playSpiritDefeat: function () {
      if (!this.canPlay("defeat", 0.1)) return;
      this.tone(340, 190, 0.09, "sine", 0.04, 0);
      /* ghostly exhale as the spirit dissolves */
      this.noiseBurst(0.5, 1400, 0.7, 0.05, 0.02);
      this.tone(620, 1240, 0.35, "sine", 0.02, 0.05);
      this.shimmer(0.025, 0.12);
    },

    /* --- New SFX (Dec 8 browser-feel pass) --- */
    /* Choose your plants: each packet that drops into the bank rings one step higher. */
    playSeedPick: function (slot) {
      if (!this.enabled || !this.unlocked) return;
      const steps = [0, 2, 4, 7, 9, 12, 14, 16, 19];
      const f = 523.25 * Math.pow(2, steps[Math.max(0, Math.min(steps.length - 1, slot | 0))] / 12);
      this.tone(f, f * 1.015, 0.1, "triangle", 0.05, 0);
      this.tone(f * 2, f * 2, 0.05, "sine", 0.018, 0.015);
      this.noiseBurst(0.04, 3200, 1.2, 0.014, 0);
    },
    playSeedReturn: function () {
      if (!this.canPlay("seedreturn", 0.04)) return;
      this.tone(640, 430, 0.07, "triangle", 0.04, 0);
    },
    playChooserGo: function () {
      if (!this.canPlay("choosergo", 0.3)) return;
      this.pv = 1;
      this.tone(392, 392, 0.09, "triangle", 0.05, 0);
      this.tone(523.25, 523.25, 0.09, "triangle", 0.05, 0.085);
      this.tone(783.99, 800, 0.22, "triangle", 0.06, 0.17);
      this.boduBeruBeat(118, 0.16, 0.17);
    },
    playPickup: function () {
      if (!this.canPlay("pickup", 0.06)) return;
      this.tone(420, 760, 0.07, "triangle", 0.05, 0);
      this.noiseBurst(0.06, 3000, 1.2, 0.025, 0);
    },
    playSelect: function () {
      if (!this.canPlay("select", 0.05)) return;
      this.tone(700, 940, 0.05, "triangle", 0.035, 0);
      this.tone(1400, 1400, 0.03, "sine", 0.015, 0.02);
    },
    playUiClick: function () {
      if (!this.canPlay("ui", 0.04)) return;
      this.tone(520, 380, 0.04, "triangle", 0.035, 0);
      this.noiseBurst(0.02, 2400, 2, 0.02, 0);
    },
    playChomp: function (heavy) {
      if (!this.canPlay("chomp", 0.12)) return;
      /* leafy crunch + jaw snap */
      this.noiseBurst(0.09, heavy ? 900 : 1600, 1.1, heavy ? 0.09 : 0.06, 0);
      this.tone(heavy ? 160 : 240, heavy ? 80 : 130, 0.06, "square", 0.025, 0);
      this.noiseBurst(0.05, 3800, 2.5, 0.03, 0.05);
    },
    playPlantLost: function () {
      if (!this.canPlay("plantlost", 0.15)) return;
      this.noiseBurst(0.3, 700, 0.8, 0.09, 0);
      this.tone(300, 90, 0.35, "triangle", 0.06, 0);
      this.sub(60, 0.3, 0.1, 0);
    },
    playSpiritSpawn: function (type) {
      if (!this.canPlay("spawn", 0.5)) return;
      const low = type === "bodu_fureytha" || type === "safaru_kaiydha";
      /* breathy ghost moan rising out of the reef wind */
      this.noiseBurst(0.7, low ? 380 : 700, 3, 0.05, 0);
      this.tone(low ? 98 : 196, low ? 82 : 175, 0.8, "sine", 0.045, 0.05);
      this.tone(low ? 147 : 262, low ? 123 : 233, 0.8, "sine", 0.03, 0.12);
      if (low) this.sub(40, 1.0, 0.12, 0);
    },
    playTetherWhip: function () {
      if (!this.canPlay("whip", 0.2)) return;
      this.noiseBurst(0.12, 4200, 0.9, 0.08, 0, "highpass");
      this.tone(1600, 300, 0.12, "sawtooth", 0.03, 0);
      this.tone(90, 60, 0.15, "sine", 0.08, 0.08);
    },
    playIruFall: function () {
      if (!this.canPlay("irufall", 0.4)) return;
      this.tone(1320, 990, 0.5, "sine", 0.02, 0);
      this.shimmer(0.02, 0.05);
    },
    playPause: function (paused) {
      if (!this.canPlay("pause", 0.1)) return;
      if (paused) { this.tone(660, 440, 0.12, "triangle", 0.045, 0); this.tone(440, 330, 0.12, "triangle", 0.04, 0.08); }
      else { this.tone(440, 660, 0.12, "triangle", 0.045, 0); this.tone(660, 880, 0.12, "triangle", 0.04, 0.08); }
    },

    /* --- Ambience + Bodu Beru groove ------------------------------------------------
       A quiet surf + wind bed always runs during play; a looping Bodu Beru pattern with a
       pentatonic pluck sits under waves and doubles up during the huge surge. */
    amb: null,
    groove: { on: false, intensity: 0, step: 0, timer: 0, nextTime: 0 },
    startAmbience: function () {
      const ac = this.ensure();
      if (!ac || this.amb) return;
      try {
        const len = ac.sampleRate * 4;
        const buf = ac.createBuffer(2, len, ac.sampleRate);
        for (let c = 0; c < 2; c++) {
          const d = buf.getChannelData(c); let b = 0;
          for (let i = 0; i < len; i++) { b = 0.985 * b + 0.015 * (Math.random() * 2 - 1); d[i] = b * 6; }
        }
        const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
        const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900;
        const g = ac.createGain(); g.gain.value = 0.0;
        const lfo = ac.createOscillator(); lfo.frequency.value = 0.11;
        const lfoGain = ac.createGain(); lfoGain.gain.value = 0.035;
        lfo.connect(lfoGain); lfoGain.connect(g.gain);
        src.connect(lp); lp.connect(g); g.connect(this.out());
        g.gain.setValueAtTime(0.0001, ac.currentTime);
        g.gain.linearRampToValueAtTime(0.05, ac.currentTime + 2.5);
        src.start(); lfo.start();
        this.amb = { src: src, gain: g, lfo: lfo };
      } catch (_err) {}
    },
    stopAmbience: function () {
      if (!this.amb || !this.ctx) return;
      const t = this.ctx.currentTime;
      try {
        this.amb.gain.gain.cancelScheduledValues(t);
        this.amb.gain.gain.setTargetAtTime(0.0001, t, 0.4);
        const a = this.amb; setTimeout(function () { try { a.src.stop(); a.lfo.stop(); } catch (_e) {} }, 1600);
      } catch (_err) {}
      this.amb = null;
    },
    setGroove: function (on, intensity) {
      this.groove.on = !!on;
      this.groove.intensity = intensity || 0;
    },
    /* Called every frame by the game loop; schedules the next 16th note a little ahead. */
    tickGroove: function () {
      if (!this.enabled || !this.unlocked || !this.ctx || !this.groove.on) return;
      const ac = this.ctx;
      const gr = this.groove;
      const bpm = gr.intensity > 0.5 ? 132 : 112;
      const stepDur = 60 / bpm / 4;
      if (gr.nextTime < ac.currentTime - 0.2) gr.nextTime = ac.currentTime + 0.05;
      const SCALE = [196, 220, 262, 294, 330, 392, 440];
      const KICK = [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,0];
      const RIM  = [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1];
      const SHAK = [0,1,1,1, 0,1,1,1, 0,1,1,1, 0,1,1,1];
      while (gr.nextTime < ac.currentTime + 0.12) {
        const s = gr.step % 16;
        const d = gr.nextTime - ac.currentTime;
        const v = 0.35 + gr.intensity * 0.45;
        if (KICK[s] || (gr.intensity > 0.5 && s === 10)) this.boduBeruBeat(88, 0.075 * v, d);
        if (RIM[s]) this.boduBeruBeat(150, 0.05 * v, d);
        if (SHAK[s]) this.noiseBurst(0.03, 6000, 1, 0.008 + 0.012 * gr.intensity, d, "highpass");
        if (s % 4 === 0 && Math.random() < 0.38 + gr.intensity * 0.3) {
          const n = SCALE[Math.floor(Math.random() * SCALE.length)];
          this.tone(n, n * 0.995, 0.28, "triangle", 0.018 * v, d);
          this.tone(n * 2, n * 2, 0.12, "sine", 0.008 * v, d);
        }
        if (s === 0 && (gr.step / 16) % 2 === 0) this.tone(98, 96, 0.5, "sine", 0.05 * v, d);
        gr.step += 1;
        gr.nextTime += stepDur;
      }
    },

    playError: function () {
      if (!this.canPlay("err", 0.12)) return;
      this.tone(185, 145, 0.08, "triangle", 0.06, 0);
      this.tone(150, 120, 0.08, "triangle", 0.05, 0.075);
    },

    playWaveClear: function () {
      if (!this.enabled || !this.unlocked) return;
      const notes = [392, 494, 587, 784];
      for (let i = 0; i < notes.length; i++) {
        this.tone(notes[i], notes[i] * 1.01, 0.22, "triangle", 0.065, i * 0.08);
      }
      this.boduBeruBeat(110, 0.11, 0.05);
      this.boduBeruBeat(146, 0.11, 0.22);
    },

    playVictory: function () {
      if (!this.enabled || !this.unlocked) return;
      const notes = [392, 494, 587, 659, 784, 988];
      for (let i = 0; i < notes.length; i++) {
        this.tone(notes[i], notes[i], 0.32, "triangle", 0.075, i * 0.09);
      }
      this.boduBeruBeat(105, 0.12, 0.04);
      this.boduBeruBeat(140, 0.12, 0.26);
      this.boduBeruBeat(105, 0.14, 0.48);
    },

    playDefeat: function () {
      if (!this.enabled || !this.unlocked) return;
      const notes = [330, 294, 247, 196];
      for (let i = 0; i < notes.length; i++) {
        this.tone(notes[i], notes[i] * 0.96, 0.34, "triangle", 0.07, i * 0.13);
      }
    }
  };

  AG.Audio = AudioEngine;

  /* Any real tap, click or key unlocks sound: iOS only counts touchend/click, not pointerdown. */
  ["touchend", "click", "keydown"].forEach(function (type) {
    global.document.addEventListener(type, function () {
      if (AudioEngine.enabled && (!AudioEngine.ctx || AudioEngine.ctx.state !== "running" || !AudioEngine.primed)) AudioEngine.unlock();
    }, { capture: true, passive: true });
  });
  global.document.addEventListener("visibilitychange", function () {
    if (global.document.visibilityState === "visible" && AudioEngine.enabled && AudioEngine.unlocked) AudioEngine.unlock();
  });
})(window);
