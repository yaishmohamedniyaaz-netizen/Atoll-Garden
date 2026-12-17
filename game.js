/* ==========================================================================
   Atoll Garden — 3D-Projected Maldivian Lane-Defense Engine
   Authentic Maldivian flora characters vs. verified island folklore spirits.
   ========================================================================== */

(async function (global) {
  "use strict";

  const AG = global.AtollGarden;
  const CFG = AG.CONFIG;
  const PLANTS = AG.PLANT_DEFS;
  const SPIRITS = AG.SPIRIT_DEFS;
  const W3D = AG.World3D;
  const AudioFX = AG.Audio;

  /* Build the full handcrafted HD pixel-art sprite atlas immediately */
  const Sprites = AG.buildSprites();

  /* ------------------------------------------------------------------------
     1. DOM References
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hudIruEl = document.getElementById("hud-iru");
  const hudIruPill = document.getElementById("hud-iru-pill");
  const hudWaveMeter = document.getElementById("hud-wave-meter");
  const hudWaveNumEl = document.getElementById("hud-wave-num");
  const hudWaveStageEl = document.getElementById("hud-wave-stage");
  const hudWaveBarEl = document.getElementById("hud-wave-bar");
  const waveFlagMarker = document.getElementById("wave-flag-marker");
  const waveFinalFlag = document.getElementById("wave-final-flag");
  const bossBarEl = document.getElementById("boss-bar");
  const bossBarHpEl = bossBarEl ? bossBarEl.querySelector(".boss-bar-hp") : null;
  const bossBarArmorEl = bossBarEl ? bossBarEl.querySelector(".boss-bar-armor") : null;
  const bossBarNameEl = bossBarEl ? bossBarEl.querySelector(".boss-bar-name") : null;
  const bossBarLabelEl = bossBarEl ? bossBarEl.querySelector(".boss-bar-label") : null;
  const bossBarPortrait = bossBarEl ? bossBarEl.querySelector("canvas") : null;
  let bossBarKey = null;
  const waveHeadMarker = document.getElementById("wave-head-marker");
  const iconWaveSpirit = document.getElementById("icon-wave-spirit");
  const hudCartsEl = document.getElementById("hud-carts");
  const hudCartsPortraitEl = document.getElementById("hud-carts-portrait");
  const btnGaadiyaaInfo = document.getElementById("btn-gaadiyaa-info");
  const btnGaadiyaaPortrait = document.getElementById("btn-gaadiyaa-portrait");

  const btnPause = document.getElementById("btn-pause");
  const btnPauseLabel = document.getElementById("btn-pause-label");
  const btnMute = document.getElementById("btn-mute");
  const btnSpeed = document.getElementById("btn-speed");
  const btnSpeedLabel = document.getElementById("btn-speed-label");
  /* Game speed (1x / 2x / 2.5x), always on screen, remembered between visits */
  const GAME_SPEEDS = [1, 2, 2.5];
  let gameSpeed = 1;
  try { const saved = parseFloat(global.localStorage.getItem("ag-speed")); if (GAME_SPEEDS.indexOf(saved) >= 0) gameSpeed = saved; } catch (_e) {}
  function syncSpeedUI() {
    if (!btnSpeed) return;
    btnSpeed.setAttribute("data-speed", String(gameSpeed));
    btnSpeed.setAttribute("aria-label", "Game speed " + gameSpeed + "x");
    btnSpeedLabel.textContent = gameSpeed + "×";
  }
  function cycleSpeed() {
    gameSpeed = GAME_SPEEDS[(GAME_SPEEDS.indexOf(gameSpeed) + 1) % GAME_SPEEDS.length];
    try { global.localStorage.setItem("ag-speed", String(gameSpeed)); } catch (_e) {}
    syncSpeedUI();
    if (AudioFX.playUiClick) AudioFX.playUiClick();
  }
  const btnMuteLabel = document.getElementById("btn-mute-label");
  const btnRestart = document.getElementById("btn-restart");
  const btnHelp = document.getElementById("btn-help");
  const btnAlmanac = document.getElementById("btn-almanac");

  const stageOverlay = document.getElementById("stage-overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const beachCast = overlayTitle.querySelector(".beach-cast");
  const overlayPause = document.getElementById("overlay-pause");
  const overlayWin = document.getElementById("overlay-win");
  const overlayLose = document.getElementById("overlay-lose");
  const pauseSummary = document.getElementById("pause-summary");
  const winStatsEl = document.getElementById("win-stats");
  const loseKickerEl = document.getElementById("lose-kicker");
  const loseCopyEl = document.getElementById("lose-copy");
  const loseStatsEl = document.getElementById("lose-stats");

  const btnStartGame = document.getElementById("btn-start-game");
  const btnTitleAlmanac = document.getElementById("btn-title-almanac");
  const btnTitleHelp = document.getElementById("btn-title-help");
  const btnResumeGame = document.getElementById("btn-resume-game");
  const btnPauseRestart = document.getElementById("btn-pause-restart");
  const btnPauseMute = document.getElementById("btn-pause-mute");
  const btnPauseMuteLabel = document.getElementById("btn-pause-mute-label");
  const btnPauseAlmanac = document.getElementById("btn-pause-almanac");
  const btnPauseHelp = document.getElementById("btn-pause-help");
  const btnWinEndless = document.getElementById("btn-win-endless");
  const btnWinRestart = document.getElementById("btn-win-restart");
  const btnWinAlmanac = document.getElementById("btn-win-almanac");
  const btnLoseRestart = document.getElementById("btn-lose-restart");
  const btnLoseAlmanac = document.getElementById("btn-lose-almanac");

  const feedbackBar = document.getElementById("feedback-bar");
  const btnCollectIru = document.getElementById("btn-collect-iru");
  const iruCountBadge = document.getElementById("iru-count-badge");
  const btnSendWave = document.getElementById("btn-send-wave");
  const prepTimerEl = document.getElementById("prep-timer");

  const plantShelfEl = document.getElementById("shelf-plants");
  const btnBroom = document.getElementById("btn-broom");
  const broomFillEl = document.getElementById("broom-fill");
  const broomStatusEl = document.getElementById("broom-status");
  const btnUdhali = document.getElementById("btn-udhali");

  const appShell = document.querySelector(".app-shell");
  const modalHelp = document.getElementById("modal-help");
  const modalAlmanac = document.getElementById("modal-almanac");
  const almanacPlantsEl = document.getElementById("almanac-plants");
  const almanacSpiritsEl = document.getElementById("almanac-spirits");
  const almanacCultureEl = document.getElementById("almanac-culture");
  const closeModalBtns = Array.from(document.querySelectorAll("[data-close-modal]"));

  /* Reduced motion preference */
  const motionQuery = global.matchMedia ? global.matchMedia("(prefers-reduced-motion: reduce)") : null;
  let reducedMotion = motionQuery ? motionQuery.matches : false;
  if (motionQuery && typeof motionQuery.addEventListener === "function") {
    motionQuery.addEventListener("change", function (e) {
      reducedMotion = e.matches;
      beachCast.disabled = reducedMotion;
    });
  }

  /* Seed slots: how many packets the player takes into a run. With fewer slots than
     plants, the game opens with the choose-your-plants screen. "?slots=7" in the
     address gives every plant a slot and skips the choosing (the roster tests use it). */
  const SEED_SLOTS = (function () {
    const m = /[?&]slots=(\d+)/.exec(global.location.search);
    const n = m ? parseInt(m[1], 10) : CFG.SEED_SLOTS;
    return Math.max(1, Math.min(AG.PLANT_ORDER.length, n || AG.PLANT_ORDER.length));
  })();
  function chooserOn() { return !AG.fixedBank && SEED_SLOTS < AG.PLANT_ORDER.length; }
  // Preserve the test override even when the menu loads a different starting budget.
  const iruOverride = /[?&]iru=(\d+)/.exec(global.location.search);
  const chooserEl = document.getElementById("seed-chooser");
  const chooserGridEl = document.getElementById("chooser-grid");
  const chooserInfoEl = document.getElementById("chooser-info");
  const chooserCountEl = document.getElementById("chooser-count");
  const btnChooserGo = document.getElementById("btn-chooser-go");
  const btnChangeSeeds = document.getElementById("btn-change-seeds");
  const btnCancelSeeds = document.getElementById("btn-cancel-seeds");
  const chooserTitle = document.getElementById("chooser-title");
  let seedEdit = null;
  const btnChooserFill = document.getElementById("btn-chooser-fill");

  /* ------------------------------------------------------------------------
     2. Build Crisp Pixel-Art Seed Cards & Rashu Foiy (Almanac)
     ------------------------------------------------------------------------ */
  const cardRefs = Object.create(null);
  const pickRefs = Object.create(null);

  function renderPortraitCanvas(targetCanvas, spriteObj, centerY) {
    if (!targetCanvas || !spriteObj) return;
    const pctx = targetCanvas.getContext("2d");
    const cw = targetCanvas.width;
    const ch = targetCanvas.height;
    pctx.clearRect(0, 0, cw, ch);
    pctx.imageSmoothingEnabled = false;
    const scale = Math.min((cw - 4) / spriteObj.w, (ch - 4) / spriteObj.h);
    const dw = Math.max(1, Math.round(spriteObj.w * scale));
    const dh = Math.max(1, Math.round(spriteObj.h * scale));
    const dx = Math.round((cw - dw) * 0.5);
    const dy = centerY ? Math.round((ch - dh) * 0.5) : Math.round(ch - dh - 2);
    pctx.drawImage(spriteObj.canvas, dx, dy, dw, dh);
  }

  const rigPortraits = new Map();
  let portraitPixelRatio = global.devicePixelRatio || 1;
  const portraitObserver = new ResizeObserver(function (entries) {
    for (const { target, contentRect } of entries) {
      const portrait = rigPortraits.get(target);
      portrait.width = contentRect.width;
      portrait.height = contentRect.height;
      paintRigPortrait(target, portrait);
    }
  });

  function paintRigPortrait(canvas, portrait) {
    const { id, width, height } = portrait;
    if (width <= 0 || height <= 0) return;
    const ratio = portraitPixelRatio;
    const w = Math.max(1, Math.round(width * ratio));
    const h = Math.max(1, Math.round(height * ratio));
    if (portrait.paintWidth === w && portrait.paintHeight === h && portrait.ratio === ratio) return;
    const { box } = AG.RIGS[id];
    const padX = 1.5 * ratio;
    const padY = 1.5 * ratio;
    const scale = Math.min((w - padX * 2) / box.w, (h - padY * 2) / box.h);
    if (scale <= 0) return;

    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const drawW = box.w * scale;
    let left = (w - drawW) / 2;
    /* On wide horizontal seed packets, bias slightly left so the corner cost badge stays clear of the face. */
    if (canvas.classList.contains("seed-portrait") && w > h * 1.12) {
      const shift = Math.min(7 * ratio, Math.max(0, left - padX));
      left -= shift;
    }
    const x = left + box.ax * scale;
    const y = h - padY - (box.h - box.ay) * scale;
    AG.drawRigPreview(ctx, id, x, y, scale, null, 0.4);
    portrait.paintWidth = w;
    portrait.paintHeight = h;
    portrait.ratio = ratio;
  }

  /* Spirit portraits (Rashu Foiy cards, wave badge) use the same painted rigs as the board. */
  function renderSpiritPortrait(canvas, id, centerY) {
    const rig = AG.SPIRIT_RIGS && AG.SPIRIT_RIGS[id];
    // The painted sheets may still be loading when the almanac is built.
    canvas.dataset.spiritId = id;
    if (rig?.image && !rig.image.complete) {
      rig.image.addEventListener("load", () => {
        if (canvas.dataset.spiritId === id) renderSpiritPortrait(canvas, id, centerY);
      }, {once:true});
    }
    if (!rig || !AG.drawSpiritPreview) {
      if (Sprites.spirits[id]) renderPortraitCanvas(canvas, Sprites.spirits[id][0], centerY);
      return;
    }
    if (!canvas.dataset.cssW) {
      canvas.dataset.cssW = canvas.width;
      canvas.dataset.cssH = canvas.height;
      canvas.style.width = canvas.width + "px";
      canvas.style.height = canvas.height + "px";
    }
    const k = Math.max(2, Math.ceil(global.devicePixelRatio || 1) + 1);
    const W = canvas.width = Number(canvas.dataset.cssW) * k;
    const H = canvas.height = Number(canvas.dataset.cssH) * k;
    canvas.style.imageRendering = "auto";
    const box = rig.box || { w: 60, h: 70, ax: 30, ay: 64 };
    const pad = 2 * k;
    const s = Math.min((W - pad * 2) / box.w, (H - pad * 2) / box.h);
    const left = (W - box.w * s) / 2;
    const top = centerY ? (H - box.h * s) / 2 : H - pad - box.h * s;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, W, H);
    AG.drawSpiritPreview(ctx, id, left + box.ax * s, top + box.ay * s, s, { paintRest: true }, 0, true);
  }

  function setupPlantPortrait(canvas, id) {
    if (!(AG.RIGS && AG.RIGS[id])) {
      renderPortraitCanvas(canvas, Sprites.plants[id][0]);
      return;
    }
    canvas.style.imageRendering = "auto";
    rigPortraits.set(canvas, { id, width: 0, height: 0 });
    portraitObserver.observe(canvas);
  }

  function buildSeedShelfUI() {
    plantShelfEl.innerHTML = "";
    AG.PLANT_ORDER.forEach(function (id) {
      const def = PLANTS[id];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seed-card";
      btn.style.setProperty("--plant-accent", def.tagColor);
      btn.setAttribute("data-tool", id);
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", id === "mirihi" ? "true" : "false");
      btn.setAttribute("aria-label", def.name + ", " + def.cost + " Iru — " + def.role);
      btn.title = def.hint;

      const cdOverlay = document.createElement("span");
      cdOverlay.className = "seed-cd-curtain";
      cdOverlay.setAttribute("aria-hidden", "true");

      const keyTag = document.createElement("span");
      keyTag.className = "hotkey-tag";
      keyTag.textContent = def.hotkey;

      const topRow = document.createElement("span");
      topRow.className = "seed-top-row";

      const portrait = document.createElement("canvas");
      portrait.className = "seed-portrait";
      portrait.width = 44;
      portrait.height = 44;
      portrait.setAttribute("aria-hidden", "true");
      setupPlantPortrait(portrait, id);

      const costSpan = document.createElement("span");
      costSpan.className = "seed-cost";
      costSpan.textContent = String(def.cost);

      topRow.appendChild(portrait);
      topRow.appendChild(costSpan);

      const info = document.createElement("span");
      info.className = "seed-info";

      const nameRow = document.createElement("span");
      nameRow.className = "seed-name";
      nameRow.textContent = def.name;

      const thaanaRow = document.createElement("span");
      thaanaRow.className = "seed-thaana";
      thaanaRow.setAttribute("lang", "dv");
      thaanaRow.setAttribute("dir", "rtl");
      thaanaRow.textContent = def.thaana;

      info.appendChild(nameRow);
      info.appendChild(thaanaRow);

      btn.appendChild(cdOverlay);
      btn.appendChild(keyTag);
      btn.appendChild(topRow);
      btn.appendChild(info);

      let pressTimer = 0;
      const clearPress = function () {
        if (pressTimer) { clearTimeout(pressTimer); pressTimer = 0; }
      };
      btn.addEventListener("pointerdown", function () {
        clearPress();
        pressTimer = setTimeout(function () {
          pressTimer = 0;
          if (state.phase === "choose") return;
          setFeedback(def.name + " (" + def.thaana + ") · " + def.cost + " Iru — " + def.role + ".", "info");
        }, 360);
      });
      btn.addEventListener("pointerup", clearPress);
      btn.addEventListener("pointercancel", clearPress);
      btn.addEventListener("pointerleave", clearPress);

      btn.addEventListener("click", function (e) {
        clearPress();
        /* choosing: a tap on a packet in the bank puts it back on the board */
        if (state.phase === "choose") { AudioFX.unlock(); unpickPlant(id); return; }
        if (state.paused || state.dialogPaused || (state.phase !== "prep" && state.phase !== "wave")) return;
        AudioFX.unlock();
        selectTool(id);
        if (e.detail > 0) canvas.focus({ preventScroll: true });
      });

      cardRefs[id] = { btn: btn, cost: costSpan, cdOverlay: cdOverlay, keyTag: keyTag };
    });
    renderShelf();

    /* Paint Gaadiyaa portraits for the HUD and field guide. */
    renderPortraitCanvas(document.getElementById("icon-cart-canvas"), Sprites.gaadiyaa[0], true);
    renderPortraitCanvas(document.getElementById("icon-cart-portrait-canvas"), Sprites.gaadiyaa[0], true);
    renderPortraitCanvas(document.getElementById("icon-help-cart-canvas"), Sprites.gaadiyaa[0], true);
    renderPortraitCanvas(iconWaveSpirit, Sprites.spirits.kuda_fureytha[0], true);
  }

  function buildSpiritCards() {
    if (almanacSpiritsEl) {
      almanacSpiritsEl.innerHTML = "";
      AG.SPIRIT_ORDER.forEach(function (id) {
        const def = SPIRITS[id];
        const card = document.createElement("article");
        card.className = "foth-card foth-card-spirit";

        const head = document.createElement("div");
        head.className = "foth-card-head";

        const port = document.createElement("canvas");
        port.className = "foth-portrait";
        port.width = 56;
        port.height = 56;
        renderSpiritPortrait(port, id);

        const titles = document.createElement("div");
        titles.className = "foth-titles";
        titles.innerHTML =
          "<h4>" + def.name + " <bdi class=\"thaana-inline\" lang=\"dv\" dir=\"rtl\">" + def.thaana + "</bdi></h4>" +
          "<p class=\"foth-sub\">" + def.subtitle + " · " + def.threat + "</p>";

        head.appendChild(port);
        head.appendChild(titles);

        const body = document.createElement("div");
        body.className = "foth-notes";
        body.innerHTML =
          "<p><strong>Documented folklore:</strong> " + def.loreFact + "</p>" +
          "<p><strong>Playful adaptation:</strong> " + def.loreAdapt + "</p>";

        card.appendChild(head);
        card.appendChild(body);
        almanacSpiritsEl.appendChild(card);
      });
    }
  }

  function buildAlmanacUI() {
    if (almanacPlantsEl) {
      almanacPlantsEl.innerHTML = "";
      AG.PLANT_ORDER.forEach(function (id) {
        const def = PLANTS[id];
        const card = document.createElement("article");
        card.className = "foth-card";

        const head = document.createElement("div");
        head.className = "foth-card-head";

        const port = document.createElement("canvas");
        port.className = "foth-portrait";
        port.width = 56;
        port.height = 56;
        setupPlantPortrait(port, id);

        const titles = document.createElement("div");
        titles.className = "foth-titles";
        titles.innerHTML =
          "<h4>" + def.name + " <bdi class=\"thaana-inline\" lang=\"dv\" dir=\"rtl\">" + def.thaana + "</bdi></h4>" +
          "<p class=\"foth-sub\">" + def.english + " · " + def.cost + " Iru · " + def.role + "</p>";

        head.appendChild(port);
        head.appendChild(titles);

        const body = document.createElement("div");
        body.className = "foth-notes";
        body.innerHTML =
          "<p><strong>Island botany:</strong> " + def.loreFact + "</p>" +
          "<p><strong>In Faiypilaaveli vs Handithah:</strong> " + def.loreAdapt + "</p>";

        card.appendChild(head);
        card.appendChild(body);
        almanacPlantsEl.appendChild(card);
      });
    }

    buildSpiritCards();

    if (almanacCultureEl) {
      almanacCultureEl.innerHTML = "";

      /* Dedicated illustrated Gaadiyaa wagon card grounded in Fuvahmulah firsthand account */
      const gaadiyaaCard = document.createElement("article");
      gaadiyaaCard.className = "fact-card";
      const gHead = document.createElement("div");
      gHead.className = "foth-card-head";
      const gPort = document.createElement("canvas");
      gPort.className = "foth-portrait foth-portrait-wide";
      gPort.width = 68;
      gPort.height = 50;
      renderPortraitCanvas(gPort, Sprites.gaadiyaa[0], true);
      const gTitles = document.createElement("div");
      gTitles.className = "foth-titles";
      gTitles.innerHTML =
        "<h4>Gaadiyaa Island Wagon <bdi class=\"thaana-inline\" lang=\"dv\" dir=\"rtl\">ގާޑިޔާ</bdi></h4>" +
        "<p class=\"foth-sub\">1-use lane defense · Wooden load bed, large iron wheels &amp; long steering bar</p>";
      gHead.appendChild(gPort);
      gHead.appendChild(gTitles);
      const gBody = document.createElement("div");
      gBody.className = "foth-notes";
      gBody.innerHTML =
        "<p><strong>Island craft:</strong> Traditional Maldivian human-powered transport wagon built with a flat wooden plank load bed mounted between two large spoked iron wheels and guided by a long front wooden steering tiller bar — used on sandy island lanes to haul coconuts, timber, and palm fronds.</p>" +
        "<p><strong>In Faiypilaaveli vs Handithah:</strong> One loaded gaadiyaa waits at the porch end of each lane and rolls forward automatically <strong>once</strong> to clear the entire lane if a spirit slips past your plants.</p>" +
        "<div class=\"fact-links\"><a href=\"https://maldivesmyislands.com/strength-in-motion-the-fuvahmulah-wagon/\" target=\"_blank\" rel=\"noopener noreferrer\">Strength in Motion: The Fuvahmulah Wagon (Maldives My Islands)</a></div>";
      gaadiyaaCard.appendChild(gHead);
      gaadiyaaCard.appendChild(gBody);
      almanacCultureEl.appendChild(gaadiyaaCard);

      AG.CULTURE_NOTES.forEach(function (note) {
        const card = document.createElement("article");
        card.className = "fact-card";
        let linksHtml = "";
        if (note.links && note.links.length) {
          linksHtml = "<div class=\"fact-links\">" + note.links.map(function (l) {
            return "<a href=\"" + l.href + "\" target=\"_blank\" rel=\"noopener noreferrer\">" + l.label + "</a>";
          }).join("") + "</div>";
        }
        card.innerHTML =
          "<h3>" + note.title + " <bdi class=\"thaana-inline\" lang=\"dv\" dir=\"rtl\">" + note.thaana + "</bdi></h3>" +
          "<p>" + note.body + "</p>" +
          linksHtml;
        almanacCultureEl.appendChild(card);
      });
    }
  }

  /* ------------------------------------------------------------------------
     3. Game State
     ------------------------------------------------------------------------ */
  function createEmptyGrid() {
    const g = [];
    for (let r = 0; r < CFG.ROWS; r++) g.push(new Array(CFG.COLS).fill(null));
    return g;
  }

  function createRainStreaks() {
    const out = [];
    for (let i = 0; i < 72; i++) {
      out.push({
        x: Math.random() * CFG.PIXEL_W,
        y: Math.random() * CFG.PIXEL_H,
        speed: 240 + Math.random() * 120
      });
    }
    return out;
  }

  function createGaadiyaas() {
    const out = [];
    for (let r = 0; r < CFG.ROWS; r++) {
      out.push({
        row: r,
        wx: CFG.GAADIYAA_X,
        wz: (r + 0.5) * CFG.CELL_Z,
        active: true,
        rolling: false
      });
    }
    return out;
  }

  const state = {
    phase: "title", // "title" | "intro" | "choose" | "prep" | "wave" | "win" | "lose"
    endless: false,
    paused: false,
    dialogPaused: false,
    activeModalId: null,
    lastFocusedBeforeModal: null,

    time: 0,
    iru: CFG.STARTING_IRU,
    iruPending: 0,              /* collected Iru still flying to the bank (already spendable) */
    iruShown: CFG.STARTING_IRU, /* the number the bank shows; it counts up when an orb lands */
    waveIndex: 0,
    currentWave: AG.WAVES[0],
    prepRemaining: AG.WAVES[0].prepTime,
    waveElapsed: 0,
    spawnCursor: 0,
    waveTotalSpirits: AG.WAVES[0].spawns.length,
    waveDefeatedSpirits: 0,
    threatSummary: null,
    skyIruTimer: 7.5,
    wellTimer: 16,
    wellSparkle: 0,

    cameraPan: 1.35,
    cameraTargetPan: 0,
    calloutTimer: 0,
    calloutQueue: [],
    introT: 0,
    screenShake: 0,
    banner: null,

    selectedTool: "mirihi", // plant id | "broom" | "udhali"
    loadout: [],            /* plant ids in the seed bank, in slot order (set just below) */
    needChoose: false,      /* this intro stops at the choose-your-plants board */
    introPan: 0,            /* how far this intro slides right */
    cardCooldowns: Object.create(null),
    rechargeLengths: Object.create(null),
    broomCooldown: 0,

    grid: createEmptyGrid(),
    gaadiyaas: createGaadiyaas(),
    plants: [],
    spirits: [],
    fires: [],
    capPops: [],
    spiritGhosts: [],
    spiritArmorDrops: [],
    projectiles: [],
    irus: [],
    broomWaves: [],
    particles: [],
    floatTexts: [],

    rainStreaks: createRainStreaks(),
    dhoniX: 220,
    clouds: [
      { x: 110, y: 20, w: 68, speed: 3.4 },
      { x: 340, y: 14, w: 54, speed: 2.5 },
      { x: 540, y: 24, w: 74, speed: 4.1 }
    ],
    terns: [
      { x: 160, y: 32, speed: 15, phase: 0.4 },
      { x: 420, y: 22, speed: 12, phase: 2.1 },
      { x: 590, y: 36, speed: 17, phase: 4.2 }
    ],

    hoverCell: null,
    dragTool: null,
    hoverPoint: { x: -1, y: -1 },
    lastHoverPickup: null,
    keyCursor: { row: 2, col: 1, visible: false },
    errorCellFlash: null,

    stats: {
      planted: 0,
      defeated: 0,
      irusCollected: 0,
      broomsUsed: 0,
      cartsTriggered: 0,
      wavesCleared: 0
    },

    hudFlashTimer: 0,
    hudWarnTimer: 0,
    feedbackAge: 0,
    winSparkleTimer: 0,
    nextId: 1
  };
  state.loadout = initialLoadout();

  /* ------------------------------------------------------------------------
     4. Helpers, Feedback, Floating Callouts & Particles
     ------------------------------------------------------------------------ */
  function computeThreatSummary(wave) {
    const out = [];
    for (let r = 0; r < CFG.ROWS; r++) out.push({ count: 0 });
    for (let i = 0; i < wave.spawns.length; i++) {
      const sp = wave.spawns[i];
      if (out[sp.row]) {
        out[sp.row].count += 1;
        if (sp.t === wave.spawns[0].t) out[sp.row].first = true;
      }
    }
    return out;
  }

  function setFeedback(text, tone) {
    feedbackBar.textContent = text;
    state.feedbackAge = 0;
    feedbackBar.classList.remove("is-error", "is-good", "is-info", "is-quiet");
    if (tone === "error") feedbackBar.classList.add("is-error");
    else if (tone === "good") feedbackBar.classList.add("is-good");
    else if (tone === "info") feedbackBar.classList.add("is-info");
  }

  /* ------------------------------------------------------------------------
     Centered stage callouts (Griffy lettering in the middle of the field):
     wave titles, Ready… Set… PLANT!, huge-wave and final-wave warnings.
     ------------------------------------------------------------------------ */
  const stageCallout = document.getElementById("stage-callout");
  function showCallout(text, sub, kind, duration) {
    if (!stageCallout) return;
    stageCallout.querySelector(".callout-text").textContent = text;
    const subEl = stageCallout.querySelector(".callout-sub");
    subEl.textContent = sub || "";
    subEl.hidden = !sub;
    stageCallout.className = "stage-callout is-" + (kind || "title");
    stageCallout.hidden = false;
    void stageCallout.offsetWidth; /* restart the pop-in animation */
    stageCallout.classList.add("is-on");
    state.calloutTimer = duration || 2.2;
  }
  function hideCallout() {
    state.calloutTimer = 0;
    state.calloutQueue = [];
    if (stageCallout) { stageCallout.hidden = true; stageCallout.className = "stage-callout"; }
  }
  function queueCallout(delay, text, sub, kind, duration, sfx) {
    state.calloutQueue.push({ delay: delay, text: text, sub: sub, kind: kind, duration: duration, sfx: sfx });
  }
  function tickCallouts(dt) {
    if (state.calloutTimer > 0) {
      state.calloutTimer -= dt;
      if (state.calloutTimer <= 0 && stageCallout) stageCallout.hidden = true;
    }
    for (let i = state.calloutQueue.length - 1; i >= 0; i--) {
      const q = state.calloutQueue[i];
      q.delay -= dt;
      if (q.delay > 0) continue;
      state.calloutQueue.splice(i, 1);
      showCallout(q.text, q.sub, q.kind, q.duration);
      if (q.sfx && AudioFX[q.sfx]) AudioFX[q.sfx]();
    }
  }

  /* ------------------------------------------------------------------------
     Level intro, PvZ-style: look at the garden, the camera slides right to
     show the spirits waiting past the coral wall, holds on them with the wave
     name, slides back, the HUD drops in, then Ready… Set… PLANT!
     Tap or any key skips straight to Ready… Set… PLANT!
     ------------------------------------------------------------------------ */
  const INTRO_PAN = 5.5; /* x48 px of flat scroll */
  function introTimeline(first) {
    const t = {};
    t.panOut = first ? 0.8 : 0.16;           /* hold on the garden first */
    t.look = t.panOut + (first ? 1.7 : 0.86);                 /* arrive at the spirits */
    t.title = t.look + 0.15;
    t.back = t.look + (first ? 2.4 : 1.18);   /* start sliding home */
    t.home = t.back + (first ? 1.5 : 0.83);
    t.hud = t.home - 0.35;
    t.ready = t.home + (first ? 0.25 : 0.08);
    t.set = t.ready + (first ? 0.62 : 0.45);
    t.plant = t.set + (first ? 0.62 : 0.45);
    return t;
  }
  function easeInOut(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  function seedIntroSpirits(waveObj) {
    const spawns = waveObj.spawns || [];
    const types = [];
    spawns.forEach(function (sp) { if (types.indexOf(sp.type) < 0) types.push(sp.type); });
    /* every kind in the wave at least once, padded with repeats like a crowd */
    const crowd = types.slice();
    for (let i = 0; crowd.length < Math.min(8, Math.max(types.length, Math.ceil(spawns.length / 3))); i++) {
      crowd.push(spawns[(i * 7 + 3) % spawns.length].type);
    }
    crowd.forEach(function (type, i) {
      const row = (i * 2 + 1) % CFG.ROWS;
      const wx = 8.75 + (i % 3) * 0.6 + ((i * 37) % 10) / 30;
      const e = spawnSpirit(type, row, wx, {});
      if (e) { e.introPreview = true; e.animSeed = i * 1.7 + 0.4; }
    });
  }

  function startIntro(waveObj) {
    state.phase = "intro";
    state.introT = 0;
    state.introFirst = waveObj.number === 1 && !state.endless;
    state.intro = introTimeline(state.introFirst);
    state.introSkipped = false;
    /* with the choosing board up, the slide stops where the spirits stand clear of the board */
    state.introPan = state.needChoose ? choosePanTarget() : INTRO_PAN;
    state.cameraPan = state.cameraTargetPan = 0;
    hideCallout();
    seedIntroSpirits(waveObj);
    if (appShell) {
      appShell.classList.remove("is-choosing", "dock-ready");
      appShell.classList.add("is-intro");
    }
    if (state.introFirst) AudioFX.playIntroSting && AudioFX.playIntroSting();
  }

  function skipIntro() {
    if (state.phase !== "intro" || state.introSkipped) return;
    /* before the choosing board: a tap jumps straight to it, not past it */
    if (state.needChoose) { hideCallout(); beginChoose(); return; }
    state.introSkipped = true;
    hideCallout();
    state.introT = Math.max(state.introT, state.intro.hud - 0.001); /* just before the HUD mark so it still fires */
  }

  function updateIntro(dt) {
    const T = state.intro;
    const prev = state.introT;
    const t = (state.introT += dt);
    const crossed = function (mark) { return prev < mark && t >= mark; };
    const far = state.introPan;
    let pan;
    if (state.introSkipped) pan = Math.max(0, state.cameraPan - dt * 9);
    else if (t < T.panOut) pan = 0;
    else if (t < T.look) pan = far * easeInOut((t - T.panOut) / (T.look - T.panOut));
    else if (t < T.back) pan = far;
    else pan = far * (1 - easeInOut((t - T.back) / (T.home - T.back)));
    state.cameraPan = state.cameraTargetPan = pan;
    W3D.setCameraPan(pan);

    if (crossed(T.panOut) && !state.introSkipped) AudioFX.playIntroWhoosh && AudioFX.playIntroWhoosh();
    /* the camera has reached the spirits: bring up the choosing board and wait for the player */
    if (state.needChoose && t >= T.look) { beginChoose(); return; }
    if (crossed(T.title) && !state.introSkipped) {
      const w = state.currentWave;
      showCallout(state.endless ? "Endless · Wave " + w.number : "Wave " + w.number, w.stage || "", "title", T.back - T.title - 0.1);
    }
    if (crossed(T.back) && !state.introSkipped) AudioFX.playIntroWhoosh && AudioFX.playIntroWhoosh();
    if (crossed(T.hud)) {
      /* the preview crowd steps back out of sight before play starts */
      state.spirits = state.spirits.filter(function (e) { return !e.introPreview; });
      if (appShell) appShell.classList.remove("is-intro", "dock-ready");
      syncShelfState();
    }
    if (crossed(T.ready)) { showCallout("Ready…", "", "ready", 0.6); AudioFX.playReadyCall && AudioFX.playReadyCall(0); }
    if (crossed(T.set)) { showCallout("Set…", "", "ready", 0.6); AudioFX.playReadyCall && AudioFX.playReadyCall(1); }
    if (crossed(T.plant)) {
      showCallout("PLANT!", "", "plant", 1.0);
      AudioFX.playPlantCall && AudioFX.playPlantCall();
      state.phase = "prep";
      state.cameraPan = state.cameraTargetPan = 0;
      setFeedback("Wave " + state.currentWave.number + ": " + prepTip(state.currentWave), "info");
      syncHUD();
      syncShelfState();
      syncPrepControls();
      syncOverlay();
    }
  }

  /* ------------------------------------------------------------------------
     Choose your plants. Before the first wave the camera slides over to the
     waiting spirits and a board with every seed packet comes up. A tap sends a
     packet flying into the seed bank; a tap on it there sends it back. "Let's
     go!" closes the board and the bank keeps that set for the whole run.
     ------------------------------------------------------------------------ */
  const slotEls = [];
  const pickFlights = Object.create(null);
  let chooserFocusId = null;

  function recommendedOrder() {
    const out = (AG.DEFAULT_LOADOUT || []).filter(function (id) { return !!PLANTS[id]; });
    AG.PLANT_ORDER.forEach(function (id) { if (out.indexOf(id) < 0) out.push(id); });
    return out;
  }
  function loadoutKey() { return AG.island === "moon" || AG.island === "reef" ? "ag-loadout-" + AG.island : "ag-loadout"; }
  function savedLoadout() {
    try {
      const raw = JSON.parse(global.localStorage.getItem(loadoutKey()) || "null");
      if (!Array.isArray(raw)) return null;
      const out = [];
      raw.forEach(function (id) { if (PLANTS[id] && out.indexOf(id) < 0 && out.length < SEED_SLOTS) out.push(id); });
      return out.length === SEED_SLOTS ? out : null;
    } catch (_e) { return null; }
  }
  function initialLoadout() {
    if (AG.fixedBank) return AG.fixedBank.slice();
    if (!chooserOn()) return AG.PLANT_ORDER.slice();
    return savedLoadout() || recommendedOrder().slice(0, SEED_SLOTS);
  }
  /* the plant a tap falls back to when a tool is put away */
  function firstPlantTool() {
    return state.loadout.indexOf("mirihi") >= 0 ? "mirihi" : state.loadout[0] || AG.PLANT_ORDER[0];
  }
  /* wave tips name plants with their number key: keep those numbers true to the bank */
  function waveTip(wave) {
    return String((wave && wave.tip) || "").replace(/ \((\d)\)/g, function (_m, d) {
      if (global.matchMedia("(pointer: coarse)").matches) return "";
      const slot = state.loadout.indexOf(AG.PLANT_ORDER[parseInt(d, 10) - 1]);
      return slot >= 0 ? " (" + (slot + 1) + ")" : "";
    });
  }

  function suggestedSeed() {
    if (AG.island === "moon") return [null, "ruh", "mirus"][state.waveIndex];
    return [null, "bilamagu", "banbukeyo", "mirus", "dhunburi"][state.waveIndex];
  }

  function prepTip(wave) {
    const id = suggestedSeed();
    if (chooserOn() && id && !state.loadout.includes(id)) {
      if (AG.island === "moon") return state.waveIndex === 1 ? "Bring Ruh to block Masveri." : "Bring Mirus to drive Foolhu back.";
      const why = ["", "to slow Santhi in the middle lane", "to hit several lanes at once", "to clear Foolhu’s lane", "to push Safaru back"];
      return "Tap Seeds to bring " + PLANTS[id].name + " " + why[state.waveIndex] + ".";
    }
    return waveTip(wave);
  }

  /* The seed bank shows the chosen packets in slot order, then empty sockets. */
  function renderShelf() {
    const kids = [];
    state.loadout.forEach(function (id) {
      const ref = cardRefs[id];
      if (!ref) return;
      ref.keyTag.textContent = String(kids.length + 1);
      kids.push(ref.btn);
    });
    for (let i = kids.length; !AG.fixedBank && i < SEED_SLOTS; i++) {
      if (!slotEls[i]) {
        slotEls[i] = document.createElement("span");
        slotEls[i].className = "seed-slot";
        slotEls[i].setAttribute("aria-hidden", "true");
      }
      slotEls[i].classList.toggle("is-next", i === state.loadout.length);
      kids.push(slotEls[i]);
    }
    /* touch the page only when the order really changed, so packets do not blink */
    let same = plantShelfEl.children.length === kids.length;
    for (let i = 0; same && i < kids.length; i++) same = plantShelfEl.children[i] === kids[i];
    if (!same) plantShelfEl.replaceChildren.apply(plantShelfEl, kids);
    plantShelfEl.style.setProperty("--seed-slots", String(SEED_SLOTS));
    appShell.style.setProperty("--seed-slots", String(SEED_SLOTS));
  }

  function buildChooserUI() {
    if (!chooserEl) return;
    chooserGridEl.innerHTML = "";
    AG.PLANT_ORDER.forEach(function (id, idx) {
      const def = PLANTS[id];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pick-card";
      btn.setAttribute("data-pick", id);
      btn.style.setProperty("--plant-accent", def.tagColor);
      btn.setAttribute("aria-pressed", "false");
      btn.setAttribute("aria-label", def.name + ", " + def.cost + " Iru, " + def.role);

      const face = document.createElement("span");
      face.className = "pick-face";
      const portrait = document.createElement("canvas");
      portrait.className = "pick-portrait";
      portrait.width = 64;
      portrait.height = 64;
      portrait.setAttribute("aria-hidden", "true");
      setupPlantPortrait(portrait, id);
      const cost = document.createElement("span");
      cost.className = "pick-cost";
      cost.textContent = String(def.cost);
      const key = document.createElement("span");
      key.className = "pick-key";
      key.textContent = String(idx + 1);
      face.appendChild(portrait);
      face.appendChild(cost);
      face.appendChild(key);

      const name = document.createElement("span");
      name.className = "pick-name";
      name.textContent = ({ruh:"Ruh", mirus:"Mirus"})[id] || def.name;

      btn.appendChild(face);
      btn.appendChild(name);

      btn.addEventListener("click", function () {
        AudioFX.unlock();
        if (state.loadout.indexOf(id) >= 0) unpickPlant(id);
        else pickPlant(id);
      });
      const focus = function () { showChooserInfo(id); };
      btn.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") focus(); });
      btn.addEventListener("focus", focus);

      chooserGridEl.appendChild(btn);
      pickRefs[id] = { btn: btn, portrait: portrait };
    });
    btnChangeSeeds.addEventListener("click", function () {
      if (!chooserOn() || !boardIsLive() || state.phase !== "prep" || state.waveIndex < 1) return;
      cancelInput();
      seedEdit = { loadout: state.loadout.slice(), tool: state.selectedTool };
      beginChoose();
      syncPrepControls();
      btnCancelSeeds.focus({preventScroll:true});
    });
    btnCancelSeeds.addEventListener("click", function () { finishSeedEdit(false); });
    btnChooserGo.addEventListener("click", function () { chooserGo(false); });
    btnChooserFill.addEventListener("click", function () { AudioFX.unlock(); fillLoadout(); });
  }

  function showChooserInfo(id) {
    if (!chooserInfoEl) return;
    chooserFocusId = id || null;
    chooserInfoEl.classList.remove("is-warn");
    if (!id) {
      const left = SEED_SLOTS - state.loadout.length;
      if (seedEdit && left <= 0) {
        const counter = suggestedSeed();
        chooserInfoEl.textContent = counter && !state.loadout.includes(counter)
          ? "Try " + PLANTS[counter].name + " this wave. Tap a packed seed to free a slot."
          : "Tap a packed seed to swap it. Planted defenders stay in the garden.";
      } else if (left <= 0 && state.loadout.indexOf("mirihi") < 0) {
        chooserInfoEl.classList.add("is-warn");
        chooserInfoEl.textContent = "No " + PLANTS.mirihi.name + " in the bank. " + (AG.island === "moon" ? "Collect Iru from pools." : "Collect falling Iru.") + " Tap a packet to swap it.";
      } else if (left <= 0) {
        chooserInfoEl.textContent = "Your bank is full. Tap a packet in the bank to put it back, or go!";
      } else {
        chooserInfoEl.textContent = "Tap a plant to put it in your seed bank. You take " + SEED_SLOTS + " into the garden.";
      }
      return;
    }
    const def = PLANTS[id];
    const what = def.brief || String(def.hint || "").replace(/^[^—]*—\s*/, "");
    chooserInfoEl.innerHTML = "";
    const head = document.createElement("strong");
    head.textContent = def.name;
    const th = document.createElement("bdi");
    th.className = "thaana-inline";
    th.lang = "dv";
    th.dir = "rtl";
    th.textContent = def.thaana;
    chooserInfoEl.appendChild(head);
    chooserInfoEl.appendChild(document.createTextNode(" "));
    chooserInfoEl.appendChild(th);
    chooserInfoEl.appendChild(document.createTextNode(" · " + what.charAt(0).toUpperCase() + what.slice(1)));
  }

  function syncChooser() {
    if (!chooserEl) return;
    const n = state.loadout.length;
    const left = SEED_SLOTS - n;
    btnCancelSeeds.hidden = !seedEdit;
    chooserTitle.textContent = seedEdit ? "Wave " + state.currentWave.number : "Choose your plants";
    chooserCountEl.textContent = n + " / " + SEED_SLOTS;
    chooserCountEl.classList.toggle("is-full", left <= 0);
    btnChooserGo.disabled = left > 0;
    btnChooserGo.textContent = left > 0 ? "Pick " + left + " more" : seedEdit ? "Done" : "Let's go!";
    btnChooserGo.classList.toggle("is-ready", left <= 0);
    btnChooserFill.disabled = left <= 0;
    AG.PLANT_ORDER.forEach(function (id) {
      const ref = pickRefs[id];
      if (!ref) return;
      const inBank = state.loadout.indexOf(id) >= 0;
      ref.btn.setAttribute("aria-pressed", inBank ? "true" : "false");
      if (inBank) ref.btn.classList.add("is-picked");
      else if (!pickFlights[id]) ref.btn.classList.remove("is-picked");
    });
    if (appShell) appShell.classList.toggle("bank-full", left <= 0);
  }

  function popEl(el, big) {
    if (!el || !el.animate || reducedMotion) return;
    el.animate(
      [{ transform: "scale(" + (big ? 1.2 : 1.12) + ")", filter: "brightness(1.35)" }, { transform: "scale(1)", filter: "brightness(1)" }],
      { duration: 190, easing: "cubic-bezier(.2,.8,.3,1.3)" }
    );
  }

  function cancelPacketFlight(id) {
    const f = pickFlights[id];
    if (!f) return;
    delete pickFlights[id];
    try { f.anim.cancel(); } catch (_e) {}
    f.settle();
  }

  /* A copy of the packet flies between the board and the bank; the real one waits unseen. */
  function flyPacket(id, fromRect, toEl, toBank, delay) {
    cancelPacketFlight(id);
    const ref = pickRefs[id];
    const card = cardRefs[id].btn;
    let ghost = null;
    let done = false;
    const settle = function () {
      if (done) return;
      done = true;
      if (ghost) ghost.remove();
      if (pickFlights[id] && pickFlights[id].settle === settle) delete pickFlights[id];
      card.classList.remove("is-arriving");
      if (!toBank && state.loadout.indexOf(id) < 0) ref.btn.classList.remove("is-picked");
    };
    const a = fromRect;
    const b = toEl.getBoundingClientRect();
    const pr = ref.btn.getBoundingClientRect();
    if (reducedMotion || !document.body.animate || !a || !a.width || !b.width || !pr.width) { settle(); return; }

    ghost = ref.btn.cloneNode(true);
    ghost.className = "pick-card pick-ghost";
    ghost.setAttribute("aria-hidden", "true");
    ghost.tabIndex = -1;
    const dst = ghost.querySelector("canvas");
    if (dst && ref.portrait.width) {
      dst.width = ref.portrait.width;
      dst.height = ref.portrait.height;
      dst.getContext("2d").drawImage(ref.portrait, 0, 0);
    }
    ghost.style.width = pr.width + "px";
    ghost.style.height = pr.height + "px";
    document.body.appendChild(ghost);
    if (toBank) card.classList.add("is-arriving");

    const at = function (r, lift, grow) {
      const k = Math.min(r.width / pr.width, r.height / pr.height) * (grow || 1);
      return "translate(" + (r.left + r.width / 2 - pr.width / 2).toFixed(1) + "px," +
        (r.top + r.height / 2 - pr.height / 2 - (lift || 0)).toFixed(1) + "px) scale(" + k.toFixed(3) + ")";
    };
    const dist = Math.hypot(b.left - a.left, b.top - a.top);
    const mid = {
      left: (a.left + b.left) / 2, top: (a.top + b.top) / 2,
      width: (a.width + b.width) / 2, height: (a.height + b.height) / 2
    };
    const anim = ghost.animate(
      [
        { transform: at(a), offset: 0 },
        { transform: at(mid, Math.min(46, dist * 0.14), 1.14), offset: 0.48 },
        { transform: at(b), offset: 1 }
      ],
      { duration: Math.round(230 + Math.min(150, dist * 0.22)), delay: delay || 0, easing: "cubic-bezier(.35,.05,.3,1)", fill: "both" }
    );
    pickFlights[id] = { anim: anim, settle: settle };
    anim.onfinish = function () {
      settle();
      if (toBank) { popEl(card); AudioFX.playSeedPick && AudioFX.playSeedPick(state.loadout.indexOf(id)); }
      else popEl(ref.btn);
    };
  }

  function pickPlant(id, delay) {
    if (state.phase !== "choose" || !PLANTS[id] || !pickRefs[id]) return false;
    if (state.loadout.indexOf(id) >= 0) return false;
    if (state.loadout.length >= SEED_SLOTS) {
      /* the bank is full: nudge the counter and say how to swap */
      AudioFX.playError && AudioFX.playError();
      showChooserInfo(null);
      popEl(chooserCountEl, true);
      return false;
    }
    const from = pickRefs[id].btn.getBoundingClientRect();
    state.loadout.push(id);
    renderShelf();
    pickRefs[id].btn.classList.add("is-picked");
    flyPacket(id, from, cardRefs[id].btn, true, delay || 0);
    if (reducedMotion && AudioFX.playSeedPick) AudioFX.playSeedPick(state.loadout.length - 1);
    syncChooser();
    showChooserInfo(state.loadout.length >= SEED_SLOTS && state.loadout.indexOf("mirihi") < 0 ? null : id);
    return true;
  }

  function unpickPlant(id) {
    if (state.phase !== "choose" || !pickRefs[id]) return false;
    const idx = state.loadout.indexOf(id);
    if (idx < 0) return false;
    const from = cardRefs[id].btn.getBoundingClientRect();
    cancelPacketFlight(id);
    state.loadout.splice(idx, 1);
    renderShelf();
    flyPacket(id, from, pickRefs[id].btn, false, 0);
    AudioFX.playSeedReturn && AudioFX.playSeedReturn();
    syncChooser();
    showChooserInfo(id);
    return true;
  }

  function fillLoadout() {
    if (state.phase !== "choose") return;
    let k = 0;
    recommendedOrder().forEach(function (id) {
      if (state.loadout.length < SEED_SLOTS && state.loadout.indexOf(id) < 0) pickPlant(id, k++ * 70);
    });
    showChooserInfo(null);
  }

  /* Where the camera rests while the board is up: the waiting spirits sit in the
     middle of the part of the yard the board leaves free. */
  function choosePanTarget() {
    if (!chooserEl || reducedMotion) return reducedMotion ? 0 : INTRO_PAN;
    const cr = canvas.getBoundingClientRect();
    const host = chooserEl.offsetParent ? chooserEl.offsetParent.getBoundingClientRect() : null;
    if (!host || !cr.width) return INTRO_PAN;
    /* offset* ignores the slide-in transform, so this is the board's resting place */
    const pl = host.left + chooserEl.offsetLeft;
    const pt = host.top + chooserEl.offsetTop;
    const prt = pl + chooserEl.offsetWidth;
    const pb = pt + chooserEl.offsetHeight;
    const overlapY = Math.min(cr.bottom, pb) - Math.max(cr.top, pt);
    if (overlapY < cr.height * 0.4) return INTRO_PAN; /* the board sits clear of the yard (phone upright) */
    const freeL = Math.max(cr.left, prt);
    if (cr.right - freeL < cr.width * 0.18) return INTRO_PAN;
    const lx = (((freeL + cr.right) / 2 - cr.left) / cr.width) * viewWidth() - AG.VIEW.padL;
    const crowdX = W3D.project(9.55, 0, (CFG.ROWS * CFG.CELL_Z) / 2).x;
    return Math.max(1.2, Math.min(INTRO_PAN + 1.5, (crowdX - lx) / 48));
  }

  function beginChoose() {
    state.phase = "choose";
    state.needChoose = false;
    hideCallout();
    if (appShell) appShell.classList.add("is-intro", "dock-ready", "is-choosing");
    if (chooserEl) {
      chooserEl.inert = false;
      chooserEl.setAttribute("aria-hidden", "false");
    }
    renderShelf();
    syncChooser();
    showChooserInfo(null);
    syncShelfState();
  }

  function finishSeedEdit(apply) {
    if (!seedEdit) return;
    if (!apply) state.loadout = seedEdit.loadout;
    state.selectedTool = state.loadout.includes(seedEdit.tool) ? seedEdit.tool : firstPlantTool();
    closeChooser();
    appShell.classList.remove("is-intro");
    state.phase = "prep";
    renderShelf();
    syncShelfState();
    syncPrepControls();
    syncHUD();
    if (apply) AudioFX.playChooserGo();
    setFeedback(prepTip(state.currentWave), "info");
    canvas.focus({preventScroll:true});
  }

  function closeChooser() {
    seedEdit = null;
    Object.keys(pickFlights).forEach(cancelPacketFlight);
    if (appShell) appShell.classList.remove("is-choosing", "dock-ready", "bank-full");
    if (chooserEl) {
      chooserEl.inert = true;
      chooserEl.setAttribute("aria-hidden", "true");
    }
  }

  function updateChoose(dt) {
    if (seedEdit) return;
    /* the camera eases to its resting place and follows it if the window changes */
    const target = choosePanTarget();
    const pan = state.cameraPan + (target - state.cameraPan) * (1 - Math.exp(-dt * 6));
    state.cameraPan = state.cameraTargetPan = Math.abs(target - pan) < 0.002 ? target : pan;
    W3D.setCameraPan(state.cameraPan);
  }

  function chooserGo(autoFill) {
    if (state.phase !== "choose") return;
    if (state.loadout.length < SEED_SLOTS) {
      if (!autoFill) return;
      recommendedOrder().forEach(function (id) {
        if (state.loadout.length < SEED_SLOTS && state.loadout.indexOf(id) < 0) state.loadout.push(id);
      });
    }
    Object.keys(pickFlights).forEach(cancelPacketFlight);
    // Mid-run edits are tactical. Keep the user's starting lineup for their next run.
    if (seedEdit) return finishSeedEdit(true);
    try { global.localStorage.setItem(loadoutKey(), JSON.stringify(state.loadout)); } catch (_e) {}
    if (appShell) appShell.classList.remove("is-choosing", "bank-full");
    if (chooserEl) {
      chooserEl.inert = true;
      chooserEl.setAttribute("aria-hidden", "true");
    }
    state.selectedTool = firstPlantTool();
    renderShelf();
    syncChooser();
    AudioFX.playChooserGo && AudioFX.playChooserGo();
    canvas.focus({ preventScroll: true });

    if (reducedMotion) {
      /* no camera moves: straight to planting */
      state.spirits = state.spirits.filter(function (e) { return !e.introPreview; });
      if (appShell) appShell.classList.remove("is-intro", "dock-ready");
      state.phase = "prep";
      state.cameraPan = state.cameraTargetPan = 0;
      W3D.setCameraPan(0);
      showCallout("Wave " + state.currentWave.number, "PLANT!", "plant", 1.6);
      setFeedback("Wave " + state.currentWave.number + ": " + prepTip(state.currentWave), "info");
    } else {
      /* pick the intro up again: wave name over the spirits, slide home, Ready… Set… PLANT! */
      const T = state.intro;
      const t = state.introT;
      state.introPan = state.cameraPan;
      T.look = Math.min(T.look, t);
      T.title = t + 0.34;
      T.back = t + 1.6;
      T.home = T.back + 1.5;
      T.hud = T.home - 0.35;
      T.ready = T.home + 0.25;
      T.set = T.ready + 0.62;
      T.plant = T.set + 0.62;
      state.phase = "intro";
    }
    syncHUD();
    syncShelfState();
    syncPrepControls();
    syncOverlay();
  }

  /* Keys while the board is up: numbers put a plant in or take it out, Enter goes
     (it fills the empty slots first), Backspace takes the last one out. */
  function chooserKey(e) {
    if (seedEdit && e.key === "Escape") {
      e.preventDefault();
      finishSeedEdit(false);
      return true;
    }
    const key = e.key;
    const inButton = document.activeElement && document.activeElement.tagName === "BUTTON" &&
      (chooserEl.contains(document.activeElement) || plantShelfEl.contains(document.activeElement));
    if (key === "Enter" || key === " ") {
      if (inButton) return true; /* the focused button takes it */
      e.preventDefault();
      if (key === "Enter") chooserGo(true);
      return true;
    }
    const n = parseInt(key, 10) - 1;
    if (n >= 0 && n < AG.PLANT_ORDER.length) {
      e.preventDefault();
      const id = AG.PLANT_ORDER[n];
      if (state.loadout.indexOf(id) >= 0) unpickPlant(id);
      else pickPlant(id);
      return true;
    }
    if (key === "Backspace" || key === "Delete") {
      e.preventDefault();
      if (state.loadout.length) unpickPlant(state.loadout[state.loadout.length - 1]);
      return true;
    }
    const lower = key.toLowerCase();
    if (lower === "m" || lower === "f" || key === "Tab") return false; /* sound, Rashu Foiy and Tab work as usual */
    if (key.length === 1 || key === "Escape") { e.preventDefault(); return true; }
    return false;
  }

  function showBanner(text, urgent, duration, extra) {
    const dur = duration || 2.6;
    state.banner = Object.assign(
      { text: text, urgent: !!urgent, timer: dur, duration: dur, epic: false, sub: "", thaana: "" },
      extra || {}
    );
  }

  /* Collected Iru flies to the bank as a page element, above the HUD, wherever the bank sits. */
  const iruFlyLayer = document.createElement("div");
  iruFlyLayer.id = "iru-fly-layer";
  iruFlyLayer.setAttribute("aria-hidden", "true");
  document.body.appendChild(iruFlyLayer);
  const IRU_FLY_TIME = 0.58;

  function canvasToPage(lx, ly) {
    const r = canvas.getBoundingClientRect();
    return {
      x: r.left + ((lx + AG.VIEW.padL) / viewWidth()) * r.width,
      y: r.top + (ly / CFG.PIXEL_H) * r.height,
      k: r.height / CFG.PIXEL_H
    };
  }

  function iruBankPagePoint() {
    const el = (hudIruPill && hudIruPill.querySelector(".iru-icon")) || hudIruPill;
    const r = el ? el.getBoundingClientRect() : null;
    if (!r || !r.width) return { x: 40, y: 24, size: 30 };
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.width };
  }

  function startIruFlight(orb) {
    const from = canvasToPage(orb.lastSx, orb.lastSy);
    const el = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    el.setAttribute("viewBox", "0 0 32 32");
    el.setAttribute("class", "iru-fly");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "#art-iru");
    el.appendChild(use);
    /* the icon's core is 8.8 of 32 units; match the orb's core on the board */
    const size = Math.max(18, 32 * (AG.FX.IRU_R * 1.12 * (orb.value >= 50 ? 1.17 : 1) * from.k) / 8.8);
    el.style.width = el.style.height = size.toFixed(1) + "px";
    iruFlyLayer.appendChild(el);
    orb.domFly = { el: el, x0: from.x, y0: from.y, size: size };
    orb.flyT = 0;
    placeIruFlight(orb);
  }

  function placeIruFlight(orb) {
    const f = orb.domFly;
    if (!f) return;
    const to = iruBankPagePoint();
    const t = Math.min(1, orb.flyT);
    /* quick pop where it was picked up, then a fast start that settles into the bank */
    const u = 1 - Math.pow(1 - t, 3);
    const lift = Math.sin(u * Math.PI) * Math.min(46, Math.hypot(to.x - f.x0, to.y - f.y0) * 0.16);
    const x = f.x0 + (to.x - f.x0) * u;
    const y = f.y0 + (to.y - f.y0) * u - lift;
    const endScale = Math.max(0.4, (to.size * 0.92) / f.size);
    const pop = t < 0.14 ? 1 + 0.28 * Math.sin((t / 0.14) * Math.PI) : 1;
    const scale = (1 + (endScale - 1) * u) * pop;
    f.el.style.transform = "translate(" + (x - f.size / 2).toFixed(1) + "px," + (y - f.size / 2).toFixed(1) + "px) scale(" + scale.toFixed(3) + ")";
    f.el.style.opacity = t > 0.9 ? String(Math.max(0, 1 - (t - 0.9) / 0.1 * 0.5)) : "1";
  }

  function endIruFlight(orb) {
    if (orb.domFly) {
      orb.domFly.el.remove();
      orb.domFly = null;
    }
    state.iruPending = Math.max(0, state.iruPending - orb.value);
  }

  function clearIruFlights() {
    iruFlyLayer.textContent = "";
    state.iruPending = 0;
    state.iruShown = state.iru;
  }

  /* The bank number: spending shows at once, gains count up as each orb lands. */
  function tickIruCounter(dt) {
    const target = Math.max(0, state.iru - state.iruPending);
    if (state.iruShown === target) return;
    if (state.iruShown > target) state.iruShown = target;
    else state.iruShown = Math.min(target, state.iruShown + Math.max(1, Math.ceil((target - state.iruShown) * Math.min(1, dt * 14))));
    writeText(hudIruEl, String(state.iruShown));
  }

  function getIruBankCanvasTarget() {
    const cRect = canvas.getBoundingClientRect();
    const pEl = (hudIruPill && hudIruPill.querySelector(".iru-icon")) || hudIruPill;
    if (!cRect.width || !cRect.height || !pEl) return { x: 46, y: 22 };
    const bRect = pEl.getBoundingClientRect();
    if (!bRect.width || !bRect.height) return { x: 46, y: 22 };
    const cx = bRect.left + bRect.width * 0.5;
    const cy = bRect.top + bRect.height * 0.5;
    return {
      x: Math.max(8 - AG.VIEW.padL, Math.min(CFG.PIXEL_W + AG.VIEW.padR - 8, ((cx - cRect.left) / cRect.width) * viewWidth() - AG.VIEW.padL)),
      y: Math.max(8, Math.min(CFG.PIXEL_H - 8, ((cy - cRect.top) / cRect.height) * CFG.PIXEL_H))
    };
  }

  function triggerIruBankPop() {
    if (!hudIruPill) return;
    hudIruPill.classList.remove("is-pop");
    void hudIruPill.offsetWidth;
    hudIruPill.classList.add("is-pop");
    state.hudFlashTimer = Math.max(state.hudFlashTimer, 0.45);
  }

  function spawnPlantDust(wx, wz) {
    /* A quick low ring of sand, soft dust that hugs the ground, and a few clods and leaf bits. */
    state.particles.push({
      wx: wx, wy: 0.03, wz: wz,
      vx: 0, vy: 0, vz: 0, gravity: 0,
      size: 11, ring: true, width: 1.6, spread: 1.5, alpha: 0.6,
      color: "#f6e2b8",
      life: 0.3, maxLife: 0.3
    });
    const puffN = reducedMotion ? 3 : 7;
    const puffCols = ["#ecd7ae", "#dcc08f", "#f4e5c4", "#cfae7c"];
    for (let i = 0; i < puffN; i++) {
      const ang = (i / puffN) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const spd = 0.5 + Math.random() * 0.7;
      const life = 0.42 + Math.random() * 0.26;
      state.particles.push({
        wx: wx + Math.cos(ang) * 0.2,
        wy: 0.05 + Math.random() * 0.05,
        wz: wz + Math.sin(ang) * 0.13,
        vx: Math.cos(ang) * spd,
        vy: 0.12 + Math.random() * 0.3,
        vz: Math.sin(ang) * spd * 0.45,
        gravity: 0.35,
        size: 5.5 + Math.random() * 3.5,
        puff: true, alpha: 0.78,
        color: puffCols[i % puffCols.length],
        life: life, maxLife: life
      });
    }
    spawnBurst(wx, 0.08, wz, 5, { shape: "chunk", colors: ["#b98a55", "#d9b98a", "#8f6a3e"], speed: [0.6, 1.5], size: [2.4, 3.8], up: [1.3, 2.7], gravity: 7.5, life: [0.42, 0.62] });
    spawnBurst(wx, 0.2, wz, 3, { shape: "leaf", colors: ["#7bc950", "#5aa63a"], speed: [0.5, 1.2], size: [2.6, 3.6], up: [1.0, 2.2], gravity: 4.2, life: [0.5, 0.8] });
  }

  function addFloatText(wx, wy, wz, text, color, screenSpace) {
    state.floatTexts.push({
      wx: wx,
      wy: wy,
      wz: wz,
      vy: screenSpace ? -20 : 0.72,
      life: 1.15,
      maxLife: 1.15,
      text: text,
      color: color || "#fff9d6",
      screenSpace: !!screenSpace
    });
  }

  function spawnParticles(wx, wy, wz, count, colors, speedMin, speedMax, sizeMin, sizeMax, water = false, shape) {
    const n = reducedMotion ? Math.max(2, Math.round(count * 0.4)) : count;
    const cols = Array.isArray(colors) ? colors : [colors];
    const shapes = Array.isArray(shape) ? shape : shape ? [shape] : null;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      const sh = shapes ? shapes[i % shapes.length] : undefined;
      state.particles.push({
        wx: wx + (Math.random() - 0.5) * 0.16,
        wy: wy + Math.random() * 0.12,
        wz: wz + (Math.random() - 0.5) * 0.14,
        vx: Math.cos(ang) * spd,
        vy: 0.8 + Math.random() * 1.9,
        vz: Math.sin(ang) * spd * 0.45,
        gravity: 4.8,
        size: (sizeMin + Math.random() * (sizeMax - sizeMin)) * (sh === "spark" ? 1.5 : sh === "leaf" || sh === "chunk" ? 1.2 : 1),
        water: water,
        shape: sh,
        rot: Math.random() * 6.28,
        spin: (Math.random() - 0.5) * 14,
        color: cols[i % cols.length],
        life: 0.35 + Math.random() * 0.4,
        maxLife: 0.75
      });
    }
  }

  /* Shaped particles (drawn by FX.drawParticle).
     opts: shape, colors, speed [min,max], size [min,max], up [min,max], gravity, life [min,max], spread, spin, alpha */
  function spawnBurst(wx, wy, wz, count, opts) {
    const o = opts || {};
    const n = reducedMotion ? Math.max(1, Math.round(count * 0.4)) : count;
    const cols = o.colors || ["#ffffff"];
    const sp = o.speed || [0.6, 1.6], sz = o.size || [2, 3.6], up = o.up || [0.8, 2.4], lf = o.life || [0.35, 0.7];
    const spread = o.spread === undefined ? 0.14 : o.spread;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = sp[0] + Math.random() * (sp[1] - sp[0]);
      const life = lf[0] + Math.random() * (lf[1] - lf[0]);
      state.particles.push({
        wx: wx + (Math.random() - 0.5) * spread,
        wy: wy + Math.random() * spread * 0.8,
        wz: wz + (Math.random() - 0.5) * spread,
        vx: Math.cos(ang) * spd,
        vy: up[0] + Math.random() * (up[1] - up[0]),
        vz: Math.sin(ang) * spd * 0.45,
        gravity: o.gravity === undefined ? 4.8 : o.gravity,
        size: sz[0] + Math.random() * (sz[1] - sz[0]),
        shape: o.shape || "dot",
        puff: o.shape === "puff",
        color: cols[i % cols.length],
        rot: Math.random() * 6.28,
        spin: (Math.random() - 0.5) * (o.spin === undefined ? 14 : o.spin),
        alpha: o.alpha,
        life: life, maxLife: life
      });
    }
  }

  /* The painted piece itself flies off the plant, bounces once and fades. */
  function dropPlantPart(pl, part) {
    const sc = AG.unitSize(pl.type) * 1.12;
    const side = part.x >= 0 ? 1 : -1;
    const wx = pl.wx + (part.x * sc) / 57;
    const wy = Math.max(0.12, (-part.y * sc) / 44);
    state.particles.push({
      wx: wx, wy: wy, wz: pl.wz + 0.02,
      vx: side * (0.7 + Math.random() * 0.5), vy: 2.3 + Math.random() * 0.6, vz: 0.12,
      gravity: 9, size: sc, shape: "part", rig: pl.type, part: part.id,
      rot: 0, spin: side * (6 + Math.random() * 4),
      life: 1.0, maxLife: 1.0
    });
    spawnBurst(wx, wy, pl.wz, 6, { shape: "chunk", colors: [PLANTS[pl.type].tagColor || "#f08a2c", "#ffd08a", "#c9581c"], speed: [0.6, 1.6], size: [2.4, 3.8], up: [1, 2.4], gravity: 7, life: [0.4, 0.65] });
  }

  /* A quick flash of light on the board (explosions, big hits). */
  function spawnFlash(wx, wy, wz, size, color, life) {
    if (reducedMotion) return;
    state.particles.push({ wx: wx, wy: wy, wz: wz, vx: 0, vy: 0, vz: 0, gravity: 0, size: size, shape: "glow", color: color, life: life || 0.26, maxLife: life || 0.26 });
  }

  function spawnIruOrb(wx, wz, startWy, value, fromSky) {
    const wy = fromSky ? 3.15 : startWy;
    if (fromSky && state.phase === "wave") AudioFX.playIruFall();
    const p = W3D.project(wx, wy, wz);
    /* Every orb is worth its face value (the old wave 1 double Iru was removed on Dec 13). */
    const orbValue = value || 25;
    state.irus.push({
      id: state.nextId++,
      wx: wx,
      swayBaseWx: wx,
      wz: wz,
      wy: wy,
      targetWx: wx + (fromSky ? 0 : (Math.random() - 0.5) * 0.45),
      targetWz: wz + (fromSky ? 0 : (Math.random() - 0.5) * 0.25),
      vy: fromSky ? -0.64 : 2.55,
      fromSky: !!fromSky,
      landed: false,
      bounceTimer: 0,
      value: orbValue,
      life: 10.5,
      phase: Math.random() * Math.PI * 2,
      collecting: false,
      collectPop: 0,
      flyT: 0,
      startSx: p.x,
      startSy: p.y,
      sx: p.x,
      sy: p.y,
      lastSx: p.x,
      lastSy: p.y
    });
  }

  function addIru(amount, wx, wz, label) {
    state.iru += amount;
    state.hudFlashTimer = 0.48;
    if (wx !== undefined && wz !== undefined) {
      addFloatText(wx, 0.95, wz, label || ("+" + amount + " Iru"), "#ffe87a");
    }
    syncHUD();
    syncShelfState();
  }

  function collectIruOrb(orb, manual) {
    if (!orb || orb.collecting) return;
    orb.collecting = true;
    const p = W3D.project(orb.wx, orb.wy, orb.wz);
    orb.startSx = p.x;
    orb.startSy = p.y;
    orb.sx = p.x;
    orb.sy = p.y;
    orb.flyT = 0;
    orb.collectPop = 1.0;
    state.stats.irusCollected += 1;
    /* The Iru can be spent at once; the bank number waits for the orb to land. */
    state.iruPending += orb.value;
    addIru(orb.value, orb.wx, orb.wz);
    startIruFlight(orb);
    if (manual) AudioFX.playIruCollect();
    spawnBurst(orb.wx, orb.wy, orb.wz, manual ? 8 : 4, { shape: "spark", colors: ["#fff6c4", "#ffe27a", "#ffffff"], speed: [0.9, 2.3], size: [3.2, 5.4], up: [0.4, 1.6], gravity: 1.6, life: [0.3, 0.55] });
    syncPrepControls();
  }

  function collectAllIru() {
    let n = 0;
    for (let i = 0; i < state.irus.length; i++) {
      if (!state.irus[i].collecting) {
        collectIruOrb(state.irus[i], false);
        n++;
      }
    }
    if (n > 0) {
      AudioFX.playIruCollect();
      setFeedback("Collected " + n + " golden Iru sun orb" + (n > 1 ? "s" : "") + "!", "good");
    }
  }

  function flashErrorOnCell(row, col, msg) {
    if (row >= 0 && col >= 0) {
      state.errorCellFlash = { row: row, col: col, timer: 0.55 };
    }
    setFeedback(msg, "error");
    AudioFX.playError();
  }

  /* ------------------------------------------------------------------------
     5. Game Reset and Wave Progression
     ------------------------------------------------------------------------ */
  function setupWave(waveObj, keepGarden) {
    cancelInput();
    state.currentWave = waveObj;
    state.phase = "prep";
    state.prepRemaining = waveObj.prepTime;
    state.waveElapsed = 0;
    state.spawnCursor = 0;
    state.waveTotalSpirits = waveObj.spawns.length;
    state.tailCount = 0;
    state.waveDefeatedSpirits = 0;
    state.meterProgress = 0;
    state.threatSummary = computeThreatSummary(waveObj);
    state.skyIruTimer = waveObj.number === 1 ? 3.8 : 6.5;
    if (!keepGarden) {
      state.grid = createEmptyGrid();
      state.plants = [];
      state.gaadiyaas = createGaadiyaas();
    }
    state.poolIndex = 0;
    // A higher tide can only take empty ground. Keep every surviving defender.
    state.pools = [];
    for (const [row, col] of waveObj.pools || []) {
      const free = [col, 5, 4, 6, 3, 7, 2].find(c => !state.grid[row][c]);
      if (free !== undefined) state.pools.push([row, free]);
    }

    state.spirits = [];
    state.bossBar = null;
    if (!keepGarden) {
      state.spiritGhosts = [];
      state.fires = [];
      state.capPops = [];
      state.spiritArmorDrops = [];
    }
    state.projectiles = [];
    state.broomWaves = [];

    state.cameraPan = 0;
    state.cameraTargetPan = 0;
    state.banner = null;

    /* a new run opens with the choose-your-plants board; later waves keep the same bank */
    state.needChoose = chooserOn() && !keepGarden;
    if (!keepGarden) {
      Object.keys(pickFlights).forEach(cancelPacketFlight);
      state.loadout = state.needChoose ? (savedLoadout() || []) : initialLoadout();
      renderShelf();
      syncChooser();
    }

    if (!reducedMotion) {
      startIntro(waveObj);
    } else {
      hideCallout();
      if (state.needChoose) beginChoose();
      else showCallout("Wave " + waveObj.number, "PLANT!", "plant", 1.6);
    }
    setFeedback("Wave " + waveObj.number + ": " + prepTip(waveObj), "info");
    syncHUD();
    syncShelfState();
    syncPrepControls();
    syncOverlay();
  }

  function resetGame(autoStart) {
    state.paused = false;
    state.dialogPaused = false;
    state.endless = false;
    state.iru = iruOverride ? Number(iruOverride[1]) : CFG.STARTING_IRU;
    state.waveIndex = 0;
    state.meterProgress = 0;
    state.broomCooldown = 0;
    state.pools = [];
    state.wellTimer = 15;
    state.wellSparkle = 0;
    state.screenShake = 0;
    state.irus = [];
    state.lastHoverPickup = null;
    clearIruFlights();
    state.particles = [];
    state.fruitSplats = [];
    state.floatTexts = [];
    state.selectedTool = "mirihi";
    closeChooser();
    AG.PLANT_ORDER.forEach(function (id) {
      state.cardCooldowns[id] = 0;
    });
    state.stats = {
      planted: 0,
      defeated: 0,
      irusCollected: 0,
      broomsUsed: 0,
      cartsTriggered: 0,
      wavesCleared: 0
    };

    if (autoStart) {
      AudioFX.unlock();
      setupWave(AG.WAVES[0], false);
      canvas.focus({ preventScroll: true });
    } else {
      state.phase = "title";
      state.needChoose = false;
      state.loadout = initialLoadout();
      state.selectedTool = firstPlantTool();
      renderShelf();
      state.currentWave = AG.WAVES[0];
      state.threatSummary = null;
      state.gaadiyaas = createGaadiyaas();
      state.cameraPan = 0;
      state.cameraTargetPan = 0;
      state.grid = createEmptyGrid();
      state.spirits = [];
      state.plants = [];
      syncHUD();
      syncShelfState();
      syncPrepControls();
      syncOverlay();
    }
  }

  function startCurrentWaveNow() {
    if (state.phase !== "prep") return;
    state.phase = "wave";
    state.waveElapsed = 0;
    state.spawnCursor = 0;
    AudioFX.playWaveBanner(false);
    showCallout("The Fureytha are coming!", "", "warn", 2.4);
    setFeedback("Wave " + state.currentWave.number + " underway — " + waveTip(state.currentWave), "info");
    syncPrepControls();
    syncHUD();
  }

  function continueEndless() {
    AudioFX.unlock();
    state.endless = true;
    state.waveIndex += 1;
    const nextWave = AG.buildEndlessWave(state.waveIndex + 1);
    addIru(125);
    setupWave(nextWave, true);
    canvas.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------------
     6. Tool Selection, Planting, Broom Sweep & Udhali Uproot
     ------------------------------------------------------------------------ */
  function selectTool(toolId) {
    if (state.selectedTool !== toolId && AudioFX.playSelect) AudioFX.playSelect();
    state.selectedTool = toolId;
    if (PLANTS[toolId]) {
      setFeedback(PLANTS[toolId].hint, "info");
    } else if (toolId === "broom") {
      setFeedback("Iloshi Fathi (Q) — click any lane to sweep all spirits back in a wave of coral sand!", "info");
    } else if (toolId === "udhali") {
      setFeedback("Udhali (X) — click any planted tile to dig it up for a 50% Iru refund.", "info");
    }
    syncShelfState();
  }

  function defaultDefender() {
    return state.loadout.includes("ruh") ? "ruh" : firstPlantTool();
  }

  // The projected rim and the transaction use the same readiness rules.
  AG.placementIssue = function (board, row, col, type) {
    if (board.grid[row][col]) return "occupied";
    if (Math.abs(row - 2) > (board.currentWave?.openRadius ?? 2)) return "closed";
    if (board.pools?.some(([r,c]) => r === row && c === col)) return "pool";
    if (board.cardCooldowns[type] > 0.05) return "cooldown";
    if (board.iru < PLANTS[type].cost) return "cost";
    return null;
  };

  function tryPlacePlant(row, col, type) {
    const def = PLANTS[type];
    if (!def) return false;
    switch (AG.placementIssue(state, row, col, type)) {
      case "closed":
        flashErrorOnCell(row, col, "Plant in a sunlit lane. More open next wave.");
        return false;
      case "pool":
        flashErrorOnCell(row, col, "This pool gives Iru. Plant on dry sand.");
        return false;
      case "occupied":
        flashErrorOnCell(row, col, "Plot occupied. Use Udhali (X) to clear it.");
        return false;
      case "cooldown":
        flashErrorOnCell(row, col, def.name + " is still sprouting (" + Math.ceil(state.cardCooldowns[type]) + "s).");
        return false;
      case "cost":
        state.hudWarnTimer = 0.5;
        flashErrorOnCell(row, col, "Collect " + (def.cost - state.iru) + " more Iru for " + def.name + ".");
        syncHUD();
        return false;
    }

    state.iru -= def.cost;
    state.cardCooldowns[type] = state.phase === "prep" && state.waveIndex === 0 ? Math.min(2.0, def.recharge * 0.4) : def.recharge;
    state.rechargeLengths[type] = state.cardCooldowns[type];
    state.stats.planted += 1;

    const pos = W3D.cellToWorldCenter(row, col);
    const pl = {
      id: state.nextId++,
      type: type,
      row: row,
      col: col,
      wx: pos.x,
      wz: pos.z,
      hp: def.hp,
      maxHp: def.hp,
      cooldown: def.initialCooldown !== undefined ? def.initialCooldown : (type === "mirihi" ? 4.5 : 0.45),
      burstLeft: 0,
      burstTimer: 0,
      windupTimer: 0,
      shotCount: 0,
      kurumbaCount: def.kurumbaCapacity,
      fuseTimer: def.fuseTime || 0,
      animState: "idle",
      animTimer: 0,
      bobPhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      spawnPop: 1.0,
      hushTimer: 0,
      chilledTimer: 0
    };

    state.grid[row][col] = pl;
    state.plants.push(pl);
    AudioFX.playPlant();
    if (!reducedMotion) state.screenShake = Math.max(state.screenShake, 0.075);
    spawnPlantDust(pos.x, pos.z);
    setFeedback("Planted " + def.name + " (" + def.thaana + ") in Lane " + (row + 1) + ".", "good");

    /* Switch back to Dhivehi Ruh after placing an instant (Dhunburi, Githeyo Mirus) so players don't misclick */
    if (AG.island === "dawn" && state.waveIndex === 0 && state.stats.planted === 1 && type === "mirihi") {
      state.selectedTool = "ruh";
      setFeedback("Ruh is ready. Tap a bright plot to guard " + def.name + ".", "info");
    } else if (def.instant) {
      state.selectedTool = defaultDefender();
    }
    syncHUD();
    syncShelfState();
    return true;
  }

  function tryUproot(row, col) {
    const pl = state.grid[row][col];
    if (!pl) {
      flashErrorOnCell(row, col, "Nothing planted on that plot to dig up.");
      return false;
    }
    const def = PLANTS[pl.type];
    const refund = Math.round(def.cost * 0.5);
    removePlant(pl);
    AudioFX.playUproot();
    spawnParticles(pl.wx, 0.15, pl.wz, 10, ["#dfcba9", "#8a6845", "#57a646"], 0.6, 1.6, 2, 3.5);
    addIru(refund, pl.wx, pl.wz, "+" + refund + " refund");
    setFeedback("Cleared " + def.name + " and recovered " + refund + " Iru.", "info");
    state.selectedTool = defaultDefender();
    syncShelfState();
    return true;
  }

  function removePlant(pl) {
    if (state.grid[pl.row] && state.grid[pl.row][pl.col] === pl) {
      state.grid[pl.row][pl.col] = null;
    }
    const idx = state.plants.indexOf(pl);
    if (idx !== -1) state.plants.splice(idx, 1);
  }

  function tryUseBroom(row) {
    if (row < 0 || row >= CFG.ROWS) {
      setFeedback("Click on one of the 5 courtyard lanes to sweep with the Iloshi Fathi.", "error");
      AudioFX.playError();
      return false;
    }
    if (state.broomCooldown > 0.05) {
      setFeedback("Iloshi Fathi recharging (" + Math.ceil(state.broomCooldown) + "s).", "error");
      AudioFX.playError();
      return false;
    }
    state.broomCooldown = CFG.BROOM_COOLDOWN;
    state.stats.broomsUsed += 1;
    state.broomWaves.push({
      row: row,
      wx: -0.25,
      wz: (row + 0.5) * CFG.CELL_Z,
      speed: 8.4,
      hitIds: Object.create(null)
    });
    AudioFX.playBroomSweep();
    spawnParticles(0.1, 0.3, (row + 0.5) * CFG.CELL_Z, 12, ["#fff5d9", "#7beee4", "#dfcba9"], 1.2, 2.8, 2, 4);
    setFeedback("Swept Lane " + (row + 1) + " clean with the Iloshi Fathi!", "good");
    state.selectedTool = defaultDefender();
    syncShelfState();
    return true;
  }

  /* ------------------------------------------------------------------------
     7. Spirit Spawning, Damage & Folklore Mechanics
     ------------------------------------------------------------------------ */
  /* Wide view (landscape phones). The board is drawn at 640 logical px; extra
     width shows more of the painted beach instead of stretching the picture.
     The backdrop painting reaches 94 px past the left edge (house side) and its
     mirrored copy carries on to the right. */
  const VIEW_PAD_L_MAX = 94;
  const VIEW_PAD_R_MAX = 190;
  AG.VIEW = { padL: 0, padR: 0 };
  function viewWidth() { return CFG.PIXEL_W + AG.VIEW.padL + AG.VIEW.padR; }
  // Older webviews ignore container units and size from the previous frame's
  // backing store. Measure the available field, independent of canvas pixels.
  const useFieldSize = !global.CSS?.supports("width", "1cqw");
  function updateView() {
    if (useFieldSize) {
      const field = canvas.parentElement;
      const h = Math.min(field.clientHeight - parseFloat(getComputedStyle(field).paddingTop),
        field.clientWidth * CFG.PIXEL_H / CFG.PIXEL_W);
      if (h > 0) {
        canvas.style.height = h + "px";
        canvas.style.width = Math.min(field.clientWidth, h * (CFG.PIXEL_W + VIEW_PAD_L_MAX + VIEW_PAD_R_MAX) / CFG.PIXEL_H) + "px";
      }
    }
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const ideal = Math.round(CFG.PIXEL_H * r.width / r.height);
    const extra = Math.max(0, Math.min(VIEW_PAD_L_MAX + VIEW_PAD_R_MAX, ideal - CFG.PIXEL_W));
    const padL = Math.min(VIEW_PAD_L_MAX, Math.round(extra / 2));
    AG.VIEW = { padL: padL, padR: extra - padL };
  }
  function offscreenSpawnX() {
    const edge = CFG.PIXEL_W + AG.VIEW.padR + 34;
    let x = CFG.SPAWN_X;
    while (x < 14 && W3D.project(x, 0, 0).x < edge) x += 0.25;
    return x;
  }

  function spawnSpirit(type, row, customX, opts) {
    const def = SPIRITS[type];
    if (!def) return null;
    const speedMul = opts && opts.speedMul ? opts.speedMul : 1;
    /* a boss spawn (Dec 11): more hp and armor, and the health bar at the top */
    const isBoss = !!(opts && opts.boss && def.boss);
    if (state.phase === "wave") AudioFX.playSpiritSpawn(type, isBoss);
    const hpMul = isBoss ? (def.bossHpMul || 1) : 1;
    const e = {
      id: state.nextId++,
      type: type,
      row: row,
      wx: customX !== undefined ? customX : offscreenSpawnX(),
      wz: (row + 0.5) * CFG.CELL_Z,
      hp: def.hp * hpMul,
      maxHp: def.hp * hpMul,
      armor: (def.armor || 0) * hpMul,
      maxArmor: (def.armor || 0) * hpMul,
      boss: isBoss ? def.boss : null,
      speed: def.speed * speedMul,
      attackTimer: 0.25,
      attackAnim: 0,
      hitFlash: 0,
      slowTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      stunTimer: 0,
      panicTimer: 0,
      hasVaulted: false,
      vaultTimer: 0,
      dashCooldown: def.dashEvery || 0,
      dashTimer: 0,
      tetherCooldown: 1.4,
      tetherTimer: 0,
      tetherTargetX: null,
      summonCooldown: (def.summonCooldown || 7) * 0.65,
      summonsLeft: def.maxSummons || 0,
      summonAnim: 0,
      animSeed: Math.random() * 10
    };
    state.spirits.push(e);

    if (state.phase === "wave" && type === "kashi_handi") AudioFX.playSpurClack();
    else if (state.phase === "wave" && type === "santhi_mariyambu") {
      /* Santhi always arrives cackling like a witch (Yaish, Dec 11) */
      if (AudioFX.playWitchCackle) AudioFX.playWitchCackle(isBoss);
      else AudioFX.playSackRattle();
    }
    if (isBoss && state.phase === "wave") {
      state.bossBar = { id: e.id, type: type, label: AG.BOSS_LABEL[def.boss] || "BOSS", shown: 1 };
      if (type !== "santhi_mariyambu" && AudioFX.playBossRoar) AudioFX.playBossRoar(type);
      if (!reducedMotion) state.screenShake = Math.max(state.screenShake, 0.4);
    }
    return e;
  }

  /* Slow a spirit. A spirit still behind a shield (armor: Santhi's sack, Safaru's mist shroud)
     cannot be slowed until the shield is used up (Yaish, Dec 11). Returns true if it took. */
  function slowSpirit(e, duration) {
    if (e.armor > 0) return false;
    e.slowTimer = Math.max(e.slowTimer, duration);
    return true;
  }

  function damageSpirit(e, amount, opts) {
    if (!e || e.hp <= 0) return;
    opts = opts || {};
    let dmg = amount;

    /* Authentic folklore bonus: Githeyo Mirus chili vs Foolhu Dhigu Handi! */
    if (opts.isChili && e.type === "foolhu_dhigu_handi") {
      dmg *= PLANTS.mirus.handiBonus;
      e.panicTimer = 0.65;
      e.tetherTimer = 0;
      e.tetherTargetX = null;
      e.wx = Math.min(8.75, e.wx + 0.36);
      addFloatText(e.wx, 1.35, e.wz, "KULHI MIRUS!", "#ff8e47");
    }

    /* Authentic folklore bonus: Crackling Dhunburi vs Safaru Kaiydha! */
    if (opts.isDhunburi && e.type === "safaru_kaiydha") {
      dmg *= PLANTS.dhunburi.safaruBonus;
      /* as the final boss she only staggers back a little */
      e.wx = Math.min(8.75, e.wx + (e.boss ? 0.3 : 0.85));
      addFloatText(e.wx, 1.45, e.wz, "DHUNBURI POP!", "#ffe055");
    }

    AG.Motion.hit(e, opts, dmg);
    if (!opts.bypassArmor) {
      spawnParticles(e.wx - 0.1, 0.65, e.wz, 3, ["#fff7d6", "#ffcf73", "#ffffff"], 0.5, 1.4, 1.8, 3.0, false, "spark");
    }

    if (e.armor > 0 && !opts.bypassArmor) {
      const previousArmor = e.armor;
      const armorDmg = opts.armorDamage !== undefined ? opts.armorDamage : dmg;
      if (e.armor > armorDmg) {
        e.armor -= armorDmg;
      } else {
        const overflow = dmg * (1 - e.armor / Math.max(1, armorDmg));
        e.armor = 0;
        if (e.type === "fihunu_kuda") e.speed *= SPIRITS.kuda_fureytha.speed / SPIRITS[e.type].speed;
        e.hp -= overflow;
        /* Exact and overkill armor breaks share the same contact cue. */
        if (e.type === "santhi_mariyambu") AudioFX.playSackRattle();
        else AudioFX.playSpurClack();
        spawnParticles(
          e.wx, 0.75, e.wz, 12,
          e.type === "santhi_mariyambu" ? ["#ffffff", "#dbe6ed", "#cca979"] : ["#f8f6ec", "#c4c6ba", "#989d97"],
          0.9, 2.4, 2.5, 4, false, "chunk"
        );
        addFloatText(e.wx, 1.35, e.wz, e.type === "santhi_mariyambu" ? "SACK BURST!" : e.type === "safaru_kaiydha" ? "MIST CLEARED!" : e.type === "fihunu_kuda" ? "FISH BONES!" : "CRUST CRACKED!", "#fff6d6");
      }
      AG.recordSpiritArmorLoss?.(state.spiritArmorDrops, e, previousArmor, state.time);
    } else {
      e.hp -= dmg;
    }

    if (opts.slowDuration && slowSpirit(e, opts.slowDuration)) {
      e.dashTimer = 0;
    }
    if (opts.burnDuration) {
      e.burnTimer = Math.max(e.burnTimer, opts.burnDuration);
      e.burnDps = Math.max(e.burnDps, opts.burnDps || 8);
    }
    if (opts.knockback && !SPIRITS[e.type].heavy) {
      e.wx = Math.min(8.75, e.wx + opts.knockback);
    }

    if (e.hp <= 0) {
      defeatSpirit(e, opts.isChili || opts.burnTick);
    }
  }

  function defeatSpirit(e, ash = false) {
    const idx = state.spirits.indexOf(e);
    if (idx === -1) return;
    e.hp = 0;
    state.spirits.splice(idx, 1);
    if (AG.SPIRIT_RIGS && AG.SPIRIT_RIGS[e.type]) {
      state.spiritGhosts.push(AG.Motion.ghost(e, ash));
    }
    state.stats.defeated += 1;
    state.waveDefeatedSpirits += 1;
    AudioFX.playSpiritDefeat();
    if (!ash) spawnParticles(e.wx, 0.6, e.wz, 9, ["#9ce0da", "#e8d6ff", "#ffffff"], 0.8, 2.5, 2, 4, false, "spark");
    /* the spirit goes up in a wisp */
    if (!ash) spawnBurst(e.wx, 0.45, e.wz, 6, { shape: "wisp", colors: ["#cdb8ff", "#9ce0da", "#f2ecff", "#8a7fc0"], speed: [0.05, 0.45], size: [7, 11], up: [0.6, 1.5], gravity: -0.9, life: [0.6, 1.05], spread: 0.3 });

    const def = SPIRITS[e.type];
    if (Math.random() < (def.iruDropChance || 0.15)) {
      spawnIruOrb(Math.max(0.5, Math.min(CFG.COLS - 0.5, e.wx)), e.wz, 0.65, 25, false);
    }
  }

  function detonateDhunburi(pl) {
    const def = PLANTS.dhunburi;
    const cx = pl.wx;
    const cz = pl.wz;
    removePlant(pl);
    AudioFX.playDhunburiPop();
    state.screenShake = 0.65;
    spawnFlash(cx, 0.5, cz, 96, "#ffd98a", 0.3);
    state.particles.push({ wx: cx, wy: 0.04, wz: cz, vx: 0, vy: 0, vz: 0, gravity: 0, size: 22, ring: true, width: 3, spread: 2.6, color: "#fff0b8", life: 0.36, maxLife: 0.36 });
    spawnParticles(cx, 0.4, cz, 30, ["#fff7b2", "#ffae3b", "#e84a27", "#5c1b10", "#73c24f"], 1.4, 4.2, 3, 6, false, ["chunk", "spark", "dot", "chunk", "leaf"]);
    spawnBurst(cx, 0.3, cz, 7, { shape: "puff", colors: ["#6b4a3a", "#8c6a55", "#b59a82"], speed: [0.4, 1.3], size: [9, 14], up: [0.5, 1.4], gravity: -0.3, life: [0.5, 0.9], spread: 0.5, alpha: 0.7 });
    addFloatText(cx, 1.3, cz, "CRACKLE BOOM!", "#ffe46b");

    const targets = state.spirits.slice();
    for (let i = 0; i < targets.length; i++) {
      const e = targets[i];
      if (Math.abs(e.wx - cx) <= def.blastRadiusX && Math.abs(e.wz - cz) <= def.blastRadiusZ) {
        damageSpirit(e, def.blastDamage, { isDhunburi: true, knockback: 0.45 });
      }
    }
  }

  function detonateMirus(pl) {
    const def = PLANTS.mirus;
    const row = pl.row;
    removePlant(pl);
    AudioFX.playChiliBlast();
    if (!AG.Sounds) AudioFX.playDhunburiPop();
    state.screenShake = Math.max(state.screenShake, 0.55);
    AG.MirusFX.ignite(state, pl);
    const targets = state.spirits.slice();
    for (let i = 0; i < targets.length; i++) {
      const e = targets[i];
      if (e.row === row && e.wx <= CFG.COLS + 0.6) {
        damageSpirit(e, def.blastDamage, { isChili: true, burnDuration: def.burnDuration, burnDps: def.burnDps });
      }
    }
  }

  /* ------------------------------------------------------------------------
     8. Main Fixed-Timestep-Safe Simulation Update
     ------------------------------------------------------------------------ */
  function findFrontSpiritInRow(row, minX, maxX) {
    let best = null;
    for (let i = 0; i < state.spirits.length; i++) {
      const e = state.spirits[i];
      if (e.row === row && e.wx >= minX && e.wx <= maxX) {
        if (!best || e.wx < best.wx) best = e;
      }
    }
    return best;
  }

  /* The breadfruit leaves Banbukeyo's hand: aim at the first spirit in her lane now (or where it was
     when she started the throw), and start the flight on the painted fruit in her hand. */
  function releaseBreadfruit(pl, def) {
    const target = findBanbukeyoTarget(pl.row, pl.wx - 0.2);
    const aim = target ? { x: target.wx, z: target.wz, speed: target.speed } : pl.throwAim;
    if (!aim) return;
    pl.lastShotAt = state.time;
    AudioFX.playBreadfruitLob();
    const rig = AG.RIGS && AG.RIGS.banbukeyo;
    const hand = rig && rig.releasePoint ? rig.releasePoint(AG.unitSize("banbukeyo")) : { x: 0.2, y: 0.9, angle: 0 };
    const flightDur = 0.78;
    const predX = Math.max(pl.wx + hand.x + 0.4, aim.x - (aim.speed || 0) * 0.42);
    state.projectiles.push({
      kind: "banbukeyo",
      lob: true,
      row: pl.row,
      startX: pl.wx + hand.x,
      startY: hand.y,
      startZ: pl.wz,
      targetX: predX,
      targetZ: aim.z,
      wx: pl.wx + hand.x,
      wy: hand.y,
      wz: pl.wz,
      spin0: hand.angle,
      elapsed: 0,
      duration: flightDur,
      peakH: 2.65,
      endY: def.hitHeight,
      damage: def.damage,
      armorDamage: def.armorDamage,
      splashDamage: def.splashDamage,
      splashX: def.splashX,
      splashZ: def.splashZ
    });
  }

  function findBanbukeyoTarget(row, minX) {
    let best = null;
    for (let i = 0; i < state.spirits.length; i++) {
      const e = state.spirits[i];
      if (e.row === row && e.wx >= minX && e.wx <= CFG.SPAWN_X - 0.2) {
        if (!best || e.wx < best.wx) best = e;
      }
    }
    return best;
  }

  function findNearestPlantAhead(row, spiritX, maxRange) {
    let best = null;
    for (let i = 0; i < state.plants.length; i++) {
      const pl = state.plants[i];
      if (pl.row !== row || pl.type === "kattala" || pl.type === "dhunburi" || pl.type === "mirus") continue;
      const dist = spiritX - pl.wx;
      if (dist >= -0.22 && dist <= maxRange) {
        if (!best || pl.wx > best.wx) best = pl;
      }
    }
    return best;
  }

  /* Foolhu Dhigu Handi stalks: walk, freeze and stare, then a sudden rush, then a stagger.
     The pattern averages to exactly his listed speed, so wave balance is unchanged. */
  const FOOLHU_PACE = [
    { mode: "walk", dur: 2.0, mul: 0.85 },
    { mode: "freeze", dur: 0.7, mul: 0 },
    { mode: "rush", dur: 0.8, mul: 2.6 },
    { mode: "stagger", dur: 0.7, mul: 0.6 }
  ];
  const FOOLHU_PACE_LEN = FOOLHU_PACE.reduce(function (a, p) { return a + p.dur; }, 0);
  function spiritPace(e, dt) {
    if (e.type !== "foolhu_dhigu_handi" || e.dashTimer > 0) return 1;
    if (e.paceT === undefined) e.paceT = ((e.animSeed || 0) * 1.7) % FOOLHU_PACE_LEN;
    e.paceT = (e.paceT + dt) % FOOLHU_PACE_LEN;
    let t = e.paceT;
    for (let i = 0; i < FOOLHU_PACE.length; i++) {
      const p = FOOLHU_PACE[i];
      if (t < p.dur) {
        e.paceMode = p.mode;
        e.paceK = t / p.dur;
        return p.mul;
      }
      t -= p.dur;
    }
    return 1;
  }

  function spiritWalkSpeed(e, def) {
    return (e.dashTimer > 0 ? def.dashSpeed : e.speed) * (e.slowTimer > 0 ? 0.5 : 1);
  }

  function ruhLandingPoint(e, t) {
    const def = SPIRITS[e.type];
    const speed = spiritWalkSpeed(e, def);
    const activeTime = Math.max(0, t - Math.max(e.stunTimer, e.panicTimer, 0));
    const blocker = findNearestPlantAhead(e.row, e.wx, 0.48 + activeTime * speed);
    let vaultTime = e.vaultTimer;
    let x = e.wx;
    if (vaultTime <= 0) {
      const walkTime = blocker && speed > 0
        ? Math.min(activeTime, Math.max(0, x - blocker.wx - 0.48) / speed)
        : activeTime;
      x -= speed * walkTime;
      t = activeTime - walkTime;
      if (blocker && def.canVault && !e.hasVaulted && !PLANTS[blocker.type].tallBlock) {
        vaultTime = def.vaultDuration;
      }
    }
    if (vaultTime <= 0) return { x, y: 0.70 };

    // A coconut can meet Kashi-Handi above the ground or catch her after she lands.
    x = Math.max(-0.14, x - def.vaultSpeed * Math.min(t, vaultTime));
    if (t >= vaultTime) {
      const nextBlocker = findNearestPlantAhead(e.row, x, 0.48 + (t - vaultTime) * def.postVaultSpeed);
      const walk = (t - vaultTime) * def.postVaultSpeed;
      x -= nextBlocker ? Math.min(walk, Math.max(0, x - nextBlocker.wx - 0.48)) : walk;
    }
    return { x, y: 0.70 + kashiVaultHeight(Math.max(0, vaultTime - t), def) };
  }

  function kashiVaultHeight(timer, def) {
    return timer > 0 ? Math.sin((timer / def.vaultDuration) * Math.PI) * def.vaultHeight : 0;
  }

  /* Kashikeyo's kashi leaves its open mouth and flies straight down the lane. One that hits a spirit
     close to the plant (within shoveRange) also knocks it back. */
  function spitKashi(pl, def) {
    const usz = AG.unitSize(pl.type);
    const x = pl.wx + def.mouth[0] * usz;
    AudioFX.playKashiSpit();
    state.projectiles.push({
      kind: "kashi",
      row: pl.row,
      wx: x,
      wy: def.mouth[1] * usz,
      wz: pl.wz,
      startX: x,
      vx: def.kashiSpeed,
      damage: def.damage,
      knockback: def.knockback,
      shoveUntil: pl.wx + def.shoveRange
    });
  }

  function lobCoconut(pl, def, target) {
    const heavy = ++pl.shotCount % def.kaashiEvery === 0;
    const duration = Math.min(0.70, 0.42 + Math.max(0, target.wx - pl.wx) * 0.045);
    const landing = ruhLandingPoint(target, duration);
    pl.kurumbaCount -= 1;
    AudioFX.playCoconutThrow(heavy);
    state.projectiles.push({
      kind: heavy ? "kaashi" : "kurumba",
      lob: true,
      row: pl.row,
      targetId: target.id,
      startX: pl.wx + 0.54,
      startY: 1.52,
      startZ: pl.wz,
      targetX: landing.x,
      targetY: landing.y,
      targetZ: pl.wz,
      elapsed: 0,
      duration: duration,
      peakH: 1.20,
      damage: heavy ? def.kaashiDamage : def.damage,
      armorDamage: heavy ? def.kaashiArmorDamage : def.damage,
      knockback: heavy ? def.kaashiKnockback : 0
    });
  }

  function coconutImpactTarget(pr) {
    const target = state.spirits.find(e => e.id === pr.targetId && e.row === pr.row);
    if (!target || Math.abs(target.wx - pr.wx) > 0.44) return null;
    const def = SPIRITS[target.type];
    const footY = kashiVaultHeight(target.vaultTimer, def);
    return pr.wy >= footY - 0.15 && pr.wy <= footY + def.height + 0.15 ? target : null;
  }

  function landCoconut(pr, target) {
    const heavy = pr.kind === "kaashi";
    AudioFX.playCoconutHit(heavy);
    if (heavy) {
      spawnParticles(pr.wx, Math.max(0.05, pr.wy - 0.15), pr.wz, 8,
        ["#955529", "#dfa564", "#fff5dc"], 0.75, 2.0, 2.0, 4.3, false, "chunk");
    } else {
      spawnParticles(pr.wx, Math.max(0.05, pr.wy - 0.12), pr.wz, 12,
        ["#fffdf2", "#e7f2e8", "#bddee2", "#fffdf2"], 1.0, 2.5, 3.4, 5.8, true);
      pr.rebound = { x: pr.wx, y: Math.max(0.13, pr.wy), z: pr.wz, age: 0, duration: 0.34 };
    }

    if (target) {
      damageSpirit(target, pr.damage, { armorDamage: pr.armorDamage, knockback: pr.knockback });
    }
  }

  function updateAmbient(dt) {
    state.time += dt;
    /* Smooth 3D camera pan interpolation & keep hoverCell fresh during pan */
    const panDelta = state.cameraTargetPan - state.cameraPan;
    state.cameraPan += panDelta * Math.min(1, dt * 3.4);
    W3D.setCameraPan(state.cameraPan);
    if (!state.dragTool && Math.abs(panDelta) > 0.002 && state.hoverPoint.y >= 0) {
      state.hoverCell = W3D.screenToCell(state.hoverPoint.x, state.hoverPoint.y);
    }

    if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 1.8);
    if (state.banner) {
      state.banner.timer -= dt;
      if (state.banner.timer <= 0) state.banner = null;
    }

    /* Dhoni sailing peacefully across the Falhu lagoon */
    state.dhoniX += dt * 4.5;
    if (state.dhoniX > CFG.PIXEL_W + AG.VIEW.padR + 50) state.dhoniX = -AG.VIEW.padL - 50;

    /* Clouds & Addu Dhon Dheeni terns */
    for (let i = 0; i < state.clouds.length; i++) {
      const cl = state.clouds[i];
      cl.x += cl.speed * dt;
      if (cl.x > CFG.PIXEL_W + AG.VIEW.padR + 60) cl.x = -AG.VIEW.padL - 60;
    }
    for (let i = 0; i < state.terns.length; i++) {
      const tn = state.terns[i];
      tn.x -= tn.speed * dt;
      if (tn.x < -AG.VIEW.padL - 30) tn.x = CFG.PIXEL_W + AG.VIEW.padR + 30;
    }

    /* Monsoon rain streaks */
    const pal = AG.TIME_PALETTES[state.currentWave.palette] || AG.TIME_PALETTES.hendhunu;
    if (pal.rain > 0) {
      for (let i = 0; i < state.rainStreaks.length; i++) {
        const rs = state.rainStreaks[i];
        rs.x -= rs.speed * 0.25 * dt;
        rs.y += rs.speed * dt;
        if (rs.y > CFG.PIXEL_H + 10) {
          rs.y = -10;
          rs.x = -AG.VIEW.padL + Math.random() * (viewWidth() + 80);
        }
      }
    }

    /* Celebratory golden sparkles during the Win screen moment */
    if (state.phase === "win" && !reducedMotion) {
      state.winSparkleTimer -= dt;
      if (state.winSparkleTimer <= 0) {
        state.winSparkleTimer = 0.18;
        const rx = 0.4 + Math.random() * (CFG.COLS - 0.8);
        const rz = 0.5 + Math.random() * (CFG.ROWS * CFG.CELL_Z - 1.0);
        spawnParticles(rx, 0.25, rz, 4, ["#ffe87a", "#fff7d1", "#7beee4", "#f9a43b", "#7bc950"], 0.5, 1.8, 2.2, 4.2, false, "spark");
      }
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const pt = state.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) { state.particles.splice(i, 1); continue; }
        pt.wx += pt.vx * dt;
        pt.wz += pt.vz * dt;
        pt.wy += pt.vy * dt;
        pt.vy -= pt.gravity * 0.45 * dt;
      }
    }
  }

  // Finish the last fall through the next intro or results, without
  // extending the wave or changing the recharge and spawn deadlines.
  function tickAftermath(dt) {
    AG.MirusFX.tick(state, dt);
    AG.ReefCapFX.tick(state, dt);
    /* Defeat fade: purely visual ghosts of painted spirits (no gameplay effect). */
    for (let g = state.spiritGhosts.length - 1; g >= 0; g--) {
      state.spiritGhosts[g].dying += dt / state.spiritGhosts[g].duration;
      if (state.spiritGhosts[g].dying >= 1) state.spiritGhosts.splice(g, 1);
    }
    for (let i = state.spiritArmorDrops.length - 1; i >= 0; i--) {
      if (state.time - state.spiritArmorDrops[i].at >= AG.SPIRIT_ARMOR_FALL_TIME) state.spiritArmorDrops.splice(i, 1);
    }
  }

  function update(dt) {
    if (state.paused || state.dialogPaused || seedEdit) return;
    updateAmbient(dt);
    tickIruCounter(dt);
    tickAftermath(dt);
    tickCallouts(dt);
    if (state.phase === "intro") { updateIntro(dt); return; }
    if (state.phase === "choose") { updateChoose(dt); return; }
    if (state.phase !== "prep" && state.phase !== "wave") return;

    /* HUD timers & card cooldowns */
    if (state.hudFlashTimer > 0) {
      state.hudFlashTimer -= dt;
      if (state.hudFlashTimer <= 0) hudIruPill.classList.remove("is-gain", "is-pop");
    }
    if (state.hudWarnTimer > 0) {
      state.hudWarnTimer -= dt;
      if (state.hudWarnTimer <= 0) hudIruPill.classList.remove("is-warn");
    }
    if (state.phase === "wave" || feedbackBar.classList.contains("is-error")) {
      state.feedbackAge += dt;
      if (state.feedbackAge > 3.6) {
        feedbackBar.classList.add("is-quiet");
      }
    }
    if (state.errorCellFlash) {
      state.errorCellFlash.timer -= dt;
      if (state.errorCellFlash.timer <= 0) state.errorCellFlash = null;
    }
    if (state.broomCooldown > 0) {
      state.broomCooldown = Math.max(0, state.broomCooldown - dt);
    }
    AG.PLANT_ORDER.forEach(function (id) {
      const prev = state.cardCooldowns[id] || 0;
      if (prev > 0) {
        const next = Math.max(0, prev - dt);
        state.cardCooldowns[id] = next;
        if (prev > 0.05 && next <= 0.05 && cardRefs[id] && state.loadout.includes(id)) {
          const btn = cardRefs[id].btn;
          btn.classList.remove("is-ready-pop");
          void btn.offsetWidth;
          btn.classList.add("is-ready-pop");
          AudioFX.playCardReady();
        }
      }
    });

    /* Prep Countdown vs Active Wave Spawning */
    if (state.phase === "prep") {
      state.prepRemaining -= dt;
      if (state.prepRemaining <= 0) {
        startCurrentWaveNow();
      }
    } else if (state.phase === "wave") {
      state.waveElapsed += dt;
      const spawns = state.currentWave.spawns;
      while (state.spawnCursor < spawns.length && spawns[state.spawnCursor].t <= state.waveElapsed) {
        const sp = spawns[state.spawnCursor];
        state.spawnCursor += 1;
        spawnSpirit(sp.type, sp.row, undefined, sp);
        if (sp.flag) {
          AudioFX.playWaveBanner(true);
          AudioFX.playHugeWaveSiren && AudioFX.playHugeWaveSiren();
          if (!reducedMotion) state.screenShake = Math.max(state.screenShake, 0.32);
          showCallout("A huge wave of Fureytha is approaching!", "", "warn", 3.2);
          /* one big drum hit that echoes off the reef, just after the words land (Yaish, Dec 11) */
          if (AudioFX.playBigDrumEcho) AudioFX.playBigDrumEcho(0.45);
          let lastFlag = true;
          for (let k = state.spawnCursor; k < spawns.length; k++) if (spawns[k].flag) { lastFlag = false; break; }
          if (lastFlag && !state.endless && state.waveIndex === AG.WAVES.length - 1) {
            queueCallout(3.4, "FINAL WAVE", "", "final", 2.6, "playFinalWave");
          }
        } else if (sp.boss && SPIRITS[sp.type] && SPIRITS[sp.type].boss) {
          /* PvZ-style boss entrance: the name big in the middle, in the game's title font */
          const bdef = SPIRITS[sp.type];
          showCallout(bdef.name + "!", AG.BOSS_LABEL[bdef.boss] || "BOSS", bdef.boss === "final" ? "boss is-final-boss" : "boss", 3.4);
          if (AudioFX.playBigDrumEcho) AudioFX.playBigDrumEcho(0.45);
        } else if (sp.banner) {
          showBanner(sp.banner, !!sp.urgent, 3.0, {
            epic: !!sp.epic,
            sub: sp.sub || "",
            thaana: sp.thaana || ""
          });
        }
        if (sp.announce) setFeedback(waveTip({ tip: sp.announce }), "info");
      }
    }

    /* Spirits groan now and then while they're on the board (PvZ-style) */
    if (state.phase === "wave" && state.spirits.length) {
      state.moanTimer = (state.moanTimer === undefined ? 2.5 : state.moanTimer) - dt;
      if (state.moanTimer <= 0) {
        state.moanTimer = 3.2 + Math.random() * 4.5;
        const who = state.spirits[Math.floor(Math.random() * state.spirits.length)];
        if (who && who.hp > 0 && AudioFX.playSpiritMoan) AudioFX.playSpiritMoan(who.type);
      }
    }

    /* Natural Sky Iru Sun Orbs */
    state.skyIruTimer -= dt;
    if (state.skyIruTimer <= 0) {
      state.skyIruTimer = state.currentWave.interval || (state.waveIndex === 0 ? 8 : CFG.PASSIVE_IRU_INTERVAL);
      if (state.pools.length) {
        const [r,c] = state.pools[state.poolIndex++ % state.pools.length];
        const p = W3D.cellToWorldCenter(r,c);
        spawnIruOrb(p.x,p.z,0.15,CFG.PASSIVE_IRU_VALUE,false);
        if (!reducedMotion) spawnParticles(p.x,0.15,p.z,5,["#bafaff","#59e5da"],0.45,1,1,2);
        AudioFX.playIruFall();
      } else {
        const margin = (2 - (state.currentWave.openRadius ?? 2)) * CFG.CELL_Z + 0.6;
        const rx = 0.8 + Math.random() * (CFG.COLS - 1.6);
        const rz = margin + Math.random() * (CFG.ROWS * CFG.CELL_Z - 2 * margin);
        spawnIruOrb(rx, rz, 4.4, CFG.PASSIVE_IRU_VALUE, true);
      }
    }

    /* Friendly Folklore Cameo: Handi Ganduvaru Dhonkamana's Valhu Well Gift! */
    if (state.wellSparkle > 0) state.wellSparkle = Math.max(0, state.wellSparkle - dt);
    if (state.phase === "wave") {
      state.wellTimer -= dt;
      if (state.wellTimer <= 0) {
        state.wellTimer = CFG.WELL_DROP_INTERVAL;
        state.wellSparkle = 2.6;
        spawnIruOrb(1.3, 0.55, 0.7, 25, false);
        addFloatText(1.2, 1.25, 0.1, "Valhu Gift!", "#9ef7e6");
      }
    }

    /* Update Plants */
    const plantsSnapshot = state.plants.slice();
    for (let i = 0; i < plantsSnapshot.length; i++) {
      const pl = plantsSnapshot[i];
      const def = PLANTS[pl.type];
      if (pl.hitFlash > 0) pl.hitFlash -= dt;
      if (pl.spawnPop > 0) pl.spawnPop = Math.max(0, pl.spawnPop - dt * 3.8);
      if (pl.animTimer > 0) pl.animTimer = Math.max(0, pl.animTimer - dt);
      if (pl.hushTimer > 0) pl.hushTimer = Math.max(0, pl.hushTimer - dt);
      if (pl.chilledTimer > 0) pl.chilledTimer = Math.max(0, pl.chilledTimer - dt);

      /* A painted piece that hides at low health (a Kashikeyo key) breaks off and tumbles away. */
      const hpFrac = pl.hp / pl.maxHp;
      if (pl.hpFracSeen === undefined) pl.hpFracSeen = hpFrac;
      if (hpFrac < pl.hpFracSeen) {
        const rigParts = AG.RIGS && AG.RIGS[pl.type] && AG.RIGS[pl.type].parts;
        if (rigParts) {
          for (let k = 0; k < rigParts.length; k++) {
            const part = rigParts[k];
            if (part.hideBelow && pl.hpFracSeen >= part.hideBelow && hpFrac < part.hideBelow) dropPlantPart(pl, part);
          }
        }
      }
      pl.hpFracSeen = hpFrac;

      const tempo = (pl.hushTimer > 0 ? 0.65 : 1.0) * (pl.chilledTimer > 0 ? 0.55 : 1.0);

      // Kattala is passable while buried. It only responds to grounded feet.
      if (pl.type === "kattala") {
        pl.cooldown = Math.max(0, pl.cooldown - dt * tempo);
        if (pl.cooldown > 0) continue;
        const near = e => e.row === pl.row && e.hp > 0 && !(e.vaultTimer > 0);
        let distance = Infinity;
        for (const e of state.spirits) if (near(e)) distance = Math.min(distance, Math.abs(e.wx - pl.wx));
        pl.capPress = AG.Motion.smooth(1 - (distance - def.triggerRange) / 0.13);
        if (distance > def.triggerRange) continue;
        removePlant(pl);
        if (def.reefCap) {
          state.capPops.push({x:pl.wx, z:pl.wz, age:0});
          AudioFX.playReefPop();
        } else {
          AudioFX.playDhunburiPop();
          spawnFlash(pl.wx, 0.2, pl.wz, 32, "#ffcc74", 0.16);
        }
        if (!reducedMotion) spawnParticles(pl.wx, 0.16, pl.wz, 16, ["#f4b757","#8e2441","#e97988","#98ab32"], 0.66, 1.5, 2.8, 4, false, "chunk");
        for (const e of state.spirits.slice()) {
          if (near(e) && Math.abs(e.wx - pl.wx) <= def.blastRadiusX) damageSpirit(e, def.blastDamage);
        }
        continue;
      }

      /* Instant Dhunburi Fuse Countdown */
      if (pl.type === "dhunburi") {
        pl.fuseTimer -= dt;
        if (pl.fuseTimer <= 0) {
          detonateDhunburi(pl);
        }
        continue;
      }

      /* Mirihi Sun Production */
      if (pl.type === "mirihi") {
        pl.cooldown -= dt * tempo * (state.phase === "prep" ? 0.85 : 1.0);
        if (pl.cooldown <= 0) {
          pl.cooldown = def.cooldown;
          pl.animTimer = 0.65;
          spawnIruOrb(pl.wx, pl.wz, 0.65, def.iruValue, false);
        }
        continue;
      }

      /* Dhivehi Ruh lifts the top coconut, lobs it, then regrows the empty slot. */
      if (pl.type === "ruh") {
        if (pl.windupTimer > 0) {
          pl.windupTimer = Math.max(0, pl.windupTimer - dt);
          if (pl.windupTimer <= 0) {
            const target = findFrontSpiritInRow(pl.row, pl.wx - 0.22, CFG.SPAWN_X);
            if (target) {
              pl.animState = "throw";
              pl.animTimer = def.throwTime;
              lobCoconut(pl, def, target);
            } else {
              pl.animState = "idle";
              pl.cooldown = 0;
            }
          }
          continue;
        }
        if (pl.animTimer <= 0) pl.animState = "idle";
        pl.cooldown = Math.max(0, pl.cooldown - dt * tempo);
        if (pl.cooldown <= def.regrowEnd) pl.kurumbaCount = def.kurumbaCapacity;
        if (pl.cooldown <= 0 && findFrontSpiritInRow(pl.row, pl.wx - 0.22, CFG.SPAWN_X)) {
          pl.cooldown = def.cooldown;
          pl.animState = "windup";
          pl.windupTimer = def.windupTime;
        }
        continue;
      }

      /* Kashikeyo spits a kashi at the first spirit anywhere in its lane. The kashi leaves its mouth
         spitAt seconds into the move (src/kashikeyo-acting.js draws the move). */
      if (pl.type === "kashikeyo") {
        if (pl.spitIn > 0) {
          pl.spitIn -= dt;
          if (pl.spitIn <= 0) spitKashi(pl, def);
        }
        pl.cooldown -= dt * tempo;
        if (pl.cooldown <= 0 && !(pl.spitIn > 0) && findFrontSpiritInRow(pl.row, pl.wx - 0.2, CFG.SPAWN_X)) {
          pl.cooldown = def.cooldown;
          pl.animTimer = def.spitTime;
          pl.spitIn = def.spitAt;
        }
        continue;
      }

      /* Bilamagu Sour Slower */
      if (pl.type === "bilamagu") {
        pl.cooldown -= dt * tempo;
        if (pl.cooldown <= 0 && findFrontSpiritInRow(pl.row, pl.wx - 0.08, 9.05)) {
          pl.cooldown = def.cooldown;
          pl.animTimer = 0.25;
          pl.lastShotAt = state.time;
          AudioFX.playSourSplash();
          state.projectiles.push({
            kind: "bilamagu",
            row: pl.row,
            wx: pl.wx + 0.3,
            wy: 0.62,
            wz: pl.wz,
            vx: 5.7,
            damage: def.damage,
            slowDuration: def.slowDuration,
            splashRadius: def.splashRadius
          });
        }
        continue;
      }

      /* Githeyo Mirus: swells on a short fuse, then fire runs down its whole lane */
      if (pl.type === "mirus") {
        pl.fuseTimer -= dt;
        if (pl.fuseTimer <= 0) {
          detonateMirus(pl);
        }
        continue;
      }

      /* Banbukeyo: winds up and whips her arm, and the breadfruit leaves her hand near the top of the
         swing (src/banbukeyo-acting.js). It flies at the first spirit in her own lane and bursts over a 3x3 area. */
      if (pl.type === "banbukeyo") {
        if (pl.throwIn > 0) {
          pl.throwIn -= dt;
          if (pl.throwIn <= 0) releaseBreadfruit(pl, def);
        }
        pl.cooldown -= dt * tempo;
        if (pl.cooldown <= 0 && !(pl.throwIn > 0)) {
          const target = findBanbukeyoTarget(pl.row, pl.wx - 0.2);
          if (target) {
            pl.cooldown = def.cooldown;
            pl.animTimer = def.throwTime;
            pl.throwIn = def.releaseAt;
            pl.throwAim = { x: target.wx, z: target.wz, speed: target.speed };
          }
        }
      }
    }

    /* Update 3D Projectiles */
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      if (pr.rebound) {
        // The spent fruit makes one cosmetic hop and can no longer hit anything.
        const bounce = pr.rebound;
        bounce.age += dt;
        const u = bounce.age / bounce.duration;
        if (u >= 1) {
          state.projectiles.splice(i, 1);
          continue;
        }
        pr.wx = bounce.x - 0.65 * u;
        pr.wz = bounce.z + 0.48 * u;
        pr.wy = bounce.y * (1 - u) + 0.13 * u + 4 * 0.68 * u * (1 - u);
        continue;
      }
      if (pr.lob) {
        pr.elapsed += dt;
        const coconut = pr.targetId !== undefined;
        const u = coconut ? pr.elapsed / pr.duration : Math.min(1, pr.elapsed / pr.duration);
        pr.wx = pr.startX + (pr.targetX - pr.startX) * u;
        pr.wz = pr.startZ + (pr.targetZ - pr.startZ) * u;
        if (coconut) {
          // Linear travel across the lane, with constant downward acceleration in y.
          pr.wy = pr.startY * (1 - u) + pr.targetY * u + 4 * pr.peakH * u * (1 - u);
          if (u >= 1) {
            const target = coconutImpactTarget(pr);
            if (target || pr.wy <= 0) {
              landCoconut(pr, target);
              if (!pr.rebound) state.projectiles.splice(i, 1);
            }
          }
          continue;
        }
        /* it comes down onto the spirit's body (endY), not onto the sand at its feet */
        pr.wy = (pr.startY !== undefined ? pr.startY : 0.9) * (1 - u) + (pr.endY || 0) * u + Math.sin(u * Math.PI) * pr.peakH;
        if (u >= 1) {
          AudioFX.playBreadfruitSmash();
          /* 3x3 splash: 1.5 tiles to each side and one lane up and down */
          const spanX = pr.splashX !== undefined ? pr.splashX : (pr.splashRadius || 0);
          const spanZ = pr.splashZ !== undefined ? pr.splashZ : (pr.splashRadius || 0);
          if (AG.BreadfruitSplash) {
            AG.BreadfruitSplash.spawn(state, pr.wx, pr.wy, pr.wz, { spanX: spanX, spanZ: spanZ, calm: reducedMotion });
          } else {
            spawnParticles(pr.wx, 0.2, pr.wz, 14, ["#9ec954", "#6ea342", "#f0e4cc", "#cfe680"], 0.9, 2.5, 2.5, 4, false, ["chunk", "chunk", "dot"]);
          }
          /* the spirit it lands on takes the full hit; every other spirit in the 3x3 takes the splash */
          const row = pr.row !== undefined ? pr.row : Math.round(pr.wz / CFG.CELL_Z - 0.5);
          let direct = null;
          let nearest = 0.48;
          for (let j = 0; j < state.spirits.length; j++) {
            const e = state.spirits[j];
            const d = Math.abs(e.wx - pr.wx);
            if (e.row === row && d <= nearest) { nearest = d; direct = e; }
          }
          const list = state.spirits.slice();
          for (let j = 0; j < list.length; j++) {
            const e = list[j];
            if (e === direct) {
              damageSpirit(e, pr.damage, { armorDamage: pr.armorDamage });
            } else if (Math.abs(e.wx - pr.wx) <= spanX && Math.abs(e.wz - pr.wz) <= spanZ) {
              damageSpirit(e, pr.splashDamage, { armorDamage: pr.splashDamage * 1.3 });
            }
          }
          state.projectiles.splice(i, 1);
        }
        continue;
      }

      /* Straight-lane 3D projectile */
      pr.wx += pr.vx * dt;
      if (pr.wx > CFG.SPAWN_X + 0.5) {
        state.projectiles.splice(i, 1);
        continue;
      }

      let hitSpirit = null;
      for (let j = 0; j < state.spirits.length; j++) {
        const e = state.spirits[j];
        if (e.row === pr.row && e.vaultTimer <= 0 && Math.abs(e.wx - pr.wx) <= 0.44) {
          hitSpirit = e;
          break;
        }
      }
      if (hitSpirit) {
        if (pr.kind === "bilamagu") {
          AudioFX.playSourSplash();
          spawnParticles(pr.wx, pr.wy, pr.wz, 10, ["#88c22e", "#bceb47", "#e8ff9c"], 0.7, 2.0, 2, 3.5);
          /* Splash sour slow to neighboring spirits in same lane */
          const snap = state.spirits.slice();
          for (let k = 0; k < snap.length; k++) {
            const other = snap[k];
            if (other !== hitSpirit && other.row === pr.row && Math.abs(other.wx - pr.wx) <= pr.splashRadius) {
              slowSpirit(other, pr.slowDuration * 0.8);
            }
          }
        } else if (pr.kind === "mirus") {
          spawnParticles(pr.wx, pr.wy, pr.wz, 9, ["#d92b2b", "#ff7a2e", "#ffe066"], 0.8, 2.2, 2, 3.5);
        } else if (pr.kind === "kashi") {
          AudioFX.playKashiHit();
          spawnParticles(pr.wx, pr.wy, pr.wz, 7, ["#fd5b04", "#fe8312", "#f9a537", "#fce9b8"], 0.6, 1.9, 1.8, 3.2, false, ["chunk", "chunk", "spark"]);
        }

        damageSpirit(hitSpirit, pr.damage, {
          armorDamage: pr.armorDamage,
          /* a kashi only knocks back a spirit that is close to its Kashikeyo */
          knockback: pr.kind === "kashi" && hitSpirit.wx > pr.shoveUntil ? 0 : pr.knockback,
          slowDuration: pr.slowDuration,
          burnDuration: pr.burnDuration,
          burnDps: pr.burnDps,
          isChili: pr.isChili
        });
        state.projectiles.splice(i, 1);
      }
    }

    /* Update Iloshi Fathi Broom Waves */
    for (let i = state.broomWaves.length - 1; i >= 0; i--) {
      const bw = state.broomWaves[i];
      bw.wx += bw.speed * dt;
      for (let j = 0; j < state.spirits.length; j++) {
        const e = state.spirits[j];
        if (e.row === bw.row && !bw.hitIds[e.id] && Math.abs(e.wx - bw.wx) <= 0.58) {
          bw.hitIds[e.id] = true;
          const push = SPIRITS[e.type].heavy ? 0.85 : 1.75;
          e.wx = Math.min(8.75, e.wx + push);
          e.stunTimer = Math.max(e.stunTimer, 1.35);
          slowSpirit(e, 2.8);
          e.dashTimer = 0;
          e.tetherTimer = 0;
          e.tetherTargetX = null;
          spawnParticles(e.wx, 0.4, e.wz, 7, ["#fff5d9", "#7beee4"], 0.8, 2.0, 2, 3);
        }
      }
      if (bw.wx > CFG.SPAWN_X + 0.4) state.broomWaves.splice(i, 1);
    }

    /* Update Gaadiyaa Coconut Handcarts */
    for (let i = 0; i < state.gaadiyaas.length; i++) {
      const g = state.gaadiyaas[i];
      if (!g.active || !g.rolling) continue;
      g.wx += 6.4 * dt;
      const snap = state.spirits.slice();
      for (let j = 0; j < snap.length; j++) {
        const e = snap[j];
        if (e.row === g.row && (Math.abs(e.wx - g.wx) <= 0.6 || (g.wx < 0.5 && e.wx <= g.wx + 0.6))) {
          spawnParticles(e.wx, 0.5, e.wz, 10, ["#955529", "#dfa564", "#fff5dc"], 1.1, 2.8, 2.5, 4);
          defeatSpirit(e);
        }
      }
      if (g.wx > CFG.SPAWN_X + 0.8) {
        g.active = false;
        g.rolling = false;
        syncHUD();
      }
    }

    /* Update Maldivian Folklore Spirits */
    const spiritsSnap = state.spirits.slice();
    for (let i = 0; i < spiritsSnap.length; i++) {
      const e = spiritsSnap[i];
      if (e.hp <= 0) continue;
      const def = SPIRITS[e.type];

      /* Gait: how far and how fast the spirit actually moved last frame drives its legs,
         so feet step in time with the ground instead of sliding. */
      if (dt > 0) {
        const moved = e.gaitLastWx === undefined ? 0 : e.gaitLastWx - e.wx;
        const stepOk = moved > 0 && moved < 1;
        e.walkDist = (e.walkDist || 0) + (stepOk ? moved : 0);
        e.gaitSpeed = (e.gaitSpeed || 0) + ((stepOk ? moved / dt : 0) - (e.gaitSpeed || 0)) * Math.min(1, dt * 9);
        e.gaitLastWx = e.wx;
        e.paceMode = null;
      }

      if (e.hitFlash > 0) e.hitFlash -= dt;
      e.contactIn = 0;
      e.tetherAim = null;
      if (e.attackAnim > 0) e.attackAnim -= dt;
      if (e.slowTimer > 0) e.slowTimer -= dt;
      if (e.stunTimer > 0) e.stunTimer -= dt;
      if (e.panicTimer > 0) e.panicTimer -= dt;
      if (e.tetherTimer > 0) e.tetherTimer -= dt;
      if (e.summonAnim > 0) e.summonAnim -= dt;

      /* Chili Burn-Over-Time */
      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        damageSpirit(e, e.burnDps * dt, { bypassArmor: true, burnTick: true });
        if (e.hp <= 0) continue;
      }

      /* Safaru Kaiydha Passive Unripening Chill Aura + Troupe Summoning */
      if (e.type === "safaru_kaiydha") {
        for (let p = 0; p < state.plants.length; p++) {
          const pl = state.plants[p];
          if (pl.type === "mirihi" && Math.hypot(pl.wx - e.wx, pl.wz - e.wz) <= def.chillRadius) {
            pl.chilledTimer = 0.6;
          }
        }
        if (e.summonsLeft > 0 && e.wx < CFG.COLS - 0.3 && e.stunTimer <= 0) {
          e.summonCooldown -= dt;
          if (e.summonCooldown <= 0) {
            e.summonCooldown = def.summonCooldown;
            e.summonsLeft -= 1;
            e.summonAnim = 0.7;
            spawnParticles(e.wx, 0.6, e.wz, 14, ["#9ef7d4", "#58a8ad", "#ffffff"], 0.8, 2.2, 2, 4);
            addFloatText(e.wx, 1.45, e.wz, "SAFARU TROUPE!", "#9ef7d4");
            const rowsToAdd = [];
            if (e.row > 0) rowsToAdd.push(e.row - 1);
            if (e.row < CFG.ROWS - 1) rowsToAdd.push(e.row + 1);
            if (rowsToAdd.length === 0) rowsToAdd.push(e.row);
            rowsToAdd.forEach(function (r) {
              spawnSpirit("kuda_fureytha", r, Math.min(CFG.SPAWN_X - 0.4, e.wx + 0.35));
              state.waveTotalSpirits += 1;
            });
          }
        }
      }

      if (e.landingTime > 0) e.landingTime -= dt;
      /* Vault travel stops before the house. */
      if (e.vaultTimer > 0) {
        const step = Math.min(dt, e.vaultTimer);
        e.vaultTimer -= step;
        e.wx = Math.max(-0.14, e.wx - def.vaultSpeed * step);
        if (e.vaultTimer <= 0) {
          e.vaultTimer = 0;
          e.landingTime = 0.15;
          e.speed = def.postVaultSpeed;
        }
        continue;
      }

      if (e.stunTimer > 0 || e.panicTimer > 0) continue;

      /* Vigani Straight-Line Dash Cycle */
      if (e.type === "vigani") {
        if (e.dashTimer > 0) {
          e.dashTimer -= dt;
        } else if (e.slowTimer <= 0) {
          e.dashCooldown -= dt;
          if (e.dashCooldown <= 0) {
            e.dashCooldown = def.dashEvery;
            e.dashTimer = def.dashDuration;
            spawnParticles(e.wx + 0.25, 0.55, e.wz, 6, ["#ffe055", "#e46b24"], 0.5, 1.4, 2, 3);
          }
        }
      }

      /* Check close-up blocker plant */
      const blocker = findNearestPlantAhead(e.row, e.wx, 0.48);

      /* Kashi-Handi Vault Attempt over first plant ahead of her! */
      if (def.canVault && !e.hasVaulted && blocker && e.wx >= blocker.wx - 0.05) {
        e.hasVaulted = true;
        if (PLANTS[blocker.type].tallBlock) {
          /* Tall Dhivehi Ruh palm blocks her leap! */
          e.speed = def.postVaultSpeed;
          e.stunTimer = 0.7;
          AudioFX.playCoconutHit(false);
          addFloatText(blocker.wx, 1.45, blocker.wz, "TALL PALM BLOCK!", "#cdf59a");
        } else {
          e.vaultTimer = def.vaultDuration;
          AudioFX.playSpurClack();
          addFloatText(e.wx, 1.35, e.wz, "LEAP!", "#ff9185");
        }
        continue;
      }

      /* Vigani Straight-Line Dash Slam vs Kashikeyo Shield */
      if (e.type === "vigani" && e.dashTimer > 0 && blocker && blocker.type === "kashikeyo") {
        e.dashTimer = 0;
        e.stunTimer = 1.45;
        e.wx += 0.28;
        AudioFX.playKashikeyoThump();
        addFloatText(e.wx, 1.4, e.wz, "DIZZY!", "#ffe45e");
        continue;
      }

      /* Foolhu Dhigu Handi Long-Range Spectral Tether Attack (enters shooter range first!) */
      if (e.type === "foolhu_dhigu_handi" && !blocker && e.wx <= 8.45) {
        const reachPlant = findNearestPlantAhead(e.row, e.wx, def.reachRange);
        if (reachPlant) {
          const rate = e.slowTimer > 0 ? 0.55 : 1;
          e.tetherCooldown -= dt * rate;
          // Telegraph only while an eligible plant is actually in range.
          if (e.tetherCooldown > 0 && e.tetherCooldown <= 0.21) {
            e.tetherAim = { x: reachPlant.wx, remaining: e.tetherCooldown };
          }
          if (e.tetherCooldown <= 0) {
            e.tetherCooldown = def.reachCooldown;
            e.tetherTimer = 0.55;
            e.tetherTargetX = reachPlant.wx;
            reachPlant.hp -= def.damage;
            reachPlant.hitFlash = 0.16;
            spawnParticles(reachPlant.wx, 0.5, reachPlant.wz, 6, ["#b482ff", "#e8d1ff"], 0.6, 1.6, 2, 3);
            AudioFX.playTetherWhip();
            if (reachPlant.hp <= 0) { removePlant(reachPlant); AudioFX.playPlantLost(); }
          }
          // Hold only during the lash. Replanting in reach cannot root a boss forever.
          if (!e.boss || e.tetherTimer > 0) continue;
        }
      }

      /* Melee attack on blocker plant OR march forward */
      if (blocker) {
        const attackSpeed = e.slowTimer > 0 ? 0.55 : 1;
        e.attackTimer -= dt * attackSpeed;
        e.contactIn = Math.max(0, e.attackTimer / attackSpeed);
        if (e.attackTimer <= 0) {
          e.attackTimer = def.attackRate;
          e.attackAnim = AG.Motion.release;
          blocker.hp -= def.damage;
          blocker.hitFlash = 0.14;
          if (e.type === "santhi_mariyambu") {
            blocker.hushTimer = def.hushDuration;
            AudioFX.playSackRattle();
          } else if (e.type === "bodu_fureytha") {
            state.screenShake = Math.max(state.screenShake, 0.28);
            AudioFX.playBreadfruitSmash();
          } else {
            AudioFX.playChomp(!AudioFX.classicMix && blocker.type === "kashikeyo");
          }
          spawnParticles(blocker.wx + 0.15, 0.45, blocker.wz, 5, ["#73c24f", "#f0e4cc"], 0.5, 1.5, 2, 3, false, ["leaf", "dot"]);
          if (blocker.hp <= 0) {
            removePlant(blocker);
            AudioFX.playPlantLost();
          }
        }
      } else {
        let curSpd = spiritWalkSpeed(e, def) * spiritPace(e, dt);
        /* on a wide view spirits start further out, off screen: they stride in
           quickly to the usual spawn line so wave timing stays the same */
        if (e.wx > CFG.SPAWN_X) curSpd = Math.max(curSpd, 1.6);
        e.wx -= curSpd * dt;

        /* Left-edge Gaadiyaa trigger or Hirigaa Ge house breach! */
        if (e.wx <= -0.15) {
          const cart = state.gaadiyaas[e.row];
          if (cart && cart.active && !cart.rolling) {
            cart.rolling = true;
            state.stats.cartsTriggered += 1;
            AudioFX.playGaadiyaaRoll();
            showBanner("GAADIYAA CLEARS LANE " + (e.row + 1) + "!", false, 1.8);
            setFeedback("1-use Gaadiyaa wagon barrels down Lane " + (e.row + 1) + " — lane backup spent!", "good");
            syncHUD();
          } else if (e.wx <= CFG.HOUSE_BREACH_X) {
            triggerDefeat(e);
            return;
          }
        }
      }
    }

    /* Update Floating Iru Sun Orbs */
    for (let i = state.irus.length - 1; i >= 0; i--) {
      const orb = state.irus[i];
      if (orb.bounceTimer > 0) orb.bounceTimer = Math.max(0, orb.bounceTimer - dt);
      if (orb.collecting) {
        orb.flyT = Math.min(1, (orb.flyT || 0) + dt / (reducedMotion ? IRU_FLY_TIME * 0.5 : IRU_FLY_TIME));
        placeIruFlight(orb);
        if (orb.flyT >= 1) {
          endIruFlight(orb);
          state.irus.splice(i, 1);
          triggerIruBankPop();
          AudioFX.playIruBankPop();
          syncPrepControls();
        }
        continue;
      }

      if (orb.fromSky) {
        if (!orb.landed) {
          orb.wy = Math.max(0.34, orb.wy + orb.vy * dt);
          orb.wx = orb.swayBaseWx + Math.sin(state.time * 1.9 + orb.phase) * 0.14;
          if (orb.wy <= 0.34) {
            orb.landed = true;
            orb.bounceTimer = 0.42;
            spawnParticles(orb.wx, 0.08, orb.wz, 4, ["#fff5c2", "#f6c24a"], 0.35, 0.9, 1.8, 3.0, false, "spark");
          }
        }
      } else if (!orb.landed) {
        orb.wx += (orb.targetWx - orb.wx) * Math.min(1, dt * 4);
        orb.wz += (orb.targetWz - orb.wz) * Math.min(1, dt * 4);
        orb.wy += orb.vy * dt;
        orb.vy -= 5.8 * dt;
        if (orb.wy <= 0.32) {
          orb.wy = 0.32;
          orb.landed = true;
          orb.bounceTimer = 0.44;
          spawnParticles(orb.wx, 0.08, orb.wz, 4, ["#fff5c2", "#f6c24a"], 0.35, 0.9, 1.8, 3.0, false, "spark");
        }
      }

      if (orb.landed) {
        orb.life -= dt;
        if (orb.life <= 0) {
          /* Auto-gather cleanly so touch players never lose sun during busy waves */
          collectIruOrb(orb, false);
        }
      }
    }

    /* Update 3D Pixel Particles */
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      pt.wx += pt.vx * dt;
      pt.wz += pt.vz * dt;
      pt.wy += pt.vy * dt;
      pt.vy -= pt.gravity * dt;
      if (pt.wy < 0.04) {
        pt.wy = 0.04;
        pt.vy *= -0.35;
        pt.vx *= 0.65;
      }
    }

    /* Banbukeyo's breadfruit splashes: flying bits and the splatter fading on the sand */
    if (AG.BreadfruitSplash) AG.BreadfruitSplash.update(state, dt);

    /* Update Floating Combat Texts */
    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      const ft = state.floatTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        state.floatTexts.splice(i, 1);
        continue;
      }
      ft.wy += ft.vy * dt;
    }

    /* Check Wave Completion */
    if (
      state.phase === "wave" &&
      state.spawnCursor >= state.currentWave.spawns.length &&
      state.spirits.length === 0 && !state.gaadiyaas.some(g => g.rolling)
    ) {
      handleWaveCleared();
    }

    syncHUD();
    syncShelfState();
    syncPrepControls();
  }

  function handleWaveCleared() {
    state.stats.wavesCleared += 1;
    const bonus = state.currentWave.bonus || 75;
    addIru(bonus, 4.0, 3.1, "+" + bonus + " Wave Bonus!");

    if (!state.endless && state.waveIndex >= AG.WAVES.length - 1) {
      state.phase = "win";
      state.winSparkleTimer = 0;
      AudioFX.playVictory();
      spawnParticles(4.0, 0.8, 3.0, 26, ["#ffe87a", "#fff7d1", "#7beee4", "#f9a43b", "#7bc950"], 1.0, 3.2, 2.5, 5.0, false, ["spark", "petal"]);
      AG.recordCrossing(state);
      renderResultStats(winStatsEl);
      syncOverlay();
      syncHUD();
      syncPrepControls();
      setFeedback(AG.island === "dawn" ? "Kaamiyaabu! All five lanes defended!" : "Kaamiyaabu! Your Feydhoo goathi stood bright through Handhuvaru night!", "good");
      return;
    }

    AudioFX.playWaveClear();
    state.waveIndex += 1;
    const nextWave = state.waveIndex < AG.WAVES.length
      ? AG.WAVES[state.waveIndex]
      : AG.buildEndlessWave(state.waveIndex + 1);
    setupWave(nextWave, true);
  }

  function triggerDefeat(breachingSpirit) {
    state.phase = "lose";
    AudioFX.playDefeat();
    const def = SPIRITS[breachingSpirit.type];
    loseKickerEl.textContent = def.name + " reached the fenda through Lane " + (breachingSpirit.row + 1);
    loseCopyEl.textContent = waveTip({ tip:
      breachingSpirit.type === "masveri_fureytha"
        ? "Plant a tall Ruh in Masveri’s lane. He can only vault low plants."
        : breachingSpirit.type === "fihunu_kuda"
        ? "Use two Ruh in the same lane to break the fish shield early."
        : breachingSpirit.type === "foolhu_dhigu_handi"
        ? "Tip: Plant spicy Githeyo Mirus (5) to blast Foolhu Dhigu Handi backward in panic!"
        : breachingSpirit.type === "safaru_kaiydha"
        ? "Tip: Drop crackling Dhunburi (7) right near Safaru Kaiydha to scatter her procession!"
        : breachingSpirit.type === "santhi_mariyambu"
        ? "Tip: Santhi's sack soaks up hits. Put two or three Dhivehi Ruh (2) in her lane, or Banbukeyo (6) to burst it!"
        : "Tip: Plant two " + PLANTS.mirihi.name + " (1) early for steady Iru sun, guard frontlines with Kashikeyo (3), and use Iloshi Fathi (Q) in tight spots." });
    renderResultStats(loseStatsEl);
    syncOverlay();
    syncHUD();
    syncPrepControls();
  }

  function renderResultStats(dlEl) {
    const cartsLeft = state.gaadiyaas.filter(function (g) { return g.active && !g.rolling; }).length;
    let best = state.stats.wavesCleared;
    try {
      const key = AG.island === "garden" ? "ag-waves" : "ag-waves-" + AG.island;
      const previous = Number(global.localStorage.getItem(key));
      if (Number.isSafeInteger(previous) && previous > best) best = previous;
      else global.localStorage.setItem(key, String(best));
    } catch (_e) { /* Private browsing can disable storage. */ }
    const rows = [
      ["Waves cleared", state.stats.wavesCleared + " · Best " + best],
      ["Spirits repelled", String(state.stats.defeated)],
      ["Plants grown", String(state.stats.planted)],
      ["Iru orbs gathered", String(state.stats.irusCollected)],
      ["Broom sweeps", String(state.stats.broomsUsed)],
      ["Gaadiyaas intact", cartsLeft + " / 5"]
    ];
    dlEl.innerHTML = rows.map(function (r) {
      return "<div class=\"result-stat-item\"><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>";
    }).join("");
  }

  /* ------------------------------------------------------------------------
     9. UI Synchronization (HUD, Seed Bank, Modals, Overlays)
     ------------------------------------------------------------------------ */
  let lastPaletteKey = null;
  let lastWaveSpiritKey = null;

  function syncStagePalette(paletteKey) {
    if (paletteKey === lastPaletteKey) return;
    const pal = AG.TIME_PALETTES[paletteKey] || AG.TIME_PALETTES.hendhunu;
    lastPaletteKey = paletteKey;
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty("--pal-sky-top", pal.skyTop);
    rootStyle.setProperty("--pal-sky-mid", pal.skyMid);
    rootStyle.setProperty("--pal-sky-low", pal.skyLow);
    rootStyle.setProperty("--pal-kandu", pal.kandu);
    rootStyle.setProperty("--pal-falhu-mid", pal.falhuMid);
    rootStyle.setProperty("--pal-falhu-shore", pal.falhuShore);
    rootStyle.setProperty("--pal-sand-light", pal.sandLight);
    rootStyle.setProperty("--pal-sand-dark", pal.sandDark);
  }

  function getWaveSignatureSpirit(wave) {
    if (!wave || !wave.spawns || !wave.spawns.length) return "kuda_fureytha";
    const priority = [
      "safaru_kaiydha",
      "foolhu_dhigu_handi",
      "santhi_mariyambu",
      "masveri_fureytha",
      "fihunu_kuda",
      "kuda_fureytha"
    ];
    for (let i = 0; i < priority.length; i++) {
      const target = priority[i];
      for (let j = 0; j < wave.spawns.length; j++) {
        if (wave.spawns[j].type === target) return target;
      }
    }
    return "kuda_fureytha";
  }

  function showGaadiyaaInfo() {
    const cartsLeft = state.gaadiyaas.filter(function (g) { return g.active && !g.rolling; }).length;
    setFeedback(
      "Gaadiyaa (" + cartsLeft + "/5 ready): 1-use iron-wheeled porch wagon — auto-rolls once to clear any breached lane!",
      "info"
    );
  }

  /* Boss health bar (Dec 11): shows while a boss spawn is on the board. The pale part
     is armor (Santhi's sack, Safaru's mist shroud), the red part is health. */
  function syncBossBar() {
    if (!bossBarEl) return;
    let bb = state.bossBar;
    let boss = null;
    if (bb && state.phase === "wave") {
      for (let i = 0; i < state.spirits.length; i++) {
        if (state.spirits[i].id === bb.id) { boss = state.spirits[i]; break; }
      }
      if (!boss || boss.hp <= 0) {
        boss = state.spirits.find(e => e.boss && e.hp > 0);
        bb = state.bossBar = boss ? { id: boss.id, type: boss.type, label: AG.BOSS_LABEL[boss.boss] || "BOSS" } : null;
      }
    }
    if (!boss) {
      if (!bossBarEl.hidden) { bossBarEl.hidden = true; bossBarKey = null; }
      return;
    }
    const def = SPIRITS[boss.type];
    const key = boss.id + ":" + boss.type;
    if (bossBarKey !== key) {
      bossBarKey = key;
      bossBarEl.hidden = false;
      /* sit just under the top HUD, whatever the layout */
      const hudTop = document.querySelector(".hud-top");
      const vp = bossBarEl.parentElement;
      if (hudTop && vp) {
        const below = hudTop.getBoundingClientRect().bottom - vp.getBoundingClientRect().top;
        bossBarEl.style.top = Math.max(6, Math.round(below + 6)) + "px";
      }
      bossBarEl.dataset.boss = boss.boss;
      if (bossBarNameEl) bossBarNameEl.textContent = def.name;
      if (bossBarLabelEl) bossBarLabelEl.textContent = bb.label + " · Lane " + (boss.row + 1);
      if (bossBarPortrait) renderSpiritPortrait(bossBarPortrait, boss.type, true);
    }
    const total = Math.max(1, boss.maxHp + boss.maxArmor);
    if (bossBarHpEl) bossBarHpEl.style.width = (Math.max(0, boss.hp) / total * 100).toFixed(1) + "%";
    if (bossBarArmorEl) bossBarArmorEl.style.width = (Math.max(0, boss.armor) / total * 100).toFixed(1) + "%";
  }

  function writeText(el, text) {
    if (el.textContent !== text) el.textContent = text;
  }

  let meterWave, meterSpirit, meterFlag;
  function syncHUD() {
    const wave = state.currentWave;
    syncStagePalette(wave ? wave.palette : "hendhunu");

    const iruTarget = Math.max(0, state.iru - state.iruPending);
    if (state.iruShown > iruTarget || !state.iruPending) state.iruShown = Math.min(state.iruShown, iruTarget);
    writeText(hudIruEl, String(state.iruShown));
    if (state.hudFlashTimer > 0) hudIruPill.classList.add("is-gain");
    if (state.hudWarnTimer > 0) hudIruPill.classList.add("is-warn");

    writeText(hudWaveNumEl, state.endless
      ? "Wave " + wave.number + " · ∞"
      : "Wave " + wave.number + " / " + AG.WAVES.length);

    const compactStage = global.innerHeight <= 540 && global.innerWidth > global.innerHeight;
    writeText(hudWaveStageEl, compactStage && wave.stage.indexOf(" · ") !== -1
      ? wave.stage.split(" · ")[0]
      : wave.stage);

    const lastSpawnT = wave && wave.spawns && wave.spawns.length
      ? Math.max(1, wave.spawns[wave.spawns.length - 1].t)
      : 40;
    const timeFrac = Math.min(1, state.waveElapsed / lastSpawnT);
    // The flag sits on the schedule. After the final spawn, progress belongs to
    // the remaining fight. Summoned helpers must never push the marker backwards.
    if (state.phase === "wave") {
      if (state.spawnCursor >= wave.spawns.length && !state.tailCount) state.tailCount = Math.max(1,state.spirits.length);
      const tail = state.tailCount ? 14 * Math.max(0,1-state.spirits.length/state.tailCount) : 0;
      const limit = state.spirits.length ? 99 : 100;
      state.meterProgress = Math.max(state.meterProgress || 0, Math.min(limit, Math.floor(86*timeFrac + tail)));
    }
    const pct = state.phase === "win" ? 100 : state.meterProgress || 0;
    if (hudWaveBarEl.style.width !== pct + "%") hudWaveBarEl.style.width = pct + "%";
    if (waveHeadMarker) {
      waveHeadMarker.style.left = pct + "%";
    }

    if (wave !== meterWave) {
      meterWave = wave;
      meterSpirit = getWaveSignatureSpirit(wave);
      meterFlag = wave.spawns.findIndex(sp => sp.flag);
    }
    const sigSpirit = meterSpirit;
    if (iconWaveSpirit && sigSpirit !== lastWaveSpiritKey) {
      lastWaveSpiritKey = sigSpirit;
      renderSpiritPortrait(iconWaveSpirit, sigSpirit, true);
    }

    if (wave && wave.spawns && wave.spawns.length) {
      const flagIdx = meterFlag;
      if (waveFlagMarker) {
        const flagTimeFrac = flagIdx >= 0 ? wave.spawns[flagIdx].t / lastSpawnT : 0.78;
        const flagPct = Math.min(84, Math.max(45, Math.round(flagTimeFrac * 86)));
        waveFlagMarker.style.left = flagPct + "%";
      }
      if (waveFinalFlag) {
        waveFinalFlag.hidden = !(!state.endless && wave.number === AG.WAVES.length);
      }
      if (hudWaveMeter) {
        const surgeLive = state.phase === "wave" && flagIdx >= 0 && state.spawnCursor > flagIdx;
        hudWaveMeter.classList.toggle("is-surge", surgeLive);
      }
    }

    syncBossBar();

    const cartsLeft = state.gaadiyaas.filter(function (g) { return g.active && !g.rolling; }).length;
    const cartsText = cartsLeft + " / 5";
    if (hudCartsEl) writeText(hudCartsEl, cartsText);
    if (hudCartsPortraitEl) writeText(hudCartsPortraitEl, cartsText);

    btnPause.setAttribute("aria-pressed", state.paused ? "true" : "false");
    writeText(btnPauseLabel, state.paused ? "Resume" : "Pause");
  }

  function toggleSound() {
    AudioFX.toggle();
    try { global.localStorage.setItem("ag-muted", AudioFX.enabled ? "0" : "1"); } catch (_e) {}
  }

  function syncMuteUI() {
    const label = AudioFX.enabled ? "Sound: On" : "Muted";
    btnMute.setAttribute("aria-pressed", AudioFX.enabled ? "true" : "false");
    btnMute.setAttribute("aria-label", label);
    btnMuteLabel.textContent = label;
    if (btnPauseMute) btnPauseMute.setAttribute("aria-pressed", AudioFX.enabled ? "true" : "false");
    if (btnPauseMuteLabel) btnPauseMuteLabel.textContent = label;
  }

  function syncShelfState() {
    /* while the player chooses, and until the HUD drops in, the bank shows plain packets */
    const plain = state.phase === "choose" || (state.phase === "intro" && appShell.classList.contains("dock-ready"));
    AG.PLANT_ORDER.forEach(function (id) {
      const ref = cardRefs[id];
      if (!ref) return;
      const def = PLANTS[id];
      const cd = state.cardCooldowns[id] || 0;
      const isSelected = state.selectedTool === id;
      const canAfford = state.iru >= def.cost;
      ref.btn.classList.toggle("is-selected", isSelected && !plain);
      if (canAfford && ref.affordable === false && cd <= 0.05 && !plain && !state.paused && state.loadout.includes(id)) popEl(ref.cost);
      ref.affordable = plain ? null : canAfford;
      ref.btn.classList.toggle("is-unaffordable", !canAfford && !plain);
      ref.btn.classList.toggle("is-recharging", cd > 0.05 && !plain);
      ref.btn.setAttribute("aria-checked", isSelected ? "true" : "false");
      const seconds = cd > 0.05 && !plain ? Math.ceil(cd) + "s" : "";
      if (ref.btn.dataset.wait !== seconds) ref.btn.dataset.wait = seconds;
      const cdPct = seconds ? Math.min(100, cd / (state.rechargeLengths[id] || def.recharge) * 100) : 0;
      const height = Number(cdPct.toFixed(1)) + "%";
      if (ref.cdOverlay.style.height !== height) ref.cdOverlay.style.height = height;
    });

    const broomActive = state.selectedTool === "broom";
    const broomReady = state.broomCooldown <= 0.05;
    const broomPct = broomReady ? 100 : Math.round(((CFG.BROOM_COOLDOWN - state.broomCooldown) / CFG.BROOM_COOLDOWN) * 100);
    btnBroom.classList.toggle("is-selected", broomActive);
    btnBroom.classList.toggle("is-ready", broomReady);
    btnBroom.classList.toggle("is-cooling", !broomReady);
    btnBroom.setAttribute("aria-pressed", broomActive ? "true" : "false");
    broomFillEl.style.width = broomPct + "%";
    writeText(broomStatusEl, broomReady ? "Ready" : Math.ceil(state.broomCooldown) + "s");

    const udhaliActive = state.selectedTool === "udhali";
    btnUdhali.classList.toggle("is-selected", udhaliActive);
    btnUdhali.setAttribute("aria-pressed", udhaliActive ? "true" : "false");
  }

  function syncPrepControls() {
    btnChangeSeeds.hidden = !chooserOn() || state.phase !== "prep" || state.waveIndex < 1;
    const activePlay = state.phase === "prep" || state.phase === "wave";
    if (state.phase === "prep") {
      btnSendWave.hidden = false;
      writeText(prepTimerEl, Math.max(1, Math.ceil(state.prepRemaining)) + "s");
    } else {
      btnSendWave.hidden = true;
    }

    let uncollected = 0;
    if (activePlay) {
      for (let i = 0; i < state.irus.length; i++) {
        if (!state.irus[i].collecting) uncollected++;
      }
    }
    btnCollectIru.hidden = !activePlay || uncollected === 0;
    writeText(iruCountBadge, String(uncollected));
  }

  function syncOverlay() {
    overlayTitle.hidden = state.phase !== "title";
    overlayPause.hidden = !(state.paused && (state.phase === "prep" || state.phase === "wave"));
    overlayWin.hidden = state.phase !== "win";
    overlayLose.hidden = state.phase !== "lose";

    if (appShell) {
      appShell.classList.toggle("is-title-phase", state.phase === "title");
      if (state.phase !== "intro" && state.phase !== "choose") appShell.classList.remove("is-intro", "dock-ready", "is-choosing", "bank-full");
    }

    const anyOpen = !overlayTitle.hidden || !overlayPause.hidden || !overlayWin.hidden || !overlayLose.hidden;
    stageOverlay.hidden = !anyOpen;

    if (!overlayPause.hidden) {
      const cartsLeft = state.gaadiyaas.filter(function (g) { return g.active && !g.rolling; }).length;
      const next = state.currentWave.spawns[state.spawnCursor];
      const wait = next && Math.ceil(next.t - state.waveElapsed + (state.phase === "prep" ? state.prepRemaining : 0));
      const forecast = next ? "Lane " + (next.row + 1) + " in " + wait + "s" : state.spirits.length + " remaining";
      pauseSummary.textContent =
        "Wave " + state.currentWave.number + " · " + forecast + " · " + state.iru + " Iru · " + cartsLeft + "/5 Gaadiyaa";
    }
  }

  function togglePause() {
    if (state.phase !== "prep" && state.phase !== "wave") return;
    cancelInput();
    state.paused = !state.paused;
    AudioFX.playPause(state.paused);
    syncOverlay();
    syncHUD();
    setFeedback(state.paused ? "Paused. Tap Resume, or press Space / P." : "Back to defending the goathi!", "info");
    if (state.paused) btnResumeGame.focus({ preventScroll: true });
    else canvas.focus({ preventScroll: true });
  }

  function openModal(modalEl, triggerBtn) {
    if (!modalEl) return;
    if (state.activeModalId) closeActiveModal();
    cancelInput();
    state.activeModalId = modalEl.id;
    state.lastFocusedBeforeModal = triggerBtn || document.activeElement;
    if (state.phase === "prep" || state.phase === "wave") state.dialogPaused = true;
    if (appShell) {
      appShell.inert = true;
      appShell.setAttribute("aria-hidden", "true");
    }
    modalEl.hidden = false;
    const closeBtn = modalEl.querySelector(".modal-close");
    if (closeBtn) closeBtn.focus();
  }

  function closeActiveModal() {
    if (!state.activeModalId) return;
    const el = document.getElementById(state.activeModalId);
    if (el) el.hidden = true;
    state.activeModalId = null;
    state.dialogPaused = false;
    if (appShell) {
      appShell.inert = false;
      appShell.removeAttribute("aria-hidden");
    }
    if (state.lastFocusedBeforeModal && typeof state.lastFocusedBeforeModal.focus === "function") {
      state.lastFocusedBeforeModal.focus();
    }
    state.lastFocusedBeforeModal = null;
  }

  /* ------------------------------------------------------------------------
     10. 3D Pointer (Mouse & Touch) and Keyboard Input
     ------------------------------------------------------------------------ */
  function getCanvasPixelPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: -1, y: -1 };
    return {
      x: ((clientX - rect.left) / rect.width) * viewWidth() - AG.VIEW.padL,
      y: ((clientY - rect.top) / rect.height) * CFG.PIXEL_H
    };
  }

  function findIruOrbAt(px, py, radius) {
    let best = null;
    let bestD = radius;
    for (let i = 0; i < state.irus.length; i++) {
      const orb = state.irus[i];
      if (orb.collecting) continue;
      const d = Math.hypot(px - orb.lastSx, py - orb.lastSy);
      if (d <= bestD) {
        bestD = d;
        best = orb;
      }
    }
    return best;
  }

  function activateBoardAt(px, py) {
    if (state.paused || state.dialogPaused) return;
    if (state.phase !== "prep" && state.phase !== "wave") return;
    AudioFX.unlock();

    /* 1. Always prioritize tapping golden Iru orbs with generous touch radius */
    const orb = findIruOrbAt(px, py, 28);
    if (orb) {
      collectIruOrb(orb, true);
      return;
    }
    /* Suppress accidental click-through right after mouse hover-collecting an Iru orb */
    const recent = state.lastHoverPickup;
    if (recent && state.time - recent.time < 0.28 && Math.hypot(px-recent.x, py-recent.y) < 21) {
      return;
    }

    /* 2. Iloshi Fathi lane sweep anywhere along a lane */
    if (state.selectedTool === "broom") {
      const row = W3D.screenToRow(py, px);
      tryUseBroom(row);
      return;
    }

    /* 3. Exact 3D ray-cast onto the 5x8 swept kashiveli grid */
    const cell = W3D.screenToCell(px, py);
    if (!cell) {
      setFeedback("Tap one of the swept kashiveli courtyard plots across the 5 lanes.", "error");
      AudioFX.playError();
      return;
    }

    state.keyCursor.row = cell.row;
    state.keyCursor.col = cell.col;

    if (state.selectedTool === "udhali") {
      tryUproot(cell.row, cell.col);
    } else {
      tryPlacePlant(cell.row, cell.col, state.selectedTool);
    }
  }

  let pointerDown = null;

  // Sample the entire stroke, including the final segment on a fast flick.
  // This only runs on gestures begun on the board. Packet drags keep their own target.
  function sweepIru(e) {
    const d = pointerDown;
    if (!d || d.id !== e.pointerId || d.type !== "touch" || !boardIsLive()) return;
    if (!d.sweeping && Math.hypot(e.clientX-d.x, e.clientY-d.y) <= 16) return;
    d.sweeping = true;
    const a = d.last || getCanvasPixelPoint(d.x, d.y);
    const b = d.last = getCanvasPixelPoint(e.clientX, e.clientY);
    const dx = b.x-a.x, dy = b.y-a.y;
    const len2 = dx*dx + dy*dy || 1;
    let picked = false;
    for (const orb of state.irus) {
      if (orb.collecting) continue;
      const x = orb.lastSx-a.x, y = orb.lastSy-a.y;
      const t = Math.max(0,Math.min(1,(x*dx+y*dy)/len2));
      if (Math.hypot(x-t*dx,y-t*dy) > 23) continue;
      collectIruOrb(orb, false);
      picked = true;
    }
    if (picked) AudioFX.playIruCollect();
    state.hoverCell = null;
    state.hoverPoint = {x:-1,y:-1};
  }

  canvas.addEventListener("pointerdown", function (e) {
    if (drag || e.isPrimary === false) return;
    if (e.button === 2) return;
    AudioFX.unlock();
    if (state.phase === "intro") { e.preventDefault(); skipIntro(); return; }
    pointerDown = { x: e.clientX, y: e.clientY, type: e.pointerType, id: e.pointerId };
  });

  canvas.addEventListener("pointermove", function (e) {
    if (drag || e.isPrimary === false) return;
    const pt = getCanvasPixelPoint(e.clientX, e.clientY);
    sweepIru(e);
    if (pointerDown?.sweeping) return;
    state.hoverPoint = pt;
    /* Smooth mouse-sweep collection over golden Iru orbs (extra joyful!) */
    if (
      e.pointerType === "mouse" &&
      (state.phase === "prep" || state.phase === "wave") &&
      !state.paused &&
      !state.dialogPaused
    ) {
      const hoveredOrb = findIruOrbAt(pt.x, pt.y, 18);
      if (hoveredOrb && hoveredOrb.landed) {
        state.lastHoverPickup = { time: state.time, x: pt.x, y: pt.y };
        collectIruOrb(hoveredOrb, true);
      }
    }
    const cell = W3D.screenToCell(pt.x, pt.y);
    state.hoverCell = cell;
    if (cell) state.keyCursor.visible = false;
  });

  canvas.addEventListener("pointerleave", function (e) {
    if (drag || e.isPrimary === false) return;
    state.hoverCell = null;
    state.hoverPoint = { x: -1, y: -1 };
  });

  canvas.addEventListener("pointercancel", function () {
    pointerDown = null;
  });

  canvas.addEventListener("pointerup", function (e) {
    if (e.button === 2 || !pointerDown || e.pointerId !== pointerDown.id) return;
    const moved = Math.hypot(e.clientX - pointerDown.x, e.clientY - pointerDown.y);
    const isTouch = pointerDown.type === "touch";
    sweepIru(e);
    const swept = pointerDown.sweeping;
    pointerDown = null;
    if (swept) return;
    if (isTouch && moved > 16) return;
    if (!isTouch && moved > 24) return;
    const pt = getCanvasPixelPoint(e.clientX, e.clientY);
    activateBoardAt(pt.x, pt.y);
  });

  canvas.addEventListener("contextmenu", function (e) {
    e.preventDefault();
    if (state.selectedTool === "broom" || state.selectedTool === "udhali") {
      selectTool(defaultDefender());
    }
  });

  /* ------------------------------------------------------------------------
     Drag & drop: pull a seed packet, the Iloshi Fathi or the Udhali straight
     onto the board. A tap still selects, as before.
     ------------------------------------------------------------------------ */
  const DRAG_START_PX = 7;        /* mouse */
  const DRAG_START_TOUCH_PX = 16; /* a thumb wobbles more than a mouse on a plain tap */
  const TOUCH_LIFT_PX = 30;
  let drag = null;
  let suppressClickUntil = 0;
  let suppressClickEl = null;

  function boardIsLive() {
    return !state.paused && !state.dialogPaused && (state.phase === "prep" || state.phase === "wave");
  }

  function dragLift() {
    return drag && drag.pointerType === "touch" ? TOUCH_LIFT_PX : 0;
  }

  function makeDragGhost(sourceEl, isTool) {
    const ghost = document.createElement("div");
    ghost.className = "drag-ghost" + (isTool ? " is-tool" : "");
    if (sourceEl && sourceEl.tagName === "CANVAS") {
      const copy = document.createElement("canvas");
      copy.width = sourceEl.width;
      copy.height = sourceEl.height;
      copy.getContext("2d").drawImage(sourceEl, 0, 0);
      ghost.appendChild(copy);
    } else if (sourceEl) {
      ghost.appendChild(sourceEl.cloneNode(true));
    }
    document.body.appendChild(ghost);
    return ghost;
  }

  function placeDragGhost(clientX, clientY) {
    if (!drag || !drag.ghost) return;
    drag.ghost.style.transform =
      "translate3d(" + clientX + "px," + (clientY - dragLift()) + "px,0) translate(-50%, -50%)";
  }

  function dragPointOnBoard(clientX, clientY) {
    return getCanvasPixelPoint(clientX, clientY - dragLift());
  }

  function startDrag(e) {
    const tool = drag.tool;
    drag.active = true;
    state.dragTool = tool;
    pointerDown = null;
    state.keyCursor.visible = false;
    if (e.isTrusted) drag.sourceEl.setPointerCapture(e.pointerId);
    drag.sourceEl.dispatchEvent(new Event("pointercancel"));
    selectTool(tool);
    const isTool = !PLANTS[tool];
    const art = isTool
      ? drag.sourceEl.querySelector("img, svg, canvas")
      : drag.sourceEl.querySelector(".seed-portrait");
    drag.ghost = makeDragGhost(art, isTool);
    drag.sourceEl.classList.add("is-dragging");
    AudioFX.playPickup && AudioFX.playPickup();
    placeDragGhost(e.clientX, e.clientY);
  }

  function updateDragHover(e) {
    const pt = dragPointOnBoard(e.clientX, e.clientY);
    const inside = pt.x >= -AG.VIEW.padL && pt.x <= CFG.PIXEL_W + AG.VIEW.padR &&
      pt.y >= 0 && pt.y <= CFG.PIXEL_H;
    state.hoverPoint = inside ? pt : { x: -1, y: -1 };
    const previous = drag.pointerType === "touch" ? drag.cell : null;
    drag.cell = inside ? W3D.dragTarget(pt.x, pt.y, previous, drag.tool === "broom") : null;
    state.hoverCell = drag.cell;
    drag.ghost.classList.toggle("is-over-board", !!drag.cell);
    return drag.cell;
  }

  function dropDrag(e) {
    if (!boardIsLive()) return;
    const cell = updateDragHover(e);
    if (!cell) return;
    state.keyCursor.row = cell.row;
    state.keyCursor.col = cell.col;
    if (drag.tool === "broom") tryUseBroom(cell.row);
    else if (drag.tool === "udhali") tryUproot(cell.row, cell.col);
    else tryPlacePlant(cell.row, cell.col, drag.tool);
  }

  function endDrag(e, cancelled) {
    if (!drag) return;
    const wasActive = drag.active;
    if (wasActive) {
      if (!cancelled) dropDrag(e);
      suppressClickUntil = performance.now() + 400;
      suppressClickEl = drag.sourceEl;
      if (drag.ghost) drag.ghost.remove();
      drag.sourceEl.classList.remove("is-dragging");
      state.dragTool = null;
      if (drag.sourceEl.hasPointerCapture(drag.id)) drag.sourceEl.releasePointerCapture(drag.id);
      if (cancelled || drag.pointerType !== "mouse" || drag.tool === "broom") {
        state.hoverCell = null;
        state.hoverPoint = { x: -1, y: -1 };
      }
    }
    drag = null;
  }

  document.addEventListener("pointerdown", function (e) {
    if (drag || e.isPrimary === false || e.button !== 0) return;
    suppressClickEl = null;
    const el = e.target.closest && e.target.closest(".seed-card, #btn-broom, #btn-udhali");
    if (!el || el.disabled || !boardIsLive()) return;
    const tool = el.id === "btn-broom" ? "broom" : el.id === "btn-udhali" ? "udhali" : el.getAttribute("data-tool");
    if (!tool) return;
    drag = { tool: tool, sourceEl: el, x: e.clientX, y: e.clientY, id: e.pointerId, pointerType: e.pointerType, active: false, ghost: null };
  });

  window.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!boardIsLive()) return endDrag(null, true);
    if (!drag.active) {
      const need = drag.pointerType === "mouse" ? DRAG_START_PX : DRAG_START_TOUCH_PX;
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < need) return;
      startDrag(e);
    }
    e.preventDefault();
    placeDragGhost(e.clientX, e.clientY);
    updateDragHover(e);
  }, { passive: false });

  window.addEventListener("pointerup", function (e) {
    if (drag && e.pointerId === drag.id) endDrag(e, false);
  });
  window.addEventListener("pointercancel", function (e) {
    if (drag && e.pointerId === drag.id) endDrag(e, true);
  });
  function cancelInput() {
    pointerDown = null;
    if (drag) endDrag(null, true);
  }
  window.addEventListener("lostpointercapture", function (e) {
    if (drag && drag.id === e.pointerId && drag.sourceEl === e.target) cancelInput();
  });
  window.addEventListener("blur", cancelInput);
  /* Rotating the phone mid-drag cancels the drag instead of leaving a ghost stuck on screen. */
  global.addEventListener("orientationchange", cancelInput);

  /* A drag ends with a click on the packet it started from: swallow that one. */
  window.addEventListener("click", function (e) {
    /* Only the packet the drag came from: a quick tap on Pause right after a drop must still work. */
    if (performance.now() < suppressClickUntil && suppressClickEl && suppressClickEl.contains(e.target)) {
      suppressClickUntil = 0;
      suppressClickEl = null;
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);

  /* Keep the page itself still, like a browser game: no pinch zoom, no pull-to-refresh,
     no long-press menus, no image dragging. Modal panels still scroll. */
  ["gesturestart", "gesturechange", "gestureend"].forEach(function (type) {
    document.addEventListener(type, function (e) { e.preventDefault(); }, { passive: false });
  });
  document.addEventListener("touchmove", function (e) {
    if (e.touches.length > 1 || !(e.target.closest && e.target.closest(".modal-body, .overlay-card"))) {
      e.preventDefault();
    }
  }, { passive: false });
  document.addEventListener("contextmenu", function (e) {
    if (!(e.target.closest && e.target.closest("input, textarea"))) e.preventDefault();
  });
  document.addEventListener("dragstart", function (e) { e.preventDefault(); });
  document.addEventListener("selectstart", function (e) {
    if (!(e.target.closest && e.target.closest("input, textarea"))) e.preventDefault();
  });

  document.addEventListener("click", function (e) {
    const b = e.target.closest && e.target.closest(".beach-tools button, .hud-menu-btn, .primary-btn, .secondary-btn, .menu-chip-btn, .foth-tab, .modal-close, .stage-action");
    if (b) { AudioFX.unlock(); AudioFX.playUiClick(); }
  });

  /* Tool & UI Button Listeners */
  btnBroom.addEventListener("click", function (e) {
    if (state.paused || state.dialogPaused || (state.phase !== "prep" && state.phase !== "wave")) return;
    AudioFX.unlock();
    selectTool("broom");
    if (e.detail > 0) canvas.focus({ preventScroll: true });
  });
  btnUdhali.addEventListener("click", function (e) {
    if (state.paused || state.dialogPaused || (state.phase !== "prep" && state.phase !== "wave")) return;
    AudioFX.unlock();
    selectTool("udhali");
    if (e.detail > 0) canvas.focus({ preventScroll: true });
  });

  // One tap starts the chosen route and unlocks audio in the same user gesture.
  overlayTitle.querySelector(".dhoni").addEventListener("click", function (e) {
    const plank = e.target.closest(".plank");
    if (!plank || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (state.phase !== "title" || btnStartGame.disabled) return;
    if (plank.dataset.island !== AG.island) {
      AG.selectCrossing(plank.dataset.island);
      buildSpiritCards();
      // Keep sound, study and tuner overrides intact when selecting a route.
      try {
        const route = new URL(location.href);
        route.searchParams.delete("reef");
        if (AG.island === "garden") route.searchParams.delete("island");
        else route.searchParams.set("island", AG.island);
        history.replaceState(null, "", route);
      } catch (_) { /* Local file previews can disallow history changes. */ }
    }
    AudioFX.unlock();
    AudioFX.playUiClick();
    resetGame(true);
    if (AudioFX.startAmbience) AudioFX.startAmbience();
    /* Go fullscreen on touch devices without locking orientation. */
    const root = document.documentElement;
    if (global.matchMedia && global.matchMedia("(pointer: coarse)").matches && root.requestFullscreen && !document.fullscreenElement) {
      /* Fullscreen only: no orientation lock, so the game can still turn between portrait and landscape. */
      root.requestFullscreen({ navigationUI: "hide" }).catch(function () {});
    }
    if (AG.Backdrop && AG.Backdrop.preloadRest) AG.Backdrop.preloadRest();
  });
  // Both the broom and scenery have drawing fallbacks. None of the planks
  // should swallow the first tap while those optional images decode.
  btnStartGame.disabled = false;
  btnStartGame.classList.remove("is-loading");
  btnStartGame.removeAttribute("aria-busy");
  btnStartGame.textContent = btnStartGame.dataset.label;
  beachCast.disabled = reducedMotion;
  beachCast.addEventListener("click", function () {
    if (state.phase !== "title" || reducedMotion) return;
    AudioFX.unlock();
    AG.nudgeLanding(state.time);
  });
  btnTitleAlmanac.addEventListener("click", function () { openModal(modalAlmanac, btnTitleAlmanac); });
  btnTitleHelp.addEventListener("click", function () { openModal(modalHelp, btnTitleHelp); });
  btnPause.addEventListener("click", function () { togglePause(); });
  btnResumeGame.addEventListener("click", function () { if (state.paused) togglePause(); });
  if (btnSpeed) btnSpeed.addEventListener("click", function () { AudioFX.unlock(); cycleSpeed(); });
  syncSpeedUI();
  btnMute.addEventListener("click", function (e) {
    toggleSound();
    syncMuteUI();
    if (e.detail > 0) canvas.focus({ preventScroll: true });
  });
  if (btnRestart) btnRestart.addEventListener("click", function () { resetGame(true); });
  if (btnPauseRestart) btnPauseRestart.addEventListener("click", function () { resetGame(true); });
  if (btnPauseMute) {
    btnPauseMute.addEventListener("click", function () {
      toggleSound();
      syncMuteUI();
    });
  }
  if (btnPauseAlmanac) btnPauseAlmanac.addEventListener("click", function () { openModal(modalAlmanac, btnPauseAlmanac); });
  if (btnPauseHelp) btnPauseHelp.addEventListener("click", function () { openModal(modalHelp, btnPauseHelp); });
  btnWinEndless.addEventListener("click", function () { continueEndless(); });
  btnWinRestart.addEventListener("click", function () { resetGame(true); });
  btnWinAlmanac.addEventListener("click", function () { openModal(modalAlmanac, btnWinAlmanac); });
  btnLoseRestart.addEventListener("click", function () { resetGame(true); });
  if (btnLoseAlmanac) btnLoseAlmanac.addEventListener("click", function () { openModal(modalAlmanac, btnLoseAlmanac); });
  if (btnHelp) btnHelp.addEventListener("click", function () { openModal(modalHelp, btnHelp); });
  btnAlmanac.addEventListener("click", function () { openModal(modalAlmanac, btnAlmanac); });
  if (btnGaadiyaaInfo) btnGaadiyaaInfo.addEventListener("click", showGaadiyaaInfo);
  if (btnGaadiyaaPortrait) btnGaadiyaaPortrait.addEventListener("click", showGaadiyaaInfo);
  global.addEventListener("resize", function () { syncHUD(); });
  /* iOS can leave the page nudged or zoomed after a rotation, so taps land beside the buttons.
     Snap it back after every turn and viewport change. */
  function resetViewportAfterTurn() {
    if (global.scrollX || global.scrollY) global.scrollTo(0, 0);
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
    syncHUD();
  }
  global.addEventListener("orientationchange", function () { setTimeout(resetViewportAfterTurn, 250); });
  if (global.visualViewport) global.visualViewport.addEventListener("resize", resetViewportAfterTurn);
  btnSendWave.addEventListener("click", function () {
    if (state.paused || state.dialogPaused || state.phase !== "prep") return;
    AudioFX.unlock();
    startCurrentWaveNow();
    canvas.focus({ preventScroll: true });
  });
  btnCollectIru.addEventListener("click", function () {
    if (state.paused || state.dialogPaused || (state.phase !== "prep" && state.phase !== "wave")) return;
    AudioFX.unlock();
    collectAllIru();
    canvas.focus({ preventScroll: true });
  });

  closeModalBtns.forEach(function (b) {
    b.addEventListener("click", closeActiveModal);
  });
  [modalHelp, modalAlmanac].forEach(function (bd) {
    bd.addEventListener("click", function (e) {
      if (e.target === bd) closeActiveModal();
    });
  });

  /* Almanac Tab Switching (Mouse + ArrowLeft/ArrowRight Keyboard) */
  const almanacTabs = Array.from(document.querySelectorAll(".foth-tab"));
  const almanacPanels = Array.from(document.querySelectorAll(".foth-panel"));
  function activateAlmanacTab(tab) {
    const targetId = tab.getAttribute("data-tab");
    almanacTabs.forEach(function (t) {
      const active = t === tab;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", active ? "true" : "false");
    });
    almanacPanels.forEach(function (p) {
      p.hidden = p.id !== targetId;
    });
  }
  almanacTabs.forEach(function (tab, idx) {
    tab.addEventListener("click", function () {
      activateAlmanacTab(tab);
    });
    tab.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const nextIdx = (idx + (e.key === "ArrowRight" ? 1 : almanacTabs.length - 1)) % almanacTabs.length;
        activateAlmanacTab(almanacTabs[nextIdx]);
        almanacTabs[nextIdx].focus();
      }
    });
  });

  /* Keyboard Controls */
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (state.phase === "choose" && !state.activeModalId && chooserKey(e)) return;
    if (state.phase === "intro" && !state.activeModalId && (e.key.length === 1 || e.key === "Enter" || e.key === "Escape")) { e.preventDefault(); skipIntro(); return; }

    if (state.activeModalId) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeActiveModal();
      }
      return;
    }

    const key = e.key;
    const lower = key.toLowerCase();

    if (key === " " || e.code === "Space") {
      const tag = document.activeElement ? document.activeElement.tagName : "";
      if (tag !== "BUTTON" || document.activeElement === btnPause || document.activeElement === btnResumeGame) {
        if (state.phase === "prep" || state.phase === "wave") {
          e.preventDefault();
          togglePause();
          return;
        }
      }
    }
    if (lower === "p" && (state.phase === "prep" || state.phase === "wave")) { e.preventDefault(); togglePause(); return; }
    if (lower === "m") { e.preventDefault(); toggleSound(); syncMuteUI(); return; }
    if (lower === "t") { e.preventDefault(); cycleSpeed(); return; }
    if (lower === "f") { e.preventDefault(); openModal(modalAlmanac, state.phase === "title" ? btnTitleAlmanac : btnAlmanac); return; }
    if (key === "Escape") {
      if (state.selectedTool === "broom" || state.selectedTool === "udhali") {
        e.preventDefault();
        selectTool(firstPlantTool());
      } else if (state.phase === "prep" || state.phase === "wave") {
        e.preventDefault();
        togglePause();
      }
      return;
    }
    if (state.paused) return;

    if (
      state.phase === "title" &&
      key === "Enter" &&
      (document.activeElement === canvas || document.activeElement === document.body || document.activeElement === btnStartGame)
    ) {
      e.preventDefault();
      btnStartGame.click();
      return;
    }
    if (state.phase !== "prep" && state.phase !== "wave") return;

    const numIdx = parseInt(key, 10) - 1;
    if (numIdx >= 0 && numIdx < state.loadout.length) {
      e.preventDefault();
      selectTool(state.loadout[numIdx]);
      return;
    }
    if (lower === "q") { e.preventDefault(); selectTool("broom"); return; }
    if (lower === "x") { e.preventDefault(); selectTool("udhali"); return; }
    if (lower === "c") { e.preventDefault(); collectAllIru(); return; }
    if (lower === "g" && state.phase === "prep") { e.preventDefault(); startCurrentWaveNow(); return; }

    let moved = false;
    if (key === "ArrowUp" || lower === "w") { state.keyCursor.row = (state.keyCursor.row + CFG.ROWS - 1) % CFG.ROWS; moved = true; }
    else if (key === "ArrowDown" || lower === "s") { state.keyCursor.row = (state.keyCursor.row + 1) % CFG.ROWS; moved = true; }
    else if (key === "ArrowLeft" || lower === "a") { state.keyCursor.col = (state.keyCursor.col + CFG.COLS - 1) % CFG.COLS; moved = true; }
    else if (key === "ArrowRight" || lower === "d") { state.keyCursor.col = (state.keyCursor.col + 1) % CFG.COLS; moved = true; }

    if (moved) {
      e.preventDefault();
      state.keyCursor.visible = true;
      state.hoverCell = null;
      return;
    }

    if (key === "Enter" && (document.activeElement === canvas || document.activeElement === document.body)) {
      e.preventDefault();
      state.keyCursor.visible = true;
      const r = state.keyCursor.row;
      const c = state.keyCursor.col;
      if (state.selectedTool === "broom") tryUseBroom(r);
      else if (state.selectedTool === "udhali") tryUproot(r, c);
      else tryPlacePlant(r, c, state.selectedTool);
    }
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && (state.phase === "prep" || state.phase === "wave") && !state.paused) {
      cancelInput();
      state.paused = true;
      syncOverlay();
      syncHUD();
    }
  });

  /* ------------------------------------------------------------------------
     11. Initialization & Main 60fps Crisp Pixel Loop
     ------------------------------------------------------------------------ */
  canvas.width = CFG.PIXEL_W;
  canvas.height = CFG.PIXEL_H;
  updateView();
  if (global.ResizeObserver) new ResizeObserver(updateView).observe(useFieldSize ? canvas.parentElement : canvas);
  else global.addEventListener("resize", updateView);
  ctx.imageSmoothingEnabled = false;

  buildSeedShelfUI();
  /* Layout B (Dec 8, Yaish's pick): PvZ-style seed bank. Landscape and desktop: Iru,
     the plant packets, Iloshi + Udhali and the menu sit in one bank across the top.
     Phone upright: Iloshi + Udhali join the plant tray at the bottom (thumb reach).
     The pieces move between their home spots in the HUD and the bank. */
  (function setupSeedBank() {
    const dock = document.querySelector(".seed-dock");
    const tools = document.querySelector(".hud-tools");
    const menu = document.querySelector(".hud-menu");
    if (!dock || !tools || !menu || !hudIruPill || !global.matchMedia) return;
    const homes = [hudIruPill, tools, menu].map(function (el) { return { el: el, parent: el.parentNode, next: el.nextSibling }; });
    const portrait = global.matchMedia("(orientation: portrait) and (max-width: 1100px)"); /* 1100: iPad Pro upright too (Dec 13) */
    /* Dec 10 (Yaish): phones in landscape get the seed packets in a column on the left,
       like PvZ on Android; PC keeps the bank across the top, like PvZ PC v1. */
    /* Dec 13: iPads (landscape height 744 px and up) get the PC bank across the top; the left
       column made the choose-your-plants packets tall and empty there. Small tablets keep it. */
    const phoneLandscape = global.matchMedia("(orientation: landscape) and (max-height: 540px), (orientation: landscape) and (pointer: coarse) and (max-height: 700px)");
    function arrange() {
      homes.forEach(function (h) { h.parent.insertBefore(h.el, h.next); });
      const upright = portrait.matches;
      const left = !upright && phoneLandscape.matches;
      appShell.classList.toggle("layout-top", !upright && !left);
      appShell.classList.toggle("layout-left", left);
      appShell.classList.toggle("layout-tray-tools", upright);
      if (upright || left) {
        if (upright) dock.appendChild(tools);
      } else {
        dock.insertBefore(hudIruPill, dock.firstChild);
        dock.appendChild(tools);
        dock.appendChild(menu);
      }
    }
    arrange();
    [portrait, phoneLandscape].forEach(function (mq) {
      if (mq.addEventListener) mq.addEventListener("change", arrange);
      else if (mq.addListener) mq.addListener(arrange);
    });
  })();

  buildAlmanacUI();
  buildChooserUI();
  try { AudioFX.enabled = global.localStorage.getItem("ag-muted") !== "1"; } catch (_e) {}
  syncMuteUI();
  resetGame(false);

  /* Size tuner (tools/size-tuner.html loads the game with ?tuner): a still board with
     every plant and spirit on it, so their sizes can be set against the field. */
  if (/[?&]tuner\b/.test(global.location.search)) {
    global.__agTuner = {
      state: state,
      stage: function (plantCells, spiritCells) {
        resetGame(true);
        skipIntro();
        chooserGo(true);
        skipIntro();
        state.iru = 99999;
        state.plants.length = 0;
        state.spirits.length = 0;
        state.grid = createEmptyGrid();
        Object.keys(state.cardCooldowns).forEach(function (k) { state.cardCooldowns[k] = 0; });
        plantCells.forEach(function (c) { state.cardCooldowns[c[0]] = 0; tryPlacePlant(c[1], c[2], c[0]); });
        spiritCells.forEach(function (c) { spawnSpirit(c[0], c[1], c[2]); });
        state.iru = 99999;
      },
      hold: function () {
        state.prepRemaining = 999;
        state.plants.forEach(function (p) { p.cooldown = 99; if (PLANTS[p.type].fuseTime) p.fuseTimer = 99; p.hp = p.maxHp; });
        state.spirits.forEach(function (e) { e.speed = 0; e.hp = e.maxHp; e.attackTimer = 99; e.dashCooldown = 99; e.tetherCooldown = 99; e.summonCooldown = 99; e.summonsLeft = 0; e.hasVaulted = true; });
        state.projectiles.length = 0;
        state.irus.length = 0;
      }
    };
    /* The tuner may run in a sandboxed frame, so it talks by message, not by reaching in. */
    let tunerHold = 0;
    global.addEventListener("message", function (ev) {
      const m = ev.data || {};
      if (m.type === "tuner-stage") {
        global.__agTuner.stage(m.plants || [], m.spirits || []);
        clearInterval(tunerHold);
        tunerHold = setInterval(global.__agTuner.hold, 60);
      } else if (m.type === "tuner-size" && m.sizes) {
        Object.keys(m.sizes).forEach(function (k) { if (Number.isFinite(m.sizes[k])) AG.UNIT_SIZE[k] = m.sizes[k]; });
      }
    });
    if (global.parent && global.parent !== global) global.parent.postMessage({ type: "tuner-ready" }, "*");
  }

  let lastTs = 0;
  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;

    const ratio = global.devicePixelRatio || 1;
    if (ratio !== portraitPixelRatio) {
      portraitPixelRatio = ratio;
      for (const [canvas, portrait] of rigPortraits) paintRigPortrait(canvas, portrait);
    }
    /* fast-forward runs extra fixed sub-steps so collisions stay exact */
    const fast = (state.phase === "prep" || state.phase === "wave") && !state.paused && !state.dialogPaused ? gameSpeed : 1;
    let left = fast;
    while (left > 0.001) { const k = Math.min(1, left); update(dt * k); left -= k; }
    if (AudioFX.tickGroove) {
      const live = state.phase === "wave" && !state.paused && !state.dialogPaused;
      AudioFX.setGroove(live, hudWaveMeter && hudWaveMeter.classList.contains("is-surge") ? 1 : 0.2);
      AudioFX.tickGroove();
    }
    if (state.phase === "title") AG.drawLanding(state.time, reducedMotion);
    else W3D.render(ctx, state, Sprites);
    global.requestAnimationFrame(loop);
  }

  global.requestAnimationFrame(loop);
})(window);
