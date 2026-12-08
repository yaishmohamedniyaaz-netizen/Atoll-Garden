# Santhi Mariyambu art pass

Yaish’s photo guided the raised shoulder, hidden face, black curls, faded red libaas, and purple-stenciled gunny sack. The 1254×1254 painting is traced at 48 game pixels. Six moving parts attach to the body, and the sack comes off when her armor breaks.

- [Painting beside Yaish’s photo](painting-vs-reference.png)
- [Painting and traced rig](santhi_mariyambu-match.png) · [Walk and armor-loss poses](santhi_mariyambu-poses.png)
- [874×402 board against the pre-pass commit](board-comparison-874x402.png) · [844×390 board against the tag on local main](board-comparison-844x390.png)

Both board comparisons use Hulhangu, the same seven planted cells, and a controlled Wave 2 spawn in lane four. The baselines are `44fa0c4` at 874×402 and `live-2026-12-08b` at 844×390. The older tag has different cart art.

At phone size, the stencil reads as faded marks. Yaish’s review is pending on how closely the silhouette matches the photo. The Almanac and wave badges still draw their legacy atlas portraits.

A breadfruit hit dropped and hid Santhi’s sack in a gameplay check. The full armor harness then reached an existing Bodu assertion that expects the club to drop with the remaining armor. The pre-pass armor table also lists only Bodu’s armor plates for that drop.

`check.mjs`, `check-roster.mjs`, and `check-rigs.mjs` passed. The rig check’s slowest sampled frame was 6.50 ms.

## Files changed

- `art/paintings/santhi-mariyambu-3.png` and `art/paintings/santhi-mariyambu.json`
- `src/spirit-rigs/santhi_mariyambu.js` and the Santhi driver in `src/spirits.js`
- `src/data.js` and `index.html`
- The five review images linked above and this report
