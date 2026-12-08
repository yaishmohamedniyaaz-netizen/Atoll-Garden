# Faces pass for Yaish

Review on `pass/faces`. The before rows use the `pass/overnight` starting commit `6f05307`. The retouched paintings and rebuilt rigs are in `39a1749`.

## Phone review

- [All seven plants on the board, 844×390](faces-board.png). Captured in headless Chrome on Hendhunu. The capture fixture holds the Mirus and Dhunburi fuses at planting so both are in the same shot.
- [Main tag comparison, two 844×390 panels](faces-board-comparison.png). The left panel draws the original `plants-painted-v1` plant sprites from `957e3ad`. The right draws this pass. The yard, camera, cells, and HUD are the same in both panels. The tagged plants predate the overnight rigs, so their bodies differ too.
- [Plant lineup](faces-lineup.png) and [spirit lineup](faces-spirit-lineup.png). Each shows the overnight and face-pass rigs in matched idle poses at 4× and actual game-pixel scale.

Ruh's grin, Kashikeyo's clenched teeth and Dhunburi's eye shapes carry best on the board. Bilamagu's near eye winces and the pucker reads mainly from the mouth shape. Mirihi's cheeks, Banbukeyo's cheek folds, and the smaller spirits' teeth read more clearly at 4×. Bodu's tusk and Foolhu's tiny mouth are the softest changes at 1×. I checked the phone-sized output in Chrome. A physical-phone art check is open.

## Expression and motion

Ruh's grin widens with the throw and relaxes during recovery. Kashikeyo squeezes its eyes in the hit-flash pose. Dhunburi's cream eyes widen and grow taller as its fuse burns down, with the existing jitter and fuse shrink. The other new eyes use the existing blink timing. Kuda opens and closes its button eye while the drawn wink defines the expression. Githeyo Mirus uses its original scowl.

The built-in image editor received each original painting as the edit target. The common prompt asked to change only the expression inside the existing face and keep the body, silhouette, ink, colours, pose and crop. I composited the selected face areas back into their original paintings and retraced them with `paint2rig`. The second edit tightened Bilamagu's lips within its profile and gave Vigani a larger off-centre pupil. At 4×, the rebuilt idle silhouettes had 99.92–100% overlap with the overnight rigs by alpha-mask intersection over union. Mirus rendered pixel-identically in the idle lineup.

| Character | Face direction used in the edit |
| --- | --- |
| Mirihi | Sleepy and happy, half-lidded curved eyes, an upturned smile and warm cheeks |
| Dhivehi Ruh | One arched brow, larger right-looking eyes and a cocky, asymmetric grin |
| Kashikeyo | Heavy flat brows, narrow squints and a broad clenched tooth band |
| Bilamagu | One squeezed eye, one eye pulling inward, and enclosed sour lips with a small dark opening |
| Banbukeyo | Kind lower lid folds, cheek wrinkles and a calm smile |
| Dhunburi | Uneven anxious brows, wide cream eyes, a wobbly mouth and a sweat drop |
| Kuda Fureytha | Button eye, sideways wink and a single-fang grin |
| Kashi-Handi | Sharp triangular eyes and a short crooked snarl |
| Foolhu Dhigu Handi | Heavy deadpan lids, tiny pupils and a hollow oval mouth |
| Vigani | Uneven eyes, a large pupil looking toward the plants and a small sideways gasp |
| Safaru Kaiydha | Low crescent eyes and a sly closed smile |
| Santhi Mariyambu | Dark sockets and a lopsided stitched smile |
| Bodu Fureytha | Heavy squint and an underbite with a blunt tusk |

## Changed files

Each painting and its part-mask JSON is under `art/paintings/`.

| Painting | Part mask | Rebuilt rig |
| --- | --- | --- |
| `mirihi-3.png` | `mirihi.json` | `src/rigs/mirihi.js` |
| `ruh.png` | `ruh.json` | `src/rigs/ruh.js` |
| `kashikeyo-1.png` | `kashikeyo.json` | `src/rigs/kashikeyo.js` |
| `bilamagu-1.png` | `bilamagu.json` | `src/rigs/bilamagu.js` |
| `banbukeyo-1.png` | `banbukeyo.json` | `src/rigs/banbukeyo.js` |
| `dhunburi-2.png` | `dhunburi.json` | `src/rigs/dhunburi.js` |
| `kuda-fureytha-1.png` | `kuda-fureytha.json` | `src/spirit-rigs/kuda_fureytha.js` |
| `kashi-handi-1.png` | `kashi-handi.json` | `src/spirit-rigs/kashi_handi.js` |
| `foolhu-dhigu-handi-1.png` | `foolhu-dhigu-handi.json` | `src/spirit-rigs/foolhu_dhigu_handi.js` |
| `vigani-1.png` | `vigani.json` | `src/spirit-rigs/vigani.js` |
| `safaru-kaiydha-1.png` | `safaru-kaiydha.json` | `src/spirit-rigs/safaru_kaiydha.js` |
| `santhi-mariyambu-body.png` | `santhi-mariyambu.json` | `src/spirit-rigs/santhi_mariyambu.js` |
| `bodu-fureytha-body.png` | `bodu-fureytha.json` | `src/spirit-rigs/bodu_fureytha.js` |

- `tools/paint2rig/trace.mjs` adds paint under a marked moving face part so the grin can stretch. `tools/paint2rig/paint2rig.mjs` carries the optional hit squint through to `src/paint-rig.js`. `src/ruh-acting.js` drives the grin from the existing throw timer.
- `opus-test/overnight/faces-report.md`, `faces-board.png`, `faces-board-comparison.png`, `faces-lineup.png` and `faces-spirit-lineup.png` are the review files.

## Checks

- `node opus-test/check.mjs` passed.
- `node opus-test/check-roster.mjs` passed.
- `node opus-test/check-rigs.mjs` passed. The 40-plant desktop render peaked at 6.2 ms per sampled frame callback against the 8 ms limit.
- `node opus-test/check-waves.mjs` passed, including the wave 5 win, endless through wave 7, and the three loss cases.

The interaction, roster and wave reruns used private local Chrome debug ports to isolate them from the parallel UI tests.
Additional visual checks covered blinking and each roster rig's action poses with normal and reduced motion. The three new action expressions were inspected in the pose render.
