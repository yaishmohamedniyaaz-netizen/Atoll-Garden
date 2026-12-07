# Brief 03: the rig system (Codex)

Read `AGENTS.md` and `STYLE.md` first. Gemini works in the main Atoll-Garden folder at the same time, so work in your own git worktree:

`git worktree add ../Atoll-Garden-rig-system -b pass/rig-system art/rig-base`

Work only in that folder. This is code only: do not draw plants or change how any plant looks.

## Goal

Make the part-based plant rigs (`src/rig-kit.js`, `src/rigs/*.js`, `src/rig.js`) a solid part of the game.

1. **Seed cards:** rig portraits are now a nearest-neighbour downscale of a still frame, so they look jagged. Draw each card portrait from the rig with smoothing, at the card's real pixel size (respect `devicePixelRatio`). Do the same for the almanac (Foth) if it shows plant frames.
2. **Placement ghost:** draw rigged plants' ghost from the rig (semi-transparent), not from the still frame.
3. **Reduced motion:** when the existing `quietPlants` media query matches, pass a `quiet` flag into every rig's `draw`, so rigs can skip idle sway and blinks (actions still play, smaller). Add the flag to `ruh.js` as the example.
4. **Hit flash:** make sure every rig gets its tint from `pl.hitFlash`, and that each still frame's `flash` field is a real white-tinted canvas.
5. **Tests:** add `opus-test/check-rigs.mjs`. For every registered rig: draw idle and every `demo` pose without errors; measure the drawn height (alpha bounding box) and compare it with the size table in `STYLE.md` (within 6%). Plant all seven at 1280x720 and 844x390 and save screenshots. Keep `check.mjs` and `check-roster.mjs` passing; if `check-roster.mjs` breaks only because rig frames replaced atlas frames, update that assertion and say so.
6. **Performance:** with 40 plants on the board, frame time must stay under 8 ms on desktop. If it doesn't, cache each plant's static parts.

## Don't touch

The look of any plant in `src/rigs/*.js` (wiring changes only), the yard, the HUD, the camera and gameplay.

## Report

As `AGENTS.md` says, plus the test output and the frame-time numbers. Do not merge.
