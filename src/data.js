/* ==========================================================================
   Atoll Garden — Authentic Maldivian Roster, Folklore, Waves & Palettes
   Feydhoo-inspired coral-stone goathi (Addu Atoll, Maldives)
   ========================================================================== */

(function (global) {
  "use strict";

  const AG = (global.AtollGarden = global.AtollGarden || {});

  AG.CONFIG = {
    PIXEL_W: 640,
    PIXEL_H: 360,
    ROWS: 5,
    COLS: 8,
    CELL_X: 1.0,
    CELL_Z: 1.25,
    STARTING_IRU: 150,
    PASSIVE_IRU_INTERVAL: 13,
    PASSIVE_IRU_VALUE: 25,
    BROOM_COOLDOWN: 20,
    WELL_DROP_INTERVAL: 36,
    HOUSE_BREACH_X: -0.62,
    GAADIYAA_X: -0.44,
    SPAWN_X: 9.25,
    /* Seed packets the player takes into a run. With more plants than slots, the game
       opens with the choose-your-plants screen. ?slots=N in the address overrides it. */
    SEED_SLOTS: 6
  };

  /* ------------------------------------------------------------------------
     Authentic Maldivian Plant Characters (All Expressive Living Defenders)
     Verified Dhivehi Latin + Thaana spellings (Dhivehi Radheef / Addu lore)
     ------------------------------------------------------------------------ */
  AG.PLANT_ORDER = [
    "mirihi",
    "ruh",
    "kashikeyo",
    "bilamagu",
    "mirus",
    "banbukeyo",
    "dhunburi",
    "kaashi"
  ];

  /* "Pick for me" on the choose-your-plants screen fills the bank in this order:
     the Iru maker first, then the plants the wave tips call for. */
  AG.DEFAULT_LOADOUT = ["mirihi", "ruh", "kashikeyo", "kaashi", "mirus", "banbukeyo", "dhunburi", "bilamagu"];

  AG.PLANT_DEFS = {
    mirihi: {
      id: "mirihi",
      hotkey: "1",
      name: "Mirihi",
      thaana: "މިރިހި",
      english: "Coastal Beach Daisy",
      role: "Produces Iru",
      brief: "Makes Iru for you to spend. Plant these first.",
      cost: 50,
      recharge: 5.5,
      hp: 100,
      cooldown: 13,
      initialCooldown: 4.5,
      iruValue: 25,
      tagColor: "#e6b830",
      hint: "Mirihi (50 Iru) — sunny island beach daisy that pops golden Iru (+25) onto the sand.",
      loreFact: "Native golden coastal daisy (Wollastonia biflora) that thrives in bright sun and salt spray along Maldivian island shores.",
      loreAdapt: "Reimagined as a beaming sun-gathering character that tosses warm Iru orbs to fund your garden."
    },
    ruh: {
      id: "ruh",
      hotkey: "2",
      name: "Dhivehi Ruh",
      thaana: "ދިވެހި ރުއް",
      english: "Coconut Palm",
      role: "Kurumba lobber",
      brief: "Lobs kurumba down its lane. Every fifth throw is a heavy kaashi.",
      cost: 100,
      recharge: 5.5,
      hp: 135,
      cooldown: 1.62,
      windupTime: 0.22,
      throwTime: 0.30,
      kurumbaCapacity: 5,
      regrowStart: 0.85,
      regrowEnd: 0.35,
      damage: 18,
      kaashiEvery: 5,
      kaashiDamage: 36,
      kaashiArmorDamage: 46,
      kaashiKnockback: 0.20,
      tallBlock: true,
      tagColor: "#3e8b48",
      hint: "Dhivehi Ruh (100 Iru) — lobs green kurumba over your plants at the first spirit in its lane. Every fifth throw is a heavy kaashi.",
      loreFact: "Cocos nucifera — national tree of the Maldives. Its nuts progress from young drinking kurumba (ކުރުނބާ) to heavy mature kaashi (ކާށި), while fann fronds weave roofs and coir makes roanu rope.",
      loreAdapt: "Plucks green kurumba from a stack that grows back between throws. It lobs over Kashikeyo at the first spirit in its lane, even during a vault. Every fifth throw is a heavy kaashi that cracks armor. The tall palm can also stop Kashi-Handi from leaping over it."
    },
    kashikeyo: {
      id: "kashikeyo",
      hotkey: "3",
      name: "Kashikeyo",
      thaana: "ކަށިކެޔޮ",
      english: "Screwpine Shield",
      role: "Kashi spitter",
      brief: "A tough wall that spits kashi down its whole lane. Close spirits get knocked back, and it stops Vigani.",
      cost: 50,
      recharge: 14.0,
      hp: 520,
      cooldown: 2.2,
      /* The spit takes spitTime seconds; the kashi leaves the open mouth at spitAt and flies down the
         whole lane at kashiSpeed tiles a second. A spirit it hits within shoveRange tiles of the plant
         is also knocked back. mouth: where the kashi leaves, in tiles from the plant's foot at size 1
         [forward, height] (src/kashikeyo-acting.js draws the open mouth there). */
      spitTime: 0.6,
      spitAt: 0.22,
      kashiSpeed: 6.2,
      damage: 18,
      shoveRange: 1.3,
      knockback: 0.24,
      mouth: [0.28, 0.135],
      tagColor: "#df762a",
      hint: "Kashikeyo (50 Iru) — stilt-rooted screwpine wall that soaks up heavy hits and spits sharp kashi down its whole lane, knocking close spirits back.",
      loreFact: "Coastal screwpine (Pandanus tectorius) propped on aerial stilt roots, bearing saw-edged sword leaves and glowing sunset-orange segmented fruit wedges chewed sweet or pressed into fani.",
      loreAdapt: "Stubborn frontline bouncer that digs its stilt roots into the kashiveli sand, stops charging Vigani cold, and spits its own sharp kashi at every spirit down the lane."
    },
    bilamagu: {
      id: "bilamagu",
      hotkey: "4",
      name: "Bilamagu",
      thaana: "ބިލަމަގު",
      english: "Sour Bilimbi",
      role: "Sour slow",
      brief: "Sour fruit splashes spirits and slows them by half.",
      cost: 125,
      recharge: 7.0,
      hp: 115,
      cooldown: 1.75,
      damage: 18,
      slowFactor: 0.5,
      slowDuration: 3.8,
      splashRadius: 0.55,
      tagColor: "#8eb936",
      hint: "Bilamagu (125 Iru) — flings lip-puckering sour bilimbi from its trunk that splash and slow spirits by half.",
      loreFact: "Averrhoa bilimbi — beloved yard tree whose crimson star blossoms and glossy chartreuse sour fruits sprout straight off its bare bark for asaara pickles and satani.",
      loreAdapt: "Cheeky sour prankster that shakes waxy bilimbi darts straight off its bark to make fast spirits pucker up and crawl."
    },
    mirus: {
      id: "mirus",
      hotkey: "5",
      name: "Githeyo Mirus",
      thaana: "ގިތެޔޮ މިރުސް",
      english: "Scotch Bonnet Chili",
      role: "Lane blast",
      brief: "One use. Burns its whole lane. Strong against Foolhu Dhigu Handi.",
      cost: 150,
      recharge: 30.0,
      hp: 300,
      fuseTime: 1.0,
      blastDamage: 360,
      burnDps: 10,
      burnDuration: 3.0,
      handiBonus: 1.65,
      instant: true,
      tagColor: "#d93b2b",
      hint: "Githeyo Mirus (150 Iru) — one-shot chili fire down its whole lane. Extra effective against Foolhu Dhigu Handi!",
      loreFact: "Fiery Maldivian Scotch bonnet chili (Capsicum chinense), essential to mashuni, garudhiya, and the spicy lonumirus paste Amina Bi used in folklore to drive away Foolhu Dhigu Handi.",
      loreAdapt: "Hot-headed chili that swells with rage until it bursts, sending a blazing wall of fire down its lane and Foolhu Dhigu Handi reeling back."
    },
    banbukeyo: {
      id: "banbukeyo",
      hotkey: "6",
      name: "Banbukeyo",
      thaana: "ބަނބުކެޔޮ",
      english: "Breadfruit Mortar",
      role: "Splash lobber",
      brief: "Lobs heavy breadfruit down its lane. Each one bursts over a 3x3 area and cracks armour.",
      cost: 175,
      recharge: 10.0,
      hp: 125,
      cooldown: 2.45,
      damage: 44,
      armorDamage: 68,
      splashDamage: 22,
      splashX: 1.5,      /* the burst reaches 1.5 tiles left and right */
      splashZ: 1.5,      /* and one lane up and down: the 3x3 squares around the hit */
      hitHeight: 0.55,   /* the breadfruit comes down onto the spirit's body, not its feet */
      throwTime: 0.6,    /* the throw: wind up, whip the arm up, settle (src/banbukeyo-acting.js) */
      releaseAt: 0.265,  /* the breadfruit leaves her hand near the top of the swing */
      tagColor: "#538d46",
      hint: "Banbukeyo (175 Iru) — Addu breadfruit matriarch lobbing heavy fruit down her lane; each one bursts over the 3x3 squares around it and shatters Bodu Fureytha armor.",
      loreFact: "Artocarpus altilis — foundational Maldivian food tree recorded in Feydhoo's Bidheysi Ge yard. Addu's emblem bird, the pure-white Dhon Dheeni (ދޮންދީނި) tern, famously perches on its bare branches.",
      loreAdapt: "Steady mortar guardian with a fluttering Dhon Dheeni companion; lobs heavy pebbled breadfruits high over shields that burst in a sticky splash, smashing armored reef brutes."
    },
    dhunburi: {
      id: "dhunburi",
      hotkey: "7",
      name: "Dhunburi",
      thaana: "ދުނބުރި",
      english: "Crackling Ward",
      role: "3x3 ember pop",
      brief: "One use. Pops a 3×3 blast that scatters Safaru Kaiydha.",
      cost: 125,
      recharge: 24.0,
      hp: 300,
      fuseTime: 0.95,
      blastDamage: 260,
      blastRadiusX: 1.65,
      blastRadiusZ: 1.55,
      safaruBonus: 1.7,
      instant: true,
      tagColor: "#ef7e28",
      hint: "Dhunburi (125 Iru) — instant crackling ember ward! Detonates in a 3×3 popping shockwave that startles Safaru Kaiydha.",
      loreFact: "Ochrosia oppositifolia — broad-leaved coastal tree whose leaves crackle and pop loudly in twilight yard fires, traditionally burned outside Maldivian homes to scare away Safaru Kaiydha.",
      loreAdapt: "Instant-use popping ember bundle (PvZ explosive role) that flares with bright sparks, blasting a 3×3 patch and scattering Safaru Kaiydha's procession."
    },
    kaashi: {
      id: "kaashi",
      hotkey: "8",
      name: "Kaashi",
      thaana: "ކާށި",
      english: "Husked Coconut",
      role: "Tough wall",
      brief: "A cheap, very tough wall. Spirits must chew through its husk before they can pass.",
      cost: 50,
      recharge: 30.0,
      hp: 1500,
      tagColor: "#9a5a2a",
      hint: "Kaashi (50 Iru) — a whole husked coconut that blocks its lane. Spirits get stuck chewing the thick husk; it cracks as it wears down.",
      loreFact: "Kaashi (ކާށި) is the ripe coconut of the Dhivehi ruh, wrapped in a thick husk of coir fibre (roanu) that islanders twist into rope.",
      loreAdapt: "A stubborn husked coconut that plants itself in the sand and dares the spirits to bite. It does not attack; its husk cracks, loses its coir tufts and finally shows the white meat inside."
    }
  };

  /* ------------------------------------------------------------------------
     Authentic Maldivian Folklore Spirits
     Every entry distinguishes verified oral tradition from game adaptation.
     ------------------------------------------------------------------------ */
  /* On-board size of each unit, relative to the field (Dec 10). 1 = the size before
     this table existed. Tune them with tools/size-tuner.html and paste the export here.
     "plants" and "spirits" scale every unit of that side. Drawing only: hitboxes and
     lanes do not change. */
  AG.UNIT_SIZE = {
    plants: 1, spirits: 1,
    mirihi: 1, ruh: 1, kashikeyo: 1, bilamagu: 1, mirus: 1, banbukeyo: 1, dhunburi: 1, kaashi: 1,
    kuda_fureytha: 1, santhi_mariyambu: 1.35, kashi_handi: 1, vigani: 1,
    foolhu_dhigu_handi: 1, safaru_kaiydha: 1, bodu_fureytha: 1
  };
  /* How each plant stands (drawing only). rate: speed of the idle loop. breath: squash and
     stretch. tilt: lean from the root. sway: how far leaves and flowers swing.
     throwPart: the painted piece that leaves the plant when it shoots, and regrowAt: seconds
     until it grows back. */
  AG.PLANT_IDLE = {
    mirihi:    { rate: 1.25, breath: 0.034, tilt: 0.03, sway: 2.3 },
    ruh:       { rate: 0.85, breath: 0.018, tilt: 0.016, sway: 1.5 }, /* a tall palm moves slower and squashes less */
    /* kashikeyo: none, so it stands as it did before Dec 10 (Yaish asked for the previous Kashikeyo back) */
    bilamagu:  { rate: 1.1, breath: 0.027, tilt: 0.024, sway: 2.0, throwPart: "fruit-right", regrowAt: 0.5 },
    banbukeyo: { rate: 0.9, breath: 0.021, tilt: 0.018, sway: 1.9, throwPart: "fruit-right", regrowAt: 0.8 },
    mirus:     { rate: 1.6, breath: 0.032, tilt: 0.018, sway: 1.6 },
    dhunburi:  { rate: 1.5, breath: 0.03, tilt: 0.016, sway: 1.6 },
    kaashi:    { rate: 0.75, breath: 0.022, tilt: 0.01, sway: 1.4 } /* a heavy nut: slow, small breath */
  };

  AG.unitSize = function (id) {
    const t = AG.UNIT_SIZE || {};
    const side = AG.PLANT_DEFS && AG.PLANT_DEFS[id] ? t.plants : t.spirits;
    /* bosses stand taller than the table size (bossSize in SPIRIT_DEFS) */
    const sd = AG.SPIRIT_DEFS && AG.SPIRIT_DEFS[id];
    return (t[id] || 1) * (side || 1) * ((sd && sd.bossSize) || 1);
  };

  /* Roster since Dec 11 (Yaish): Kuda Fureytha is the common spirit; Santhi is a mini boss,
     Foolhu the boss before the last and Safaru Kaiydha the final boss. Kashi-Handi, Vigani
     and Bodu Fureytha are out of the game (their defs and rigs stay in the code, unused). */
  AG.SPIRIT_ORDER = [
    "kuda_fureytha",
    "santhi_mariyambu",
    "foolhu_dhigu_handi",
    "safaru_kaiydha"
  ];
  /* boss: "mini" | "boss" | "final". A spawn with boss: true gets hp and armor x bossHpMul
     and a health bar at the top of the screen. bossSize makes every one of that kind taller. */
  AG.BOSS_LABEL = { mini: "MINI BOSS", boss: "BOSS", final: "FINAL BOSS" };

  AG.SPIRIT_DEFS = {
    kuda_fureytha: {
      id: "kuda_fureytha",
      name: "Kuda Fureytha",
      thaana: "ކުޑަ ފުރޭތަ",
      subtitle: "Reef-Edge Imp",
      hp: 105,
      armor: 0,
      speed: 0.44,
      damage: 18,
      attackRate: 0.95,
      width: 0.46,
      height: 1.15,
      scale: 0.96,
      iruDropChance: 0.14,
      threat: "Steady marcher",
      loreFact: "Fureytha (ފުރޭތަ, cognate with Sanskrit preta) is the broad Dhivehi name for supernatural reef and sea spirits appearing in myriad forms across atoll folklore.",
      loreAdapt: "Nimble little kelp-haired reef scamps that patter ashore first to test your goathi defenses."
    },
    santhi_mariyambu: {
      id: "santhi_mariyambu",
      name: "Santhi Mariyambu",
      thaana: "ސަންތި މަރިޔަނބު",
      subtitle: "Keeper of the Gunny Sack",
      boss: "mini",
      bossSize: 1.12,
      bossHpMul: 2.4, /* hp and armor when she walks in as the boss of her wave */
      hp: 220,
      armor: 120,
      armorName: "Gunny Sack",
      speed: 0.36,
      damage: 20,
      attackRate: 1.0,
      hushDuration: 2.2,
      width: 0.52,
      height: 1.25,
      scale: 1.05,
      iruDropChance: 0.28,
      threat: "Mini boss · Tough sack · Hushes plants",
      loreFact: "Documented in Hasan Ahmed Manik's Maldivian Myths and Dhivehi children's fables (like Angagadha Mithuraai Angamadu Mithuru): a hunched old woman carrying a woven goani sack of teeth who visits on moonlit nights and exchanges teeth for those who stay silent.",
      loreAdapt: "Wet black hair hangs over almost all of her face. She limps along in a faded red libaas with a filthy gunny sack slung over her shoulder; the sack shields her from hits, and her shush slows the attacks of nearby plants."
    },
    kashi_handi: {
      id: "kashi_handi",
      name: "Kashi-Handi",
      thaana: "ކަށި ހަންޑި",
      subtitle: "Clicking-Spur Sea Spirit",
      hp: 135,
      armor: 0,
      speed: 0.78,
      postVaultSpeed: 0.48,
      vaultDuration: 0.52,
      vaultSpeed: 2.25,
      vaultHeight: 1.15,
      damage: 18,
      attackRate: 0.85,
      canVault: true,
      width: 0.46,
      height: 1.32,
      scale: 1.02,
      iruDropChance: 0.25,
      threat: "Fast · Vaults first low plant",
      loreFact: "Recorded in Hasan Ahmed Manik's Maldivian Myths as a swift sea-handi distinguished by sharp spurs on her heels that click audibly as she walks along dark shores.",
      loreAdapt: "Glides rapidly in a crimson shawl with an audible clack-clack cue and vaults clean over the first low plant she encounters — unless blocked by a tall Dhivehi Ruh palm!"
    },
    vigani: {
      id: "vigani",
      name: "Vigani",
      thaana: "ވިގަނި",
      subtitle: "Straight-Line Phantom",
      hp: 300,
      armor: 0,
      speed: 0.66,
      dashSpeed: 1.45,
      dashEvery: 3.4,
      dashDuration: 0.72,
      damage: 36,
      attackRate: 0.82,
      width: 0.48,
      height: 1.28,
      scale: 1.02,
      iruDropChance: 0.22,
      threat: "Straight-line charger",
      loreFact: "Shadowy primordial spirit documented by Xavier Romero-Frias (The Maldive Islanders) and Manik, linked with eerie amber lights (avahtehi). Traditional island paths were built winding because vigani are believed to travel only in straight lines.",
      loreAdapt: "Crowned with a flickering amber wisp, surges forward in sudden straight-line lunges — slamming straight into a Kashikeyo shield dizzies it briefly!"
    },
    foolhu_dhigu_handi: {
      id: "foolhu_dhigu_handi",
      name: "Foolhu Dhigu Handi",
      thaana: "ފޫޅުދިގު ހަންޑި",
      subtitle: "The Long-Cord Handi",
      boss: "boss",
      bossSize: 1.3,
      bossHpMul: 4.0,
      hp: 520,
      armor: 0,
      speed: 0.34,
      damage: 68,
      attackRate: 1.55,
      reachRange: 2.05,
      reachCooldown: 1.9,
      width: 0.50,
      height: 1.38,
      scale: 1.06,
      iruDropChance: 0.30,
      threat: "Boss · Reaches 2 tiles · Fears chili",
      loreFact: "Famous female spirit from the Amina Bi & Hassan Thakuru tale (Xavier Romero-Frias; Aishath Naazneen oral version; Manik). Associated with an impossibly long umbilical cord thrust through hut walls, finally driven off when Hassan Thakuru cut it and Amina Bi smeared spicy chili-salt paste (lonumirus) on it.",
      loreAdapt: "Hunched and hairy, she lashes her long glowing umbilical cord 2 tiles ahead to strike defenders from afar, freezing to stare before she rushes. Spicy Githeyo Mirus shots deal heavy bonus damage and knock her scrambling backward!"
    },
    safaru_kaiydha: {
      id: "safaru_kaiydha",
      name: "Safaru Kaiydha",
      thaana: "ސަފަރު ކަތްދަ",
      subtitle: "Sea-Mist Matriarch",
      boss: "final",
      bossSize: 1.55,
      hp: 3800,
      armor: 1400,
      armorName: "Sea-Mist Shroud",
      speed: 0.26,
      damage: 138,
      attackRate: 1.4,
      heavy: true,
      summonCooldown: 6.0,
      maxSummons: 6,
      chillRadius: 2.1,
      width: 0.58,
      height: 1.42,
      scale: 1.12,
      iruDropChance: 0.45,
      threat: "Final boss · Summons troupe · Chills sun · Fears Dhunburi",
      loreFact: "Documented in Maldivian Myths, Romero-Frias, and Dhauru as a sea-born spirit arriving in Safar with a procession of children; villagers covered wells (valhu), hid grinding stones (dhai), and burned crackling dhunburi leaves to drive her away, lest fruit fail to ripen.",
      loreAdapt: "Sweeps ashore rattling a dhaani dipper, calling tiny Kuda Fureytha attendants into neighboring lanes while chilling nearby Mirihi sun blooms. Crackling Dhunburi poppers blast her for bonus damage!"
    },
    bodu_fureytha: {
      id: "bodu_fureytha",
      name: "Bodu Fureytha",
      thaana: "ބޮޑު ފުރޭތަ",
      subtitle: "One-Eyed Reef Giant",
      hp: 700,
      armor: 520,
      armorName: "Hirigaa Coral Crust",
      speed: 0.24,
      damage: 60,
      attackRate: 1.65,
      heavy: true,
      width: 0.72,
      height: 1.72,
      scale: 1.36,
      iruDropChance: 0.85,
      threat: "Armored reef giant · Heavy smash",
      loreFact: "Towering sea-monster of Maldivian and Addu lore (Addu Fereitha), sometimes described emerging from outer reefs with a single glaring eye or fiery glow, inspiring legends of abandoned islets and reef-stone guardians.",
      loreAdapt: "The ultimate heavy reef brute clad in pale coral-crust armor that cracks off under Banbukeyo breadfruit mortars and heavy Kaashi coconuts."
    }
  };

  /* ------------------------------------------------------------------------
     Authentic Maldivian Time-of-Day Lighting Palettes
     ------------------------------------------------------------------------ */
  AG.TIME_PALETTES = {
    hendhunu: {
      name: "Hendhunu",
      label: "Golden Lagoon Morning",
      skyTop: "#4f98d4",
      skyMid: "#89c5e8",
      skyLow: "#f7cfa0",
      horizonGlow: "#ffe8b8",
      kandu: "#1a4a7a",
      falhuDeep: "#1e9cc4",
      falhuMid: "#39cbc4",
      falhuShore: "#9ef0e4",
      surf: "#fff8e8",
      sandLight: "#ecdcc0",
      sandDark: "#dfcba9",
      sandLine: "#ccb590",
      wallLit: "#f4ead8",
      wallShade: "#d4c8b2",
      wallDeep: "#9a958b",
      shadowAlpha: 0.24,
      tint: null,
      lantern: 0.0,
      stars: 0.0,
      moon: 0.0,
      rain: 0.0
    },
    mendhuru: {
      name: "Mendhuru",
      label: "Bright Reef Noon",
      skyTop: "#1c78c8",
      skyMid: "#5ab7ea",
      skyLow: "#c1eef6",
      horizonGlow: "#e4f9fb",
      kandu: "#0e3a73",
      falhuDeep: "#1796ca",
      falhuMid: "#26d0c8",
      falhuShore: "#98f3e9",
      surf: "#ffffff",
      sandLight: "#e7dac1",
      sandDark: "#d8c7a9",
      sandLine: "#c4b190",
      wallLit: "#f2ece0",
      wallShade: "#cec8b8",
      wallDeep: "#8d959e",
      shadowAlpha: 0.27,
      tint: null,
      lantern: 0.0,
      stars: 0.0,
      moon: 0.0,
      rain: 0.0
    },
    hulhangu: {
      name: "Hulhangu",
      label: "Monsoon Squall",
      skyTop: "#2b4d6d",
      skyMid: "#4d7894",
      skyLow: "#8fb3be",
      horizonGlow: "#b4cdd2",
      kandu: "#143050",
      falhuDeep: "#1e6e84",
      falhuMid: "#37999c",
      falhuShore: "#78c0bc",
      surf: "#dbeff2",
      sandLight: "#cfc7b2",
      sandDark: "#bfb69f",
      sandLine: "#a79d86",
      wallLit: "#dcd9ce",
      wallShade: "#b4b7b2",
      wallDeep: "#76818a",
      shadowAlpha: 0.22,
      tint: "rgba(38, 72, 98, 0.14)",
      lantern: 0.35,
      stars: 0.0,
      moon: 0.0,
      rain: 0.65
    },
    maghrib: {
      name: "Maghrib",
      label: "Crimson Island Dusk",
      skyTop: "#271b48",
      skyMid: "#823362",
      skyLow: "#df5842",
      horizonGlow: "#f8a148",
      kandu: "#221e46",
      falhuDeep: "#4b436e",
      falhuMid: "#7d5874",
      falhuShore: "#c9856d",
      surf: "#ffd2a6",
      sandLight: "#d8baa0",
      sandDark: "#c7a48a",
      sandLine: "#ad8970",
      wallLit: "#e0beaa",
      wallShade: "#b58f8c",
      wallDeep: "#71566a",
      shadowAlpha: 0.28,
      tint: "rgba(92, 34, 68, 0.15)",
      lantern: 0.85,
      stars: 0.3,
      moon: 0.15,
      rain: 0.12
    },
    handhuvaru: {
      name: "Handhuvaru",
      label: "Full-Moon Reef Night",
      skyTop: "#0a132c",
      skyMid: "#142c54",
      skyLow: "#264e78",
      horizonGlow: "#46769d",
      kandu: "#081732",
      falhuDeep: "#123c58",
      falhuMid: "#1e6378",
      falhuShore: "#478a98",
      surf: "#a8dceb",
      sandLight: "#98adc0",
      sandDark: "#859bb0",
      sandLine: "#6d8398",
      wallLit: "#a6bacb",
      wallShade: "#7c91a6",
      wallDeep: "#4a5d74",
      shadowAlpha: 0.34,
      tint: "rgba(10, 24, 52, 0.24)",
      lantern: 1.0,
      stars: 1.0,
      moon: 1.0,
      rain: 0.0
    },
    fireland: {
      name: "Fire Land",
      label: "Ember Night",
      skyTop: "#3a0f0c",
      skyMid: "#7a2410",
      skyLow: "#c4521c",
      horizonGlow: "#ff8a3a",
      kandu: "#1a1220",
      falhuDeep: "#2a1a24",
      falhuMid: "#4a2a2a",
      falhuShore: "#a4552c",
      surf: "#ffb070",
      sandLight: "#8a6458",
      sandDark: "#775448",
      sandLine: "#5e4036",
      wallLit: "#a58470",
      wallShade: "#7a5c4e",
      wallDeep: "#4a352e",
      shadowAlpha: 0.34,
      tint: "rgba(70, 14, 6, 0.18)",
      lantern: 1.0,
      stars: 0.0,
      moon: 0.0,
      rain: 0.0
    }
  };

  /* ------------------------------------------------------------------------
     Five Hand-Balanced Campaign Waves (+ Endless Handhuvaru Generator)
     ------------------------------------------------------------------------ */
  /* Spawn helper: t seconds into the wave, lane row 0-4, spirit type, optional
     banner (almanac line shown on screen), announce (feedback bar) and flag
     (the "huge wave" moment: the banner fires as the flagged spirit lands and
     the next spawns follow in a tight burst). */
  const S = function (t, row, type, extra) {
    return Object.assign({ t: t, row: row, type: type }, extra || {});
  };

  /* A run of spawns: one every `gap` seconds from t0, lanes cycling through the
     given order, spirit types from the list. */
  const RUN = function (t0, gap, rows, types) {
    return types.map(function (type, i) {
      return S(Number((t0 + i * gap).toFixed(1)), rows[i % rows.length], type);
    });
  };
  const HUGE = {
    flag: true,
    epic: true,
    banner: "BODU FUREYTHA RAALHEH!",
    sub: "A HUGE WAVE OF SPIRITS APPROACHES!",
    thaana: "ބޮޑު ފުރޭތަ ރާޅެއް!"
  };
  const K = "kuda_fureytha", SM = "santhi_mariyambu",
    FD = "foolhu_dhigu_handi", SK = "safaru_kaiydha";
  /* Kuda Fureytha at a set pace (speedMul), so a wave of one kind of spirit still has
     quick ones and slow ones. */
  const KS = function (t, row, mul, extra) {
    return S(t, row, K, Object.assign({ speedMul: mul }, extra || {}));
  };

  /* Dec 11 arc (Yaish): Kuda Fureytha fill every wave; each boss walks in last.
       W1 Kuda Fureytha              - Dhivehi Ruh (2) kurumba lobs
       W2 Santhi Mariyambu MINI BOSS - Ruh lobs + Banbukeyo (6) burst her sack
       W3 Santhi returns in the crowd
       W4 Foolhu Dhigu Handi BOSS    - Githeyo Mirus (5) scatters her
       W5 Safaru Kaiydha FINAL BOSS  - Dhunburi (7) pops her, she calls Kuda helpers
     A boss spawn carries boss: true (health bar at the top of the screen, epic banner). */
  AG.WAVES = [
    {
      number: 1,
      dhivehi: "ހެނދުނު",
      stage: "Hendhunu · Lagoon Morning",
      palette: "hendhunu",
      prepTime: 16,
      bonus: 50,
      intro: "Hendhunu · Kuda Fureytha patter ashore at dawn",
      tip: "Plant Mirihi (1) for Iru sun, then guard active lanes with Dhivehi Ruh (2) palms!",
      spawns: [
        S(2.8, 2, "kuda_fureytha", { speedMul: 0.56, banner: "Rashu Foiy · Kuda Fureytha, reef-edge imps", announce: "Kuda Fureytha: small and steady. A Dhivehi Ruh (2) in her lane is enough." }),
        S(12.5, 1, "kuda_fureytha", { speedMul: 0.64 }),
        S(21.0, 3, "kuda_fureytha", { speedMul: 0.72 }),
        S(29.5, 2, "kuda_fureytha", { speedMul: 0.80 }),
        S(34.5, 0, "kuda_fureytha", { speedMul: 0.88 }),
        S(39.0, 4, "kuda_fureytha", { speedMul: 0.94 }),
        S(43.5, 1, K, HUGE),
        S(45.5, 2, "kuda_fureytha"),
        S(47.0, 3, "kuda_fureytha"),
        S(48.5, 0, "kuda_fureytha"),
        S(50.0, 4, "kuda_fureytha"),
        S(51.5, 1, "kuda_fureytha")
      ]
    },
    {
      number: 2,
      dhivehi: "މެންދުރު",
      stage: "Mendhuru · Bright Reef Noon",
      palette: "mendhuru",
      prepTime: 13,
      bonus: 75,
      intro: "Mendhuru · a cackle rolls in off the reef",
      tip: "Santhi Mariyambu's sack soaks up hits. Stack Dhivehi Ruh (2) in her lane!",
      spawns: [
        KS(2.0, 0, 0.9), KS(6.0, 4, 1.0), KS(10.0, 2, 0.8),
        ...RUN(14, 3.4, [1, 3, 0, 4, 2], [K, K, K, K, K, K]),
        S(36.0, 2, K, HUGE),
        ...RUN(37.5, 1.3, [0, 4, 1, 3, 2], [K, K, K, K, K, K]),
        S(48.0, 2, SM, {
          boss: true, epic: true, urgent: true,
          banner: "SANTHI MARIYAMBU!",
          sub: "MINI BOSS · SHE CAME FOR YOUR TEETH",
          thaana: "ސަންތި މަރިޔަނބު!",
          announce: "Santhi Mariyambu: her gunny sack soaks up hits and her shush slows your plants. Keep lobbing!"
        })
      ]
    },
    {
      number: 3,
      dhivehi: "ހުޅަނގު",
      stage: "Hulhangu · Monsoon Squall",
      palette: "hulhangu",
      prepTime: 13,
      bonus: 100,
      intro: "Hulhangu · Kuda Fureytha ride the squall, Santhi walks again",
      tip: "Kashikeyo (3) spits down the lane, Bilamagu (4) slows the rush!",
      spawns: [
        KS(2.0, 1, 1.0), KS(5.0, 3, 1.1), KS(8.0, 0, 0.9), KS(11.0, 4, 1.15),
        ...RUN(14, 2.6, [2, 0, 4, 1, 3], [K, K, K, K, K, K, K]),
        S(33.0, 2, SM, { banner: "Santhi Mariyambu is back", announce: "Santhi Mariyambu again: burst her sack before she reaches your plants." }),
        ...RUN(36, 2.2, [1, 3, 0, 4], [K, K, K, K]),
        S(45.0, 4, K, HUGE),
        ...RUN(46.5, 1.0, [1, 3, 0, 2, 4], [K, K, K, K, SM, K, K, K])
      ]
    },
    {
      number: 4,
      dhivehi: "މަޣްރިބު",
      stage: "Maghrib · Crimson Dusk",
      palette: "maghrib",
      prepTime: 14,
      bonus: 125,
      intro: "Maghrib · something with a long cord creeps out of the dusk",
      tip: "Foolhu Dhigu Handi reaches 2 tiles. Githeyo Mirus (5) chili sends her scrambling!",
      spawns: [
        KS(2.0, 2, 1.0), KS(4.5, 0, 1.15), KS(7.0, 4, 1.0), S(9.0, 1, SM),
        ...RUN(12, 2.2, [3, 0, 2, 4, 1], [K, K, K, K, K, K, K, K]),
        S(30.0, 3, SM),
        ...RUN(32, 2.0, [0, 2, 4, 1], [K, K, K, K]),
        S(41.0, 2, K, HUGE),
        ...RUN(42.4, 0.8, [0, 3, 1, 4, 2], [K, K, SM, K, K, K, K, K, K, K, K, K]),
        S(54.0, 2, FD, {
          boss: true, epic: true, urgent: true,
          banner: "FOOLHU DHIGU HANDI!",
          sub: "BOSS · THE LONG CORD REACHES",
          thaana: "ފޫޅުދިގު ހަންޑި!",
          announce: "Foolhu Dhigu Handi lashes her cord 2 tiles ahead. Githeyo Mirus (5) chili sends her scrambling!"
        })
      ]
    },
    {
      number: 5,
      dhivehi: "ހަނދުވަރު",
      stage: "Handhuvaru · Full-Moon Night",
      palette: "handhuvaru",
      prepTime: 15,
      bonus: 175,
      intro: "Handhuvaru · the mist matriarch rises beneath the moon",
      tip: "Final night! Save Dhunburi (7) for Safaru Kaiydha; she keeps calling Kuda helpers.",
      spawns: [
        ...RUN(2, 2.0, [1, 3, 2, 0, 4], [K, K, SM, K, K, K, K, SM, K, K, K, K]),
        S(26.0, 2, FD, { banner: "Foolhu Dhigu Handi crawls back", announce: "Foolhu Dhigu Handi again! Chili (5) her." }),
        ...RUN(28, 1.8, [0, 4, 1, 3], [K, K, K, K, SM, K, K, K]),
        S(44.0, 2, K, {
          flag: true,
          epic: true,
          banner: "FAHU BODU RAALHU!",
          sub: "FINAL WAVE · HOLD THE GOATHI!",
          thaana: "ފަހު ބޮޑު ރާޅު!"
        }),
        ...RUN(45.4, 0.65, [4, 1, 3, 0, 2], [K, K, SM, K, K, K, K, SM, K, K, K, K, K, K, K, K]),
        S(60.0, 2, SK, {
          boss: true, epic: true, urgent: true,
          banner: "SAFARU KAIYDHA!",
          sub: "FINAL BOSS · THE MIST MATRIARCH",
          thaana: "ސަފަރު ކައިދަ!",
          announce: "Safaru Kaiydha: a thick mist shroud, a chilling aura and a troupe of Kuda helpers. Crackling Dhunburi (7) pops her!"
        })
      ]
    }
  ];

  /* Endless Fire Land: every wave is a little denser and quicker than the last,
     mixes Kuda Fureytha and Santhi, and ends with bosses (Foolhu, then Safaru, then both;
     one more every three nights, up to 4). A flagged huge wave lands at ~60% with a burst of three
     extra spirits per rising wave. Deterministic, so runs are reproducible. */
  AG.buildEndlessWave = function (waveNumber) {
    const idx = Math.max(1, waveNumber - 5);
    const count = Math.min(60, 20 + idx * 4);
    const gap = Math.max(0.85, 2.6 - idx * 0.14);
    const bosses = Math.min(4, 1 + Math.floor(idx / 3));
    const flagAt = Math.floor(count * 0.6);
    let seed = (waveNumber * 2654435761) >>> 0;
    const rnd = function () {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    /* Weighted mix; the lighter spirits thin out as the night deepens. */
    const mix = [
      ["kuda_fureytha", 8],
      ["santhi_mariyambu", 1 + idx * 0.25]
    ];
    const total = mix.reduce(function (a, m) { return a + m[1]; }, 0);
    const pick = function () {
      let r = rnd() * total;
      for (let i = 0; i < mix.length; i++) {
        r -= mix[i][1];
        if (r <= 0) return mix[i][0];
      }
      return mix[0][0];
    };
    const bossSlots = {};
    for (let b = 0; b < bosses; b++) {
      bossSlots[Math.floor(count * (0.3 + 0.65 * (b + 1) / (bosses + 1)))] = (idx + b) % 2 ? "safaru_kaiydha" : "foolhu_dhigu_handi";
    }
    const spawns = [];
    let t = 3.0;
    let lastRow = -1;
    for (let i = 0; i < count; i++) {
      let row = Math.floor(rnd() * 5);
      if (row === lastRow) row = (row + 2) % 5;
      lastRow = row;
      const sp = { t: Number(t.toFixed(1)), row: row, type: bossSlots[i] || pick() };
      if (bossSlots[i]) sp.boss = true;
      if (i === flagAt) {
        sp.flag = true;
        sp.epic = true;
        sp.banner = "ALIFAAHUGE BODU RAALHU!";
        sp.sub = "A HUGE WAVE OF FIRE LAND SPIRITS!";
        sp.thaana = "އަލިފާނުގެ ބޮޑު ރާޅު!";
      }
      if (i === 0) sp.banner = "Fire Land · night " + idx + " · they come faster";
      spawns.push(sp);
      /* the huge wave comes in a tight burst */
      const inBurst = i >= flagAt && i < flagAt + 4 + idx;
      t += inBurst ? Math.max(0.7, gap * 0.4) : gap;
    }
    return {
      number: waveNumber,
      dhivehi: "ހަނދުވަރު",
      stage: "Fire Land · Endless Night " + idx,
      palette: "fireland",
      prepTime: 12,
      bonus: 125 + idx * 25,
      intro: "Fire Land · endless night " + idx + " · wave " + waveNumber,
      tip: "Endless Fire Land! Keep Githeyo Mirus and Dhunburi ready for the bosses.",
      spawns: spawns
    };
  };

  /* ------------------------------------------------------------------------
     Architectural & Cultural Notes for the Rashu Foiy (Island Almanac)
     ------------------------------------------------------------------------ */
  AG.CULTURE_NOTES = [
    {
      title: "Bidheysi Ge & the Coral-Stone Goathi",
      thaana: "ހިރިގާ ގެ · ގޯތި",
      body: "Inspired by Feydhoo's restored Bidheysi Ge in Addu Atoll: whitewashed hirigaa coral-stone walls, a shady fenda veranda hung with an undhoali wooden swing, a pitched woven fann thatch roof, and a medhugoathi front yard carpeted in pale kashiveli pebbles swept clean with an iloshi fathi broom.",
      links: [
        { label: "Restoration of Bidheysi Ge (Maldives Heritage)", href: "https://maldivesheritage.org/heritage-work/restoration-of-bidheysi-ge-feydhoo-island-addu-city/" }
      ]
    },
    {
      title: "Courtyard Props & Everyday Island Craft",
      thaana: "ވަޅު · ދައި · ގާޑިޔާ",
      body: "Around the goathi sit an octagonal ahkan valhu coral well with its coconut-shell dhaani dipper (a wink to Handi Ganduvaru Dhonkamana's well), a dark mirusdhai spice-grinding stone, clay gulhi and brass bandhiyaa water pots, a wooden holhuashi bench by the lagoon, and five coconut-laden gaadiyaa island handcarts guarding each lane.",
      links: [
        { label: "Xavier Romero-Frias via MNU Saruna", href: "https://saruna.mnu.edu.mv/server/api/core/bitstreams/d096509f-4d5a-4552-aa85-abd9bfe72c2c/content#page=71" }
      ]
    },
    {
      title: "Folklore Sources & Playful Adaptation",
      thaana: "ފޯކްލޯރު · ވާހަކަ",
      body: "Santhi Mariyambu, Foolhu Dhigu Handi, Safaru Kaiydha, Vigani, Kashi-Handi, and Fureytha are rooted in documented Maldivian oral traditions (Hasan Ahmed Manik's Maldivian Myths, Xavier Romero-Frias's Folk Tales of the Maldives, Aishath Naazneen's oral accounts, Dhauru, and contemporary Maldivian children's picturebooks). Game powers, plant personalities, and wave mechanics are playful adaptations inspired by those stories.",
      links: [
        { label: "Hasan Ahmed Manik — Maldivian Myths (PDF)", href: "https://static1.squarespace.com/static/525ead10e4b03a9509e1cbf7/t/5396a2e9e4b019e393380cfc/1402381033984/Maldivian%2BMyths%2Bby%2BHasan%2BAhmed%2BManik.pdf" },
        { label: "Maldivian Picturebooks Study (Tandfonline)", href: "https://www.tandfonline.com/doi/full/10.1080/01434632.2026.2643516" },
        { label: "Dhauru — Safaru Kaiydha Dhivehi Feature", href: "https://dhauru.com/post/business/33622" }
      ]
    }
  ];
})(window);
