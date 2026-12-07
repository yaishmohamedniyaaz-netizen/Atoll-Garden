# Brief 02: rebuild the three trees and fix plant sizes

Start from `main`. New branch: `pass/trees-v2`. Read `AGENTS.md` first.

## What Yaish wants (Dec 7, 9:09 pm)

The painted Dhivehi Ruh and Bilamagu no longer look like a coconut palm or a bilimbi tree. They are too twisted and too HD, and they look out of place. He wants the Plants vs. Zombies feel back and the original features kept. His pick for the trees: "Pixel kinda base and aesthetic with a bit of ink and eyes." The fruits should be smaller and the trees taller. Sizes don't have to be real-world, but they should make sense.

## Build

Redraw Dhivehi Ruh, Bilamagu and Banbukeyo as code-drawn sprites in `src/sprites.js`, the way the Dec 7 ink versions were made. Keep every pose frame they have now (same frame count, same ground anchor, same ability poses). Stop using their painted cutouts, but keep the image files.

- **Base and look:** the Dec 6 pixel originals (column 1 in `art/targets/tree-versions.png`, close-ups in `art/targets/original-pixel-roster.png`; code in `lacquer-alignment-proof/src/sprites.js`). Chunky, round, friendly shapes, a clear silhouette, bright but not neon colours, flat colour steps instead of smooth gradients, a face on the plant. Draw at the same sharpness as the painted fruits. Do not make blurry upscaled pixels.
- **A bit of ink:** a thin dark outline like the Dec 7 ink versions (code in `lacquer-eye-glint-proof/src/sprites.js`).
- **Eyes:** the bead eyes from column 3: small black dots, a tiny white glint, short brows. No eye whites, no pupils.
- **Species, so each tree reads at a glance:**
  - Dhivehi Ruh (coconut palm): slim, grey, ringed trunk with a gentle curve, not twisted, not orange, no roots showing. Feather-shaped fronds and a coconut cluster under the crown.
  - Bilamagu (bilimbi): short trunk that splits into a few upright branches, leaves bunched at the branch tips, and bunches of small green cucumber-shaped fruit hanging straight off the trunk and thick branches. It must not look like broccoli or like Banbukeyo.
  - Banbukeyo (breadfruit): round crown of big lobed leaves and large round, green, bumpy fruit. Keep the little white tern.

## Sizes

Height above the ground, measured against the flower (Mirihi = 1.0):

| Plant | Now | Target |
|---|---|---|
| Githeyo Mirus | 1.05 | 0.75 |
| Dhunburi | 1.02 | 0.80 |
| Kashikeyo | 1.14 | 0.85 |
| Mirihi | 1.00 | 1.00 |
| Bilamagu | 1.24 | 1.40 |
| Banbukeyo | 1.29 | 1.65 |
| Dhivehi Ruh | 1.40 | 1.80 |

Shrink the painted fruits by scaling only; do not repaint them. Keep tree crowns no wider than one cell (Banbukeyo may be 1.1). Keep the palm slim. A spirit walking in the lane behind a tree must still be easy to see.

## Do not touch

Mirihi's art, the fruits' art (scale only), the yard, HUD, camera, spirits and gameplay.

## Report

Do the checks and the report from `AGENTS.md`. Plant all seven in the same cells as `opus-test/check-roster.mjs` (Mirihi 1,1 · Ruh 2,3 · Kashikeyo 2,5 · Bilamagu 4,4 · Mirus 1,4 · Banbukeyo 3,1 · Dhunburi 3,6). Also give a 4x close-up of the three trees, plus one screenshot with a spirit walking behind the palm. Do not call it finished. Yaish decides.
