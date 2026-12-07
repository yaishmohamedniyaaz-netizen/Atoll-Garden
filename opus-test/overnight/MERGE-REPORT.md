# Overnight integration: pass/overnight

Base: pass/paint-pipeline. Merged in order: pass/kurumba-lobber, pass/backdrops, pass/paint-pipeline-round-2.

## Note on the brief
pass/paint-pipeline does NOT contain the painted spirit rigs (src/spirit-rigs, src/spirits.js) or the painted
Bilamagu/Banbukeyo rigs. Those are on pass/paint-pipeline-round-2 (AG-pipeline worktree). To get "painted plants +
painted spirits" I merged that branch as well. Without it spirits drew as old pixels and Bilamagu/Banbukeyo were old art.

## Conflicts and resolutions
- src/rigs/ruh.js (kurumba vs paint pipeline): kept the pipeline structure (prepared trunk/fronds, shared `blink`,
  `drawRuh(ctx,x,y,scale,pl,t,quiet,k)` with hit tint supplied by `RigKit.register`) and ported in the kurumba
  stack, `drawCoconut` (exported for projectiles), gripping frond, windup/throw pose with `grab`/`follow`, and the
  raised trunk. Dropped kurumba's own blink and explicit hit-tint argument.
- src/world3d.js plant draw: kept the pipeline rig-or-sprite branch; the kurumba side only had the older one-liner.
- src/world3d.js (round-2): kept backdrop-aware drawing, added the painted spirit defeat-fade block.
- opus-test/check-roster.mjs: kept the approved-board baseline flow; added kurumba `--capture-kurumba` mode and
  `verifyKurumba` after gameplay; roster label "KURUMBA LOBBER". Dropped kurumba's `--paint-baseline` shortcut.
- index.html (round-2 vs backdrops): kept both. Order: rig-kit, paint-rig, rigs (ruh, mirus, dhunburi, mirihi,
  kashikeyo, bilamagu, banbukeyo), rig.js, backdrop.js, spirit-rigs, spirits.js, world3d.js.
- opus-test/cdp.mjs: round-2 version taken, `BACKDROP=<name>` env var re-added for `?backdrop=`.
- backdrops, data.js, game.js merged without conflict.

## Integration fixes
- Ruh rig box widened 72 -> 88 px: the kurumba stack was clipped on the right edge of the atlas still
  (check-roster "Broken frames/tints: ruh").
- check-rigs.mjs: ruh expected height 75.6 -> 80.4. check-rigs measures the full bounding box (includes the sand
  mound below the anchor); kurumba's own check measures 75.6 above the ground and still passes (75.75).

## Check results (final tree)
- opus-test/check.mjs: ALL PASS
- opus-test/check-roster.mjs: ALL PASS (includes kurumba lob, rebound, refill, vault-aim checks; no
  ../lacquer-source-paint-proof needed, baseline is the plants-painted-v1 tag)
- opus-test/check-rigs.mjs: ALL PASS on 2 of 3 runs; the third failed only the known flaky 8 ms max-frame assertion
  (max 8.00 ms).
- Kurumba tests: kurumba-scene.mjs is run by check-roster.

## Screenshots (844x390, opus-test/overnight/)
- final-plants.png: all seven planted (Mirihi 1,1 / Ruh 2,3 / Kashikeyo 2,5 / Bilamagu 4,4 / Mirus 1,4 / Banbukeyo 3,1 / Dhunburi 3,6)
- final-spirits.png: wave walking in
- final-spirits-throw.png: Ruh mid-throw at a spirit in lane 3 (kurumba in the air)
- final-fireland.png: ?backdrop=fireland with plants and spirits
- final-maghrib.png: ?backdrop=maghrib with plants and spirits
Tools: `node opus-test/board-shots.mjs plants|spirits|wave|throw out.png [ms]`, `BACKDROP=fireland` env var.
