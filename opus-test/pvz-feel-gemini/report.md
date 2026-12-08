# Atoll Garden — PvZ Feel Pass (`pass/pvz-feel-gemini`)

Review pass for `briefs/05-pvz-feel.md` on branch `pass/pvz-feel-gemini` (off `main`, live tag `live-2026-12-08`). Not pushed or merged — ready for Yaish's review.

## What was broken & what changed

1. **Fixed iPhone safe-area seed-rack squish** (`style.css`):
   - **Root cause:** In compact phone landscape (`@media (max-height: 540px) and (orientation: landscape)`), `.seed-dock` had fixed `width: 86px` + `padding-left: max(6px, env(safe-area-inset-left))` with `box-sizing: border-box`. On an iPhone with a ~59–62px left Dynamic Island inset, inner content width collapsed to ~16px, erasing the portraits/cost seals and stacking letters vertically (`M i r i h i...`) beside empty wood.
   - **Fix:** Moved `env(safe-area-inset-left)` onto `.app-shell`'s outer matte lacquer bezel (`padding-left: var(--safe-left)`) so the Dynamic Island sits in its own dedicated left strip (like PvZ on iPhone) while `.seed-dock` keeps its full dedicated card width (`80px` standard, `84px` Pro Max, `74px` iPhone SE). Tested with native CDP `Emulation.setSafeAreaInsetsOverride` + iPhone Safari UA + DPR 3 across `874×402`, `932×430`, `844×390`, `812×375`, `667×375` (plus symmetric `left: 59, right: 59` Safari landscape), `1280×720`, and `390×844` portrait.

2. **Chunky PvZ-feel seed packets** (`style.css`, `game.js`):
   - Plant portrait fills almost the full packet (`70×53` on `874×402`, `74×57` on `932×430`, `64×50` on `667×375`), biased slightly left on wide cards so the bottom-right golden cost badge never covers the plant's face.
   - Plant text names are hidden on phone landscape (kept on desktop, portrait, `aria-label`, Rashuge Foth Almanac, and via a 360ms long-press tooltip on any seed card).
   - Clear visual states: glowing gold pop-out frame when selected, greyed/desaturated when unaffordable, dark top-down cooldown sweep curtain with golden edge while recharging, and a bright ready-pop flash + soft chime when ready.

3. **Checkered swept coral-sand (`kashiveli`) courtyard** (`src/world3d.js`):
   - Added alternating light/dark painted kashiveli sand tiles across the 5×8 grid with subtle curving `iloshi fathi` raked broom sweeps, tiny coral pebble flecks, and palette-calibrated washes for all 6 time-of-day backdrops (`hendhunu`, `mendhuru`, `hulhangu`, `maghrib`, `handhuvaru`, `fireland`).
   - Cached onto an offscreen 2× canvas (rebuilt only on palette or camera-pan change) so 40-plant desktop rendering stays fast (mean `3.68 ms`, max `6.60 ms` < `8 ms` budget).
   - Added luminous golden cell hover/placement highlight with a soft row guide band and preserved the 52% rig ghost preview.

4. **Bigger board, closer framing & slimmer top bar** (`src/backdrop.js`, `src/world3d.js`, `index.html`, `style.css`):
   - Applied an exact `1.15×` affine camera-intrinsics zoom + `(-76, -34)` framing shift identically to `World3D.CAM` and `Backdrop.FIT`, cropping excess porch/sky while keeping all 6 painted backdrops pixel-locked to the 3D grid and scaling plants (`1.12×`) and spirits (`1.10×`) up to match.
   - Reorganized the top bar into one slim strip (`~36px` tall on phone): **top-left** has the chunky PvZ-style carved Iru sun bank (glowing sun emblem + bright cream recessed number plate) right next to compact Iloshi & Udhali tool slots; **top-right** has the Wave Progress Meter (turquoise lagoon bar filling toward the crimson pennant flag + spirit head marker, plus a second final-wave flag on Wave 5) right next to Almanac, Sound, and Pause buttons.
   - Bottom edge is open courtyard (only a compact `Gaadiyaa 5/5` corner badge tucked left of Col 0; `#feedback-bar` auto-fades out quietly during active waves and pops back on taps, long-presses, or errors).

