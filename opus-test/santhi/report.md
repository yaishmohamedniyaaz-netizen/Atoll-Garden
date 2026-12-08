# Santhi Mariyambu · second reference

Santhi now faces left in a three-quarter walk, with a stooped shoulder, an ashen face, crooked teeth, and grey-black locks around both eyes. The 1254×1254 painting uses a bright red V-neck libaas and a tan gunny sack. The traced rig is 64 game pixels tall, beside Foolhu’s 66.

- [Painting beside Yaish’s second reference](painting-vs-reference-2.png)
- [Walk strip](strip.png) · [Painting and rig match](santhi_mariyambu-match.png) · [Blink and armor-loss poses](santhi_mariyambu-poses.png)
- [874×402 board](board-874x402.png) · [844×390 comparison against tagged main](board-comparison-844x390.png)

The board comparison uses the same seven planted cells, Hulhangu backdrop, and a controlled Wave 2 spawn in lane four. The baseline is the tag on local main, `live-2026-12-08b`, which has older cart art.

The widened cuts take the ink outline with each leg. I inspected the walk, rush, and freeze rows for flecks between the legs. The strip’s fixed top margin clips a few pixels of hair in the highest frames. The loose foreground lock sways and the crown forms the static silhouette. At board size the far eye is partly under hair and the stencil reads as marks. Art review is pending. The static help line in `index.html` still describes the first repaint.

`check.mjs`, `check-roster.mjs`, and `check-rigs.mjs` passed. The slowest sampled frame was 5.20 ms. Both blink parts registered and the armor hook hid and dropped the sack separately.

## Files changed

- `art/paintings/santhi-mariyambu-4.png` and `art/paintings/santhi-mariyambu.json`
- `src/spirit-rigs/santhi_mariyambu.js` and the Rashu Foiy entry in `src/data.js`
- The six linked review images and this report under `opus-test/santhi/`
