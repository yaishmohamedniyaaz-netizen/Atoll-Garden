/* ==========================================================================
   Atoll Garden — Core Game Engine, Hand-Crafted Canvas Art & Synth Audio
   Fictional island garden inspired by Feydhoo · Addu Atoll, Maldives
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Constants, Layout Geometry & Balance Configuration
     ------------------------------------------------------------------------ */
  const LOGICAL_W = 1120;
  const LOGICAL_H = 580;

  const ROWS = 5;
  const COLS = 7;
  const GRID_X = 178;
  const GRID_Y = 198;
  const CELL_W = 114;
  const CELL_H = 71;
  const GRID_W = COLS * CELL_W; // 798 -> right edge 976
  const GRID_H = ROWS * CELL_H; // 355 -> bottom edge 553
  const GATE_X = 152;
  const SPAWN_X = LOGICAL_W + 26;

  const STARTING_SEEDS = 145;
  const MAX_GATE_HP = 120;
  const WHISTLE_COOLDOWN = 18;
  const PASSIVE_SEED_INTERVAL = 3.5;
  const PASSIVE_SEED_AMOUNT = 2;

  const RAIN_TANK_YIELDS = [25, 22, 18, 15];

  const PLANT_DEFS = {
    porumb: {
      id: "porumb",
      name: "Papaya",
      cost: 50,
      hp: 90,
      cooldown: 1.65,
      burstCount: 3,
      burstGap: 0.11,
      damage: 11,
      crustDamage: 8,
      hint: "Papaya (50 seeds) — fires rapid 3-seed bursts down its lane."
    },
    vie: {
      id: "vie",
      name: "Taro",
      cost: 60,
      hp: 105,
      cooldown: 2.1,
      range: CELL_W * 4.55,
      damage: 16,
      slowDuration: 3.0,
      hint: "Taro (60 seeds) — splashes and slows salt constructs in its lane."
    },
    dovleac: {
      id: "dovleac",
      name: "Coconut Husk",
      cost: 55,
      hp: 360,
      cooldown: 2.35,
      thumpRange: 106,
      damage: 22,
      knockback: 26,
      hint: "Coconut Husk (55 seeds) — sturdy fibrous shield with a reaction pushback."
    },
    prun: {
      id: "prun",
      name: "Breadfruit",
      cost: 80,
      hp: 100,
      cooldown: 2.25,
      damage: 38,
      crustDamage: 54,
      splashDamage: 18,
      splashRadius: 50,
      hint: "Breadfruit (80 seeds) — lobs heavy fruit across 3 lanes; cracks Saltback shells."
    },
    butoi: {
      id: "butoi",
      name: "Rain Tank",
      cost: 45,
      hp: 85,
      cooldown: 8.5,
      seedYield: 25,
      hint: "Rain Tank (45 seeds) — stores roof water for extra seeds every 8.5s (+25 first tank; extra tanks yield slightly less)."
    }
  };

  const ENEMY_DEFS = {
    glodurel: {
      id: "glodurel",
      name: "Saltling",
      hp: 72,
      crustHp: 0,
      speed: 32,
      damage: 11,
      attackRate: 0.95,
      reward: 10,
      radius: 17
    },
    turloi: {
      id: "turloi",
      name: "Skipper",
      hp: 54,
      crustHp: 0,
      speed: 54,
      damage: 10,
      attackRate: 0.72,
      reward: 13,
      radius: 16
    },
    bolovan: {
      id: "bolovan",
      name: "Saltback",
      hp: 170,
      crustHp: 80,
      speed: 19,
      damage: 20,
      attackRate: 1.4,
      reward: 20,
      radius: 24
    }
  };

  /* Five escalating hand-balanced waves (~4.5–5.5 min first session)
     Each wave shifts through a monsoon squall's coastal light and rain mood. */
  const WAVES = [
    {
      number: 1,
      stage: "Lagoon Morning",
      prepTime: 18,
      bonus: 45,
      skyTint: "rgba(244, 236, 206, 0.12)",
      groundTint: "rgba(232, 224, 194, 0.05)",
      rainRate: 0,
      lantern: 0,
      skyDropInterval: 15,
      tip: "Place a Rain Tank (5) in back and Papaya (1) on marked lanes.",
      spawns: [
        { t: 1.0, row: 1, type: "glodurel" },
        { t: 6.0, row: 3, type: "glodurel" },
        { t: 11.5, row: 1, type: "glodurel" },
        { t: 16.5, row: 3, type: "glodurel" },
        { t: 21.5, row: 1, type: "glodurel" },
        { t: 25.5, row: 3, type: "glodurel" }
      ]
    },
    {
      number: 2,
      stage: "Rain on the Roof",
      prepTime: 12,
      bonus: 55,
      skyTint: "rgba(116, 174, 186, 0.14)",
      groundTint: "rgba(86, 138, 150, 0.06)",
      rainRate: 0.2,
      lantern: 0,
      skyDropInterval: 14,
      tip: "Fast Skippers skim in — Taro (2) splashes and slows them.",
      spawns: [
        { t: 1.0, row: 2, type: "glodurel" },
        { t: 4.5, row: 0, type: "glodurel" },
        { t: 8.5, row: 4, type: "turloi" },
        { t: 12.0, row: 2, type: "glodurel" },
        { t: 15.5, row: 0, type: "turloi" },
        { t: 19.0, row: 4, type: "glodurel" },
        { t: 22.0, row: 2, type: "turloi" },
        { t: 25.0, row: 0, type: "glodurel" },
        { t: 28.0, row: 4, type: "glodurel" },
        { t: 30.5, row: 2, type: "turloi" },
        { t: 33.0, row: 0, type: "glodurel" }
      ]
    },
    {
      number: 3,
      stage: "Squall Line",
      prepTime: 12,
      bonus: 65,
      skyTint: "rgba(54, 102, 130, 0.21)",
      groundTint: "rgba(44, 84, 106, 0.10)",
      rainRate: 0.52,
      lantern: 0.22,
      skyDropInterval: 10.5,
      tip: "Armored Saltbacks arrive — Coconut Husk (3) blocks, Breadfruit (4) cracks shells.",
      spawns: [
        { t: 1.0, row: 1, type: "glodurel" },
        { t: 4.0, row: 3, type: "glodurel" },
        { t: 7.5, row: 0, type: "turloi" },
        { t: 11.0, row: 1, type: "bolovan" },
        { t: 14.5, row: 4, type: "glodurel" },
        { t: 17.5, row: 3, type: "turloi" },
        { t: 21.0, row: 0, type: "glodurel" },
        { t: 24.0, row: 4, type: "turloi" },
        { t: 27.0, row: 3, type: "bolovan" },
        { t: 30.0, row: 1, type: "glodurel" },
        { t: 33.0, row: 0, type: "turloi" },
        { t: 35.5, row: 4, type: "glodurel" },
        { t: 37.5, row: 1, type: "turloi" },
        { t: 39.5, row: 3, type: "glodurel" }
      ]
    },
    {
      number: 4,
      stage: "High Tide",
      prepTime: 12,
      bonus: 75,
      skyTint: "rgba(38, 76, 108, 0.26)",
      groundTint: "rgba(32, 64, 92, 0.13)",
      rainRate: 0.85,
      lantern: 0.72,
      skyDropInterval: 12,
      tip: "Breadfruit (4) in middle lanes covers three lanes at once.",
      spawns: [
        { t: 1.0, row: 2, type: "glodurel" },
        { t: 3.5, row: 0, type: "turloi" },
        { t: 6.5, row: 4, type: "glodurel" },
        { t: 9.5, row: 2, type: "bolovan" },
        { t: 12.5, row: 1, type: "turloi" },
        { t: 15.0, row: 3, type: "glodurel" },
        { t: 18.0, row: 0, type: "bolovan" },
        { t: 20.5, row: 4, type: "turloi" },
        { t: 23.0, row: 1, type: "glodurel" },
        { t: 25.5, row: 3, type: "turloi" },
        { t: 28.0, row: 2, type: "glodurel" },
        { t: 30.5, row: 4, type: "bolovan" },
        { t: 33.0, row: 0, type: "glodurel" },
        { t: 35.0, row: 2, type: "turloi" },
        { t: 37.5, row: 1, type: "bolovan" },
        { t: 39.5, row: 3, type: "turloi" },
        { t: 41.5, row: 4, type: "glodurel" },
        { t: 43.0, row: 0, type: "turloi" },
        { t: 44.5, row: 2, type: "glodurel" }
      ]
    },
    {
      number: 5,
      stage: "After the Storm",
      prepTime: 13,
      bonus: 100,
      skyTint: "rgba(74, 102, 128, 0.24)",
      groundTint: "rgba(56, 78, 98, 0.13)",
      rainRate: 0.45,
      lantern: 1.0,
      skyDropInterval: 9.5,
      tip: "Final surge! Sweep crowded lanes with the Palm Fan (Q) whenever ready.",
      spawns: [
        { t: 1.0, row: 1, type: "glodurel" },
        { t: 3.0, row: 3, type: "turloi" },
        { t: 5.5, row: 0, type: "glodurel" },
        { t: 8.0, row: 2, type: "bolovan" },
        { t: 10.5, row: 4, type: "turloi" },
        { t: 13.0, row: 1, type: "glodurel" },
        { t: 15.5, row: 3, type: "bolovan" },
        { t: 17.5, row: 0, type: "turloi" },
        { t: 19.5, row: 4, type: "glodurel" },
        { t: 22.0, row: 1, type: "bolovan" },
        { t: 24.0, row: 2, type: "turloi" },
        { t: 26.0, row: 3, type: "glodurel" },
        { t: 28.0, row: 0, type: "bolovan" },
        { t: 30.0, row: 4, type: "turloi" },
        { t: 32.0, row: 2, type: "glodurel" },
        { t: 34.0, row: 1, type: "turloi" },
        { t: 36.0, row: 4, type: "bolovan" },
        { t: 37.5, row: 3, type: "glodurel" },
        { t: 39.0, row: 0, type: "turloi" },
        { t: 40.5, row: 2, type: "bolovan" },
        { t: 42.0, row: 1, type: "glodurel" },
        { t: 43.5, row: 3, type: "turloi" },
        { t: 45.0, row: 4, type: "glodurel" },
        { t: 46.5, row: 2, type: "turloi" },
        { t: 48.0, row: 0, type: "glodurel" }
      ]
    }
  ];

  /* ------------------------------------------------------------------------
     2. DOM References
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hudSeedsEl = document.getElementById("hud-seeds");
  const hudSeedsPill = document.querySelector(".hud-seeds");
  const hudWaveNumEl = document.getElementById("hud-wave-num");
  const hudWaveStageEl = document.getElementById("hud-wave-stage");
  const hudWaveBarEl = document.getElementById("hud-wave-bar");
  const hudGateTextEl = document.getElementById("hud-gate-text");
  const hudGateBarEl = document.getElementById("hud-gate-bar");
  const hudGatePill = document.querySelector(".hud-gate");

  const btnPause = document.getElementById("btn-pause");
  const btnPauseLabel = document.getElementById("btn-pause-label");
  const btnMute = document.getElementById("btn-mute");
  const btnMuteLabel = document.getElementById("btn-mute-label");
  const iconSoundOff = document.getElementById("icon-sound-off");
  const iconSoundOn = document.getElementById("icon-sound-on");
  const btnRestart = document.getElementById("btn-restart");
  const btnHelp = document.getElementById("btn-help");
  const btnCulture = document.getElementById("btn-culture");

  const stageOverlay = document.getElementById("stage-overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayPause = document.getElementById("overlay-pause");
  const overlayWin = document.getElementById("overlay-win");
  const overlayLose = document.getElementById("overlay-lose");
  const pauseSummary = document.getElementById("pause-summary");
  const winStatsEl = document.getElementById("win-stats");
  const loseKickerEl = document.getElementById("lose-kicker");
  const loseCopyEl = document.getElementById("lose-copy");
  const loseStatsEl = document.getElementById("lose-stats");

  const btnStartGame = document.getElementById("btn-start-game");
  const btnTitleHelp = document.getElementById("btn-title-help");
  const btnResumeGame = document.getElementById("btn-resume-game");
  const btnPauseRestart = document.getElementById("btn-pause-restart");
  const btnWinRestart = document.getElementById("btn-win-restart");
  const btnWinCulture = document.getElementById("btn-win-culture");
  const btnLoseRestart = document.getElementById("btn-lose-restart");

  const feedbackBar = document.getElementById("feedback-bar");
  const btnCollectRain = document.getElementById("btn-collect-rain");
  const rainCountBadge = document.getElementById("rain-count-badge");
  const btnSendWave = document.getElementById("btn-send-wave");
  const prepTimerEl = document.getElementById("prep-timer");

  const plantCards = Array.from(document.querySelectorAll(".shelf-plants .seed-card[data-tool]"));
  const btnWhistle = document.getElementById("btn-whistle");
  const whistleFillEl = document.getElementById("whistle-fill");
  const whistleStatusEl = document.getElementById("whistle-status");
  const btnUproot = document.getElementById("btn-uproot");

  const appShell = document.querySelector(".app-shell");
  const modalHelp = document.getElementById("modal-help");
  const modalCulture = document.getElementById("modal-culture");
  const closeModalBtns = Array.from(document.querySelectorAll("[data-close-modal]"));

  /* ------------------------------------------------------------------------
     3. Reduced Motion & Landscape Cover Asset (`assets/addu-garden.webp`)
     ------------------------------------------------------------------------ */
  const motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  let reducedMotion = motionQuery ? motionQuery.matches : false;
  if (motionQuery && typeof motionQuery.addEventListener === "function") {
    motionQuery.addEventListener("change", function (e) {
      reducedMotion = e.matches;
    });
  }

  const bgImage = new Image();
  let bgImageReady = false;
  bgImage.onload = function () {
    if (bgImage.naturalWidth > 0 && bgImage.naturalHeight > 0) {
      bgImageReady = true;
    }
  };
  bgImage.onerror = function () {
    bgImageReady = false;
  };
  bgImage.src = "assets/addu-garden.webp";
  if (bgImage.complete && bgImage.naturalWidth > 0) {
    bgImageReady = true;
  }

  /* Pre-rendered procedural fallback canvas of Addu lagoon & coral-wall homestead */
  const fallbackBgCanvas = document.createElement("canvas");
  fallbackBgCanvas.width = LOGICAL_W;
  fallbackBgCanvas.height = LOGICAL_H;
  buildFallbackLandscape(fallbackBgCanvas.getContext("2d"));

  /* ------------------------------------------------------------------------
     4. Original Web Audio Synthesizer (Optional, Off Until User Interaction)
     ------------------------------------------------------------------------ */
  const Sound = {
    ctx: null,
    enabled: false,
    lastPlayed: {},

    ensureContext: function () {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          this.ctx = new AudioCtx();
        } catch (_err) {
          return null;
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(function () {});
      }
      return this.ctx;
    },

    canPlay: function (key, minGap) {
      if (!this.enabled) return false;
      const ac = this.ensureContext();
      if (!ac) return false;
      const now = ac.currentTime;
      const prev = this.lastPlayed[key] || 0;
      if (now - prev < minGap) return false;
      this.lastPlayed[key] = now;
      return true;
    },

    toggle: function () {
      this.enabled = !this.enabled;
      if (this.enabled) {
        this.ensureContext();
        this.playRaindrop();
      }
      syncMuteUI();
    },

    tone: function (freqStart, freqEnd, duration, type, gainVal, delay) {
      if (!this.enabled) return;
      const ac = this.ensureContext();
      if (!ac) return;
      const now = ac.currentTime + (delay || 0);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal || 0.08, now + Math.min(0.018, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },

    playPlant: function () {
      if (!this.canPlay("plant", 0.06)) return;
      this.tone(180, 122, 0.1, "triangle", 0.08, 0);
      this.tone(340, 445, 0.085, "sine", 0.045, 0.03);
    },

    playUproot: function () {
      if (!this.canPlay("uproot", 0.06)) return;
      this.tone(240, 145, 0.11, "triangle", 0.065, 0);
    },

    playKernel: function () {
      if (!this.canPlay("kernel", 0.28)) return;
      this.tone(480, 340, 0.045, "sine", 0.026, 0);
    },

    playVine: function () {
      if (!this.canPlay("taro", 0.24)) return;
      this.tone(300, 480, 0.11, "sine", 0.036, 0);
    },

    playThump: function () {
      if (!this.canPlay("husk", 0.22)) return;
      this.tone(152, 58, 0.16, "sine", 0.105, 0);
      this.tone(104, 52, 0.13, "triangle", 0.055, 0.01);
    },

    playPlumLob: function () {
      if (!this.canPlay("lob", 0.28)) return;
      this.tone(235, 360, 0.11, "sine", 0.032, 0);
    },

    playPlumSplash: function () {
      if (!this.canPlay("splash", 0.18)) return;
      this.tone(195, 86, 0.12, "triangle", 0.062, 0);
      this.tone(320, 185, 0.075, "sine", 0.03, 0.02);
    },

    playRaindrop: function () {
      if (!this.canPlay("rain", 0.08)) return;
      this.tone(587, 880, 0.12, "sine", 0.058, 0);
      this.tone(880, 1175, 0.1, "sine", 0.036, 0.055);
    },

    playWhistle: function () {
      /* Breezy Palm Fan gust sweep + soft tonal shimmer */
      if (!this.enabled) return;
      const ac = this.ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const dur = 0.62;

      try {
        const sampleCount = Math.floor(ac.sampleRate * dur);
        const buffer = ac.createBuffer(1, sampleCount, ac.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < sampleCount; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const noise = ac.createBufferSource();
        noise.buffer = buffer;

        const filter = ac.createBiquadFilter();
        filter.type = "bandpass";
        filter.Q.setValueAtTime(1.8, now);
        filter.frequency.setValueAtTime(300, now);
        filter.frequency.exponentialRampToValueAtTime(980, now + 0.22);
        filter.frequency.exponentialRampToValueAtTime(260, now + dur);

        const nGain = ac.createGain();
        nGain.gain.setValueAtTime(0.0001, now);
        nGain.gain.linearRampToValueAtTime(0.14, now + 0.08);
        nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(ac.destination);
        noise.start(now);
        noise.stop(now + dur + 0.02);
      } catch (_err) {
        /* Fallback cleanly to harmonic breeze tones below */
      }

      this.tone(440, 620, 0.22, "sine", 0.032, 0.04);
      this.tone(620, 520, 0.24, "sine", 0.024, 0.16);
    },

    playCrustCrack: function () {
      if (!this.canPlay("crack", 0.12)) return;
      this.tone(330, 138, 0.13, "triangle", 0.068, 0);
      this.tone(740, 360, 0.07, "sine", 0.04, 0.02);
    },

    playEnemyDefeat: function () {
      if (!this.canPlay("defeat", 0.16)) return;
      this.tone(380, 235, 0.085, "sine", 0.036, 0);
    },

    playGateHit: function () {
      if (!this.canPlay("gate", 0.12)) return;
      this.tone(114, 62, 0.16, "triangle", 0.11, 0);
    },

    playError: function () {
      if (!this.canPlay("err", 0.12)) return;
      this.tone(195, 165, 0.075, "triangle", 0.055, 0);
      this.tone(160, 135, 0.075, "triangle", 0.045, 0.075);
    },

    playWaveClear: function () {
      const notes = [392, 494, 587, 784];
      for (let i = 0; i < notes.length; i++) {
        this.tone(notes[i], notes[i] * 1.01, 0.24, "triangle", 0.055, i * 0.08);
      }
    },

    playVictory: function () {
      const notes = [392, 494, 587, 659, 784, 988];
      for (let i = 0; i < notes.length; i++) {
        this.tone(notes[i], notes[i], 0.34, "triangle", 0.065, i * 0.09);
      }
    },

    playDefeat: function () {
      const notes = [330, 294, 247, 196];
      for (let i = 0; i < notes.length; i++) {
        this.tone(notes[i], notes[i] * 0.96, 0.32, "triangle", 0.06, i * 0.12);
      }
    }
  };

  /* ------------------------------------------------------------------------
     5. Game State
     ------------------------------------------------------------------------ */
  const state = {
    phase: "title", // "title" | "prep" | "wave" | "win" | "lose"
    paused: false,
    dialogPaused: false,
    activeModalId: null,
    lastFocusedBeforeModal: null,

    time: 0,
    seeds: STARTING_SEEDS,
    gateHp: MAX_GATE_HP,
    gateShake: 0,
    gateFlash: 0,

    waveIndex: 0,
    prepRemaining: WAVES[0].prepTime,
    waveElapsed: 0,
    spawnCursor: 0,
    waveTotalEnemies: WAVES[0].spawns.length,
    waveDefeatedEnemies: 0,
    passiveTimer: 0,
    skyDropTimer: 8,

    selectedTool: "porumb", // "porumb" | "vie" | "dovleac" | "prun" | "butoi" | "suierac" | "sapa"
    whistleCooldown: 0,

    grid: createEmptyGrid(),
    plants: [],
    enemies: [],
    projectiles: [],
    tendrils: [],
    raindrops: [],
    whistleWaves: [],
    particles: [],
    floatTexts: [],
    rainStreaks: createRainStreaks(),
    clouds: [
      { x: 180, y: 42, scale: 1.05, speed: 5.5 },
      { x: 580, y: 30, scale: 0.85, speed: 4.0 },
      { x: 920, y: 50, scale: 1.15, speed: 6.2 }
    ],
    terns: [
      { x: 310, y: 38, speed: 15, span: 11, phase: 0.4 },
      { x: 760, y: 26, speed: 12.5, span: 9.5, phase: 2.2 },
      { x: 990, y: 50, speed: 17, span: 10.5, phase: 4.1 }
    ],

    hoverCell: null,
    hoverPoint: { x: -1, y: -1 },
    keyCursor: { row: 1, col: 2, visible: false },
    errorCellFlash: null,

    stats: {
      planted: 0,
      defeated: 0,
      whistlesUsed: 0,
      rainCollected: 0,
      wavesCleared: 0
    },

    hudFlashTimer: 0,
    hudWarnTimer: 0,
    nextEntityId: 1
  };

  function createEmptyGrid() {
    const g = [];
    for (let r = 0; r < ROWS; r++) {
      g.push(new Array(COLS).fill(null));
    }
    return g;
  }

  function createRainStreaks() {
    const arr = [];
    for (let i = 0; i < 65; i++) {
      arr.push({
        x: Math.random() * LOGICAL_W,
        y: Math.random() * LOGICAL_H,
        len: 14 + Math.random() * 14,
        speed: 320 + Math.random() * 140
      });
    }
    return arr;
  }

  /* ------------------------------------------------------------------------
     6. Coordinate Helpers & Wave Threat Queries
     ------------------------------------------------------------------------ */
  function cellCenter(row, col) {
    return {
      x: GRID_X + col * CELL_W + CELL_W * 0.5,
      y: GRID_Y + row * CELL_H + CELL_H * 0.5
    };
  }

  function pointToCell(x, y) {
    if (x < GRID_X || x >= GRID_X + GRID_W || y < GRID_Y || y >= GRID_Y + GRID_H) {
      return null;
    }
    const col = Math.floor((x - GRID_X) / CELL_W);
    const row = Math.floor((y - GRID_Y) / CELL_H);
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return null;
    return { row: row, col: col };
  }

  function getRowFromY(y) {
    if (y < GRID_Y || y >= GRID_Y + GRID_H) return -1;
    return Math.floor((y - GRID_Y) / CELL_H);
  }

  function getThreatSummary(waveIdx) {
    const wave = WAVES[Math.min(waveIdx, WAVES.length - 1)];
    const summary = [];
    for (let r = 0; r < ROWS; r++) {
      summary.push({ count: 0, hasFast: false, hasHeavy: false });
    }
    for (let i = 0; i < wave.spawns.length; i++) {
      const sp = wave.spawns[i];
      const info = summary[sp.row];
      info.count += 1;
      if (sp.type === "turloi") info.hasFast = true;
      if (sp.type === "bolovan") info.hasHeavy = true;
    }
    return summary;
  }

  function getThreatLaneNumbers(waveIdx) {
    const summary = getThreatSummary(waveIdx);
    const lanes = [];
    for (let r = 0; r < ROWS; r++) {
      if (summary[r].count > 0) lanes.push(r + 1);
    }
    return lanes;
  }

  function formatThreatLanes(waveIdx) {
    const lanes = getThreatLaneNumbers(waveIdx);
    if (lanes.length === ROWS) return "All 5 lanes";
    if (lanes.length === 1) return "Lane " + lanes[0];
    return "Lanes " + lanes.join(", ");
  }

  function getWavePrepMessage(waveIdx) {
    const wave = WAVES[Math.min(waveIdx, WAVES.length - 1)];
    return "Wave " + wave.number + " (" + formatThreatLanes(waveIdx) + "): " + wave.tip;
  }

  /* ------------------------------------------------------------------------
     7. Game Reset, Wave Progression & Feedback Helpers
     ------------------------------------------------------------------------ */
  function setFeedback(text, tone) {
    feedbackBar.textContent = text;
    feedbackBar.classList.remove("is-error", "is-good", "is-info");
    if (tone === "error") feedbackBar.classList.add("is-error");
    else if (tone === "good") feedbackBar.classList.add("is-good");
    else if (tone === "info") feedbackBar.classList.add("is-info");
  }

  function addFloatText(x, y, text, color) {
    state.floatTexts.push({
      x: x,
      y: y,
      vy: -28,
      life: 1.15,
      maxLife: 1.15,
      text: text,
      color: color || "#1d2d35"
    });
  }

  function spawnParticles(x, y, count, color, speedMin, speedMax, sizeMin, sizeMax, gravity) {
    const actualCount = reducedMotion ? Math.max(2, Math.round(count * 0.35)) : count;
    for (let i = 0; i < actualCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      state.particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 16,
        gravity: gravity !== undefined ? gravity : 160,
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        color: color,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7
      });
    }
  }

  function addSeeds(amount, fromX, fromY, label) {
    state.seeds += amount;
    state.hudFlashTimer = 0.45;
    if (fromX !== undefined && fromY !== undefined) {
      addFloatText(fromX, fromY - 12, label || ("+" + amount + " seeds"), "#286b54");
    }
    syncHUD();
    syncShelfState();
  }

  function flashErrorOnCell(row, col, msg) {
    if (row >= 0 && col >= 0) {
      state.errorCellFlash = { row: row, col: col, timer: 0.55 };
      const c = cellCenter(row, col);
      addFloatText(c.x, c.y - 16, "✕", "#b86b24");
    }
    setFeedback(msg, "error");
    Sound.playError();
  }

  function resetGame(autoStart) {
    state.phase = autoStart ? "prep" : "title";
    state.paused = false;
    state.dialogPaused = false;
    state.seeds = STARTING_SEEDS;
    state.gateHp = MAX_GATE_HP;
    state.gateShake = 0;
    state.gateFlash = 0;

    state.waveIndex = 0;
    state.prepRemaining = WAVES[0].prepTime;
    state.waveElapsed = 0;
    state.spawnCursor = 0;
    state.waveTotalEnemies = WAVES[0].spawns.length;
    state.waveDefeatedEnemies = 0;
    state.passiveTimer = 0;
    state.skyDropTimer = 10;

    state.selectedTool = "porumb";
    state.whistleCooldown = 0;

    state.grid = createEmptyGrid();
    state.plants = [];
    state.enemies = [];
    state.projectiles = [];
    state.tendrils = [];
    state.raindrops = [];
    state.whistleWaves = [];
    state.particles = [];
    state.floatTexts = [];
    state.errorCellFlash = null;

    state.stats = {
      planted: 0,
      defeated: 0,
      whistlesUsed: 0,
      rainCollected: 0,
      wavesCleared: 0
    };

    syncOverlay();
    syncHUD();
    syncShelfState();
    syncPrepControls();

    if (autoStart) {
      setFeedback(getWavePrepMessage(0), "info");
      canvas.focus({ preventScroll: true });
    } else {
      setFeedback("Press Protect the garden to begin defending the beds.", "");
    }
  }

  function startCurrentWaveNow() {
    if (state.phase !== "prep") return;
    const wave = WAVES[state.waveIndex];
    state.phase = "wave";
    state.prepRemaining = 0;
    state.waveElapsed = 0;
    state.spawnCursor = 0;
    state.waveTotalEnemies = wave.spawns.length;
    state.waveDefeatedEnemies = 0;
    state.skyDropTimer = Math.min(7.5, wave.skyDropInterval * 0.65);

    setFeedback("Wave " + wave.number + " (" + wave.stage + ") has begun!", "info");
    syncHUD();
    syncPrepControls();
  }

  function completeCurrentWave() {
    const wave = WAVES[state.waveIndex];
    state.stats.wavesCleared = wave.number;

    if (state.waveIndex >= WAVES.length - 1) {
      /* All 5 waves defended — Victory! */
      state.phase = "win";
      Sound.playVictory();
      spawnParticles(LOGICAL_W * 0.45, LOGICAL_H * 0.42, 34, "#e6ad3e", 40, 180, 3, 6, 90);
      spawnParticles(LOGICAL_W * 0.58, LOGICAL_H * 0.48, 28, "#4ba9b8", 40, 160, 3, 5, 90);
      populateStatsList(winStatsEl);
      syncOverlay();
      syncHUD();
      setFeedback("Garden saved! All 5 waves have passed.", "good");
      return;
    }

    /* Award survival seeds & advance to next wave's prep window */
    addSeeds(wave.bonus, GRID_X + GRID_W * 0.5, GRID_Y + 34, "+" + wave.bonus + " wave bonus");
    Sound.playWaveClear();

    state.waveIndex += 1;
    const nextWave = WAVES[state.waveIndex];
    state.phase = "prep";
    state.prepRemaining = nextWave.prepTime;
    state.waveElapsed = 0;
    state.spawnCursor = 0;
    state.waveTotalEnemies = nextWave.spawns.length;
    state.waveDefeatedEnemies = 0;

    setFeedback(getWavePrepMessage(state.waveIndex), "info");
    syncHUD();
    syncPrepControls();
  }

  function triggerDefeat() {
    state.phase = "lose";
    state.gateHp = 0;
    Sound.playDefeat();

    const wave = WAVES[state.waveIndex];
    loseKickerEl.textContent = "Wave " + wave.number + " · " + wave.stage;
    const tips = [
      "Start with a Rain Tank (5) in back and Papaya (1) on the marked lanes.",
      "Fast Skippers rush past a lone plant — place Taro (2) to splash and slow them down.",
      "Armored Saltbacks carry thick salt shells — hold them with Coconut Husk (3) and crack them with Breadfruit (4).",
      "Plant Breadfruit (4) in lanes 2–4 to cover three lanes at once, and keep the Palm Fan (Q) ready for surges.",
      "You made it to the final wave! Pair Coconut Husk in front, Taro mid-lane, Breadfruit behind, and sweep with the Palm Fan (Q)."
    ];
    loseCopyEl.textContent = tips[Math.min(state.waveIndex, tips.length - 1)];
    populateStatsList(loseStatsEl);
    syncOverlay();
    syncHUD();
    setFeedback("The gate gave way on Wave " + wave.number + ". Start a new run to try again.", "error");
  }

  function populateStatsList(dlEl) {
    const items = [
      ["Waves cleared", state.stats.wavesCleared + " / " + WAVES.length],
      ["Gate remaining", Math.max(0, Math.round(state.gateHp)) + " / " + MAX_GATE_HP],
      ["Constructs cleared", String(state.stats.defeated)],
      ["Units planted", String(state.stats.planted)],
      ["Rain collected", String(state.stats.rainCollected)],
      ["Palm Fan used", String(state.stats.whistlesUsed)]
    ];
    dlEl.innerHTML = "";
    for (let i = 0; i < items.length; i++) {
      const wrap = document.createElement("div");
      wrap.className = "result-stat-item";
      const dt = document.createElement("dt");
      dt.textContent = items[i][0];
      const dd = document.createElement("dd");
      dd.textContent = items[i][1];
      wrap.appendChild(dt);
      wrap.appendChild(dd);
      dlEl.appendChild(wrap);
    }
  }

  /* ------------------------------------------------------------------------
     8. Player Actions: Plant, Spade, Palm Fan Gust, Collect Rain
     ------------------------------------------------------------------------ */
  function selectTool(toolId) {
    if (toolId === "suierac" && state.whistleCooldown > 0.05) {
      setFeedback("Palm Fan is recharging — " + Math.ceil(state.whistleCooldown) + "s left.", "error");
      Sound.playError();
      return;
    }
    state.selectedTool = toolId;
    syncShelfState();
    if (PLANT_DEFS[toolId]) {
      setFeedback(PLANT_DEFS[toolId].hint, "");
    } else if (toolId === "suierac") {
      setFeedback("Palm Fan ready! Pick any lane (click or Enter) to gust salt constructs back.", "info");
    } else if (toolId === "sapa") {
      setFeedback("Spade selected — click a planted unit to clear the plot and refund 50% seeds.", "");
    }
  }

  function tryPlacePlant(row, col, plantId) {
    const def = PLANT_DEFS[plantId];
    if (!def) return false;

    if (state.phase === "title") {
      setFeedback("Press Protect the garden to start planting your beds.", "info");
      return false;
    }
    if (state.phase !== "prep" && state.phase !== "wave") return false;

    if (state.grid[row][col]) {
      flashErrorOnCell(row, col, "That plot is already occupied. Pick an open plot or use the Spade (X).");
      return false;
    }
    if (state.seeds < def.cost) {
      const missing = def.cost - state.seeds;
      state.hudWarnTimer = 0.55;
      syncHUD();
      flashErrorOnCell(row, col, "Not enough seeds for " + def.name + " (need " + missing + " more).");
      return false;
    }

    state.seeds -= def.cost;
    const pos = cellCenter(row, col);
    const plant = {
      id: state.nextEntityId++,
      type: plantId,
      row: row,
      col: col,
      x: pos.x,
      y: pos.y,
      hp: def.hp,
      maxHp: def.hp,
      cooldown: plantId === "butoi" ? def.cooldown * 0.55 : 0.45,
      burstLeft: 0,
      burstTimer: 0,
      spawnAnim: 1.0,
      actionAnim: 0,
      hitFlash: 0,
      swayOffset: Math.random() * Math.PI * 2
    };

    state.grid[row][col] = plant;
    state.plants.push(plant);
    state.stats.planted += 1;

    spawnParticles(pos.x, pos.y + 18, 9, "#9b7e54", 18, 65, 2, 4.5, 190);
    spawnParticles(pos.x, pos.y + 8, 5, "#4c8e52", 15, 50, 2, 3.8, 120);
    Sound.playPlant();

    if (state.waveIndex === 0 && state.stats.planted === 1) {
      if (plantId !== "butoi") {
        setFeedback(def.name + " planted! Tip: add a Rain Tank (5) in back for steady rainwater seeds.", "good");
      } else {
        setFeedback("Rain Tank placed! Now plant Papaya (1) on the marked lanes (" + formatThreatLanes(0) + ").", "good");
      }
    } else if (state.waveIndex === 0 && state.stats.planted === 2 && state.phase === "prep") {
      setFeedback("Good start! Cover " + formatThreatLanes(0) + ", or press Send wave (G) when ready.", "good");
    } else {
      setFeedback(def.name + " planted in lane " + (row + 1) + ".", "good");
    }

    syncHUD();
    syncShelfState();
    return true;
  }

  function tryUproot(row, col) {
    if (state.phase !== "prep" && state.phase !== "wave") return false;
    const plant = state.grid[row][col];
    if (!plant) {
      flashErrorOnCell(row, col, "No garden unit on that plot.");
      return false;
    }
    const def = PLANT_DEFS[plant.type];
    const refund = Math.round(def.cost * 0.5);
    state.grid[row][col] = null;
    state.plants = state.plants.filter(function (p) {
      return p.id !== plant.id;
    });

    spawnParticles(plant.x, plant.y + 10, 10, "#8f754c", 22, 75, 2.5, 4.5, 190);
    Sound.playUproot();
    addSeeds(refund, plant.x, plant.y, "+" + refund + " seeds");
    setFeedback("Cleared " + def.name + " and refunded +" + refund + " seeds.", "info");
    return true;
  }

  function tryUseWhistle(row) {
    if (state.phase !== "prep" && state.phase !== "wave") return false;
    if (row < 0 || row >= ROWS) {
      setFeedback("Choose a lane on the garden grid to sweep with the Palm Fan.", "error");
      Sound.playError();
      return false;
    }
    if (state.whistleCooldown > 0.05) {
      setFeedback("Palm Fan is recharging — " + Math.ceil(state.whistleCooldown) + "s left.", "error");
      Sound.playError();
      return false;
    }

    const rowHasEnemies = state.enemies.some(function (e) {
      return e.row === row && e.x < LOGICAL_W + 15;
    });
    if (!rowHasEnemies) {
      setFeedback("No constructs in lane " + (row + 1) + " right now — save the Palm Fan for a crowded lane!", "error");
      Sound.playError();
      return false;
    }

    state.whistleCooldown = WHISTLE_COOLDOWN;
    state.stats.whistlesUsed += 1;
    state.whistleWaves.push({
      row: row,
      x: GATE_X + 8,
      y: GRID_Y + row * CELL_H + CELL_H * 0.5,
      speed: 780,
      life: 1.35,
      hitIds: {}
    });

    Sound.playWhistle();
    setFeedback("Palm Fan gust sweeps lane " + (row + 1) + "! Salt constructs are pushed back.", "good");

    /* Return cleanly to Papaya so player can keep building right away */
    state.selectedTool = "porumb";
    syncShelfState();
    return true;
  }

  function collectRaindrop(drop, playAudio) {
    if (drop.collected) return;
    drop.collected = true;
    state.stats.rainCollected += 1;
    spawnParticles(drop.x, drop.y, 10, "#5ba9bc", 25, 85, 2, 4.5, 110);
    spawnParticles(drop.x, drop.y, 5, "#e0aa42", 20, 65, 2, 3.5, 90);
    addSeeds(drop.value, drop.x, drop.y, "+" + drop.value + " seeds");
    if (playAudio !== false) Sound.playRaindrop();
    syncPrepControls();
  }

  function collectAllRaindrops() {
    let count = 0;
    for (let i = 0; i < state.raindrops.length; i++) {
      if (!state.raindrops[i].collected) {
        collectRaindrop(state.raindrops[i], count === 0);
        count += 1;
      }
    }
    if (count > 0) {
      setFeedback("Collected rainwater from " + count + (count === 1 ? " drop." : " drops."), "good");
    }
  }

  function spawnRaindrop(x, y, value, fromSky) {
    state.raindrops.push({
      id: state.nextEntityId++,
      x: x,
      y: fromSky ? GRID_Y - 36 : y - 16,
      targetY: y,
      value: value,
      age: 0,
      autoCollectAt: 5.5,
      collected: false,
      bobPhase: Math.random() * Math.PI * 2
    });
    syncPrepControls();
  }

  /* ------------------------------------------------------------------------
     9. Simulation Update Loop
     ------------------------------------------------------------------------ */
  function update(dt) {
    state.time += dt;

    /* Ambient sky clouds (fallback only) & white terns drift gently */
    if (!reducedMotion) {
      if (!bgImageReady) {
        for (let i = 0; i < state.clouds.length; i++) {
          const cl = state.clouds[i];
          cl.x += cl.speed * dt;
          if (cl.x > LOGICAL_W + 120) cl.x = -120;
        }
      }
      for (let i = 0; i < state.terns.length; i++) {
        const tn = state.terns[i];
        tn.x -= tn.speed * dt;
        tn.phase += dt * 4.2;
        if (tn.x < -30) tn.x = LOGICAL_W + 30;
      }
    }

    /* Ambient rain streaks */
    const activeWave = WAVES[Math.min(state.waveIndex, WAVES.length - 1)];
    if (activeWave.rainRate > 0) {
      const rSpeedMul = reducedMotion ? 0.25 : 1;
      for (let i = 0; i < state.rainStreaks.length; i++) {
        const rs = state.rainStreaks[i];
        rs.x -= rs.speed * 0.24 * dt * rSpeedMul;
        rs.y += rs.speed * dt * rSpeedMul;
        if (rs.y > LOGICAL_H + 20 || rs.x < -30) {
          rs.x = Math.random() * (LOGICAL_W + 180);
          rs.y = -20 - Math.random() * 80;
        }
      }
    }

    /* HUD visual flash timers */
    if (state.hudFlashTimer > 0) {
      state.hudFlashTimer = Math.max(0, state.hudFlashTimer - dt);
      if (state.hudFlashTimer === 0) hudSeedsPill.classList.remove("is-gain");
    }
    if (state.hudWarnTimer > 0) {
      state.hudWarnTimer = Math.max(0, state.hudWarnTimer - dt);
      if (state.hudWarnTimer === 0) hudSeedsPill.classList.remove("is-warn");
    }
    if (state.errorCellFlash) {
      state.errorCellFlash.timer -= dt;
      if (state.errorCellFlash.timer <= 0) state.errorCellFlash = null;
    }

    if (state.paused || state.dialogPaused) return;
    if (state.phase !== "prep" && state.phase !== "wave") {
      updateParticlesAndFloats(dt);
      return;
    }

    /* Gate shake / flash decay */
    if (state.gateShake > 0) state.gateShake = Math.max(0, state.gateShake - dt * 3.5);
    if (state.gateFlash > 0) state.gateFlash = Math.max(0, state.gateFlash - dt * 2.5);

    /* Palm Fan cooldown */
    if (state.whistleCooldown > 0) {
      const prev = state.whistleCooldown;
      state.whistleCooldown = Math.max(0, state.whistleCooldown - dt);
      if (prev > 0 && state.whistleCooldown === 0) {
        setFeedback("Palm Fan (Q) is recharged and ready!", "info");
      }
      syncWhistleUI();
    }

    /* Prep countdown vs active wave spawning */
    if (state.phase === "prep") {
      state.prepRemaining -= dt;
      syncPrepControls();
      if (state.prepRemaining <= 0) {
        startCurrentWaveNow();
      }
    } else if (state.phase === "wave") {
      state.waveElapsed += dt;

      /* Gentle homestead seed trickle */
      state.passiveTimer += dt;
      if (state.passiveTimer >= PASSIVE_SEED_INTERVAL) {
        state.passiveTimer -= PASSIVE_SEED_INTERVAL;
        state.seeds += PASSIVE_SEED_AMOUNT;
        syncHUD();
        syncShelfState();
      }

      /* Natural rainwater drops falling from sky */
      state.skyDropTimer -= dt;
      if (state.skyDropTimer <= 0) {
        state.skyDropTimer = activeWave.skyDropInterval * (0.85 + Math.random() * 0.3);
        const r = Math.floor(Math.random() * ROWS);
        const c = 1 + Math.floor(Math.random() * (COLS - 2));
        const pos = cellCenter(r, c);
        spawnRaindrop(pos.x + (Math.random() * 24 - 12), pos.y + 8, 15, true);
      }

      /* Spawn scheduled creatures */
      while (
        state.spawnCursor < activeWave.spawns.length &&
        state.waveElapsed >= activeWave.spawns[state.spawnCursor].t
      ) {
        const sp = activeWave.spawns[state.spawnCursor];
        spawnEnemy(sp.row, sp.type);
        state.spawnCursor += 1;
      }
    }

    updatePlants(dt);
    updateWhistleWaves(dt);
    updateProjectiles(dt);
    updateTendrils(dt);
    updateEnemies(dt);
    updateRaindrops(dt);
    updateParticlesAndFloats(dt);

    /* Check wave completion */
    if (
      state.phase === "wave" &&
      state.spawnCursor >= activeWave.spawns.length &&
      state.enemies.length === 0
    ) {
      completeCurrentWave();
    }
  }

  function spawnEnemy(row, type) {
    const def = ENEMY_DEFS[type];
    const y = GRID_Y + row * CELL_H + CELL_H * 0.5;
    state.enemies.push({
      id: state.nextEntityId++,
      type: type,
      row: row,
      x: SPAWN_X,
      y: y,
      hp: def.hp,
      maxHp: def.hp,
      crustHp: def.crustHp,
      maxCrustHp: def.crustHp,
      speed: def.speed,
      damage: def.damage,
      attackRate: def.attackRate,
      attackCooldown: 0.35,
      reward: def.reward,
      radius: def.radius,
      entangleTimer: 0,
      rootTimer: 0,
      deterTimer: 0,
      hitFlash: 0,
      walkPhase: Math.random() * Math.PI * 2,
      attackAnim: 0
    });
  }

  function updatePlants(dt) {
    let tankRank = 0;
    for (let i = 0; i < state.plants.length; i++) {
      const p = state.plants[i];
      const def = PLANT_DEFS[p.type];
      if (p.spawnAnim > 0) p.spawnAnim = Math.max(0, p.spawnAnim - dt * 3.6);
      if (p.actionAnim > 0) p.actionAnim = Math.max(0, p.actionAnim - dt * 3.8);
      if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt * 4.5);

      /* Rain Tank charges during both prep (65% pace) and wave (100% pace);
         gentle repeat-tank step-down trims excessive late surplus while keeping early game intact */
      if (p.type === "butoi") {
        const yieldAmt = RAIN_TANK_YIELDS[Math.min(tankRank, RAIN_TANK_YIELDS.length - 1)];
        tankRank += 1;
        const rate = state.phase === "prep" ? 0.65 : 1.0;
        p.cooldown -= dt * rate;
        if (p.cooldown <= 0) {
          p.cooldown = def.cooldown;
          p.actionAnim = 1.0;
          spawnRaindrop(p.x + 18, p.y - 6, yieldAmt, false);
          spawnParticles(p.x, p.y - 10, 6, "#5eb3c4", 18, 55, 2, 3.8, 120);
        }
        continue;
      }

      /* Combat plants only fire during active waves (or if enemies remain) */
      if (state.enemies.length === 0) continue;

      /* Papaya ongoing 3-seed burst */
      if (p.type === "porumb" && p.burstLeft > 0) {
        p.burstTimer -= dt;
        if (p.burstTimer <= 0) {
          fireKernel(p);
          p.burstLeft -= 1;
          p.burstTimer = def.burstGap;
        }
      }

      p.cooldown -= dt;
      if (p.cooldown > 0) continue;

      if (p.type === "porumb") {
        const target = findFirstEnemyInRow(p.row, p.x - 10);
        if (target) {
          fireKernel(p);
          p.burstLeft = def.burstCount - 1;
          p.burstTimer = def.burstGap;
          p.cooldown = def.cooldown;
        }
      } else if (p.type === "vie") {
        const target = findFirstEnemyInRow(p.row, p.x - 12, p.x + def.range);
        if (target) {
          p.cooldown = def.cooldown;
          p.actionAnim = 1.0;
          state.tendrils.push({
            x1: p.x + 16,
            y1: p.y - 4,
            x2: target.x,
            y2: target.y + 4,
            life: 0.34,
            maxLife: 0.34
          });
          damageEnemy(target, def.damage, "vine");
          target.entangleTimer = Math.max(target.entangleTimer, def.slowDuration);
          if (target.type === "turloi") {
            target.rootTimer = Math.max(target.rootTimer, 0.45);
          }
          Sound.playVine();
        }
      } else if (p.type === "dovleac") {
        const nearby = state.enemies.filter(function (e) {
          return e.row === p.row && e.x >= p.x - 24 && e.x <= p.x + def.thumpRange;
        });
        if (nearby.length > 0) {
          p.cooldown = def.cooldown;
          p.actionAnim = 1.0;
          Sound.playThump();
          spawnParticles(p.x + 16, p.y + 18, 12, "#c2934c", 30, 95, 2.5, 5, 160);
          for (let j = 0; j < nearby.length; j++) {
            const e = nearby[j];
            damageEnemy(e, def.damage, "thump");
            const push = e.type === "bolovan" ? def.knockback * 0.55 : def.knockback;
            e.x = Math.min(LOGICAL_W - 10, e.x + push);
          }
        }
      } else if (p.type === "prun") {
        const target = findPrunTarget(p.row, GATE_X);
        if (target) {
          p.cooldown = def.cooldown;
          p.actionAnim = 1.0;
          const dist = Math.hypot(target.x - p.x, target.y - p.y);
          const flightTime = Math.min(0.88, Math.max(0.45, dist / 460));
          /* Lead target slightly for accurate breadfruit lobs */
          const leadSpeed = target.deterTimer > 0 ? 0 : (target.entangleTimer > 0 ? target.speed * 0.48 : target.speed);
          const aimX = Math.max(GATE_X + 16, target.x - leadSpeed * flightTime * 0.55);
          state.projectiles.push({
            kind: "plum",
            startX: p.x + 4,
            startY: p.y - 22,
            targetX: aimX,
            targetY: target.y,
            x: p.x + 4,
            y: p.y - 22,
            t: 0,
            duration: flightTime,
            arcHeight: 68 + Math.min(44, dist * 0.08),
            damage: def.damage,
            crustDamage: def.crustDamage,
            splashDamage: def.splashDamage,
            splashRadius: def.splashRadius
          });
          Sound.playPlumLob();
        }
      }
    }
  }

  function fireKernel(plant) {
    const def = PLANT_DEFS.porumb;
    plant.actionAnim = 0.85;
    state.projectiles.push({
      kind: "kernel",
      row: plant.row,
      x: plant.x + 22,
      y: plant.y - 6 + (Math.random() * 6 - 3),
      vx: 440,
      damage: def.damage,
      crustDamage: def.crustDamage,
      life: 2.5
    });
    Sound.playKernel();
  }

  function findFirstEnemyInRow(row, minX, maxX) {
    let best = null;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.row !== row) continue;
      if (e.x < minX) continue;
      if (maxX !== undefined && e.x > maxX) continue;
      if (e.x > LOGICAL_W + 6) continue;
      if (!best || e.x < best.x) best = e;
    }
    return best;
  }

  function findPrunTarget(row, minX) {
    let best = null;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (Math.abs(e.row - row) > 1) continue;
      if (e.x < minX || e.x > LOGICAL_W + 8) continue;
      if (!best || e.x < best.x) best = e;
    }
    return best;
  }

  function updateWhistleWaves(dt) {
    for (let i = state.whistleWaves.length - 1; i >= 0; i--) {
      const w = state.whistleWaves[i];
      w.x += w.speed * dt;
      w.life -= dt;

      for (let j = 0; j < state.enemies.length; j++) {
        const e = state.enemies[j];
        if (e.row !== w.row || w.hitIds[e.id]) continue;
        if (Math.abs(e.x - w.x) < 42) {
          w.hitIds[e.id] = true;
          e.deterTimer = 3.6;
          e.attackCooldown = 0.8;
          const push = e.type === "bolovan" ? 48 : 74;
          e.x = Math.min(LOGICAL_W - 8, e.x + push);
          spawnParticles(e.x, e.y - 12, 8, "#58a8b8", 25, 85, 2, 4, 40);
          addFloatText(e.x, e.y - 24, "Pushed!", "#24667a");
        }
      }

      if (w.life <= 0 || w.x > LOGICAL_W + 60) {
        state.whistleWaves.splice(i, 1);
      }
    }
  }

  function updateProjectiles(dt) {
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      if (pr.kind === "kernel") {
        pr.x += pr.vx * dt;
        pr.life -= dt;
        let hit = false;
        for (let j = 0; j < state.enemies.length; j++) {
          const e = state.enemies[j];
          if (e.row !== pr.row) continue;
          if (Math.abs(pr.x - e.x) < e.radius + 9) {
            damageEnemy(e, e.crustHp > 0 ? pr.crustDamage : pr.damage, "kernel");
            spawnParticles(pr.x, pr.y, 4, "#ee9c34", 20, 65, 1.8, 3.2, 160);
            hit = true;
            break;
          }
        }
        if (hit || pr.life <= 0 || pr.x > LOGICAL_W + 20) {
          state.projectiles.splice(i, 1);
        }
      } else if (pr.kind === "plum") {
        pr.t += dt / pr.duration;
        const t = Math.min(1, pr.t);
        pr.x = pr.startX + (pr.targetX - pr.startX) * t;
        const baseY = pr.startY + (pr.targetY - pr.startY) * t;
        pr.y = baseY - Math.sin(t * Math.PI) * pr.arcHeight;

        if (pr.t >= 1) {
          /* Breadfruit splash impact */
          Sound.playPlumSplash();
          spawnParticles(pr.targetX, pr.targetY, 13, "#8fb548", 30, 105, 2.2, 4.8, 170);
          spawnParticles(pr.targetX, pr.targetY, 6, "#e3d69c", 20, 65, 2, 3.5, 180);

          let primaryHit = null;
          let bestDist = Infinity;
          for (let j = 0; j < state.enemies.length; j++) {
            const e = state.enemies[j];
            const d = Math.hypot(e.x - pr.targetX, e.y - pr.targetY);
            if (d <= pr.splashRadius + e.radius && d < bestDist) {
              bestDist = d;
              primaryHit = e;
            }
          }
          for (let j = 0; j < state.enemies.length; j++) {
            const e = state.enemies[j];
            const d = Math.hypot(e.x - pr.targetX, e.y - pr.targetY);
            if (d <= pr.splashRadius + e.radius) {
              const dmg =
                e === primaryHit
                  ? e.crustHp > 0
                    ? pr.crustDamage
                    : pr.damage
                  : pr.splashDamage;
              damageEnemy(e, dmg, "plum");
            }
          }
          state.projectiles.splice(i, 1);
        }
      }
    }
  }

  function updateTendrils(dt) {
    for (let i = state.tendrils.length - 1; i >= 0; i--) {
      state.tendrils[i].life -= dt;
      if (state.tendrils[i].life <= 0) state.tendrils.splice(i, 1);
    }
  }

  function damageEnemy(enemy, amount, source) {
    if (enemy.hp <= 0) return;
    enemy.hitFlash = 1.0;

    if (enemy.crustHp > 0) {
      enemy.crustHp -= amount;
      if (enemy.crustHp <= 0) {
        const overflow = -enemy.crustHp;
        enemy.crustHp = 0;
        enemy.hp -= overflow;
        Sound.playCrustCrack();
        spawnParticles(enemy.x, enemy.y - 6, 16, "#ddeceb", 45, 135, 3, 6.5, 230);
        addFloatText(enemy.x, enemy.y - 26, "Shell cracked!", "#24667a");
      }
    } else {
      enemy.hp -= amount;
    }

    if (source === "vine") {
      spawnParticles(enemy.x, enemy.y + 4, 6, "#58b6c7", 18, 55, 2, 3.8, 120);
    }
  }

  function updateEnemies(dt) {
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (e.hp <= 0) {
        state.stats.defeated += 1;
        state.waveDefeatedEnemies += 1;
        Sound.playEnemyDefeat();
        spawnParticles(e.x, e.y, 10, "#66b2c2", 28, 95, 2.5, 5.2, 180);
        spawnParticles(e.x, e.y - 6, 6, "#eaf6f6", 20, 70, 2, 4.2, 120);
        addSeeds(e.reward, e.x, e.y, "+" + e.reward);
        state.enemies.splice(i, 1);
        syncHUD();
        continue;
      }

      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5);
      if (e.attackAnim > 0) e.attackAnim = Math.max(0, e.attackAnim - dt * 4);
      if (e.entangleTimer > 0) e.entangleTimer = Math.max(0, e.entangleTimer - dt);
      if (e.rootTimer > 0) e.rootTimer = Math.max(0, e.rootTimer - dt);
      if (e.deterTimer > 0) e.deterTimer = Math.max(0, e.deterTimer - dt);

      /* Pushed & stalled by Palm Fan gust */
      if (e.deterTimer > 0) {
        e.walkPhase += dt * 7;
        if (e.deterTimer > 2.6) {
          e.x = Math.min(LOGICAL_W - 6, e.x + 26 * dt);
        } else {
          /* Slowly hesitating forward at 38% speed */
          e.x -= e.speed * 0.38 * dt;
        }
        continue;
      }

      /* Check if colliding with a plant in its row */
      const blockingPlant = findBlockingPlant(e);
      if (blockingPlant) {
        e.attackCooldown -= dt;
        if (e.attackCooldown <= 0) {
          e.attackCooldown = e.attackRate;
          e.attackAnim = 1.0;
          blockingPlant.hp -= e.damage;
          blockingPlant.hitFlash = 1.0;
          spawnParticles(blockingPlant.x + 10, blockingPlant.y, 5, "#6fb5c4", 18, 55, 2, 3.8, 170);
          if (blockingPlant.hp <= 0) {
            destroyPlant(blockingPlant);
          }
        }
        continue;
      }

      /* Check if reached the garden gate on the left */
      if (e.x <= GATE_X + e.radius + 10) {
        e.x = GATE_X + e.radius + 10;
        e.attackCooldown -= dt;
        if (e.attackCooldown <= 0) {
          e.attackCooldown = e.attackRate * 1.12;
          e.attackAnim = 1.0;
          state.gateHp = Math.max(0, state.gateHp - e.damage);
          state.gateShake = 1.0;
          state.gateFlash = 1.0;
          Sound.playGateHit();
          spawnParticles(GATE_X + 8, e.y, 8, "#c29c64", 25, 80, 2, 4.5, 180);
          addFloatText(GATE_X + 18, e.y - 20, "-" + e.damage, "#b86b24");
          syncHUD();
          if (state.gateHp <= 0) {
            triggerDefeat();
            return;
          }
        }
        continue;
      }

      /* Advance right-to-left along raised garden bed */
      if (e.rootTimer <= 0) {
        const speedMul = e.entangleTimer > 0 ? 0.48 : 1.0;
        e.x -= e.speed * speedMul * dt;
        e.walkPhase += dt * (e.type === "turloi" ? 11 : e.type === "bolovan" ? 4.5 : 7.5) * speedMul;
      }
    }
  }

  function findBlockingPlant(enemy) {
    for (let c = COLS - 1; c >= 0; c--) {
      const p = state.grid[enemy.row][c];
      if (!p) continue;
      if (enemy.x <= p.x + 30 && enemy.x >= p.x - 16) {
        return p;
      }
    }
    return null;
  }

  function destroyPlant(plant) {
    state.grid[plant.row][plant.col] = null;
    state.plants = state.plants.filter(function (p) {
      return p.id !== plant.id;
    });
    spawnParticles(plant.x, plant.y, 12, "#4f8d52", 25, 90, 2.5, 5, 180);
    setFeedback(PLANT_DEFS[plant.type].name + " in lane " + (plant.row + 1) + " was washed away!", "error");
  }

  function updateRaindrops(dt) {
    let changed = false;
    for (let i = state.raindrops.length - 1; i >= 0; i--) {
      const d = state.raindrops[i];
      if (d.collected) {
        state.raindrops.splice(i, 1);
        changed = true;
        continue;
      }
      d.age += dt;
      if (d.y < d.targetY) {
        d.y = Math.min(d.targetY, d.y + 85 * dt);
      }
      if (d.age >= d.autoCollectAt) {
        collectRaindrop(d, false);
        state.raindrops.splice(i, 1);
        changed = true;
      }
    }
    if (changed) syncPrepControls();
  }

  function updateParticlesAndFloats(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      const ft = state.floatTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.floatTexts.splice(i, 1);
    }
  }

  /* ------------------------------------------------------------------------
     10. Hand-Painted Procedural Fallback Landscape (Addu Lagoon & Homestead)
     ------------------------------------------------------------------------ */
  function buildFallbackLandscape(c) {
    /* Pale sea-glass & warm sand tropical morning sky */
    const sky = c.createLinearGradient(0, 0, 0, 118);
    sky.addColorStop(0, "#c2dfe7");
    sky.addColorStop(0.55, "#dff0ee");
    sky.addColorStop(1, "#f4eed9");
    c.fillStyle = sky;
    c.fillRect(0, 0, LOGICAL_W, 120);

    /* Outer ocean horizon & shallow turquoise Addu lagoon */
    c.fillStyle = "#5a9ab0";
    c.fillRect(0, 108, LOGICAL_W, 14);

    const lagoon = c.createLinearGradient(0, 120, 0, 174);
    lagoon.addColorStop(0, "#76bec7");
    lagoon.addColorStop(0.55, "#98d3d1");
    lagoon.addColorStop(1, "#bee2d8");
    c.fillStyle = lagoon;
    c.fillRect(0, 120, LOGICAL_W, 56);

    /* Little flat distant atoll islands on the horizon (no hills or cliffs) */
    drawFlatDistantIsland(c, 325, 118, 148, 0.85);
    drawFlatDistantIsland(c, 610, 119, 360, 1.0);

    /* Soft sunlit lagoon water ripples */
    c.strokeStyle = "rgba(248, 252, 248, 0.52)";
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(270, 134); c.lineTo(355, 134);
    c.moveTo(455, 144); c.lineTo(565, 144);
    c.moveTo(670, 136); c.lineTo(790, 136);
    c.moveTo(860, 149); c.lineTo(985, 149);
    c.moveTo(525, 158); c.lineTo(645, 158);
    c.stroke();

    /* Warm pale coral-sand shoreline bank */
    c.fillStyle = "#e3d8be";
    c.beginPath();
    c.moveTo(175, 166);
    c.quadraticCurveTo(460, 158, 780, 164);
    c.quadraticCurveTo(960, 160, LOGICAL_W, 167);
    c.lineTo(LOGICAL_W, 196);
    c.lineTo(175, 196);
    c.closePath();
    c.fill();

    /* Coastal pandanus, banana & breadfruit garden greenery along upper verge */
    const hedgePuffs = [
      [226, 164, 16, "#4d8259"], [252, 168, 13, "#619767"],
      [410, 165, 15, "#467a54"], [438, 169, 12, "#5c9264"],
      [585, 163, 17, "#4d8259"], [614, 168, 13, "#639969"],
      [796, 164, 16, "#467a54"], [824, 169, 13, "#5f9465"],
      [992, 163, 18, "#457752"], [1028, 167, 15, "#5c9163"],
      [1078, 165, 17, "#4d8259"]
    ];
    for (let i = 0; i < hedgePuffs.length; i++) {
      const hp = hedgePuffs[i];
      c.fillStyle = hp[3];
      c.beginPath();
      c.arc(hp[0], hp[1], hp[2], 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "rgba(148, 196, 130, 0.42)";
      c.beginPath();
      c.arc(hp[0] - hp[2] * 0.25, hp[1] - hp[2] * 0.25, hp[2] * 0.55, 0, Math.PI * 2);
      c.fill();
    }

    /* Leaning coastal coconut palms framing the distant garden edge */
    drawBgCoconutPalm(c, 268, 170, -14, 62, 0.92);
    drawBgCoconutPalm(c, 545, 168, 12, 54, 0.82);
    drawBgCoconutPalm(c, 895, 169, -16, 60, 0.9);
    drawBgCoconutPalm(c, 1052, 172, -10, 68, 1.0);

    /* Warm coral-sand domestic yard foreground */
    const fieldGrad = c.createLinearGradient(0, 184, 0, LOGICAL_H);
    fieldGrad.addColorStop(0, "#dcd0b4");
    fieldGrad.addColorStop(0.18, "#d2c2a1");
    fieldGrad.addColorStop(0.75, "#c5b28e");
    fieldGrad.addColorStop(1, "#b7a27d");
    c.fillStyle = fieldGrad;
    c.fillRect(0, 184, LOGICAL_W, LOGICAL_H - 184);

    /* Subtle pale coral-sand grain specks across the yard */
    c.fillStyle = "rgba(248, 243, 228, 0.34)";
    for (let i = 0; i < 42; i++) {
      const gx = (i * 197 + 43) % LOGICAL_W;
      const gy = 196 + ((i * 89 + 17) % (LOGICAL_H - 210));
      c.fillRect(gx, gy, 3, 2);
    }

    /* Coastal pandan grass verge along top & sandy coastal approach on right */
    c.fillStyle = "#84aa74";
    c.fillRect(168, 182, LOGICAL_W - 168, 12);
    c.fillStyle = "#cbb995";
    c.beginPath();
    c.moveTo(976, 184);
    c.lineTo(LOGICAL_W, 184);
    c.lineTo(LOGICAL_W, LOGICAL_H);
    c.lineTo(978, LOGICAL_H);
    c.quadraticCurveTo(990, 380, 976, 184);
    c.closePath();
    c.fill();

    /* Spiky pandanus tufts tucked along the right verge corners */
    drawPandanusTuft(c, 1028, 192, 0.95);
    drawPandanusTuft(c, 1084, 195, 0.85);
    drawPandanusTuft(c, 1068, 558, 1.05);

    /* Left Homestead Yard & Pale Historic Coral-Wall Island House */
    c.fillStyle = "#d4c8ae";
    c.fillRect(0, 186, 174, LOGICAL_H - 186);

    /* Low pale coral-stone courtyard wall along upper yard */
    c.fillStyle = "#e8e1ce";
    c.strokeStyle = "#3c433f";
    c.lineWidth = 1.3;
    c.fillRect(0, 173, 206, 22);
    c.strokeRect(-2, 173, 208, 22);
    c.strokeStyle = "rgba(96, 98, 88, 0.34)";
    c.lineWidth = 1;
    for (let sx = 14; sx < 200; sx += 24) {
      c.beginPath();
      c.moveTo(sx, 173); c.lineTo(sx, 195);
      c.moveTo(sx - 12, 184); c.lineTo(sx + 12, 184);
      c.stroke();
    }

    /* Pale lime-plastered coral-stone house body */
    c.fillStyle = "#efe9da";
    c.strokeStyle = "#263338";
    c.lineWidth = 1.7;
    c.fillRect(8, 108, 168, 72);
    c.strokeRect(8, 108, 168, 72);

    /* Subtle horizontal coral-block masonry courses */
    c.strokeStyle = "rgba(130, 128, 114, 0.25)";
    c.lineWidth = 1;
    for (let cy = 122; cy < 168; cy += 14) {
      c.beginPath();
      c.moveTo(10, cy); c.lineTo(174, cy);
      c.stroke();
    }

    /* Cool sea-glass teal base plinth & shaded veranda platform */
    c.fillStyle = "#5c949e";
    c.fillRect(8, 162, 168, 12);
    c.fillStyle = "#d9d0ba";
    c.strokeStyle = "#263338";
    c.lineWidth = 1.4;
    c.fillRect(4, 172, 176, 12);
    c.strokeRect(4, 172, 176, 12);

    /* Shaded coastal timber doorway & louvered sea-glass shutters */
    c.fillStyle = "#483a2c";
    c.fillRect(82, 126, 26, 46);
    c.strokeStyle = "#263338";
    c.lineWidth = 1.3;
    c.strokeRect(82, 126, 26, 46);

    const shutterXs = [28, 126];
    for (let i = 0; i < shutterXs.length; i++) {
      const wx = shutterXs[i];
      c.fillStyle = "#4d8694";
      c.fillRect(wx - 4, 124, 34, 26);
      c.fillStyle = "#2a4149";
      c.fillRect(wx, 128, 26, 18);
      /* Louvered shutter slats */
      c.strokeStyle = "#8bc0c7";
      c.lineWidth = 1.1;
      for (let ly = 132; ly <= 143; ly += 4) {
        c.beginPath();
        c.moveTo(wx + 2, ly); c.lineTo(wx + 24, ly);
        c.stroke();
      }
      c.strokeStyle = "#263338";
      c.lineWidth = 1.3;
      c.strokeRect(wx - 4, 124, 34, 26);
    }

    /* Slender timber veranda posts supporting the wide tropical eaves */
    const postXs = [15, 70, 118, 165];
    for (let i = 0; i < postXs.length; i++) {
      c.fillStyle = "#7a5e42";
      c.strokeStyle = "#263338";
      c.lineWidth = 1.2;
      c.fillRect(postXs[i], 112, 6, 60);
      c.strokeRect(postXs[i], 112, 6, 60);
    }

    /* Low-pitched weathered monsoon-slate tropical hip roof with rainwater gutter */
    c.fillStyle = "#5f7f8c";
    c.strokeStyle = "#263338";
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(-6, 114);
    c.lineTo(28, 72);
    c.lineTo(154, 72);
    c.lineTo(192, 114);
    c.closePath();
    c.fill();
    c.stroke();

    /* Corrugated roof ridge seams */
    c.strokeStyle = "rgba(232, 242, 244, 0.25)";
    c.lineWidth = 1.2;
    for (let rx = 18; rx <= 172; rx += 12) {
      c.beginPath();
      c.moveTo(rx, 112);
      c.lineTo(rx * 0.78 + 20, 74);
      c.stroke();
    }
    /* Pale ridge cap, roof gutter & rainwater downspout */
    c.fillStyle = "#7e9ca6";
    c.fillRect(26, 69, 130, 5);
    c.fillStyle = "#c8d6d8";
    c.fillRect(-4, 112, 194, 4);
    c.strokeStyle = "#487c8a";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(182, 115);
    c.lineTo(182, 172);
    c.stroke();
  }

  function drawFlatDistantIsland(c, x, y, width, scale) {
    /* Flat coral-sand bar */
    c.fillStyle = "#e7dec4";
    c.fillRect(x, y, width, 4.5);
    /* Low flat coastal scrub strip */
    c.fillStyle = "#4e7e64";
    c.beginPath();
    c.moveTo(x + 6, y);
    c.lineTo(x + width - 6, y);
    c.lineTo(x + width - 14, y - 5 * scale);
    c.lineTo(x + 14, y - 5 * scale);
    c.closePath();
    c.fill();
    /* Tiny distant flat-atoll palm crowns */
    const step = 28 * scale;
    c.strokeStyle = "#3f6a56";
    c.fillStyle = "#47765e";
    c.lineWidth = 1.3;
    for (let px = x + 18; px < x + width - 16; px += step) {
      const h = (7 + ((Math.round(px) * 13) % 6)) * scale;
      c.beginPath();
      c.moveTo(px, y - 3);
      c.lineTo(px + ((Math.round(px) % 3) - 1) * 2, y - 3 - h);
      c.stroke();
      c.beginPath();
      c.arc(px + ((Math.round(px) % 3) - 1) * 2, y - 4 - h, 4.5 * scale, Math.PI, 0);
      c.fill();
    }
  }

  function drawBgCoconutPalm(c, x, y, lean, height, scale) {
    const topX = x + lean;
    const topY = y - height;
    /* Curved ringed palm trunk */
    c.strokeStyle = "#7a6750";
    c.lineWidth = 5 * scale;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + lean * 0.35, y - height * 0.55, topX, topY);
    c.stroke();

    /* Arching feather fronds */
    const angles = [-2.6, -2.0, -1.2, -0.4, 0.35, 2.7];
    c.strokeStyle = "#3c714c";
    c.lineWidth = 2.6 * scale;
    for (let i = 0; i < angles.length; i++) {
      const a = angles[i];
      const len = 24 * scale;
      const ex = topX + Math.cos(a) * len;
      const ey = topY + Math.sin(a) * len + 7 * scale;
      c.beginPath();
      c.moveTo(topX, topY);
      c.quadraticCurveTo(topX + Math.cos(a) * len * 0.55, topY + Math.sin(a) * len * 0.55 - 5 * scale, ex, ey);
      c.stroke();
    }
  }

  function drawPandanusTuft(c, x, y, scale) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    const blades = [-1.4, -1.0, -0.55, -0.1, 0.35, 0.85, 1.3];
    for (let i = 0; i < blades.length; i++) {
      const a = -Math.PI * 0.5 + blades[i] * 0.72;
      c.fillStyle = i % 2 === 0 ? "#487e54" : "#5e9764";
      c.beginPath();
      c.moveTo(-3, 0);
      c.quadraticCurveTo(Math.cos(a) * 14, Math.sin(a) * 16 - 4, Math.cos(a) * 24, Math.sin(a) * 20 + 4);
      c.quadraticCurveTo(Math.cos(a) * 12, Math.sin(a) * 10 + 2, 3, 0);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  /* ------------------------------------------------------------------------
     11. Main Canvas Rendering Pipeline
     ------------------------------------------------------------------------ */
  function render() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(LOGICAL_W * dpr);
    const targetH = Math.round(LOGICAL_H * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

    /* 1. Base Landscape (local assets/addu-garden.webp cover OR Addu procedural fallback) */
    drawBackgroundLandscape();

    /* 2. Coastal Sky Atmosphere (fallback clouds only when asset unloaded, ambient terns & wave tint) */
    drawSkyAtmosphere();

    /* 3. Raised Mulched Garden Beds (5x7 logical geometry; upper scenery stays unobscured) */
    drawFieldGrid();

    /* 4. Right-Side & Left-Boundary Blue/Ochre Entry Threat Markers */
    drawLaneThreatMarkers();

    /* 5. Left-Side Woven Harvest Baskets & Pale Coral-Stone Garden Gate */
    drawFarmGateAndHarvest();

    /* 6. Interactive Hover / Keyboard Cursor Preview & Range Guides */
    drawPlacementPreview();

    /* 7. Entities sorted by vertical depth (lanes 0..4) */
    drawEntities();

    /* 8. Taro Splashes, Projectiles, Palm Fan Gusts, Raindrops, Particles & Floats */
    drawTendrils();
    drawProjectiles();
    drawWhistleWaves();
    drawRaindrops();
    drawParticles();
    drawRainOverlay();
    drawFloatTexts();
  }

  function drawBackgroundLandscape() {
    if (bgImageReady) {
      /* Aspect-preserving cover crop biased gently top-left so coral-wall homestead & Addu lagoon stay visible */
      const iw = bgImage.naturalWidth;
      const ih = bgImage.naturalHeight;
      const scale = Math.max(LOGICAL_W / iw, LOGICAL_H / ih);
      const drawW = iw * scale;
      const drawH = ih * scale;
      const dx = (LOGICAL_W - drawW) * 0.12;
      const dy = (LOGICAL_H - drawH) * 0.15;
      ctx.drawImage(bgImage, dx, dy, drawW, drawH);

      /* Gentle warm coral-sand veil ONLY over lower yard so raised beds & sprites read clearly */
      const blend = ctx.createLinearGradient(0, 184, 0, LOGICAL_H);
      blend.addColorStop(0, "rgba(232, 224, 200, 0.0)");
      blend.addColorStop(0.14, "rgba(196, 180, 146, 0.15)");
      blend.addColorStop(1, "rgba(154, 136, 104, 0.22)");
      ctx.fillStyle = blend;
      ctx.fillRect(0, 184, LOGICAL_W, LOGICAL_H - 184);
    } else {
      ctx.drawImage(fallbackBgCanvas, 0, 0, LOGICAL_W, LOGICAL_H);
    }
  }

  function drawSkyAtmosphere() {
    const wave = WAVES[Math.min(state.waveIndex, WAVES.length - 1)];

    ctx.save();
    /* Disable flat oval clouds when painted assets/addu-garden.webp is loaded */
    if (!bgImageReady) {
      for (let i = 0; i < state.clouds.length; i++) {
        const cl = state.clouds[i];
        ctx.fillStyle = wave.rainRate > 0.4 ? "rgba(182, 202, 212, 0.44)" : "rgba(252, 253, 248, 0.48)";
        ctx.beginPath();
        ctx.ellipse(cl.x, cl.y, 44 * cl.scale, 13 * cl.scale, 0, 0, Math.PI * 2);
        ctx.ellipse(cl.x - 24 * cl.scale, cl.y + 4, 28 * cl.scale, 10 * cl.scale, 0, 0, Math.PI * 2);
        ctx.ellipse(cl.x + 26 * cl.scale, cl.y + 3, 30 * cl.scale, 10 * cl.scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    /* Subtle ambient white tern silhouettes gliding high above the lagoon */
    for (let i = 0; i < state.terns.length; i++) {
      const tn = state.terns[i];
      const flap = reducedMotion ? 0 : Math.sin(tn.phase) * 3.2;
      const half = tn.span * 0.5;
      ctx.strokeStyle = "rgba(42, 74, 88, 0.24)";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tn.x - half, tn.y + 1 - flap * 0.7);
      ctx.quadraticCurveTo(tn.x - half * 0.4, tn.y - 3 + flap, tn.x, tn.y + 1);
      ctx.quadraticCurveTo(tn.x + half * 0.4, tn.y - 3 + flap, tn.x + half, tn.y + 1 - flap * 0.7);
      ctx.stroke();

      ctx.strokeStyle = "rgba(252, 254, 252, 0.92)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    /* Monsoon wave daylight tint (upper sky & subtle ground veil) */
    ctx.fillStyle = wave.skyTint;
    ctx.fillRect(0, 0, LOGICAL_W, 200);
    ctx.fillStyle = wave.groundTint;
    ctx.fillRect(0, 200, LOGICAL_W, LOGICAL_H - 200);
    ctx.restore();
  }

  function drawFieldGrid() {
    const threat = getThreatSummary(state.waveIndex);

    ctx.save();
    /* Soft coral-sand yard frame around the 5 raised beds */
    ctx.fillStyle = "rgba(92, 76, 54, 0.12)";
    roundRectPath(ctx, GRID_X - 5, GRID_Y - 5, GRID_W + 10, GRID_H + 10, 6);
    ctx.fill();

    for (let r = 0; r < ROWS; r++) {
      const ry = GRID_Y + r * CELL_H;
      const bedY = ry + 3;
      const bedH = CELL_H - 6;
      const info = threat[r];
      const isThreat = info.count > 0;

      /* Subtle raised-bed drop shadow onto coral sand */
      ctx.fillStyle = "rgba(34, 42, 38, 0.16)";
      roundRectPath(ctx, GRID_X + 1, bedY + 2.5, GRID_W - 2, bedH, 4);
      ctx.fill();

      /* Raised mulched garden bed fill (alternating warm coconut-husk mulch tones) */
      ctx.fillStyle = r % 2 === 0 ? "rgba(104, 80, 52, 0.27)" : "rgba(124, 96, 64, 0.20)";
      roundRectPath(ctx, GRID_X, bedY, GRID_W, bedH, 4);
      ctx.fill();

      /* Pale coral-stone / timber raised bed rim highlight & lower bevel */
      ctx.strokeStyle = "rgba(238, 230, 208, 0.52)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(GRID_X + 4, bedY + 0.8);
      ctx.lineTo(GRID_X + GRID_W - 4, bedY + 0.8);
      ctx.stroke();

      ctx.strokeStyle = "rgba(56, 48, 36, 0.34)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(GRID_X + 4, bedY + bedH - 0.5);
      ctx.lineTo(GRID_X + GRID_W - 4, bedY + bedH - 0.5);
      ctx.stroke();

      /* Subtle warm ochre & sea-glass threat tint along threatened beds during prep */
      if (isThreat && (state.phase === "prep" || state.phase === "title")) {
        const pulse = reducedMotion ? 0.12 : 0.08 + Math.sin(state.time * 3.2 + r) * 0.04;
        ctx.fillStyle = "rgba(216, 152, 48, " + pulse.toFixed(3) + ")";
        roundRectPath(ctx, GRID_X + 1, bedY + 1, GRID_W - 2, bedH - 2, 3);
        ctx.fill();

        /* Crisp monsoon-blue & ochre left/right bed accent trims */
        ctx.fillStyle = "rgba(42, 111, 130, 0.72)";
        ctx.fillRect(GRID_X + 1, bedY + 4, 3, bedH - 8);
        ctx.fillStyle = "rgba(216, 152, 48, 0.82)";
        ctx.fillRect(GRID_X + GRID_W - 4, bedY + 4, 3, bedH - 8);
      }

      /* Fine coconut-husk mulch texture rows */
      ctx.strokeStyle = "rgba(62, 46, 28, 0.13)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(GRID_X + 10, ry + CELL_H * 0.34);
      ctx.lineTo(GRID_X + GRID_W - 10, ry + CELL_H * 0.34);
      ctx.moveTo(GRID_X + 10, ry + CELL_H * 0.68);
      ctx.lineTo(GRID_X + GRID_W - 10, ry + CELL_H * 0.68);
      ctx.stroke();

      /* Subtle plot dividers inside the raised bed */
      for (let col = 0; col < COLS; col++) {
        const cx = GRID_X + col * CELL_W;
        if (col > 0) {
          ctx.strokeStyle = "rgba(246, 240, 224, 0.34)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx + 0.5, bedY + 2);
          ctx.lineTo(cx + 0.5, bedY + bedH - 2);
          ctx.stroke();
        }
        /* Tiny coral-pebble plot corner mark */
        ctx.fillStyle = "rgba(248, 242, 226, 0.44)";
        ctx.fillRect(cx + 4, bedY + 3, 2, 2);
      }

      /* Left-boundary lane badge (fits cleanly between gate x=162 and bed x=178; visible at 390px) */
      const badgeX = GRID_X - 14.5;
      const badgeY = ry + CELL_H * 0.5;
      if (isThreat) {
        /* Compact ochre & monsoon-blue left threat flag pill with lane number */
        ctx.fillStyle = info.hasHeavy ? "#28697d" : "#d49230";
        ctx.strokeStyle = "#1d2d35";
        ctx.lineWidth = 1.2;
        roundRectPath(ctx, badgeX, badgeY - 12, 14, 19, 3);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#faf7ee";
        ctx.font = "700 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(r + 1), badgeX + 7, badgeY - 2);

        /* Compact incoming count pip beneath badge during prep/title */
        if (state.phase === "prep" || state.phase === "title") {
          ctx.fillStyle = "#1f4f63";
          roundRectPath(ctx, badgeX - 0.5, badgeY + 9, 15, 12, 3);
          ctx.fill();
          ctx.fillStyle = "#f4efe0";
          ctx.font = "700 8.5px 'Segoe UI', sans-serif";
          ctx.fillText("×" + info.count, badgeX + 7, badgeY + 15.5);
        }
      } else {
        ctx.fillStyle = "rgba(244, 238, 222, 0.64)";
        roundRectPath(ctx, badgeX + 0.5, badgeY - 9, 13, 18, 3);
        ctx.fill();
        ctx.fillStyle = "rgba(38, 58, 66, 0.68)";
        ctx.font = "700 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(r + 1), badgeX + 7, badgeY);
      }
    }

    /* Clean slate-sepia border framing the 5x7 raised beds */
    ctx.strokeStyle = "rgba(42, 56, 60, 0.42)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(GRID_X, GRID_Y, GRID_W, GRID_H);
    ctx.restore();
  }

  function drawLaneThreatMarkers() {
    const threat = getThreatSummary(state.waveIndex);
    ctx.save();

    for (let r = 0; r < ROWS; r++) {
      const info = threat[r];
      if (info.count <= 0) continue;

      const cy = GRID_Y + r * CELL_H + CELL_H * 0.5;
      const sx = GRID_X + GRID_W + 24;
      const bob = reducedMotion ? 0 : Math.sin(state.time * 3.4 + r * 1.1) * 2.2;

      /* Directional monsoon-blue / ochre entry chevrons pointing left into the bed */
      ctx.strokeStyle = info.hasHeavy ? "rgba(208, 138, 38, 0.88)" : "rgba(38, 108, 128, 0.82)";
      ctx.lineWidth = 2.3;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const chevrons = info.count >= 4 || info.hasHeavy ? 2 : 1;
      for (let k = 0; k < chevrons; k++) {
        const cx = sx - 10 + k * 7 - bob * 0.6;
        ctx.beginPath();
        ctx.moveTo(cx + 5, cy - 6);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + 5, cy + 6);
        ctx.stroke();
      }

      /* Driftwood stake & blue/ochre coastal pennant on right approach */
      const px = sx + 22;
      ctx.strokeStyle = "#695843";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, cy + 16);
      ctx.lineTo(px, cy - 17);
      ctx.stroke();

      /* Swallowtail monsoon-blue pennant cloth with ochre hoist band */
      ctx.fillStyle = "#296e82";
      ctx.strokeStyle = "#1d2d35";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px, cy - 16);
      ctx.lineTo(px + 34, cy - 12 + bob * 0.5);
      ctx.lineTo(px + 28, cy - 3 + bob * 0.5);
      ctx.lineTo(px + 34, cy + 4 + bob * 0.5);
      ctx.lineTo(px, cy + 3);
      ctx.closePath();
      ctx.fill();

      /* Warm ochre hoist stripe clipped cleanly inside pennant edge */
      ctx.fillStyle = "#dc9c36";
      ctx.fillRect(px + 1, cy - 15, 6, 17.5);

      /* Re-trace swallowtail outline cleanly over both bands */
      ctx.beginPath();
      ctx.moveTo(px, cy - 16);
      ctx.lineTo(px + 34, cy - 12 + bob * 0.5);
      ctx.lineTo(px + 28, cy - 3 + bob * 0.5);
      ctx.lineTo(px + 34, cy + 4 + bob * 0.5);
      ctx.lineTo(px, cy + 3);
      ctx.closePath();
      ctx.stroke();

      /* Miniature cream pips hinting enemy construct composition */
      ctx.fillStyle = "#f5faf9";
      if (info.hasHeavy) {
        /* Faceted Saltback crystal dome pip */
        ctx.beginPath();
        ctx.moveTo(px + 11, cy - 2 + bob * 0.3);
        ctx.lineTo(px + 13, cy - 9 + bob * 0.3);
        ctx.lineTo(px + 17, cy - 11 + bob * 0.3);
        ctx.lineTo(px + 21, cy - 8 + bob * 0.3);
        ctx.lineTo(px + 22, cy - 2 + bob * 0.3);
        ctx.closePath();
        ctx.fill();
      } else if (info.hasFast) {
        /* Swept Skipper wave-fin pip */
        ctx.beginPath();
        ctx.moveTo(px + 11, cy - 2 + bob * 0.3);
        ctx.quadraticCurveTo(px + 14, cy - 11 + bob * 0.3, px + 22, cy - 10 + bob * 0.3);
        ctx.quadraticCurveTo(px + 18, cy - 5 + bob * 0.3, px + 20, cy - 2 + bob * 0.3);
        ctx.closePath();
        ctx.fill();
      } else {
        /* Standard Saltling foam droplet pip */
        ctx.beginPath();
        ctx.arc(px + 16.5, cy - 6 + bob * 0.3, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      /* Small count label beside pennant during prep/title */
      if (state.phase === "prep" || state.phase === "title") {
        ctx.fillStyle = "rgba(29, 45, 53, 0.88)";
        ctx.font = "700 10px 'Segoe UI', sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText("×" + info.count, px + 40, cy - 5);
      }
    }
    ctx.restore();
  }

  function drawFarmGateAndHarvest() {
    const wave = WAVES[Math.min(state.waveIndex, WAVES.length - 1)];
    const hpRatio = state.gateHp / MAX_GATE_HP;
    const shakeX = !reducedMotion && state.gateShake > 0 ? Math.sin(state.time * 48) * 3.5 * state.gateShake : 0;

    ctx.save();
    ctx.translate(shakeX, 0);

    /* Woven palm-leaf harvest baskets tucked safely behind the coral-wall gate */
    drawHarvestBasket(64, 272, "papaya");
    drawHarvestBasket(78, 355, "breadfruit");
    drawHarvestBasket(62, 444, "coconut");
    drawHarvestBasket(88, 514, "taro");

    /* Pale weathered coral-stone gate piers top & bottom */
    ctx.fillStyle = "#e6dfd0";
    ctx.strokeStyle = "#263338";
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, GATE_X - 14, GRID_Y - 12, 26, 20, 3);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, GATE_X - 14, GRID_Y + GRID_H - 6, 26, 20, 3);
    ctx.fill();
    ctx.stroke();
    /* Subtle coral-block cap line */
    ctx.strokeStyle = "rgba(116, 114, 100, 0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(GATE_X - 12, GRID_Y - 4); ctx.lineTo(GATE_X + 10, GRID_Y - 4);
    ctx.moveTo(GATE_X - 12, GRID_Y + GRID_H + 2); ctx.lineTo(GATE_X + 10, GRID_Y + GRID_H + 2);
    ctx.stroke();

    /* Five sturdy weathered coastal-timber & sea-glass trimmed gate panels */
    for (let r = 0; r < ROWS; r++) {
      const py = GRID_Y + r * CELL_H + 5;
      const ph = CELL_H - 10;

      ctx.fillStyle = state.gateFlash > 0.2 ? "#d68d46" : "#a8875b";
      ctx.strokeStyle = "#243238";
      ctx.lineWidth = 1.6;
      roundRectPath(ctx, GATE_X - 9, py, 19, ph, 3);
      ctx.fill();
      ctx.stroke();

      /* Sea-glass blue painted horizontal cross-braces */
      ctx.fillStyle = "#487f8d";
      ctx.fillRect(GATE_X - 8, py + ph * 0.24, 17, 5);
      ctx.fillRect(GATE_X - 8, py + ph * 0.68, 17, 5);

      /* Iron latch hinge strap */
      ctx.fillStyle = "#314046";
      ctx.fillRect(GATE_X - 9, py + ph * 0.45, 10, 4);

      /* Visible wear cracks when gate HP drops */
      if (hpRatio < 0.72) {
        ctx.strokeStyle = "#243238";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(GATE_X + 9, py + 14);
        ctx.lineTo(GATE_X + 1, py + 22);
        ctx.lineTo(GATE_X + 6, py + 28);
        ctx.stroke();
      }
      if (hpRatio < 0.38) {
        ctx.beginPath();
        ctx.moveTo(GATE_X + 9, py + ph - 18);
        ctx.lineTo(GATE_X - 2, py + ph - 10);
        ctx.stroke();
      }
    }

    /* Warm hanging veranda/gate lantern glowing during squall & storm waves */
    if (wave.lantern > 0) {
      const lx = GATE_X - 2;
      const ly = GRID_Y - 2;
      const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 78);
      glow.addColorStop(0, "rgba(255, 210, 118, " + (0.55 * wave.lantern).toFixed(2) + ")");
      glow.addColorStop(1, "rgba(255, 184, 80, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 78, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f7cf6c";
      ctx.strokeStyle = "#243238";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(lx, ly, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawHarvestBasket(x, y, crop) {
    ctx.save();
    /* Shadow */
    ctx.fillStyle = "rgba(34, 42, 38, 0.22)";
    ctx.beginPath();
    ctx.ellipse(x, y + 18, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    /* Woven palm-frond garden basket */
    ctx.fillStyle = "#c8a468";
    ctx.strokeStyle = "#263338";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 19, y - 2);
    ctx.lineTo(x + 19, y - 2);
    ctx.lineTo(x + 14, y + 16);
    ctx.lineTo(x - 14, y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    /* Woven palm lattice lines */
    ctx.strokeStyle = "rgba(68, 56, 36, 0.34)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x - 16, y + 5); ctx.lineTo(x + 16, y + 5);
    ctx.moveTo(x - 15, y + 11); ctx.lineTo(x + 15, y + 11);
    ctx.stroke();

    /* Local island garden crops peeking above basket rim */
    ctx.strokeStyle = "#263338";
    ctx.lineWidth = 1.3;
    if (crop === "papaya") {
      ctx.fillStyle = "#eb9132";
      ctx.beginPath(); ctx.ellipse(x - 7, y - 6, 5.5, 8.5, -0.32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f2aa3f";
      ctx.beginPath(); ctx.ellipse(x + 6, y - 7, 5.5, 8.5, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#e38228";
      ctx.beginPath(); ctx.ellipse(x, y - 9, 5.5, 8.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (crop === "breadfruit") {
      ctx.fillStyle = "#8cb54a";
      ctx.beginPath(); ctx.arc(x - 7, y - 7, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#9bc255";
      ctx.beginPath(); ctx.arc(x + 6, y - 8, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#5f8233";
      ctx.fillRect(x - 9, y - 9, 1.5, 1.5);
      ctx.fillRect(x + 5, y - 10, 1.5, 1.5);
    } else if (crop === "coconut") {
      ctx.fillStyle = "#5c8c46";
      ctx.beginPath(); ctx.ellipse(x - 7, y - 6, 6.5, 8, -0.18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#9c7844";
      ctx.beginPath(); ctx.ellipse(x + 6, y - 6, 6.5, 8, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      /* Taro corms & heart leaf peeking out */
      ctx.fillStyle = "#3f874f";
      ctx.beginPath();
      ctx.moveTo(x - 10, y - 6);
      ctx.quadraticCurveTo(x - 4, y - 20, x + 2, y - 14);
      ctx.quadraticCurveTo(x + 12, y - 18, x + 10, y - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#8a6d52";
      ctx.beginPath(); ctx.ellipse(x - 6, y - 5, 5, 6.5, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x + 5, y - 5, 5, 6.5, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    /* Basket rim */
    ctx.fillStyle = "#d6b57c";
    roundRectPath(ctx, x - 21, y - 5, 42, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawPlacementPreview() {
    if (state.phase !== "prep" && state.phase !== "wave") return;

    const tool = state.selectedTool;

    /* Error cell brief warm ochre pulse */
    if (state.errorCellFlash) {
      const ef = state.errorCellFlash;
      ctx.save();
      ctx.fillStyle = "rgba(206, 122, 38, " + (0.36 * (ef.timer / 0.55)).toFixed(2) + ")";
      ctx.fillRect(GRID_X + ef.col * CELL_W + 2, GRID_Y + ef.row * CELL_H + 2, CELL_W - 4, CELL_H - 4);
      ctx.restore();
    }

    if (tool === "suierac") {
      const hoverRow = state.hoverPoint.y >= 0 ? getRowFromY(state.hoverPoint.y) : -1;
      const whistleRow = hoverRow >= 0 ? hoverRow : (state.keyCursor.visible ? state.keyCursor.row : -1);
      if (whistleRow < 0) return;

      const ry = GRID_Y + whistleRow * CELL_H;
      const cy = ry + CELL_H * 0.5;
      ctx.save();
      /* Highlight entire chosen lane for Palm Fan gust */
      ctx.fillStyle = "rgba(42, 111, 130, 0.16)";
      ctx.fillRect(GRID_X, ry + 1, GRID_W, CELL_H - 2);
      ctx.strokeStyle = "#296e82";
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 5]);
      ctx.strokeRect(GRID_X + 2, ry + 2, GRID_W - 4, CELL_H - 4);
      ctx.setLineDash([]);

      /* Woven palm-frond fan & gust-ribbon preview near gate */
      ctx.fillStyle = "#d9b060";
      ctx.strokeStyle = "#1d2d35";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(GATE_X + 10, cy);
      ctx.lineTo(GATE_X + 26, cy - 15);
      ctx.quadraticCurveTo(GATE_X + 35, cy, GATE_X + 26, cy + 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "#2a6f82";
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(GATE_X + 36, cy - 9);
      ctx.quadraticCurveTo(GATE_X + 54, cy - 13, GATE_X + 68, cy - 7);
      ctx.moveTo(GATE_X + 38, cy);
      ctx.quadraticCurveTo(GATE_X + 58, cy - 3, GATE_X + 76, cy + 2);
      ctx.moveTo(GATE_X + 36, cy + 9);
      ctx.quadraticCurveTo(GATE_X + 52, cy + 12, GATE_X + 66, cy + 7);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const targetCell = state.hoverCell || (state.keyCursor.visible ? state.keyCursor : null);
    if (!targetCell) return;

    const row = targetCell.row;
    const col = targetCell.col;
    const rx = GRID_X + col * CELL_W;
    const ry = GRID_Y + row * CELL_H;

    ctx.save();

    if (tool === "sapa") {
      const occ = state.grid[row][col];
      ctx.fillStyle = occ ? "rgba(206, 122, 38, 0.22)" : "rgba(56, 74, 80, 0.12)";
      ctx.fillRect(rx + 2, ry + 2, CELL_W - 4, CELL_H - 4);
      drawCornerBrackets(rx + 3, ry + 3, CELL_W - 6, CELL_H - 6, occ ? "#c07326" : "#496068");
      if (occ) {
        const refund = Math.round(PLANT_DEFS[occ.type].cost * 0.5);
        ctx.fillStyle = "#faf6ea";
        ctx.strokeStyle = "#1d2d35";
        ctx.lineWidth = 1.2;
        roundRectPath(ctx, rx + CELL_W * 0.5 - 35, ry + 5, 70, 18, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#286b54";
        ctx.font = "700 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("+" + refund + " seeds", rx + CELL_W * 0.5, ry + 14);
      }
      ctx.restore();
      return;
    }

    /* Plant placement preview */
    const def = PLANT_DEFS[tool];
    if (!def) {
      ctx.restore();
      return;
    }

    const occupied = Boolean(state.grid[row][col]);
    const affordable = state.seeds >= def.cost;
    const valid = !occupied && affordable;

    /* Show 3-lane coverage hint when placing Breadfruit */
    if (tool === "prun" && valid) {
      ctx.fillStyle = "rgba(56, 134, 148, 0.12)";
      for (let dr = -1; dr <= 1; dr++) {
        const nr = row + dr;
        if (nr >= 0 && nr < ROWS) {
          ctx.fillRect(GRID_X + 2, GRID_Y + nr * CELL_H + 2, GRID_W - 4, CELL_H - 4);
        }
      }
    }

    ctx.fillStyle = valid ? "rgba(44, 114, 72, 0.18)" : "rgba(204, 118, 38, 0.22)";
    ctx.fillRect(rx + 2, ry + 2, CELL_W - 4, CELL_H - 4);
    drawCornerBrackets(rx + 3, ry + 3, CELL_W - 6, CELL_H - 6, valid ? "#2c7349" : "#b86822");

    /* Translucent sprite preview on empty plot */
    if (!occupied) {
      const c = cellCenter(row, col);
      ctx.globalAlpha = valid ? 0.62 : 0.36;
      drawPlantSprite(
        {
          type: tool,
          x: c.x,
          y: c.y,
          hp: def.hp,
          maxHp: def.hp,
          cooldown: def.cooldown * 0.5,
          spawnAnim: 0,
          actionAnim: 0,
          hitFlash: 0,
          swayOffset: 0
        },
        true
      );
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  function drawCornerBrackets(x, y, w, h, color) {
    const len = 12;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y + len); ctx.lineTo(x, y); ctx.lineTo(x + len, y);
    ctx.moveTo(x + w - len, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + len);
    ctx.moveTo(x + w, y + h - len); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - len, y + h);
    ctx.moveTo(x + len, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + h - len);
    ctx.stroke();
  }

  /* ------------------------------------------------------------------------
     12. Hand-Crafted Code-Native Sprites (Garden Units & Salt Constructs)
     ------------------------------------------------------------------------ */
  function drawEntities() {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const plant = state.grid[r][c];
        if (plant) drawPlantSprite(plant, false);
      }
      const rowEnemies = state.enemies
        .filter(function (e) {
          return e.row === r;
        })
        .sort(function (a, b) {
          return a.x - b.x;
        });
      for (let i = 0; i < rowEnemies.length; i++) {
        drawEnemySprite(rowEnemies[i]);
      }
    }
  }

  function drawPlantSprite(p, isGhost) {
    const sway = reducedMotion || isGhost ? 0 : Math.sin(state.time * 2.4 + p.swayOffset) * 2.1;
    const popScale = p.spawnAnim > 0 ? 1 + Math.sin(p.spawnAnim * Math.PI) * 0.22 - p.spawnAnim * 0.25 : 1;

    ctx.save();
    ctx.translate(p.x, p.y + 18);
    ctx.scale(popScale, popScale);

    /* Contact shadow grounding the unit on the mulched bed */
    ctx.fillStyle = "rgba(32, 42, 38, 0.24)";
    ctx.beginPath();
    ctx.ellipse(0, 2, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#1f2e30";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    if (p.type === "porumb") {
      /* Papaya: upright ringed trunk, golden-orange fruit cluster, lobed palmate leaves */
      const recoil = p.actionAnim * 4.5;
      const topX = sway * 0.7 + recoil * 0.45;
      ctx.translate(recoil * 0.35, 0);

      /* Upright tapered ringed trunk */
      ctx.fillStyle = "#9d9264";
      ctx.strokeStyle = "#1f2e30";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-5.5, 1);
      ctx.quadraticCurveTo(-4, -18, topX - 3.2, -36);
      ctx.lineTo(topX + 3.2, -36);
      ctx.quadraticCurveTo(4.5, -18, 5.5, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Leaf-scar horizontal trunk rings aligned along trunk bend */
      ctx.strokeStyle = "rgba(44, 52, 36, 0.48)";
      ctx.lineWidth = 1.1;
      for (let ry = -6; ry >= -26; ry -= 6) {
        const frac = -ry / 36;
        const cx = topX * frac * frac;
        const hw = 4.9 - frac * 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - hw, ry);
        ctx.lineTo(cx + hw, ry);
        ctx.stroke();
      }

      /* Radiating long petioles & distinctive deeply-lobed palmate papaya leaves */
      const leafSpecs = [
        [topX - 18, -42, -0.55, 0.92, "#397a42"],
        [topX + 18, -43, 0.52, 0.92, "#3f8446"],
        [topX - 11, -50, -0.22, 0.86, "#4d944f"],
        [topX + 11, -50, 0.24, 0.86, "#559e54"],
        [topX, -53, 0, 0.96, "#5fa85a"]
      ];
      ctx.strokeStyle = "#4d7d43";
      ctx.lineWidth = 2.1;
      for (let i = 0; i < leafSpecs.length; i++) {
        ctx.beginPath();
        ctx.moveTo(topX, -35);
        ctx.lineTo(leafSpecs[i][0], leafSpecs[i][1]);
        ctx.stroke();
      }
      for (let i = 0; i < leafSpecs.length; i++) {
        const ls = leafSpecs[i];
        drawPapayaLeaf(ls[0], ls[1], ls[2], ls[3], ls[4]);
      }

      /* Plump golden-orange papaya fruits clustered right beneath the crown */
      drawPapayaFruit(topX - 7.5, -27, -0.28, "#e6852a");
      drawPapayaFruit(topX + 8, -26.5, 0.28, "#f3a33b");
      drawPapayaFruit(topX + 0.5, -23.5, 0.04, "#ef9432");
    } else if (p.type === "vie") {
      /* Taro: broad heart-shaped leaves on stems over a damp splash sheen */
      const lunge = p.actionAnim * 5;

      /* Moist bed basin sheen */
      ctx.fillStyle = "rgba(74, 158, 174, 0.34)";
      ctx.beginPath();
      ctx.ellipse(2, 1, 21, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      /* Sturdy arching taro stems */
      ctx.strokeStyle = "#1f2e30";
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      ctx.moveTo(-2, 0); ctx.quadraticCurveTo(-10, -16, -15 + sway * 0.4, -29);
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(1, -20, sway * 0.6 + lunge * 0.4, -39);
      ctx.moveTo(3, 0); ctx.quadraticCurveTo(11, -15, 15 + lunge * 0.7, -27);
      ctx.stroke();

      ctx.strokeStyle = "#76aa59";
      ctx.lineWidth = 2.8;
      ctx.stroke();

      /* Broad heart-shaped taro leaves with pale midribs */
      drawTaroLeaf(-16 + sway * 0.4, -31, -0.52, 0.9, "#2d7344");
      drawTaroLeaf(sway * 0.6 + lunge * 0.4, -41, -0.05, 1.05, "#3b884e");
      drawTaroLeaf(16 + lunge * 0.7, -29, 0.46, 0.96, "#4c9e5a");

      /* Glistening wet water droplet at front leaf tip */
      const dropR = p.actionAnim > 0.1 ? 4.8 : 2.8;
      ctx.fillStyle = "#78d2df";
      ctx.strokeStyle = "#1f2e30";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(24 + lunge, -24, dropR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.type === "dovleac") {
      /* Coconut Husk: green & fibrous oval husk shield with reaction pushback */
      const thumpY = p.actionAnim > 0 ? -Math.sin(p.actionAnim * Math.PI) * 10 : 0;
      const sx = p.actionAnim > 0 ? 1 + Math.sin(p.actionAnim * Math.PI) * 0.14 : 1;
      const sy = p.actionAnim > 0 ? 1 - Math.sin(p.actionAnim * Math.PI) * 0.12 : 1;

      if (p.actionAnim > 0.1) {
        /* Coastal sand-ochre & sea-glass reaction push shockwave ring */
        ctx.strokeStyle = "rgba(214, 152, 48, " + (p.actionAnim * 0.75).toFixed(2) + ")";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(8, 1, 28 + (1 - p.actionAnim) * 46, 10 + (1 - p.actionAnim) * 14, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.translate(0, thumpY);
      ctx.scale(sx, sy);

      /* Flanking fibrous golden-coir side husks bracing the shield */
      ctx.strokeStyle = "#1f2e30";
      ctx.lineWidth = 1.6;
      ctx.fillStyle = "#95713d";
      ctx.beginPath(); ctx.ellipse(-15, -13, 9, 13.5, -0.22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#538243";
      ctx.beginPath(); ctx.ellipse(15, -13, 9, 13.5, 0.22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      /* Main tall oval green & fibrous coconut husk shield */
      ctx.fillStyle = "#4b8241";
      ctx.beginPath();
      ctx.ellipse(0, -17, 15.5, 19.5, 0, 0, Math.PI * 2);
      ctx.fill();

      /* Lower fibrous coir husk sheath wrap following exact outer oval contour */
      ctx.fillStyle = "#a57f46";
      ctx.beginPath();
      ctx.ellipse(0, -17, 15.5, 19.5, 0, 0.14 * Math.PI, 0.86 * Math.PI);
      ctx.quadraticCurveTo(0, -14, 14.0, -8.7);
      ctx.closePath();
      ctx.fill();

      /* Crisp outer oval shield outline */
      ctx.strokeStyle = "#1f2e30";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -17, 15.5, 19.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      /* Fibrous coir vertical striations & sunlit green rind highlight */
      ctx.strokeStyle = "rgba(64, 46, 22, 0.45)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-7, -14); ctx.quadraticCurveTo(-8, -7, -6, -1);
      ctx.moveTo(0, -15); ctx.lineTo(0, 1);
      ctx.moveTo(7, -14); ctx.quadraticCurveTo(8, -7, 6, -1);
      ctx.stroke();

      ctx.strokeStyle = "rgba(196, 228, 156, 0.52)";
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(-3.5, -19, 10.5, Math.PI * 1.08, Math.PI * 1.52);
      ctx.stroke();

      /* Tri-lobed green coconut calyx cap at crown */
      ctx.fillStyle = "#3a6934";
      ctx.strokeStyle = "#1f2e30";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(0, -35.5, 6.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      /* Visible frayed scuff marks when shield takes damage */
      const hpPct = p.hp / p.maxHp;
      if (hpPct < 0.68) {
        ctx.strokeStyle = "#382918";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(7, -25); ctx.lineTo(13, -18); ctx.lineTo(9, -11);
        ctx.stroke();
      }
      if (hpPct < 0.35) {
        ctx.beginPath();
        ctx.moveTo(-11, -21); ctx.lineTo(-5, -14); ctx.lineTo(-9, -7);
        ctx.stroke();
      }
    } else if (p.type === "prun") {
      /* Breadfruit: sturdy trunk, deeply pinnately-lobed leaves, big textured green breadfruit */
      const nod = p.actionAnim * -5;
      ctx.fillStyle = "#7e6e58";
      ctx.strokeStyle = "#1f2e30";
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-6, 1);
      ctx.quadraticCurveTo(-5, -13, -3 + nod * 0.3, -24);
      ctx.lineTo(4 + nod * 0.3, -24);
      ctx.quadraticCurveTo(5, -13, 7, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Spreading canopy of distinctive deeply-lobed breadfruit leaves */
      ctx.translate(sway * 0.5 + nod * 0.5, 0);
      drawBreadfruitLeaf(-14, -33, -0.78, 0.96, "#2b693c");
      drawBreadfruitLeaf(14, -33, 0.78, 0.96, "#2f7040");
      drawBreadfruitLeaf(-9, -42, -0.32, 0.94, "#3b8048");
      drawBreadfruitLeaf(9, -42, 0.32, 0.94, "#448c4f");
      drawBreadfruitLeaf(0, -45, 0, 0.98, "#4c9656");

      /* Three big textured yellow-green breadfruits hanging in front */
      const fruits = [[-11, -28, 6.4], [11, -27, 6.5], [0, -35, 7.1]];
      for (let i = 0; i < fruits.length; i++) {
        const fx = fruits[i][0];
        const fy = fruits[i][1];
        const fr = fruits[i][2];
        ctx.fillStyle = i === 2 ? "#9dc554" : "#8ab346";
        ctx.strokeStyle = "#1f2e30";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(fx, fy, fr * 0.94, fr, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        /* Characteristic textured breadfruit rind dimples */
        ctx.fillStyle = "#527426";
        ctx.fillRect(fx - 3, fy - 2.5, 1.5, 1.5);
        ctx.fillRect(fx + 1, fy - 3, 1.5, 1.5);
        ctx.fillRect(fx - 1, fy + 0.5, 1.5, 1.5);
        ctx.fillRect(fx + 2.5, fy + 1.5, 1.5, 1.5);
        ctx.fillRect(fx - 3.5, fy + 2, 1.5, 1.5);

        ctx.fillStyle = "rgba(235, 248, 194, 0.55)";
        ctx.beginPath();
        ctx.arc(fx - fr * 0.32, fy - fr * 0.32, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p.type === "butoi") {
      /* Rain Tank: blue-green corrugated domestic roof-water storage tank */
      const def = PLANT_DEFS.butoi;
      const charge = isGhost ? 0.5 : Math.max(0, Math.min(1, 1 - p.cooldown / def.cooldown));
      const bounce = p.actionAnim > 0 ? Math.sin(p.actionAnim * Math.PI) * 3 : 0;
      ctx.translate(0, -bounce);

      /* Pale coral-stone plinth slab */
      ctx.fillStyle = "#dfd7c3";
      ctx.strokeStyle = "#1f2e30";
      ctx.lineWidth = 1.4;
      roundRectPath(ctx, -18, -3, 36, 5, 2);
      ctx.fill();
      ctx.stroke();

      /* Blue-green roof-water tank cylinder */
      ctx.fillStyle = "#368190";
      ctx.strokeStyle = "#1f2e30";
      ctx.lineWidth = 1.7;
      roundRectPath(ctx, -16, -35, 32, 33, 4);
      ctx.fill();

      /* Sunlit left sea-glass band & shaded right side */
      ctx.fillStyle = "#56a5b2";
      ctx.fillRect(-13.5, -33, 6.5, 29);
      ctx.fillStyle = "#266270";
      ctx.fillRect(9, -33, 6, 29);

      /* Re-stroke tank body */
      roundRectPath(ctx, -16, -35, 32, 33, 4);
      ctx.stroke();

      /* Molded horizontal tank ribs */
      ctx.strokeStyle = "rgba(23, 46, 54, 0.45)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-15.5, -25); ctx.lineTo(15.5, -25);
      ctx.moveTo(-15.5, -17); ctx.lineTo(15.5, -17);
      ctx.moveTo(-15.5, -9); ctx.lineTo(15.5, -9);
      ctx.stroke();

      /* Small outlet tap spout on right base */
      ctx.strokeStyle = "#1f2e30";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(16, -9); ctx.lineTo(21, -9); ctx.lineTo(21, -6);
      ctx.stroke();

      /* Open top water collar with shimmering stored rainwater */
      ctx.fillStyle = "#245460";
      ctx.strokeStyle = "#1f2e30";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, -35, 14.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#7dd4e0";
      ctx.beginPath();
      ctx.ellipse(0, -34.5, 12.2 * (0.4 + 0.6 * charge), 3.8 * (0.4 + 0.6 * charge), 0, 0, Math.PI * 2);
      ctx.fill();

      /* Crisp rainwater fill progress bar under tank */
      if (!isGhost) {
        ctx.fillStyle = "rgba(29, 45, 53, 0.58)";
        roundRectPath(ctx, -16, 5, 32, 4.5, 2);
        ctx.fill();
        ctx.fillStyle = "#5cc0cf";
        roundRectPath(ctx, -15.5, 5.5, 31 * charge, 3.5, 1.5);
        ctx.fill();
      }
    }

    /* Brief bright flash when hit */
    if (p.hitFlash > 0.15) {
      ctx.fillStyle = "rgba(244, 252, 250, " + (p.hitFlash * 0.45).toFixed(2) + ")";
      ctx.beginPath();
      ctx.arc(0, -22, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Compact HP bar shown only if damaged */
    if (!isGhost && p.hp < p.maxHp) {
      const ratio = Math.max(0, p.hp / p.maxHp);
      ctx.fillStyle = "rgba(24, 38, 44, 0.74)";
      roundRectPath(ctx, -18, -55, 36, 5, 2);
      ctx.fill();
      ctx.fillStyle = ratio > 0.45 ? "#3f965c" : "#d47930";
      roundRectPath(ctx, -17, -54, 34 * ratio, 3, 1.5);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPapayaLeaf(x, y, rot, scale, fill) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.fillStyle = fill;
    ctx.strokeStyle = "#1f2e30";
    ctx.lineWidth = 1.25;
    /* Distinctive 5-lobed palmate papaya leaf */
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(-10, 5);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, -5);
    ctx.lineTo(-4.5, -4);
    ctx.lineTo(0, -13);
    ctx.lineTo(4.5, -4);
    ctx.lineTo(12, -5);
    ctx.lineTo(6, 0);
    ctx.lineTo(10, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(216, 240, 178, 0.55)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 2); ctx.lineTo(0, -9);
    ctx.moveTo(0, 1); ctx.lineTo(-8, -3);
    ctx.moveTo(0, 1); ctx.lineTo(8, -3);
    ctx.stroke();
    ctx.restore();
  }

  function drawPapayaFruit(x, y, rot, fill) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = fill;
    ctx.strokeStyle = "#1f2e30";
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.2, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 244, 206, 0.52)";
    ctx.beginPath();
    ctx.ellipse(-1.8, -2.2, 1.4, 3.2, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTaroLeaf(x, y, rot, scale, fill) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.fillStyle = fill;
    ctx.strokeStyle = "#1f2e30";
    ctx.lineWidth = 1.4;
    /* Broad heart-shaped taro (Colocasia) leaf with twin upper lobes */
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.bezierCurveTo(-5, -14, -17, -11, -14, 1);
    ctx.bezierCurveTo(-11, 9, -4, 14, 0, 17);
    ctx.bezierCurveTo(4, 14, 11, 9, 14, 1);
    ctx.bezierCurveTo(17, -11, 5, -14, 0, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    /* Pale lime central midrib & herringbone veins */
    ctx.strokeStyle = "#b5dc8f";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -3); ctx.lineTo(0, 13);
    ctx.moveTo(0, 1); ctx.lineTo(-7, -2);
    ctx.moveTo(0, 1); ctx.lineTo(7, -2);
    ctx.moveTo(0, 6); ctx.lineTo(-6, 4);
    ctx.moveTo(0, 6); ctx.lineTo(6, 4);
    ctx.stroke();
    ctx.restore();
  }

  function drawBreadfruitLeaf(x, y, rot, scale, fill) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.fillStyle = fill;
    ctx.strokeStyle = "#1f2e30";
    ctx.lineWidth = 1.3;
    /* Deeply pinnately-lobed breadfruit leaf silhouette */
    ctx.beginPath();
    ctx.moveTo(0, 11);
    ctx.lineTo(-7, 7);
    ctx.lineTo(-4, 3);
    ctx.lineTo(-12, 1);
    ctx.lineTo(-5, -3);
    ctx.lineTo(-11, -8);
    ctx.lineTo(-4, -9);
    ctx.lineTo(0, -17);
    ctx.lineTo(4, -9);
    ctx.lineTo(11, -8);
    ctx.lineTo(5, -3);
    ctx.lineTo(12, 1);
    ctx.lineTo(4, 3);
    ctx.lineTo(7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(196, 228, 152, 0.5)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 9); ctx.lineTo(0, -13);
    ctx.stroke();
    ctx.restore();
  }

  function drawEnemySprite(e) {
    ctx.save();
    const lunge = e.attackAnim > 0 ? -Math.sin(e.attackAnim * Math.PI) * 6 : 0;
    const wobble = reducedMotion ? 0 : Math.sin(e.walkPhase);

    ctx.translate(e.x + lunge, e.y + 18);

    /* Ground contact shadow */
    ctx.fillStyle = "rgba(24, 42, 52, 0.26)";
    ctx.beginPath();
    ctx.ellipse(0, 2, e.radius * 1.1, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#192a34";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    if (e.type === "glodurel") {
      /* Saltling: animated bouncy brine-and-foam droplet construct */
      const hopY = reducedMotion ? 0 : -Math.abs(wobble) * 5.5;
      ctx.translate(0, hopY);

      /* Churning white sea-foam splash feet */
      ctx.fillStyle = "#e6f6f6";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(-6 + wobble * 3, -1, 5.5, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(6 - wobble * 3, -1, 5.5, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      /* Translucent-look teal brine body */
      ctx.fillStyle = e.hitFlash > 0.2 ? "#c7eaf0" : "#2f788e";
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-15, -6);
      ctx.quadraticCurveTo(-18, -24, -6, -31);
      ctx.quadraticCurveTo(0, -35, 8, -30);
      ctx.quadraticCurveTo(18, -23, 15, -6);
      ctx.quadraticCurveTo(6, -2, 0, -5);
      ctx.quadraticCurveTo(-7, -2, -15, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Frothy bubbly sea-foam crest on top (clean outer outline, soft unified foam interior) */
      const foamPuffs = [
        [-6, -29 + wobble * 0.8, 6.5],
        [9, -28 + wobble * 0.6, 5.5],
        [2, -33 - wobble * 0.8, 7.2]
      ];
      ctx.strokeStyle = "#192a34";
      ctx.lineWidth = 2.6;
      for (let i = 0; i < foamPuffs.length; i++) {
        ctx.beginPath();
        ctx.arc(foamPuffs[i][0], foamPuffs[i][1], foamPuffs[i][2], 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "#effafa";
      for (let i = 0; i < foamPuffs.length; i++) {
        ctx.beginPath();
        ctx.arc(foamPuffs[i][0], foamPuffs[i][1], foamPuffs[i][2], 0, Math.PI * 2);
        ctx.fill();
      }

      /* Tiny salt-crystal glints on body */
      ctx.fillStyle = "rgba(232, 248, 250, 0.72)";
      ctx.fillRect(5, -19, 3, 3);
      ctx.fillRect(8, -14, 2.5, 2.5);

      /* Bright ochre-gold eyes & mischievous wave grin facing left */
      ctx.fillStyle = "#f4c454";
      ctx.beginPath();
      ctx.arc(-7.5, -17, 3.4, 0, Math.PI * 2);
      ctx.arc(-0.5, -17, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#192a34";
      ctx.beginPath();
      ctx.arc(-8.5, -17, 1.5, 0, Math.PI * 2);
      ctx.arc(-1.5, -17, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#dff6f8";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(-4.5, -11, 3.8, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else if (e.type === "turloi") {
      /* Skipper: fast forward-skimming sea-spray & whitecap dart construct */
      const stride = wobble * 8.5;

      /* Frothy skimming surf-jet legs / wake trails */
      ctx.strokeStyle = "#4898ad";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-4, -20); ctx.lineTo(-9 - stride, 1);
      ctx.moveTo(4, -20); ctx.lineTo(8 + stride, 1);
      ctx.stroke();
      ctx.strokeStyle = "#e6f8f8";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-6 - stride, 1); ctx.lineTo(4 - stride, 1);
      ctx.moveTo(6 + stride, 1); ctx.lineTo(15 + stride, 1);
      ctx.stroke();

      /* Sleek forward-leaning cobalt-teal wave-blade torso */
      ctx.save();
      ctx.rotate(-0.2);
      ctx.fillStyle = e.hitFlash > 0.2 ? "#c2e6f0" : "#1f5f7a";
      ctx.strokeStyle = "#192a34";
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-12, -26);
      ctx.quadraticCurveTo(-10, -44, 6, -48);
      ctx.quadraticCurveTo(13, -38, 10, -22);
      ctx.quadraticCurveTo(0, -16, -12, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Swept curling sea-foam whitecap plume */
      ctx.fillStyle = "#effafa";
      ctx.beginPath();
      ctx.moveTo(-11, -35);
      ctx.quadraticCurveTo(-4, -54, 17, -53);
      ctx.quadraticCurveTo(10, -45, 19, -40);
      ctx.quadraticCurveTo(6, -38, -2, -32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Trailing spray beads */
      ctx.fillStyle = "#daf4f6";
      ctx.beginPath();
      ctx.arc(21, -46 + wobble * 1.6, 2.4, 0, Math.PI * 2);
      ctx.arc(25, -40 - wobble * 1.4, 1.8, 0, Math.PI * 2);
      ctx.fill();

      /* Alert warm-ochre eyes tucked under wave brow */
      ctx.fillStyle = "#f5cb62";
      ctx.beginPath();
      ctx.arc(-5, -31, 2.8, 0, Math.PI * 2);
      ctx.arc(1, -31, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#192a34";
      ctx.beginPath();
      ctx.arc(-6, -31, 1.3, 0, Math.PI * 2);
      ctx.arc(0, -31, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (e.type === "bolovan") {
      /* Saltback: heavy churning brine hulk armored in crystalline sea-salt crust */
      const swayX = wobble * 2.2;
      const stompY = reducedMotion ? 0 : -Math.abs(wobble) * 2.5;
      ctx.translate(swayX, stompY);

      /* Thick foaming surge treads */
      ctx.fillStyle = "#d9f0f2";
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.ellipse(-11, -1, 8.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(10, -1, 8.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      /* Deep monsoon-indigo brine surge core */
      ctx.fillStyle = e.hitFlash > 0.2 ? "#bedee8" : "#224e68";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-23, -5);
      ctx.quadraticCurveTo(-26, -37, -2, -44);
      ctx.quadraticCurveTo(25, -41, 23, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Thick faceted crystalline sea-salt shell (visible while crustHp > 0) */
      if (e.crustHp > 0) {
        ctx.fillStyle = e.hitFlash > 0.2 ? "#f6fbfb" : "#e3eeee";
        ctx.beginPath();
        ctx.moveTo(-22, -21);
        ctx.lineTo(-21, -37);
        ctx.lineTo(-11, -48);
        ctx.lineTo(-3, -44);
        ctx.lineTo(4, -52);
        ctx.lineTo(13, -44);
        ctx.lineTo(22, -37);
        ctx.lineTo(23, -20);
        ctx.lineTo(10, -25);
        ctx.lineTo(0, -21);
        ctx.lineTo(-11, -26);
        ctx.closePath();
        ctx.fill();

        /* Cool sea-glass & warm ochre mineral crystal facets */
        ctx.fillStyle = "#b9d3d8";
        ctx.beginPath();
        ctx.moveTo(4, -52);
        ctx.lineTo(13, -44);
        ctx.lineTo(22, -37);
        ctx.lineTo(23, -20);
        ctx.lineTo(10, -25);
        ctx.lineTo(4, -36);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#d9a54d";
        ctx.beginPath();
        ctx.moveTo(-19, -27);
        ctx.lineTo(-4, -30);
        ctx.lineTo(14, -27);
        ctx.lineTo(18, -23);
        ctx.lineTo(-18, -23);
        ctx.closePath();
        ctx.fill();

        /* Crisp crystalline shell outline */
        ctx.strokeStyle = "#192a34";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-22, -21);
        ctx.lineTo(-21, -37);
        ctx.lineTo(-11, -48);
        ctx.lineTo(-3, -44);
        ctx.lineTo(4, -52);
        ctx.lineTo(13, -44);
        ctx.lineTo(22, -37);
        ctx.lineTo(23, -20);
        ctx.lineTo(10, -25);
        ctx.lineTo(0, -21);
        ctx.lineTo(-11, -26);
        ctx.closePath();
        ctx.stroke();

        if (e.crustHp < e.maxCrustHp * 0.55) {
          ctx.strokeStyle = "#1c3b4c";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-6, -46); ctx.lineTo(-2, -35); ctx.lineTo(-9, -27);
          ctx.moveTo(9, -45); ctx.lineTo(5, -33);
          ctx.stroke();
        }
      }

      /* Heavy foam brow & glowing warm-ochre eyes */
      ctx.fillStyle = "#f4be4c";
      ctx.beginPath();
      ctx.ellipse(-11, -19, 4.2, 2.6, 0, 0, Math.PI * 2);
      ctx.ellipse(-1, -19, 4.2, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#e6f6f6";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-16, -24); ctx.lineTo(-6, -22);
      ctx.moveTo(-5, -22); ctx.lineTo(4, -24);
      ctx.stroke();
    }

    /* Wet Taro slow splash rings & clinging droplets */
    if (e.entangleTimer > 0) {
      ctx.strokeStyle = "#56bfd0";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, -4, e.radius * 1.05, 5.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#dff9fa";
      ctx.beginPath();
      ctx.arc(-e.radius * 0.72, -10, 2.6, 0, Math.PI * 2);
      ctx.arc(e.radius * 0.68, -12, 2.3, 0, Math.PI * 2);
      ctx.arc(0, -8, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Swirling Palm Fan gust curls above head when stalled */
    if (e.deterTimer > 0) {
      const topY = e.type === "turloi" ? -62 : e.type === "bolovan" ? -58 : -44;
      ctx.strokeStyle = "#317e94";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-11, topY + 2);
      ctx.quadraticCurveTo(0, topY - 5, 11, topY + 1);
      ctx.moveTo(-8, topY - 4);
      ctx.quadraticCurveTo(2, topY - 10, 12, topY - 5);
      ctx.stroke();
    }

    /* Compact enemy HP (+ salt shell bar) shown when damaged */
    const totalMax = e.maxHp + e.maxCrustHp;
    const totalCur = Math.max(0, e.hp) + Math.max(0, e.crustHp);
    if (totalCur < totalMax) {
      const barW = e.type === "bolovan" ? 42 : 30;
      const barY = e.type === "turloi" ? -64 : e.type === "bolovan" ? -59 : -46;
      ctx.fillStyle = "rgba(24, 38, 44, 0.78)";
      roundRectPath(ctx, -barW * 0.5, barY, barW, 5, 2);
      ctx.fill();
      const hpW = (Math.max(0, e.hp) / totalMax) * (barW - 2);
      const crW = (Math.max(0, e.crustHp) / totalMax) * (barW - 2);
      ctx.fillStyle = "#d97736";
      roundRectPath(ctx, -barW * 0.5 + 1, barY + 1, hpW, 3, 1.5);
      ctx.fill();
      if (crW > 0) {
        ctx.fillStyle = "#dcf0f2";
        ctx.fillRect(-barW * 0.5 + 1 + hpW, barY + 1, crW, 3);
      }
    }

    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     13. Projectiles, Taro Splashes, Palm Fan Gusts, Raindrops & Particles
     ------------------------------------------------------------------------ */
  function drawTendrils() {
    ctx.save();
    for (let i = 0; i < state.tendrils.length; i++) {
      const t = state.tendrils[i];
      const alpha = t.life / t.maxLife;
      const midX = (t.x1 + t.x2) * 0.5;
      const midY = (t.y1 + t.y2) * 0.5 - 16 * alpha;

      /* Wet sea-glass water splash arc */
      ctx.strokeStyle = "rgba(66, 168, 186, " + (alpha * 0.85).toFixed(2) + ")";
      ctx.lineWidth = 4.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(t.x1, t.y1);
      ctx.quadraticCurveTo(midX, midY, t.x2, t.y2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(226, 250, 252, " + (alpha * 0.85).toFixed(2) + ")";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      /* Sparkling droplets along splash arc */
      ctx.fillStyle = "rgba(218, 248, 252, " + alpha.toFixed(2) + ")";
      ctx.beginPath();
      ctx.arc(midX, midY - 4, 2.8, 0, Math.PI * 2);
      ctx.arc((midX + t.x2) * 0.5, (midY + t.y2) * 0.5 - 3, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawProjectiles() {
    ctx.save();
    for (let i = 0; i < state.projectiles.length; i++) {
      const pr = state.projectiles[i];
      if (pr.kind === "kernel") {
        /* Papaya rapid seed + warm amber-orange streak */
        ctx.strokeStyle = "rgba(238, 152, 46, 0.52)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pr.x - 14, pr.y);
        ctx.lineTo(pr.x, pr.y);
        ctx.stroke();

        ctx.fillStyle = "#3c281c";
        ctx.strokeStyle = "#f2a43c";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(pr.x, pr.y, 4.8, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "rgba(255, 242, 206, 0.72)";
        ctx.beginPath();
        ctx.arc(pr.x - 1.2, pr.y - 1.1, 1.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (pr.kind === "plum") {
        /* Ground shadow along parabola */
        const t = Math.min(1, pr.t);
        const groundY = pr.startY + 28 + (pr.targetY - (pr.startY + 28)) * t;
        ctx.fillStyle = "rgba(24, 38, 44, 0.22)";
        ctx.beginPath();
        ctx.ellipse(pr.x, groundY + 12, 9.5, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();

        /* Arcing big textured yellow-green breadfruit */
        ctx.fillStyle = "#91ba4a";
        ctx.strokeStyle = "#1f2e30";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(pr.x, pr.y, 8.4, 7.8, t * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        /* Textured breadfruit rind stipples */
        ctx.fillStyle = "#527426";
        ctx.fillRect(pr.x - 3, pr.y - 2, 1.6, 1.6);
        ctx.fillRect(pr.x + 1.5, pr.y - 2.5, 1.6, 1.6);
        ctx.fillRect(pr.x - 1, pr.y + 1.5, 1.6, 1.6);
        ctx.fillRect(pr.x + 2.5, pr.y + 1.5, 1.6, 1.6);

        ctx.fillStyle = "rgba(240, 250, 204, 0.62)";
        ctx.beginPath();
        ctx.arc(pr.x - 2.6, pr.y - 2.4, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawWhistleWaves() {
    /* Palm Fan gust: sweeping wind ribbons & swirling palm-leaf flecks */
    ctx.save();
    for (let i = 0; i < state.whistleWaves.length; i++) {
      const w = state.whistleWaves[i];
      const alpha = Math.min(1, w.life * 1.1);
      for (let k = 0; k < 3; k++) {
        const rx = w.x - k * 28;
        if (rx < GATE_X) continue;
        const yOff = (k - 1) * 14;
        ctx.strokeStyle = k === 1
          ? "rgba(236, 250, 248, " + (alpha * 0.9).toFixed(2) + ")"
          : "rgba(44, 126, 146, " + (alpha * (0.82 - k * 0.14)).toFixed(2) + ")";
        ctx.lineWidth = 3.6 - k * 0.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(rx - 44, w.y + yOff);
        ctx.bezierCurveTo(rx - 22, w.y + yOff - 10, rx - 8, w.y + yOff + 8, rx + 8, w.y + yOff - 2);
        ctx.stroke();

        /* Curled gust tip */
        ctx.beginPath();
        ctx.arc(rx + 6, w.y + yOff - 7, 5.5, 0.25 * Math.PI, 1.65 * Math.PI, true);
        ctx.stroke();
      }

      /* Tiny tumbling pandan leaf flecks riding the gust */
      ctx.fillStyle = "rgba(74, 152, 86, " + (alpha * 0.85).toFixed(2) + ")";
      ctx.beginPath();
      ctx.ellipse(w.x - 16, w.y - 16, 4.5, 1.8, 0.4, 0, Math.PI * 2);
      ctx.ellipse(w.x - 38, w.y + 14, 4.2, 1.6, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawRaindrops() {
    ctx.save();
    for (let i = 0; i < state.raindrops.length; i++) {
      const d = state.raindrops[i];
      const bob = reducedMotion ? 0 : Math.sin(state.time * 4 + d.bobPhase) * 3.5;
      const dy = d.y + bob;
      const urgentFade = d.age > d.autoCollectAt - 1.2 ? 0.65 + Math.sin(state.time * 12) * 0.3 : 1;

      ctx.globalAlpha = urgentFade;

      /* Soft luminous aura (warms to ochre on hover) */
      const hovered = Math.hypot(state.hoverPoint.x - d.x, state.hoverPoint.y - dy) <= 34;
      ctx.fillStyle = hovered ? "rgba(224, 162, 54, 0.46)" : "rgba(92, 184, 202, 0.32)";
      ctx.beginPath();
      ctx.arc(d.x, dy, hovered ? 24 : 21, 0, Math.PI * 2);
      ctx.fill();

      /* Freshwater teardrop bead */
      ctx.fillStyle = "#53a7bd";
      ctx.strokeStyle = "#1d2d35";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(d.x, dy - 16);
      ctx.bezierCurveTo(d.x + 12, dy - 3, d.x + 12, dy + 13, d.x, dy + 14);
      ctx.bezierCurveTo(d.x - 12, dy + 13, d.x - 12, dy - 3, d.x, dy - 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Glossy water glint */
      ctx.fillStyle = "rgba(250, 254, 254, 0.78)";
      ctx.beginPath();
      ctx.ellipse(d.x - 3.5, dy - 1, 2.2, 4.5, 0.25, 0, Math.PI * 2);
      ctx.fill();

      /* Clear value tag */
      ctx.fillStyle = "#faf6ea";
      ctx.strokeStyle = "#1d2d35";
      ctx.lineWidth = 1.1;
      roundRectPath(ctx, d.x - 16, dy + 12, 32, 14, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#1d2d35";
      ctx.font = "700 10px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("+" + d.value, d.x, dy + 19.5);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawParticles() {
    ctx.save();
    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawRainOverlay() {
    const wave = WAVES[Math.min(state.waveIndex, WAVES.length - 1)];
    if (wave.rainRate <= 0) return;

    const count = Math.round(state.rainStreaks.length * wave.rainRate);
    ctx.save();
    ctx.strokeStyle = "rgba(218, 232, 242, " + (0.28 + wave.rainRate * 0.22).toFixed(2) + ")";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const rs = state.rainStreaks[i];
      ctx.moveTo(rs.x, rs.y);
      ctx.lineTo(rs.x - rs.len * 0.24, rs.y + rs.len);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawFloatTexts() {
    ctx.save();
    ctx.font = "700 13px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < state.floatTexts.length; i++) {
      const ft = state.floatTexts[i];
      const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = "rgba(250, 244, 231, 0.92)";
      ctx.lineWidth = 3.5;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function roundRectPath(c, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  /* ------------------------------------------------------------------------
     14. UI Synchronization (HUD, Shelf, Overlays, Dialogs)
     ------------------------------------------------------------------------ */
  function syncHUD() {
    const wave = WAVES[Math.min(state.waveIndex, WAVES.length - 1)];
    hudSeedsEl.textContent = String(state.seeds);
    if (state.hudFlashTimer > 0) hudSeedsPill.classList.add("is-gain");
    if (state.hudWarnTimer > 0) hudSeedsPill.classList.add("is-warn");

    hudWaveNumEl.textContent = wave.number + " / " + WAVES.length;
    hudWaveStageEl.textContent = wave.stage;

    const waveProgress =
      state.phase === "win"
        ? 100
        : state.phase === "prep"
        ? Math.round((state.waveIndex / WAVES.length) * 100)
        : Math.round(((state.waveIndex + state.waveDefeatedEnemies / Math.max(1, state.waveTotalEnemies)) / WAVES.length) * 100);
    hudWaveBarEl.style.width = Math.min(100, Math.max(0, waveProgress)) + "%";

    const gatePct = Math.max(0, Math.round((state.gateHp / MAX_GATE_HP) * 100));
    hudGateTextEl.textContent = Math.max(0, Math.round(state.gateHp)) + " / " + MAX_GATE_HP;
    hudGateBarEl.style.width = gatePct + "%";
    hudGateBarEl.classList.remove("is-mid", "is-low");
    hudGatePill.classList.remove("is-danger");
    if (gatePct <= 35) {
      hudGateBarEl.classList.add("is-low");
      hudGatePill.classList.add("is-danger");
    } else if (gatePct <= 68) {
      hudGateBarEl.classList.add("is-mid");
    }

    btnPause.setAttribute("aria-pressed", state.paused ? "true" : "false");
    btnPauseLabel.textContent = state.paused ? "Resume" : "Pause";
  }

  function syncMuteUI() {
    btnMute.setAttribute("aria-pressed", Sound.enabled ? "true" : "false");
    if (iconSoundOff) iconSoundOff.toggleAttribute("hidden", Sound.enabled);
    if (iconSoundOn) iconSoundOn.toggleAttribute("hidden", !Sound.enabled);
    btnMuteLabel.textContent = Sound.enabled ? "Sound: On" : "Sound";
  }

  function syncShelfState() {
    for (let i = 0; i < plantCards.length; i++) {
      const card = plantCards[i];
      const toolId = card.getAttribute("data-tool");
      const def = PLANT_DEFS[toolId];
      const isSelected = state.selectedTool === toolId;
      const canAfford = state.seeds >= def.cost;
      card.classList.toggle("is-selected", isSelected);
      card.classList.toggle("is-unaffordable", !canAfford);
      card.setAttribute("aria-checked", isSelected ? "true" : "false");
    }

    const uprootActive = state.selectedTool === "sapa";
    btnUproot.classList.toggle("is-selected", uprootActive);
    btnUproot.setAttribute("aria-pressed", uprootActive ? "true" : "false");

    syncWhistleUI();
  }

  function syncWhistleUI() {
    const active = state.selectedTool === "suierac";
    const ready = state.whistleCooldown <= 0.05;
    const pct = ready ? 100 : Math.round(((WHISTLE_COOLDOWN - state.whistleCooldown) / WHISTLE_COOLDOWN) * 100);

    btnWhistle.classList.toggle("is-selected", active);
    btnWhistle.classList.toggle("is-ready", ready);
    btnWhistle.classList.toggle("is-cooling", !ready);
    btnWhistle.setAttribute("aria-pressed", active ? "true" : "false");
    whistleFillEl.style.width = pct + "%";
    whistleStatusEl.textContent = ready
      ? "Ready · Gust lane"
      : "Recharging (" + Math.ceil(state.whistleCooldown) + "s)";
  }

  function syncPrepControls() {
    if (state.phase === "prep") {
      btnSendWave.hidden = false;
      prepTimerEl.textContent = Math.max(1, Math.ceil(state.prepRemaining)) + "s";
    } else {
      btnSendWave.hidden = true;
    }

    const activeDrops = state.raindrops.filter(function (d) {
      return !d.collected;
    }).length;
    btnCollectRain.hidden = activeDrops === 0;
    rainCountBadge.textContent = String(activeDrops);
  }

  function syncOverlay() {
    overlayTitle.hidden = state.phase !== "title";
    overlayPause.hidden = !(state.paused && (state.phase === "prep" || state.phase === "wave"));
    overlayWin.hidden = state.phase !== "win";
    overlayLose.hidden = state.phase !== "lose";

    const showAny = !overlayTitle.hidden || !overlayPause.hidden || !overlayWin.hidden || !overlayLose.hidden;
    stageOverlay.hidden = !showAny;

    if (!overlayPause.hidden) {
      const wave = WAVES[Math.min(state.waveIndex, WAVES.length - 1)];
      pauseSummary.textContent =
        "Wave " + wave.number + " (" + wave.stage + ") · " + state.seeds + " seeds · Gate " + Math.round(state.gateHp) + "/" + MAX_GATE_HP + ".";
    }
  }

  function togglePause() {
    if (state.phase !== "prep" && state.phase !== "wave") return;
    state.paused = !state.paused;
    syncOverlay();
    syncHUD();
    setFeedback(state.paused ? "Game paused. Press Space to resume." : "Defense resumed!", "info");
    if (state.paused) {
      btnResumeGame.focus({ preventScroll: true });
    } else {
      canvas.focus({ preventScroll: true });
    }
  }

  function getFocusableInModal(modalEl) {
    const selector = 'a[href], area[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
    const nodes = Array.from(modalEl.querySelectorAll(selector));
    return nodes.filter(function (el) {
      if (el.hasAttribute("hidden") || el.closest("[hidden]")) return false;
      return el.getClientRects().length > 0;
    });
  }

  function openModal(modalEl, triggerBtn) {
    if (!modalEl) return;
    if (state.activeModalId) closeActiveModal();
    state.activeModalId = modalEl.id;
    state.lastFocusedBeforeModal = triggerBtn || document.activeElement;
    if (state.phase === "prep" || state.phase === "wave") {
      state.dialogPaused = true;
    }
    if (appShell) {
      appShell.inert = true;
      appShell.toggleAttribute("inert", true);
      appShell.setAttribute("aria-hidden", "true");
    }
    modalEl.hidden = false;
    const closeBtn = modalEl.querySelector(".modal-close");
    if (closeBtn) {
      closeBtn.focus();
    } else {
      const focusables = getFocusableInModal(modalEl);
      if (focusables.length > 0) focusables[0].focus();
    }
  }

  function closeActiveModal() {
    if (!state.activeModalId) return;
    const el = document.getElementById(state.activeModalId);
    if (el) el.hidden = true;
    state.activeModalId = null;
    state.dialogPaused = false;
    if (appShell) {
      appShell.inert = false;
      appShell.toggleAttribute("inert", false);
      appShell.removeAttribute("aria-hidden");
    }
    if (state.lastFocusedBeforeModal && typeof state.lastFocusedBeforeModal.focus === "function") {
      state.lastFocusedBeforeModal.focus();
    }
    state.lastFocusedBeforeModal = null;
  }

  /* ------------------------------------------------------------------------
     15. Pointer (Mouse & Touch) and Accessible Keyboard Input
     ------------------------------------------------------------------------ */
  function getCanvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: -1, y: -1 };
    return {
      x: ((clientX - rect.left) / rect.width) * LOGICAL_W,
      y: ((clientY - rect.top) / rect.height) * LOGICAL_H
    };
  }

  function findRaindropAt(x, y, radius) {
    let closest = null;
    let bestD = radius;
    for (let i = 0; i < state.raindrops.length; i++) {
      const d = state.raindrops[i];
      const dist = Math.hypot(x - d.x, y - d.y);
      if (dist <= bestD) {
        bestD = dist;
        closest = d;
      }
    }
    return closest;
  }

  function activateFieldAtPoint(x, y) {
    if (state.paused || state.dialogPaused) return;
    if (state.phase !== "prep" && state.phase !== "wave") return;

    /* 1. Always allow tapping/clicking a rainwater drop without wasting a placement */
    const drop = findRaindropAt(x, y, 36);
    if (drop) {
      collectRaindrop(drop, true);
      return;
    }

    /* 2. Handle Palm Fan anywhere along a lane's vertical band */
    if (state.selectedTool === "suierac") {
      const row = getRowFromY(y);
      tryUseWhistle(row);
      return;
    }

    /* 3. Grid plot interaction */
    const cell = pointToCell(x, y);
    if (!cell) {
      setFeedback("Pick one of the 35 garden plots across the 5 lanes.", "error");
      Sound.playError();
      return;
    }

    state.keyCursor.row = cell.row;
    state.keyCursor.col = cell.col;

    if (state.selectedTool === "sapa") {
      tryUproot(cell.row, cell.col);
    } else {
      tryPlacePlant(cell.row, cell.col, state.selectedTool);
    }
  }

  let pointerDownInfo = null;

  canvas.addEventListener("pointerdown", function (e) {
    if (e.button === 2) return;
    pointerDownInfo = { x: e.clientX, y: e.clientY, pointerType: e.pointerType };
  });

  canvas.addEventListener("pointermove", function (e) {
    const pt = getCanvasPoint(e.clientX, e.clientY);
    state.hoverPoint = pt;
    const cell = pointToCell(pt.x, pt.y);
    state.hoverCell = cell;
    if (cell) state.keyCursor.visible = false;
  });

  canvas.addEventListener("pointerleave", function () {
    state.hoverCell = null;
    state.hoverPoint = { x: -1, y: -1 };
  });

  canvas.addEventListener("pointerup", function (e) {
    if (e.button === 2 || !pointerDownInfo) return;
    const moved = Math.hypot(e.clientX - pointerDownInfo.x, e.clientY - pointerDownInfo.y);
    const isTouch = pointerDownInfo.pointerType === "touch";
    pointerDownInfo = null;

    /* Ignore drag-scroll gestures on touchscreens so horizontal scroll never plants accidentally */
    if (isTouch && moved > 14) return;
    if (!isTouch && moved > 24) return;

    const pt = getCanvasPoint(e.clientX, e.clientY);
    activateFieldAtPoint(pt.x, pt.y);
  });

  canvas.addEventListener("contextmenu", function (e) {
    e.preventDefault();
    if (state.selectedTool === "suierac" || state.selectedTool === "sapa") {
      selectTool("porumb");
    }
  });

  /* Seed shelf button clicks */
  for (let i = 0; i < plantCards.length; i++) {
    plantCards[i].addEventListener("click", function (e) {
      const toolId = e.currentTarget.getAttribute("data-tool");
      selectTool(toolId);
      if (e.detail > 0) canvas.focus({ preventScroll: true });
    });
  }

  btnWhistle.addEventListener("click", function (e) {
    selectTool("suierac");
    if (e.detail > 0) canvas.focus({ preventScroll: true });
  });

  btnUproot.addEventListener("click", function (e) {
    selectTool("sapa");
    if (e.detail > 0) canvas.focus({ preventScroll: true });
  });

  /* Header & Overlay Controls */
  btnStartGame.addEventListener("click", function () {
    resetGame(true);
  });

  btnTitleHelp.addEventListener("click", function () {
    openModal(modalHelp, btnTitleHelp);
  });

  btnPause.addEventListener("click", function () {
    togglePause();
  });

  btnResumeGame.addEventListener("click", function () {
    if (state.paused) togglePause();
  });

  btnMute.addEventListener("click", function (e) {
    Sound.toggle();
    if (e.detail > 0 && (state.phase === "prep" || state.phase === "wave")) {
      canvas.focus({ preventScroll: true });
    }
  });

  btnRestart.addEventListener("click", function () {
    resetGame(true);
  });

  btnPauseRestart.addEventListener("click", function () {
    resetGame(true);
  });

  btnWinRestart.addEventListener("click", function () {
    resetGame(true);
  });

  btnWinCulture.addEventListener("click", function () {
    openModal(modalCulture, btnWinCulture);
  });

  btnLoseRestart.addEventListener("click", function () {
    resetGame(true);
  });

  btnHelp.addEventListener("click", function () {
    openModal(modalHelp, btnHelp);
  });

  btnCulture.addEventListener("click", function () {
    openModal(modalCulture, btnCulture);
  });

  btnSendWave.addEventListener("click", function () {
    startCurrentWaveNow();
    canvas.focus({ preventScroll: true });
  });

  btnCollectRain.addEventListener("click", function () {
    collectAllRaindrops();
    canvas.focus({ preventScroll: true });
  });

  for (let i = 0; i < closeModalBtns.length; i++) {
    closeModalBtns[i].addEventListener("click", function () {
      closeActiveModal();
    });
  }

  [modalHelp, modalCulture].forEach(function (backdrop) {
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) closeActiveModal();
    });
  });

  /* Keyboard Navigation & Hotkeys */
  document.addEventListener("keydown", function (e) {
    if (state.activeModalId) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeActiveModal();
      } else if (e.key === "Tab") {
        const modalEl = document.getElementById(state.activeModalId);
        if (modalEl) {
          const focusables = getFocusableInModal(modalEl);
          if (focusables.length === 0) {
            e.preventDefault();
          } else {
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            const active = document.activeElement;
            if (e.shiftKey) {
              if (active === first || !modalEl.contains(active)) {
                e.preventDefault();
                last.focus();
              }
            } else {
              if (active === last || !modalEl.contains(active)) {
                e.preventDefault();
                first.focus();
              }
            }
          }
        }
      }
      return;
    }

    const key = e.key;
    const lower = key.toLowerCase();

    /* Space pauses or resumes during play (unless user is explicitly activating a different focused button via keyboard) */
    if (key === " " || e.code === "Space") {
      const tag = document.activeElement ? document.activeElement.tagName : "";
      const isControlButton = tag === "BUTTON" || tag === "A" || tag === "SUMMARY";
      if (!isControlButton || document.activeElement === btnPause || document.activeElement === btnResumeGame) {
        if (state.phase === "prep" || state.phase === "wave") {
          e.preventDefault();
          togglePause();
          return;
        }
      }
    }

    if (lower === "m") {
      e.preventDefault();
      Sound.toggle();
      return;
    }

    if (key === "Escape") {
      if (state.selectedTool === "suierac" || state.selectedTool === "sapa") {
        e.preventDefault();
        selectTool("porumb");
      }
      return;
    }

    if (state.paused) return;

    if (state.phase === "title" && key === "Enter" && document.activeElement === canvas) {
      e.preventDefault();
      resetGame(true);
      return;
    }

    if (state.phase !== "prep" && state.phase !== "wave") return;

    /* Number & letter tool hotkeys */
    if (key === "1") { e.preventDefault(); selectTool("porumb"); return; }
    if (key === "2") { e.preventDefault(); selectTool("vie"); return; }
    if (key === "3") { e.preventDefault(); selectTool("dovleac"); return; }
    if (key === "4") { e.preventDefault(); selectTool("prun"); return; }
    if (key === "5") { e.preventDefault(); selectTool("butoi"); return; }
    if (lower === "q") { e.preventDefault(); selectTool("suierac"); return; }
    if (lower === "x" || key === "6") { e.preventDefault(); selectTool("sapa"); return; }
    if (lower === "c") { e.preventDefault(); collectAllRaindrops(); return; }
    if (lower === "g" && state.phase === "prep") { e.preventDefault(); startCurrentWaveNow(); return; }

    /* Grid cursor movement with Arrow keys or WASD */
    let moved = false;
    if (key === "ArrowUp" || lower === "w") {
      state.keyCursor.row = (state.keyCursor.row + ROWS - 1) % ROWS;
      moved = true;
    } else if (key === "ArrowDown" || lower === "s") {
      state.keyCursor.row = (state.keyCursor.row + 1) % ROWS;
      moved = true;
    } else if (key === "ArrowLeft" || lower === "a") {
      state.keyCursor.col = (state.keyCursor.col + COLS - 1) % COLS;
      moved = true;
    } else if (key === "ArrowRight" || lower === "d") {
      state.keyCursor.col = (state.keyCursor.col + 1) % COLS;
      moved = true;
    }

    if (moved) {
      e.preventDefault();
      state.keyCursor.visible = true;
      state.hoverCell = null;
      return;
    }

    /* Enter activates the focused plot cell when canvas or body has focus */
    if (key === "Enter" && (document.activeElement === canvas || document.activeElement === document.body)) {
      e.preventDefault();
      state.keyCursor.visible = true;
      const r = state.keyCursor.row;
      const c = state.keyCursor.col;
      if (state.selectedTool === "suierac") {
        tryUseWhistle(r);
      } else if (state.selectedTool === "sapa") {
        tryUproot(r, c);
      } else {
        tryPlacePlant(r, c, state.selectedTool);
      }
    }
  });

  /* Auto-pause gracefully when switching away from the browser tab */
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && (state.phase === "prep" || state.phase === "wave") && !state.paused) {
      state.paused = true;
      syncOverlay();
      syncHUD();
    }
  });

  /* ------------------------------------------------------------------------
     16. Main Animation Loop & Initialization
     ------------------------------------------------------------------------ */
  let lastTimestamp = 0;

  function frame(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min(0.05, Math.max(0, (timestamp - lastTimestamp) / 1000));
    lastTimestamp = timestamp;

    update(dt);
    render();
    window.requestAnimationFrame(frame);
  }

  syncMuteUI();
  resetGame(false);
  window.requestAnimationFrame(frame);
})();
