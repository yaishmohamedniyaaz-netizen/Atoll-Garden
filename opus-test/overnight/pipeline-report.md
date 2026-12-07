# Paint pipeline review

## Phone board

[844×390 board](pipeline-board.png) · [Approved tag on the left, this pass on the right](pipeline-board-comparison.png)

Both shots use the seven cells in `check-roster.mjs` and the same yard, camera and board time. The approved side is `plants-painted-v1`, the latest tag reachable from `main`.

## What works

- Merged `pass/rig-system` into `pass/paint-pipeline` at `fea8565`. The merge brings in rig portraits, placement ghosts, reduced motion and the rig harness.
- [paint2rig](../../tools/paint2rig/README.md) takes one painting and a small mask/pivot config. It writes an `AG.RigKit` module, a painting comparison and a pose strip. VTracer paths supply each moving piece. The runtime keeps the face on the body, supports delayed sway and blinks, and reads the existing action and hit timers. Configuring another plant or monster still takes mask and pivot placement. Monster-specific state wiring would happen at its draw caller.
- The three production traces got a second pass with more conservative added ink and narrower eye masks. The outline gain was tuned per asset because all three paintings already carried brown ink. The source/trace columns below use silhouette intersection over union and mean RGB error over the sprite union on a 0–255 scale.

| Plant | Source | Silhouette overlap | Mean RGB error | Proof |
| --- | --- | ---: | ---: | --- |
| Mirihi | `mirihi-2.png` | 95.4% | 19.1 | [Match](mirihi-match.png) · [Poses](mirihi-poses.png) |
| Dhunburi | `dhunburi-2.png` | 95.9% | 15.0 | [Match](dhunburi-match.png) · [Poses](dhunburi-poses.png) |
| Kashikeyo | `kashikeyo-1.png` | 94.6% | 17.0 | [Match](kashikeyo-match.png) · [Poses](kashikeyo-poses.png) |
| Mirus proof | `art/targets/mirus-painting-2-face.png` | 87.7% | 30.4 | [Painting, new trace and current rig](mirus-match.png) · [Poses](mirus-poses.png) |

The Mirus trace has 94.4% silhouette overlap and 25.8 mean RGB error against the current rig. The generated outline is closer to the current rig's heavy ink than to the painting's edge. Some highlight edges are simplified. The game uses the existing Mirus vector art and fuse pose, with its neutral paint cached at board scale.

To rerun Mirus without overwriting the live rig, run from the repo root.

```sh
node tools/paint2rig/paint2rig.mjs art/targets/mirus-painting-2-face.png art/paintings/mirus.json --rig-dir opus-test/rig-output/paint2rig --compare-existing src/rigs/mirus.js
```

## What to look at

- **Mirihi.** The three flowers are visible on the board, although the shortest one can read like a yellow dot. The long fall of the leaf mound makes this the widest of the new plants at about 55 logical pixels. Check whether the friendly painted smile fits the rest of the roster.
- **Dhunburi.** The fold and coir cross read well even at phone size. The fuse shortens by squashing toward its base, so its final pose looks a little flattened. The tie has more fine detail than the yard.
- **Kashikeyo.** The weight and low crown read on the board. The thinnest serrations round off during tracing. The damage poses snap away the two outer wedges and leave a blunt exposed edge. The painting has enough detail to identify the fruit on its own, but I would look at the damaged silhouette before approving it.
- The three new plants are brighter and glossier than the two remaining atlas trees. The shared brown ink ties them to Mirus. The 844×390 comparison is the best check of whether they sit comfortably on the yard.

## Checks

- `node opus-test/check.mjs` passed the desktop and phone game checks.
- `node opus-test/check-roster.mjs` passed planting, resource costs, fuse expiry, projectiles and non-plant image equality.
- `node opus-test/check-rigs.mjs` passed five registered rigs, seven species planted, pose bounds, heights, hit tint, portraits, reduced motion and placement ghosts. The desktop sample of 40 plants over 180 callbacks measured 3.18 ms mean, 4.40 ms p95 and 5.80 ms max. The harness now holds both fuses open for the benchmark so that its plant count stays at 40.

## Paintings and files

The built-in ChatGPT image tool produced six options using the in-tree Mirus painting as the style reference. The shared prompt asked for a single original Atoll Garden sprite with a bold brown ink silhouette, glossy upper-left highlights, a face painted into the right-side folds, a clean white field and enough clarity to read at 35–42 px. The variants used these directions.

| Painting | Prompt direction |
| --- | --- |
| [Mirihi 1](../../art/paintings/mirihi-1.png) | Low oval shrub with waxy dark leaves and three small yellow daisies, highest in the center. Cheerful bead eyes in the right-side folds. |
| [Mirihi 2](../../art/paintings/mirihi-2.png) | Very low asymmetrical jade and olive mound with three tiny butter-yellow daisies at visibly different heights. Bead eyes in the right third. |
| [Dhunburi 1](../../art/paintings/dhunburi-1.png) | Rounded triangular palm-leaf parcel, jungle-green folds, cross-tied sandy coir and a short upright burning fuse. |
| [Dhunburi 2](../../art/paintings/dhunburi-2.png) | Squat oblong pandan parcel, diagonal flap, tan plaited coir and central knot, short bent fuse and worried bead eyes. |
| [Kashikeyo 1](../../art/paintings/kashikeyo-1.png) | Very wide tangerine screwpine fruit with chunky radial wedge plates, three long serrated leaves and stubborn flat brows. |
| [Kashikeyo 2](../../art/paintings/kashikeyo-2.png) | Asymmetric oblate golden-coral fruit with seven polygonal wedges, deep seams and swept-back saw-edged blades. |

- Pipeline files are `tools/paint2rig/{README.md,package.json,package-lock.json,paint2rig.mjs,trace.mjs,proof.mjs}` and `src/paint-rig.js`.
- Art inputs are the six PNGs above and `art/paintings/{mirus,mirihi,dhunburi,kashikeyo}.json`. Art and registration files are `src/rigs/{mirihi,dhunburi,kashikeyo,mirus}.js`, `index.html` and `tools/rig-gallery.html`.
- Verification files are `opus-test/check-rigs.mjs` and the report, two board PNGs and eight proof PNGs in `opus-test/overnight/`.
- The merge brought in `.gitignore`, `game.js`, `opus-test/approved-board.mjs`, `opus-test/check-roster.mjs`, `opus-test/check-rigs.mjs`, `src/rig-kit.js`, `src/rig.js`, `src/rigs/ruh.js` and `src/world3d.js`. The Ruh diff is the inherited rig-system wiring.
