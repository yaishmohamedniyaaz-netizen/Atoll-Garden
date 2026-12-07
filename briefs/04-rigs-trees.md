# Brief 04: Bilamagu, Banbukeyo and Kashikeyo rigs (Gemini)

Start from `art/rig-base`. New branch: `pass/rigs-trees`. Work in the main Atoll-Garden folder. Read `AGENTS.md` and `STYLE.md` first. Codex works in `../Atoll-Garden-rig-system` at the same time; don't touch that folder.

## Build

Make three new files, one per plant: `src/rigs/bilamagu.js`, `src/rigs/banbukeyo.js`, `src/rigs/kashikeyo.js`.

- Copy the structure of `src/rigs/ruh.js`. Build from the `AG.RigKit` helpers and register with `AG.RigKit.register(id, {...})`, including `name`, `height`, `box`, `draw`, `demo` and `loop`.
- Add each file to `index.html` and `tools/rig-gallery.html`: after `rig-kit.js`, before `rig.js`.
- Don't edit `rig-kit.js`, `rig.js` or `ruh.js`. If you need a new helper, put it in your plant file.
- Follow the table in `STYLE.md` for each plant's shape and game hooks. Each plant's `demo` must show idle, its action, and hit. Kashikeyo also needs its two damage stages.

## Process

One plant at a time. Draw it, open `tools/rig-gallery.html`, take a screenshot, and compare it with Ruh: same line weight, same 3-tone shading, same eye style, and it must read in the 2x true-size row. Fix it, then move to the next plant.

## Report

As `AGENTS.md` says, plus a rig-gallery screenshot and a frame strip (or a short clip) of each plant's action. Plant all seven in the same cells as `opus-test/check-roster.mjs`. Do not call it finished.

Claude is drawing Githeyo Mirus, Dhunburi and Mirihi at the same time on `pass/rigs-fruits`.
