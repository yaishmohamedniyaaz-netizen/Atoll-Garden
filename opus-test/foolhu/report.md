# Foolhu and Kuda art review

Foolhu’s existing painting took a targeted recolor to near-black skin with slate highlights, warm brown ink, and red eyes and navel. His rig grew from 50 to 66 logical pixels. The visual tether still trails from the painted rope tip. The change preserves the gameplay hitbox, damage, and attack timings. [Recolored painting](foolhu-dark-painting.png) · [Foolhu before and after](foolhu-before-after.png)

Kuda stays 38 logical pixels tall. He has short ragged hair, dark skin, pale green eyes, and a plain torn charcoal cloth at the waist. The rig alternates foot lifts, swings the reaching arms, and blinks. I traced the second design for its separated arms and staggered feet. Both left-facing paintings used built-in ImageGen, with the resident spirit paintings as references for brown ink and broad gloss. The first explored a bigger head and lower reach. The second used swept hair and a more forward lean. [Painting 1](kuda-painting-1.png) · [Painting 2, selected](kuda-painting-2.png) · [Kuda before and after](kuda-before-after.png)

[874×402 mid-wave board](handi-board-874x402.png) · [Matched 844×390 live tag comparison](handi-live-vs-pass-844x390.png). Both comparison views use Wave 3 at 19.45 seconds, the Hulhangu background, and the same eight planted cells. The review scene holds the one-use plant fuses open. The individual comparisons use the immediately previous pass (`a2680c3`) and the same 4× render scale on both sides.

At phone size, the red and green eyes read as accents and the stance and height do most of the work. The Almanac and wave badges still use legacy pixel portraits, and the existing Foolhu copy describes the indigo tether. The revised art is awaiting Yaish’s review.

`check.mjs`, `check-roster.mjs`, `check-rigs.mjs`, and `check-waves.mjs` passed.

## Follow-up files

- `art/paintings/foolhu-dhigu-handi-1.png`, `art/paintings/foolhu-dhigu-handi.json`, `art/paintings/kuda-fureytha-3.png`, and `art/paintings/kuda-fureytha.json`
- `src/spirit-rigs/foolhu_dhigu_handi.js`, `src/spirit-rigs/kuda_fureytha.js`, `src/spirits.js`, and `src/world3d.js`
- `opus-test/board-shots.mjs` and the follow-up paintings, comparisons, board shot, and report under `opus-test/foolhu/`

The [first Foolhu pass](live-vs-pass-844x390.png) remains available alongside its [source painting](painting-2.png) and [4× tether crop](tether-closeup-4x.png).
