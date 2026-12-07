# Ruh and gaadiyaa paint pass

[Before](final-plants.png) · [Seven plants](final-plants-2.png) · [Mid-throw](final-throw-2.png) · [Approved-tag comparison](ruh-approved-comparison.png)

The seven-plant shot uses the same cells and Hendhunu backdrop as the overnight original. The approved-tag comparison uses the procedural yard from `plants-painted-v1` on both sides so the background matches. The throw shot freezes a live release with one painted kurumba in flight.

At 844×390, Ruh's brown ink, highlights and green paint sit closer to the other six plants. I spread the stack down the right side after the first board shot, where the fruit merged into the crown. The brow still reads better at review zoom than on the phone, and the ringed trunk warms toward taupe against Hendhunu. The cart has a fixed painted perspective and baked spokes. It still moves and bounces during a rescue.

The `75.6` px rig measured `75.75` px above ground in the roster check. The game still drives wind-up, throw, hit flash, fruit count and refill. The kaashi keeps its darker husk cue. Cart gameplay uses the existing projected anchors, wheel shadows and rescue state.

## Changed files

- Source and rig markup — `art/paintings/ruh.png`, `art/paintings/ruh.json`, `art/paintings/gaadiyaa.png`
- Game art and wiring — `src/rigs/ruh.js`, `src/ruh-acting.js`, `src/paint-rig.js`, `src/world3d.js`, `assets/gaadiyaa-painted.png`, `index.html`
- Trace and review tools — `tools/paint2rig/trace.mjs`, `tools/rig-gallery.html`, `opus-test/board-shots.mjs`, `opus-test/cdp.mjs`
- Review artifacts — `final-plants-2.png`, `final-throw-2.png`, `ruh-approved-comparison.png` and this report in `opus-test/overnight/`

Ruh can be retraced from this folder with `node tools/paint2rig/paint2rig.mjs art/paintings/ruh.png art/paintings/ruh.json`.

All four checks passed — `check.mjs`, `check-roster.mjs`, `check-rigs.mjs` and `check-waves.mjs`. The 40-plant rig run peaked at 4.70 ms over 180 sampled desktop frames.

<details>
<summary>Built-in ImageGen prompts</summary>

**Ruh**

Create original hand-painted 2D video game sprite source for Atoll Garden, a Dhivehi Ruh coconut palm that lobs young coconuts to the right. Reference 1 (Mirus pepper) sets the exact style, reference 2 (Bilamagu) shows how the same artist renders a tall plant, reference 3 (phone board) supplies the silhouette and proportions of the existing tall palm near center, and reference 4 shows the palm silhouette history. Use clean, boldly grouped bright warm painted shapes, controlled cream highlights, dark chocolate-brown outer ink, subtle internal contours, and intense lime/moss greens just like Mirus and Bilamagu. Full sprite on a clean pure white background. Slim, mostly upright gently curved grey warm-taupe trunk with visible coconut growth rings, small root flare, dark and light painted bands like Bilamagu's wood. Narrow, asymmetric, feathered palm crown sweeping out and up, no wider than 75 percent of full plant height. Use five distinct arching fronds with chunky grouped leaflets, easy to read at gameplay size. Beneath the fronds put one round leafy-green coconut head attached to the trunk, with Mirus-style dark bead eyes and painted brows shifted to the right. Make the head expressive and determined, facing screen-right, with the eyes unobstructed. Right under the head to its lower right is a clearly visible group of four compact chartreuse young coconuts, overlapping as a short diagonal/vertical stack, each with its own dark contour. Keep this group to the right of the trunk with white space between the stem and the lowest fruits so a rig can replace the fruit stack. Also in the lower right of the canvas as a separate, detached fully visible asset with plenty of white space all around it, paint one reusable young chartreuse coconut with a compact tapered oval, dark chocolate outer ink, a broad yellow-green highlight and one creamy accent. Simple graphic/game-sized forms. No lettering, no labels, scenery, ground shadow, texture, noise, airbrush, or photorealism. Portrait canvas with comfortable white margin. The tallest crown and lowest roots must fit.

**Gaadiyaa**

Create one original painted 2D game prop on a solid pure white background: a traditional Maldivian gaadiyaa handcart carrying young green coconuts, for Atoll Garden. Reference 1 is the actual phone board. Replace the little cart repeated along the left edge of the sandy yard, preserving its compact wide silhouette, camera angle, and orientation: two large spoked wheels in tandem visually (one nearer and lower on the left half, the other visible up behind the tray), a shallow low rectangular plank bed, and two parallel thin long wooden shafts projecting to screen-right, viewed from slightly above at a shallow three-quarter angle. The whole cart with handles is about 2.2 times as wide as tall. The shafts should account for the right third of the sprite. Keep it low and compact: only four or five young olive/sap green coconuts visibly nestle on the tray, two at the front, no outsized fruit, no tall side walls. Reference 2 (Mirus painting) is the style for bold clean edge shapes and controlled highlights, while match the soft warm ochre browns and chunky dark warm edges of the painted wooden porch bench in reference 1. Warm mid-brown weathered wood in big painted planes, chocolate-brown outline, restrained aged charcoal-brown wheel rings and chunky readable wooden spokes. Simple readable geometry at about 80 by 36 pixels when downscaled. No cartoon face, person, animal, titles, paper grain, scenery, ground plane, or ground shadow. Centre the complete object, all the tips visible, with generous blank white margins.

</details>
