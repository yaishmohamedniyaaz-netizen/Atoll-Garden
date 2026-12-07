# Backdrop pass report (branch pass/backdrops)

## What I did
- Converted the six 1672x941 paintings to 1600x900 JPEGs in `art/backdrops/web/` (110-145 KB each, about 780 KB total). Script: `opus-test/overnight/convert-backdrops.cjs`. `fire-land` is gamma-lifted (0.74) and warmed a little at conversion time.
- New `src/backdrop.js` (`AtollGarden.Backdrop`) draws the painting for the wave's palette (`hendhunu`, `mendhuru`, `hulhangu`, `maghrib`, `handhuvaru`, `fireland`) first in `World3D.render`, in the same 640x360 logical space, so it stretches with the canvas exactly like the lanes. Phase changes crossfade over 1.6 s (the game had no phase blending before; it switches per wave and now fades). A painting is only faded to once it has loaded; until then the old code-drawn scenery is the fallback.
- `src/world3d.js`: when the painting is up, skip the sky/sea, palms, ground fill, coral wall, veranda base/walls, roof, posts, lantern and foreground blockouts. Lane grid, hover/error/broom highlights, threat pips, Gaadiyaas, plants, spirits, projection, hit-testing and cell math are untouched. The old per-lane clay fills and kerbs are replaced by faint dark+light chalk lines at the same z positions, so lanes still read on the sand.
- Alignment: scale 0.42, offset (-16, -12) in logical px. The painted wall foot lands on the back edge of lane 1 (y=134.6) and the painted porch-step diagonal runs beside the Gaadiyaa apron; all 40 cells sit on painted sand. Title-screen camera pan shifts the painting by up to 11 px (margin is 16).
- Fire Land: chosen mechanism is **Endless mode after victory plays on Fire Land** (every endless wave; before it alternated maghrib/handhuvaru). Button now reads "Continue: Endless Fire Land", stage label "Fire Land - Endless Night N", plus a `fireland` entry in `TIME_PALETTES`. For review without winning: open `index.html?backdrop=fireland` (any of the six keys works as an override). Brightening is baked into the JPEG; at runtime there is a faint additive ember pulse on the burning boat, the lantern, the horizon and the lava cracks, and 16 tiny drifting sparks, all kept in the sky/wall band or very faint on the sand.

## Files changed
- new: `src/backdrop.js`, `art/backdrops/web/*.jpg`, `opus-test/overnight/{shoot.mjs,convert-backdrops.cjs,crop.cjs}`, screenshots, this report
- edited: `src/world3d.js`, `src/data.js` (fireland palette, endless palette/label), `index.html` (script tag, button text; the file's line endings were normalised to CRLF on touched lines)

## Checks
- `node opus-test/check.mjs`: ALL PASS (1280x720, 844x390 touch, 390x844 touch).
- `node opus-test/check-roster.mjs`: **cannot pass as written, for reasons unrelated to scenery.** It loads `../lacquer-source-paint-proof/index.html`, which does not exist beside this worktree (it lives under `Atoll-Garden/`). Pointing it there, it then fails "Key art changed canvas size or anchor: mirihi" because the Mirihi rig on this branch differs from that old proof (I did not touch sprites or rigs). I ran a temp copy with the old-vs-new sprite comparison removed: the gameplay half (plant all seven at 1,1 / 2,3 / 2,5 / 4,4 / 1,4 / 3,1 / 3,6 with real input, Dhunburi fuse expiry, projectiles fired, no page errors, desktop and phone) passes. No assertions were edited.

## Screenshots (844x390, all seven planted, `shoot.mjs`)
`backdrop-hendhunu.png`, `backdrop-mendhuru.png`, `backdrop-hulhangu.png`, `backdrop-maghrib.png`, `backdrop-handhuvaru.png`, `backdrop-fire-land.png`, `backdrop-title.png`.

## What still looks off
- The sun and moon sit under the top-right HUD chips ("Collect Iru" / "Start Wave") on a phone; part of the disc is hidden. The painted moon is the weakest casualty.
- Sand is smooth and the painting is a flat front view while the lanes are perspective, so the chalk lane lines are the only perspective cue; they are faint on bright sand (hendhunu, mendhuru) and look slightly stuck-on.
- Gaadiyaa carts are the old 3D sprites and look a bit large and un-painted next to the painted porch; they sit right of the step edge but the top cart nearly touches it.
- Fire Land sand is a muddy brown; the lava cracks in the painting fall mostly outside the lane area. Embers are subtle by design.
- Rain (hulhangu) is the existing streak overlay; I did not check it against the painted rain. Hendhunu/mendhuru use similar orange/yellow sand to the Iru sun orbs, which are slightly harder to spot than on the old brown ground.
- Phone-portrait (390x844) works, but the board is small; the painting is stretched with the canvas like everything else.
- Vertical stretch on 844x390 (canvas 758x390 for a 640x360 space) is about 8% non-uniform, same as the rest of the game.
