/* ==========================================================================
   Atoll Garden — Procedural Maldivian Sound & Bodu Beru Web Audio Engine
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
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(function () {});
      }
      this.unlocked = true;
      return this.ctx;
    },

    canPlay: function (key, minGap) {
      if (!this.enabled || !this.unlocked) return false;
      const ac = this.ensure();
      if (!ac) return false;
      const now = ac.currentTime;
      const prev = this.lastPlayed[key];
      if (prev !== undefined && now - prev < minGap) return false;
      this.lastPlayed[key] = now;
      return true;
    },

    unlock: function () {
      this.ensure();
    },

    toggle: function () {
      this.enabled = !this.enabled;
      if (this.enabled) {
        this.ensure();
        this.playIruCollect();
      }
      return this.enabled;
    },

    tone: function (f0, f1, dur, type, vol, delay) {
      const ac = this.ensure();
      if (!ac) return;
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
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },

    noiseBurst: function (dur, bandFreq, qVal, vol, delay) {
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
        filt.type = "bandpass";
        filt.frequency.setValueAtTime(bandFreq || 800, now);
        filt.Q.setValueAtTime(qVal || 1.4, now);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol || 0.1, now + Math.min(0.02, dur * 0.2));
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(filt);
        filt.connect(g);
        g.connect(ac.destination);
        src.start(now);
        src.stop(now + dur + 0.02);
      } catch (_err) {}
    },

    /* Warm low-mid Bodu Beru coconut-wood hand drum hit */
    boduBeruBeat: function (pitch, vol, delay) {
      const p = pitch || 105;
      this.tone(p * 1.45, p * 0.68, 0.19, "sine", vol || 0.11, delay);
      this.tone(p * 2.1, p * 0.9, 0.07, "triangle", (vol || 0.11) * 0.45, delay);
    },

    playPlant: function () {
      if (!this.canPlay("plant", 0.06)) return;
      this.boduBeruBeat(92, 0.085, 0);
      this.tone(175, 118, 0.09, "triangle", 0.085, 0);
      this.tone(360, 560, 0.09, "sine", 0.055, 0.03);
    },

    playUproot: function () {
      if (!this.canPlay("uproot", 0.06)) return;
      this.tone(240, 120, 0.11, "triangle", 0.07, 0);
    },

    playCoconutThrow: function (heavy) {
      if (!this.canPlay("coco", 0.14)) return;
      this.tone(heavy ? 220 : 320, heavy ? 130 : 440, 0.09, "triangle", heavy ? 0.07 : 0.045, 0);
    },

    playCoconutHit: function (heavy) {
      if (!this.canPlay("cocohit", 0.09)) return;
      /* Crisp hollow woody coconut THOCK! */
      this.tone(heavy ? 180 : 280, heavy ? 74 : 115, 0.11, "triangle", heavy ? 0.11 : 0.065, 0);
      this.tone(heavy ? 480 : 620, 210, 0.045, "sine", 0.04, 0);
    },

    playSourSplash: function () {
      if (!this.canPlay("sour", 0.16)) return;
      this.tone(420, 740, 0.08, "sine", 0.045, 0);
      this.tone(580, 310, 0.11, "triangle", 0.045, 0.04);
    },

    playChiliBlast: function () {
      if (!this.canPlay("chili", 0.14)) return;
      this.noiseBurst(0.11, 1300, 1.5, 0.075, 0);
      this.tone(360, 180, 0.09, "sawtooth", 0.03, 0);
    },

    playBreadfruitLob: function () {
      if (!this.canPlay("lob", 0.18)) return;
      this.tone(200, 350, 0.13, "sine", 0.045, 0);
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

    playDhunburiPop: function () {
      if (!this.canPlay("dhunburi", 0.1)) return;
      /* Dramatic crackling Dhunburi leaf fire-popping burst! */
      this.boduBeruBeat(78, 0.18, 0);
      this.noiseBurst(0.32, 950, 0.8, 0.16, 0);
      this.noiseBurst(0.14, 2400, 1.4, 0.11, 0.06);
      this.noiseBurst(0.12, 1800, 1.6, 0.09, 0.13);
      this.tone(520, 110, 0.24, "sawtooth", 0.06, 0.01);
    },

    playIruCollect: function () {
      if (!this.canPlay("iru", 0.05)) return;
      this.tone(659, 880, 0.11, "sine", 0.065, 0);
      this.tone(880, 1318, 0.13, "sine", 0.05, 0.055);
    },

    playIruBankPop: function () {
      if (!this.canPlay("irupop", 0.06)) return;
      this.tone(988, 1318, 0.09, "sine", 0.045, 0);
    },

    playCardReady: function () {
      if (!this.canPlay("cardready", 0.18)) return;
      this.tone(587, 880, 0.08, "sine", 0.03, 0);
    },

    playBroomSweep: function () {
      if (!this.canPlay("broom", 0.15)) return;
      this.noiseBurst(0.45, 920, 1.3, 0.13, 0);
      this.tone(360, 620, 0.22, "sine", 0.04, 0.04);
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
      this.tone(920, 680, 0.04, "triangle", 0.035, 0);
      this.tone(1080, 790, 0.04, "triangle", 0.03, 0.06);
      this.tone(860, 620, 0.04, "triangle", 0.03, 0.12);
    },

    playGaadiyaaRoll: function () {
      if (!this.canPlay("gaadiyaa", 0.1)) return;
      for (let i = 0; i < 6; i++) {
        this.boduBeruBeat(135 + (i % 2) * 28, 0.09, i * 0.09);
      }
      this.noiseBurst(0.55, 520, 1.2, 0.09, 0);
    },

    playWaveBanner: function (huge) {
      if (!this.canPlay("wave", 0.3)) return;
      /* Authentic energetic Bodu Beru pulse announcing approaching spirits! */
      this.boduBeruBeat(98, 0.13, 0);
      this.boduBeruBeat(128, 0.11, 0.14);
      this.boduBeruBeat(98, 0.14, 0.28);
      if (huge) {
        this.boduBeruBeat(142, 0.14, 0.40);
        this.boduBeruBeat(88, 0.17, 0.54);
        this.tone(330, 294, 0.36, "triangle", 0.06, 0.15);
      }
    },

    playSpiritDefeat: function () {
      if (!this.canPlay("defeat", 0.1)) return;
      this.tone(340, 190, 0.09, "sine", 0.04, 0);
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
})(window);