5. **PvZ-feel juice & Maldivian banners** (`src/world3d.js`, `src/spirits.js`, `src/audio.js`, `src/data.js`, `game.js`):
   - **Iru sun orbs:** Upgraded on-canvas rendering to a crisp hand-inked vector Maldivian sun with radiant glow & rotating rays (keeping `Sprites.iru` untouched in the atlas). Sky Iru falls more slowly with gentle drift and a landing bounce; tapping arcs it directly into the live DOM position of `#hud-iru-pill`, which pops and flashes gold on arrival.
   - **Planting thump + dust puff:** Spring squash-and-stretch on plant placement, expanding coral-sand ground ring, circular dust puffs, micro screen-thump, and layered Bodu Beru thump audio.
   - **Spirit hit knock:** Stronger visual recoil knock (`+4.2px` kickback, tilt, hop, squash) + impact sparks on hits.
   - **Maldivian banners:** Big slammed center banners with dark lacquer stroke, gold/vermilion gradient lettering, and Thaana subtitles (`THAYYAARU!`, `FUREYTHA AN'NANEE!`, `BODU FUREYTHA RAALHEH!`, `FAHU BODU RAALHU!`, `BODU FUREYTHA!`, `ALIFAAHUGE BODU RAALHU!`).
   - **Win screen moment:** Celebratory golden sunburst rays, crest medallion, Maldivian `Kaamiyaabu! · ކާމިޔާބު` kicker, and continuous golden celebration sparkles over the goathi.

6. **Wave 1 pacing & double Iru** (`src/data.js`, `game.js`):
   - Slowed the opening Wave 1 `Kuda Fureytha` spirits (`speedMul` ramping `0.56 -> 0.64 -> 0.72 -> 0.80 -> 0.88 -> 0.94 -> 1.0` at the huge wave) and gave a gentler opening cadence (`4.5s`, `16s`, `23.5s`...) plus an earlier first sky Iru drop (`3.8s`).
   - Doubled Iru value (`+50` instead of `+25`) for every Iru pickup spawned in Wave 1 (sky, Mirihi, Valhu gift, spirit drop). Wave 2+ returns to `+25`.

## Screenshots & Comparisons

| File | Description |
| --- | --- |
| [before-after-phone-live.png](before-after-phone-live.png) | Side-by-side: Yaish's live iPhone shot (`refs/his-phone-live.png`) vs our build at `874×402 @3x` with real `safe-area-inset-left: 59px, bottom: 21px`. |
| [main-tag-comparison-844x390.png](main-tag-comparison-844x390.png) | Side-by-side at `844×390`: current `main` tag (`live-2026-12-08`) vs `pass/pvz-feel-gemini` with the exact same planted cells and Hendhunu backdrop. |
| [mockup-vs-build.png](mockup-vs-build.png) | Side-by-side: ImageGen concept mockup (`mockup-concept.jpg`) vs the live build at `874×402 @3x`. |
| [iphone-874x402.png](iphone-874x402.png) | iPhone 16 Pro landscape (`874×402 @3x`, `safe-L 59, B 21`), mid-wave with plants, spirits, flying kurumba, vector Iru sun, hover highlight, cooldown sweep, and unaffordable state. |
| [932x430.png](932x430.png) | iPhone 16 Pro Max landscape (`932×430 @3x`, `safe-L 59, B 21`). |
| [844x390.png](844x390.png) | iPhone 14 landscape (`844×390 @3x`, `safe-L 47, B 21`). |
| [812x375.png](812x375.png) | iPhone X / Mini landscape (`812×375 @3x`, `safe-L 47, B 21`). |
| [667x375.png](667x375.png) | iPhone SE landscape (`667×375 @2x`, no notch). |
| [1280x720.png](1280x720.png) | Desktop landscape (`1280×720 @1x`). |
| [portrait.png](portrait.png) | iPhone portrait (`390×844 @3x`, `safe-T 47, B 34`). |
| [huge-wave-banner.png](huge-wave-banner.png) | Dramatic Maldivian huge-wave banner (`BODU FUREYTHA RAALHEH!`) + surging wave meter. |
| [win-screen.png](win-screen.png) | Celebratory `Kaamiyaabu!` win screen moment with sunburst rays and crest. |

