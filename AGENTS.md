# How to work on Atoll Garden

Yaish owns this game and approves all art. Nothing is finished until he says so. Do not publish, deploy or push unless he asks.

## Before you change anything

Work on a new git branch called `pass/<short-name>`. Do not make copy folders like `lacquer-*-proof`; use git branches (or a git worktree, when a brief says so). Commit when you start and when you stop.

`main` holds the last approved state and is tagged. Never commit to `main` or move a tag. Yaish merges.

Read the brief you were given (usually a file in `briefs/`). Change only what it names. If you think something else needs fixing, write it in your report instead of doing it.

## Art rules

- Plants follow `STYLE.md` (approved Dec 7, 2026): flat cartoon shapes with an ink outline, part-based motion, and a shape that shows the plant's job. `src/rigs/ruh.js` is the reference.
- If `art/targets/` has an image for the thing you are working on, match that image. Do not match your own idea of the style.
- When asked to adjust art (size, lean, colour, position), edit the existing art. Make new art only when the brief says "new art".
- Judge art on the board in a phone landscape screenshot (844x390), not on a close-up sheet. A beautiful sprite that looks pasted onto the yard has failed.
- The world comes before the characters. Do not make plants more detailed than the yard around them.

## Checks

Run `node opus-test/check.mjs` and `node opus-test/check-roster.mjs`. Both must pass. Passing tests only means the game still works; it does not mean the art is right.

## Report

Give Yaish: one 844x390 screenshot of your result next to the same shot of the current tag on `main` (same planted cells, same background); the list of files you changed; and anything you are unsure about. Do not call it finished.

## Who does what

