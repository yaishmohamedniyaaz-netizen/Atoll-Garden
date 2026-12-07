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

## Phone polish follow-up

[844×390 Hendhunu board](final-plants-3.png) · [Armour break strip](armour-break.png) · [Approved-tag comparison](ruh-approved-comparison-3.png)

Ruh has a larger coconut face, darker brows, and five staggered fruit positions. The canopy and ground anchor retain their existing scale. The roster check measured **75.75 logical px** above ground against the **75.6 px** target. The live count still goes from five to four and back to five during a throw and refill.

Santhi’s sack drops at zero armour. Bodu drops the shoulder plate below half armour, then the two hip plates and dhoni beam at zero. The pieces tumble and fade over 0.68 seconds from where the hit landed. The strip uses breadfruit impacts through the game’s damage path, including exact-zero hits. It checks that the pieces fall once and clear, and that the hits absorb exactly as much damage as before. Hitboxes, damage and enemy attacks use the previous gameplay rules.

Santhi’s knot and Kashi-Handi’s skirt move with cleaner ink at their seams. All seven traced spirit faces now blink independently, with reduced motion keeping the eyes open. I used the second Santhi and Bodu paintings as references for the new props and fitted the traced pieces to body art from the first paintings, which the game already used.

The comparison puts `plants-painted-v1` on the left and this pass on the right. Both 844×390 frames use the same planted cells and procedural yard. The standalone phone shot uses the painted Hendhunu yard.

Bodu’s long beam briefly crosses his torso as it tumbles. The strip shows how that overlap reads at phone scale for Yaish’s review.

All four checks passed — `check.mjs`, `check-roster.mjs`, `check-rigs.mjs` and `check-waves.mjs`. The 40-plant benchmark peaked at 3.90 ms over 180 desktop frames. A fixed-pose render check verified open, closed and reopened eyes on all seven spirits and held them open with reduced motion enabled.

### Files changed in this follow-up

- Ruh artwork and motion — `art/paintings/ruh.png`, `art/paintings/ruh.json`, `src/rigs/ruh.js`, `src/ruh-acting.js`.
- Armour and exposed body sources in `art/paintings/` — `santhi-tooth-sack.png`, `santhi-mariyambu-body.png`, `bodu-coral-shoulder.png`, `bodu-coral-front.png`, `bodu-coral-side.png`, `bodu-dhoni-beam.png`, `bodu-fureytha-body.png`.
- Spirit markup in `art/paintings/` — `bodu-fureytha.json`, `foolhu-dhigu-handi.json`, `kashi-handi.json`, `kuda-fureytha.json`, `safaru-kaiydha.json`, `santhi-mariyambu.json`, `vigani.json`.
- Generated traces in `src/spirit-rigs/` — `bodu_fureytha.js`, `foolhu_dhigu_handi.js`, `kashi_handi.js`, `kuda_fureytha.js`, `safaru_kaiydha.js`, `santhi_mariyambu.js`, `vigani.js`.
- Runtime and tracing — `game.js`, `src/paint-rig.js`, `src/spirits.js`, `src/world3d.js`, `tools/paint2rig/paint2rig.mjs`, `tools/paint2rig/trace.mjs`.
- Captures and notes — `opus-test/armour-break.mjs`, `opus-test/cdp.mjs`, the three linked PNGs and this report in `opus-test/overnight/`.

Run `node opus-test/armour-break.mjs` to recreate the strip. To retrace an armoured spirit, pass its `-body.png` and matching JSON to `node tools/paint2rig/paint2rig.mjs` with `--rig-dir src/spirit-rigs`. The JSON places the individual PNGs relative to the source body.

<details>
<summary>Three built-in ImageGen prompts for the armour sources</summary>

**Santhi’s tooth sack**

Atoll Garden original 2D cartoon game prop authoring reference. The attached sprite supplies the exact paint and shape language. Paint ONLY the single open orange-brown dhaiygoani tooth sack carried by the character in the reference. Same plump squat sack silhouette, rumpled warm orange leather/cloth, thick dark chocolate edge, chunky cream cartoon teeth visibly piled at the open rim, and the pale rope knot on front. Reconstruct the edges occluded by fingers. Omit the character, limbs and hands. Sack faces left at a slight three-quarter angle, about as wide as tall. One isolated object. Put the full prop shapes on clean pure white with generous outer margin. Broad flat painted tones, crisp outlined irregular shapes, restrained matte highlights, no cast shadow, text, grain or photorealism. Easy to read when reduced to tiny phone game size.

**Bodu’s coral plates**

Atoll Garden original 2D cartoon game prop authoring reference. The attached sprite supplies the exact paint and shape language. Paint an exploded prop sheet of exactly THREE separate coral plates from the attached reef giant, all isolated with generous white space and arranged left to right in a single row: the broad rounded irregular shoulder cap, the smaller triangular front hip plate, and the pendant side hip plate with rounded corners. Preserve each recognizable silhouette and angle. Warm salmon pink and cream, broad upper-left painted highlights and two or three large muted red coral pores per piece, thick dark chocolate ink. Omit the character, rope, belt and club. Put the full prop shapes on clean pure white with generous outer margin. Broad flat painted tones, crisp outlined irregular shapes, restrained matte highlights, no cast shadow, text, grain or photorealism. Easy to read when reduced to tiny phone game size.

**Bodu’s dhoni beam**

Atoll Garden original 2D cartoon game prop authoring reference. The attached sprite supplies the exact paint and shape language. Paint ONLY the horizontal dhoni beam/club held behind the shoulder of the reef giant in the attached source. Reconstruct the center hidden by the character. Same silhouette, three-quarter thick straight timber with a blunt square-cut grip at left and an upward-curled dhoni prow tip at right. Pair of buff rope loops near right of center, orange ochre upper bevel, broad warm deep brown face, dark chocolate ink. No character, hands, coral or extra props. Beam seen from the side and tilts up slightly from left to right. Put the full prop shapes on clean pure white with generous outer margin. Broad flat painted tones, crisp outlined irregular shapes, restrained matte highlights, no cast shadow, text, grain or photorealism. Easy to read when reduced to tiny phone game size.

</details>