## Verification

All existing tests passed without modifying any test selectors:

- `node opus-test/check.mjs` — **ALL PASS** (40/40 unobstructed cells, Iru debit, seed selection, secondary controls >=30px, pause/resume & Space round-trip at `1280×720`, `844×390`, `390×844`).
- `node opus-test/check-roster.mjs` — **ALL PASS** (23 frame slots verified, unchanged non-plant/atlas images vs `plants-painted-v1`, desktop + phone full roster gameplay, Ruh lob over Kashikeyo + mid-vault Kashi-Handi hit).
- `node opus-test/check-rigs.mjs` — **ALL PASS** (7/7 rig heights/poses/tints, DPR 1 & 2 portrait backing sizes, reduced motion, 40-plant desktop benchmark: mean `3.68 ms`, median `3.70 ms`, p95 `5.60 ms`, max `6.60 ms` < `8 ms`).
- `node opus-test/check-waves.mjs` — **ALL PASS** (full campaign win with 1 Gaadiyaa cart used, Wave 1 cart-free with 1250 ending Iru, Endless Fire Land Wave 6→7, starter layout dies Wave 3, Ruh-spam dies Wave 5, empty board loses in 84s).
- `node opus-test/overnight/check-tips.mjs` — **ALL PASS** (0/19 tips over 2 lines at both `844×390` and `390×844`).
- `node opus-test/pvz-feel-gemini/capture-shots.mjs` — **ALL PASS** across all 7 viewports + symmetric `left: 59, right: 59` Safari safe-area audit (`0` bad cells, `0` page overflow, `0` console errors, `minCard >= 64×49`, `orbValue: 50`, `firstSpawnSpeedMul: 0.56`).

## Files changed

- `index.html`
- `style.css`
- `game.js`
- `src/backdrop.js`
- `src/world3d.js`
- `src/spirits.js`
- `src/audio.js`
- `src/data.js`
- `opus-test/pvz-feel-gemini/capture-shots.mjs`, `opus-test/pvz-feel-gemini/audit.json`, `opus-test/pvz-feel-gemini/report.md`, and the screenshots/comparisons listed above.

## Honest caveats & things to check on physical hardware

- **Real iPhone Safari vs Chromium CDP safe-area:** Chromium's `Emulation.setSafeAreaInsetsOverride` faithfully drove CSS `env(safe-area-inset-*)` in our tests (both asymmetric `L=59/R=0` and symmetric `L=59/R=59`), and the dark left safe-area strip prevents the Dynamic Island from ever touching a seed card. On a physical iPhone rotated the opposite way (Dynamic Island on the *right* side), the right-side HUD respects `env(safe-area-inset-right)` cleanly, while Column 7's rightmost edge runs near the right screen bezel — worth testing both landscape orientations on your actual iPhone.
- **ImageGen mockup minor artifacts:** The ImageGen mockup (`mockup-concept.jpg`) had a duplicate palm card and an extra pill artifact on the left edge (a 3rd ImageGen pass hit an upstream 503 capacity error), so those artifacts were intentionally left out of the real build, which strictly uses the 7 real plant rigs and clean safe-area bezel.
- **Portrait mode board size:** Portrait (`390×844`) keeps the existing centered 16:9 board geometry above the 4×2 thumb tray so it doesn't distort aspect ratio; the top HUD and bottom tray received the new Iru sun bank, top wave meter, and bigger packet portraits, but the middle wood bands remain.
- **Iloshi / Udhali labels on phone landscape:** To keep the top bar slim and leave a wide open sky/sea window even on narrow `667×375` phones, Iloshi and Udhali display as compact square carved icon buttons on phone landscape (with full labels on desktop/portrait and `aria-label` + feedback hints when tapped). If you'd prefer tiny text captions under those two icons on larger phones (`874+`), that's a small CSS tweak.
- **Wave 1 balance feel:** Automated `check-waves.mjs` passed cleanly with double Iru (`+50`) and `0.56× -> 0.94×` early Wave 1 spirit speeds, ending Wave 1 with generous Iru (`1250` for the scripted bot). Worth a quick human playthrough on phone to make sure Wave 1 feels easy and fun without making Wave 2 feel too trivial from leftover Wave 1 Iru.
