# Atoll Garden overnight review

Reviewed `pass/overnight` at `53d255e` against `plants-painted-v1` at `957e3ad`. The branch has a stronger identity and a better wave arc. At phone size, the quiet yard sells the setting, but the crowded yard loses the information I need to play. Cold start is the first thing I’d send back.

## Top 10 problems

### 1. The first tap can disappear on a blank board

I tapped **Defend the Goathi** while the title was visible. The tap did nothing and there was no loading indicator. On a cold, uncompressed local HTTP run throttled to 12 Mbps with 40 ms latency, the button became usable at **13.7 s** versus **11.7 s** on the tag. The overnight page fetched **17.15 MiB** versus **13.50 MiB**. The seven spirit modules accounted for **1.57 MiB raw / 0.53 MiB estimated gzip**. The two old embedded plant atlases accounted for **13.01 MiB raw / 9.65 MiB estimated gzip**, and `game.js` waits for their decode before wiring Start. All six backdrop JPEGs also load up front. The tag already has the startup gate, and this pass makes it heavier. [Screenshot](review-cold-start.png) · [Scripts](../../index.html#L13) · [Decode and startup](../../game.js#L16) · [Start handler](../../game.js#L2281) · [Backdrop preload](../../src/backdrop.js#L36)

### 2. The final surge becomes a pile of sprites

At **52.7 s in Wave 5**, the normal simulation had 23 plants, nine spirits and seven projectiles. The row-2 palm crown crosses into the back lane, the adjacent palms cover stems and ground contacts, and two spirits at the lower Kashikeyo look like one body. Their thin health and armour bars float above the pile. I can see something is taking damage, but I have to trace it back to a foot or shadow to work out which lane needs help. The renderer orders bodies and effects by depth on the same canvas, and the health bars still use the old sprite-frame height. [Screenshot](review-wave5-crowd.png) · [Entity draw order and health bars](../../src/world3d.js#L1510) · [Depth sort](../../src/world3d.js#L1759) · [Wave 5 surge](../../src/data.js#L626)

### 3. Dense combat has poor frame pacing under CPU pressure

I let the renderer redraw that same captured Wave 5 state over 180 animation-frame intervals in headless Chrome. At normal CPU speed the 95th-percentile interval was **16.8 ms**, both in prep and in the crowded frame. At 4× CPU slowdown it was **33.4 ms** in empty prep and **116.6 ms** in the crowded frame, with a crowded median of **83.3 ms**. The phone canvas still draws to a fixed 1280×720 backing surface. The main loop caps simulation steps at 50 ms, so gaps this large can also make live combat run slow. This is a software-rendered stress test on this PC. The numbers establish a slowdown in that setup and leave physical-phone performance open. [Test scene](review-wave5-crowd.png) · [Backing surface and render](../../src/world3d.js#L2020) · [Main loop](../../game.js#L2464)

### 4. Portrait works, but the board is a postage stamp

At **390×844** the board gets **390×219 px**, with roughly **335 px of empty background** around it between the HUD rows. I could select plants, plant in the correct lane, collect an orb, advance the wave, pause, and resume. All 40 cell centres hit the right cell. The tiny individual sprites and status bars, the long trip from the seed cards to the board, and the first-spawn banner across the action made it much harder to play. The 16:9 canvas fit and portrait layout predate this pass. At **1280×720**, mouse planting, controls, and pause worked. The full stage name still truncates in the bottom-right meter. [Portrait play](review-portrait.png) · [Desktop play](review-desktop.png) · [Canvas sizing](../../style.css#L318) · [Portrait rules](../../style.css#L1698) · [Wave label](../../style.css#L817)

### 5. The useful part of the counter tip gets cut off

Wave 2’s banner tells me Kashi-Handi vaults low plants. The only line that tells me what to plant ends at **“A tall Dhiveh…”** on the 844×390 board, and the banner sits over the rear lanes. Planting or collecting Iru can overwrite the feedback. This matters more now that the balance expects adaptation. In the portrait capture, even the first Kuda tip cuts off before the end of the Ruh instruction. [Wave 2 screenshot](review-wave2-tip.png) · [Portrait screenshot](review-portrait.png) · [Counter text](../../src/data.js#L569) · [Spawn feedback](../../game.js#L1273) · [Feedback truncation](../../style.css#L755) · [Canvas banner](../../src/world3d.js#L1841)

### 6. The plants and carts still look pasted onto the yard in places

Hendhunu is close. Mirihi and Kashikeyo are compact and have clean ground contact. Bilamagu’s gold, deeply ridged trunk and Banbukeyo’s glossy crown demand more attention than the walls, sand and background palms. At night they retain the same bright highlights as noon, as do the five identical cart paintings. The crisp side-on carts look especially flat against a porch receding in perspective, and the HUD still uses the old pixel cart icon. The shift from the flat, matte reference in `STYLE.md` is visible even at 844×390. [Hendhunu board](review-roster.png) · [Moonlit board](review-moon.png) · [Style reference](../../STYLE.md#L5) · [Cart placement](../../src/world3d.js#L1368) · [Plant draw](../../src/world3d.js#L1511) · [Cart icons](../../game.js#L242)

### 7. Wave 1 waits too long to ask an interesting question

With the normal timer, I spent the opening buying Mirihi and waiting for enough Iru to cover more lanes. About **26 seconds after Start** I had seen only one Kuda. The first flag waits until **41 s into the wave**, after **16 s of prep**. The burst finally made me choose between covering lanes, and my tap-only run reached Wave 2 about **77 s after Start** with one cart spent. I’d keep that pressure and get to it sooner. Waves 3–5 have better decisions, although the ideal-collection bot still finished with **2,675 Iru** unspent in the stock run. Cooldowns and lane coverage mattered more than money late in that run. [Opening](review-wave1-opening.png) · [First burst](review-wave1-burst.png) · [Wave 1 timing](../../src/data.js#L538) · [Iru timers](../../src/data.js#L18)

### 8. Bodu loses his weapon and keeps the same attack

In the Wave 5 run, **CRUST CRACKED!** sent Bodu’s club flying with the armour while he still had about **696 of 700 HP**. The stripped rig keeps attacking with the same **60 damage**. Losing the visibly held weapon reads like he’s been disarmed. The loose club, floating text and silhouette also briefly collide in the break shot. Santhi dropping the tooth-sack makes more visual sense because the sack already looks like protection. [Before the break](review-wave5-bodu.png) · [Break screenshot](review-wave5-bodu-break.png) · [Club in the armour drop list](../../src/spirits.js#L175) · [Bodu damage](../../src/data.js#L330) · [Contact damage](../../game.js#L1732)

### 9. The sky treatment and HUD compete, especially in Fire Land

The noon sun is reduced to a white rim at the top, partly behind Foth. Dawn’s yellow disc and the full moon are visible at 844×390, although the moon sits just below that same Foth chip. Fire Land has a strong burning dhoni, red sea, and silhouetted palms. During prep, **Collect Iru** and **Start Wave** cover part of the fire and smoke. During actual Endless play the boat reads better, but the sand still feels like the same courtyard with a brown wash. The tiny embers, faint ground glow and brightly lit plants leave most of the heat beyond the wall. It feels like an island under fire with a regular match going on in front. [Noon](review-daylight.png) · [Full moon](review-moon.png) · [Fire Land override](review-fireland.png) · [Actual Wave 6](review-endless-wave6.png) · [Backdrop fit and effects](../../src/backdrop.js#L25) · [HUD and quick chips](../../style.css#L1488) · [Endless palette](../../src/data.js#L690)

### 10. The generator’s review workflow can regress a plant and rejects spirit comparisons

The README’s copy-paste command traces `mirihi-2.png` and defaults to overwriting the live rig, which comes from `mirihi-3.png`. I redirected the outputs and measured **0.593 silhouette IoU** against the live rig for the documented input. With the `mirihi-3.png` input, I got **1.000** and zero rendered RGB difference. I also tried `--compare-existing` with the checked-in Bodu rig. It exits with `did not register "bodu_fureytha"` because the comparison looks only in `AG.RIGS`, while spirits register in `AG.SPIRIT_RIGS`. [Mirihi proof](review-mirihi-retrace.png) · [Live phone roster](review-roster.png) · [README command](../../tools/paint2rig/README.md#L9) · [Comparison and output path](../../tools/paint2rig/paint2rig.mjs#L92) · [Spirit registry](../../src/paint-rig.js#L216)

## What’s genuinely good

- **Ruh finally sells the lob.** The painted pile shows what it throws, the wind-up and release have weight, and the coconut arc makes sense when it clears Kashikeyo. The checks confirmed rebound without a second hit, refill, and aim into an active vault. Mirihi’s yellow flowers and Kashikeyo’s low, heavy shape also read in a single glance. [Throw frame](review-daylight.png)
- **The goathi feels like a place.** The coral wall, veranda and sea hold the composition together across morning, night and Fire Land. The parked carts immediately explain the five lanes, and watching one get spent makes the loss of a lane’s backup obvious. [Morning burst](review-wave1-burst.png) · [Endless after one cart was spent](review-endless-wave6.png)
- **The middle of the campaign has teeth.** In the stock simulation, the mixed layout won in about **7 min 45 s** of game time, used one cart in Wave 3, and reached Endless Wave 7. The starter layout lost in Wave 3 and the Ruh-spam layout lost in Wave 5. I played the opening into Wave 2 with normal-speed touches and orb taps. The later waves were accelerated real-game simulations, with no injected money in the campaign runs. [Wave 5](review-wave5-crowd.png) · [Wave 6](review-endless-wave6.png)

## Same-board comparison

Each half is an unscaled **844×390** capture with all seven plants in the same cells. The approved tag is on the left. Both use the procedural Hendhunu yard because the tag predates the painted backgrounds. The roster and Fire Land shots above show the new backdrops in use.

![Plants-painted-v1 beside the overnight roster on the same procedural yard](review-approved-comparison.png)

`node opus-test/check.mjs`, `node opus-test/check-roster.mjs`, and `node opus-test/check-waves.mjs` all passed. I found zero uncaught page errors in those runs and zero console warnings, errors or failed page resource loads in the cold-load and real-input probes. Headless Chrome was muted. Audio, physical touch ergonomics, and actual mobile frame pacing remain open.

Files changed are this `REVIEW.md` and the 16 `review-*.png` captures in this directory. Approval is Yaish’s call.

## Fixes after review

Done on this worktree's branch `pass/overnight-review` (the `pass/overnight` branch is not checked out in any worktree). No painting or rig art shapes were changed. After each fix `check.mjs`, `check-roster.mjs`, `check-rigs.mjs` and `check-waves.mjs` all passed (check-rigs on the first try each time, except one run that failed its 8 ms frame check three times while the grade ran at dawn; see fix 4).

1. **Cold start (REVIEW #1).** `assets/painted-roster.js` (11 MB) and `assets/painted-fruit-sheet.js` (2.3 MB) are no longer loaded or decoded; the files stay on disk. All seven plants have rigs, so `buildSprites` now leaves their old atlas slots empty and `rig.js` fills them with the rig's still frame, so `check-roster.mjs` (which compares against the `plants-painted-v1` tag's own atlas) needed no change. Only the first backdrop is fetched up front; the other five start loading after Start (`Backdrop.preloadRest`) or when a phase first asks for one. The title button now reads "Loading…" and is disabled until the first painting is in (6 s cap), so a first tap can no longer vanish. Probe: `node opus-test/overnight/measure-load.mjs` (local HTTP, uncompressed, 12 Mbps, 40 ms, cache off, polls a Start click until the game starts).
   - Before: 17.15 MiB, 40 requests, Start works at **13.0 s**.
   - After: 3.55 MiB, 33 requests, Start works at **3.0 s**.
2. **Counter tips (REVIEW #5).** The toast now wraps to two lines (phone landscape toast widened to 330 px) and the five longest tips and the Githeyo Mirus hint were shortened; the "Wave N (stage):" prefix lost the stage name, which the wave meter already shows. `node opus-test/overnight/check-tips.mjs` checks every tip, spawn announcement and plant hint fits in two lines at 844x390 and 390x844 (0 over). The on-canvas spawn banner moved from y=164 (over lanes 1-2) up to the wall/sea band (y=84) and wraps to two lines when long. Shot: `fix-tip-844.png`.
3. **Sun and moon under the HUD.** At phone height the Foth chip is icon-only, which moves the top-right cluster right so the painted moon and dawn/dusk sun (x about 590-625) are clear of it. The Collect Iru and Start Wave chips were not covering them. Shots: `fix-sun-handhuvaru.png`, `fix-sun-maghrib.png`.
4. **Night tint (REVIEW #6).** Plants, spirits, spirit ghosts and the painted cart go through a small scratch canvas and get a `source-atop` wash (so only their own pixels change, never the HUD or painting): rainy noon a cool grey-blue 15%, maghrib a dusk rose 19%, handhuvaru a deep blue 30%, Fire Land a dark ember red 20% plus a warm rim on the edge facing the burning boat. Hendhunu and Mendhuru have no grade, so the default phase pays no cost (an earlier version graded dawn and pushed check-rigs' 8 ms frame check over the limit three times in a row; boxes are now sized from each rig's own bounds and dawn is skipped). The grade cross-fades with the backdrop. Shots: `fix-night-maghrib.png`, `fix-night-handhuvaru.png`, `fix-night-fireland.png`, `fix-night-throw.png`. Open: the Fire Land rim is faint at 844x390; the "Gaadiyaa" HUD icon and projectiles are not graded. Draw cost in grading phases is not measured on a real phone.
5. **Health-bar placement (REVIEW #2, spirits).** Spirit bars now sit 5 px above the rig's painted `height` instead of the old sprite-frame height. Plant bars stay under the feet. Shot: `fix-bars-maghrib.png` (`DAMAGE=1` in `board-shots.mjs` pins spirits at 60%).

Not touched: crowd legibility and frame pacing (#2/#3 beyond bar height), portrait board size (#4), pacing (#7), Bodu's club drop (#8), paint2rig README (#10).

### Later pass (branch pass/overnight)

- **Fire Land ground.** `Backdrop.drawGround` (called from World3D after the ground plane, Fire Land only) adds faint lava cracks and smoulder patches on the lane seams, away from cell centres, with a slow warm pulse and about 14 embers drifting low over the sand. Cracks are cached on an offscreen canvas (rebuilt only when the camera pan changes); per frame it is one drawImage plus 14 small rects. Shot: `final-fireland-2.png`. Still subtle by design; not measured on a real phone.
- **Bodu's club (REVIEW #8).** The club is no longer in his armour-drop list, so only the plates fall and he keeps the beam he attacks with.
- **Wave 1 pacing (REVIEW #7), partial.** The first Kuda now arrives at 3 s of the wave (about 19 s after Start, was 22 s). Pulling the rest of the wave, or the flag (41 s), earlier made check-waves' scripted player lose wave 2 and break the cart-free wave 1 check, so that part was left alone; the flag still lands at 41 s.