- Claude (Yaish's chat): orchestrator and art director. Writes the briefs, keeps `STYLE.md`, and checks results against it.
- Gemini in Antigravity: draws plant rigs and builds art passes.
- Codex: builds systems and tests, and reviews work it did not build. It points out problems; it does not fix them in the same pass.
- Image generation: only for quick concept sketches when a brief asks; never as in-game plant art.

## Animation work (including Claude)

Start with the game state in `game.js` and the current timers in `src/data.js`. Older art briefs can describe retired mechanics. For example, Mirus now consumes itself after a one-second fuse. It does not fire two projectiles.

1. Reproduce the problem. Open `tools/rig-gallery.html?lab=kuda_fureytha` or replace the ID with any registered character. Use the pose buttons, the scrubber and ±1 frame. Compare the large view with 1×. Check reduced motion. For contact with another actor, use the real board at `index.html?tuner` and the fixture in `opus-test/check-motion.cjs`.
2. Identify the event that owns timing. Preserve the gameplay deadline. Set anticipation from the remaining time and recovery from elapsed time. For example, `contactIn` is seconds until a melee bite, corrected for slow. On damage, `attackAnim` starts at `Motion.release` with contact strength 1. Clear anticipation when the target disappears. A projectile that has already launched needs recoil at time zero. Do not run another wind-up after launch.
3. Try the smallest change. Tune `src/motion.js` profiles for weight, anticipation, fall length or idle rhythm. Change `PLANT_IDLE` in `src/data.js` for sway and tilt. A shared math change affects the whole cast. Retest light and heavy actors before keeping it. Reuse the existing actor-specific driver when changing only one character.
4. Check at 844×390 with the same actors and camera before and after. Scrub the frame before, on and just after contact. Verify pause, fast-forward, reduced motion, stacked attackers, adjacent lanes and reset. Keep the same HP, cost, cooldown, collision and score unless the brief changes gameplay.
5. Run the checks below. Report baseline commit, changed files, clips/screenshots, failures and unverified devices. Keep the branch local until Yaish requests a push.

### Add a character in layers

- Register its gameplay definition and an approved rig. Load the rig in both `index.html` and `tools/rig-gallery.html`. Avoid hand-editing generated path data. The motion lab discovers registered IDs. New characters inherit the neutral profile without a new game loop.
- Painted plants get sway, breathing, blink on marked layers, hit tint and weighted recoil. A generic action needs a real timer, duration in seconds, and body or part transforms in the rig config. Use `cue: "flick"` on an instant release, `cue: "bloom", prepare: 0.32` on a producer, or the existing countdown mode for a fuse. Reserve a new `src/<id>-acting.js` for a distinct action. Return null at rest to retain cached idle frames. Use `ruh-acting.js` for a staged release and `kaashi-acting.js` for persistent damage.
- A painted spirit with no special driver gets the shared gait, strike, recoil and defeat automatically. For a custom layer, load a file after `src/spirits.js`. Example for an existing part named arm:

```js
window.AtollGarden.registerSpiritDriver("your_id", {
  stepLen: 0.30, lean: 0.14, lunge: 2, atk: { arm: { angle: -0.36 } }
}, (actor, t, pose, beat) => {
  // Add to the existing attack on this part. Angles are radians.
  const arm = pose.parts.arm ||= {};
  arm.angle = (arm.angle || 0) + 0.08 * beat.s;
});
```

- Use the real part IDs. A full foot plant needs authored leg pivots and gait dimensions in `src/spirits.js`. Keep a root anchored at the feet. Use rig pixels for offsets and world tiles for travel. Use the existing planted-walk solver for segmented legs. Never duplicate the solver for a new personality.
- Let simulation events start short-lived effects. Keep drawing read-only, use elapsed simulation seconds, sort at the lane's depth, and expire on update and reset. See `src/mirus-fx.js`. Treat lethal, surviving and damage-over-time events separately. No per-frame random draws for new effects, browser timers, or global screen flashes. Respect reduced motion.
- For new actor-specific timing, add a gallery loop or named poses and one test for the event. The gallery is a synthetic preview. Confirm gameplay behavior on the board.

### Fast validation

Run `node opus-test/check-motion.cjs` with Playwright available and a browser installed. Set `ATOLL_CHROME` to a local Chromium executable when needed. It exercises the gallery and steps the actual game. Run the two existing checks above too. They launch Windows Chrome by default. If the old `plants-painted-v1` tag is missing, set `ATOLL_BASE_REF` to the exact pre-change commit for the roster comparison and disclose that substitution. Read the final output for ALL PASS. The old harness can exit with status zero after an error.

### Board interaction and game flow

- Input is in CSS pixels. Keep the carried preview at the pointer, 30 CSS px above it on touch. Scale only its artwork. A scale on the translated parent also scales its position. A drag owns hover until drop or cancel. Never run a second hover or tap path for the same pointer.
- Convert coordinates once with `getCanvasPixelPoint`. Both hover and release use `World3D.dragTarget`. Only touch drags remember the previous tile at internal seams. Columns and rows settle independently. Keep off-board drops empty, jumps immediate and taps exact. Use `AG.placementIssue` for the preview and the purchase. Check that the selected tool returns to a packet the player brought.
- Run `node opus-test/check-touch.cjs` with Playwright. It sends real browser touch events to a phone in both orientations and a landscape tablet. For the older mouse and touch test, set `SLOTS=99` before running `node opus-test/check-drag.mjs`. It writes screenshots. Keep generated proof images out of source commits. Also test a physical phone when available.
- Use `tickAftermath` for visuals that must survive the final kill. Pause stops their clocks. A new game clears them. Do not delay the next spawn, award a second defeat or change recharge to keep a visual alive.
- `node opus-test/check-waves.mjs` tests balance with all slots enabled. At eb07550 the mixed garden spent zero carts and the 20-Ruh garden won, outside the two target ranges. Keep those assertions intact when investigating balance. The campaign currently features Kuda, Santhi, Foolhu and Safaru. The gallery also includes unused actors.

### Character concepts

Start in [CHARACTERS.md](CHARACTERS.md). Open `tools/plant-studies.html` for the side-by-side motion preview and the editable prompt builder. Use the actual approved model as the identity reference. Botanical photographs guide only the parts Yaish requested. Test a variant in isolation before changing the default roster. Run `node opus-test/check-studies.cjs` with Playwright and the browser setting described above.

## Sound and listening tests

- Use the existing `AtollGarden.Audio.play…` event at the gameplay contact. Keep gameplay clocks independent of audio decoding. Review decisions belong to Yaish.
- A comes from the original methods in `src/audio.js`. B comes from the matching recipe in `tools/sound/build.py`. Give new variants stable method and argument IDs. Keep a single event for layered actions and test the combination in both modes. The original Mirus stack includes Dhunburi even when the separate Dhunburi pick is B.
- Rebuild with `python tools/sound/build.py` from the root using NumPy, SciPy and FFmpeg with libmp3lame. Commit the generated `src/sound-bank.js` with the recipe. Avoid hand-editing encoded clips. The decoder in `src/sound.js` expects the headerless MP3 settings and trims the encoder delay.
- Review `tools/sound-room.html`. A captures one procedural take per page session. Solo level matching uses the strongest 100 ms window with a gain cap. Scenes play at authored levels. Try overlapping impacts, short UI taps, quiet passages, rush transitions, mute and restore. Check phone speakers and headphones before approval. The scenes are scripted examples. Some older spirit variants are outside the current five waves.
- Run `node opus-test/check-sound.cjs` with Playwright. Use `ATOLL_CHROME` for an alternate Chromium binary. Build a portable page with `python tools/sound/standalone.py ../Atoll-Sound-Room.html` and pass that file to the same test as an optional argument. The standalone page exports choices. The in-project reviewer also launches the game with the selected IDs in the URL.
- Default review build uses B. Append `?sound=original` to compare the complete previous design or `?previous=Plant,ReefPop` to retain particular A cues. Keep user review JSON out of Git unless specifically requested.
- The V2 backups in `tools/listen.html` and `tools/atoll-review.mp3` compare V1 and V2, separate from the original vs V2 interactive room. See `SOUND-V2.md` for measurements. Keep the initial tap distinct, reserve long low tails for major events and test the composite scene before adding layers.

## V3 default
The game now uses the original procedural library as the base, with selective edits gated by Audio.refined. Preserve both versions of Santhi's original playWitchCackle. Use ?sound=original for the unedited procedural mix and ?sound=v2 for the V2 bank. The V2 room still auditions original versus V2, and its custom mixes remain independent of V3. Reference PVZ for timing and contrast only.

## Playing through a balance change

Use the seven-slot bank a player actually has as well as the all-seed control. Open Play-New.html for Dhiggaa and Kattala. With Chromium available, run the following from the repo root.

- `node opus-test/check-flow.cjs` uses Playwright and touch input. Set PROOF to a writable output prefix for screenshots. It checks frozen prep, cancel, seed swaps, Iru swipes and wave launch.
- `node opus-test/check-waves.mjs --six` plays the study roster with the six-slot stress test. Swap Kattala for Bilamagu, Kaashi for Banbukeyo and the producer packet for Dhunburi. Existing producers keep generating Iru.
- `node opus-test/check-waves.mjs` plays the full-bank control, a basic layout, Ruh spam and an empty yard. Optional `--shots` overwrites the two tracked wave proofs. Review those separately from the gameplay diff.

Compare Iru, lost plants and Gaadiyaa by wave. The scripted player collects every drop, responds in 0.3 seconds and knows the spawn order. A scripted win alone does not establish the difficulty for a new player.

## Adding a crossing

The title screen lists Goathi, First Light, Reef Run and Moon Tide. Open `index.html` for Goathi, or add `?island=dawn`, `?island=reef` or `?island=moon`. The older `?reef` link still works. Goathi uses the original five-wave schedule in `src/data.js`. Its first wave pays 25 Iru every eight seconds after the initial drop. Later waves use the configured interval.

The title is the beach itself. Keep the Thaana heading live in `index.html`, with the font bundled locally so the vowel marks stay intact. The four blank planks belong to one transparent painting, `art/menu/dhoni.webp`. The primary action occupies the top plank. A direct link moves that mode to the top. Check the other three planks and the saved score positions after changing art or labels. Keep the book and life ring in the left and right halves of `art/menu/beach-tools.webp`. Match the two background orientations separately.

`src/landing.js` draws the real plant and spirit rigs from the existing game loop. A standing spirit needs both `wx` and `walkDist` for valid foot positions. Preview actions must leave the game state unchanged, respect reduced motion and never delay a launch. Run `node opus-test/check-landing.cjs` for the menu. Use `PROOF=../landing` for review screenshots. Test touch, Enter, focus after closing the book, direct links and starting one mode from another mode's bookmark.

1. Register the route in `src/islands.js` and its short description in How to Play. Change mode through `AG.selectCrossing`. Read the current bank and save key at launch. Keep the original campaign intact when substituting enemies. Use the shared wave constructor for short runs, a fixed bank only for lessons, and the existing campaign for roster variations. Reuse one game loop. Keep campaign saves separate from trials. Test returning to the title and restarting from victory and defeat.
2. Load any extra actors before the route reads their definitions. The reef cast uses `src/reef-runners.js`. For a new wave, order spawns by time, use zero-based lanes, and place the surge flag before the last group. Preserve boss entrances. Check actual damage and counters with the normal seven packets.
3. Choose terrain once in `setupWave`, after clearing or carrying over the garden. Preserve occupied plots. Validate placement in `AG.placementIssue` and draw the same cells in `src/world3d.js`. Keep drops inside open lanes. Simulate changes on the game clock and freeze cosmetic motion when reduced motion is active.
4. Run `node opus-test/check-islands.cjs` for six screen sizes, input, terrain, Iru, saves and route endings. The transition checks skip combat. Also run `node opus-test/check-waves.mjs --seven` for the default campaign, the six-slot stress test, and the full-bank control. Confirm a new route is winnable through real combat and that an empty garden loses. Compare the same initial layout with slower play before adding enemies or raising income.
