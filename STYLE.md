# Atoll Garden plant style

Approved by Yaish on Dec 7, 2026, from the Dhivehi Ruh proof (`src/rigs/ruh.js`, video `opus-test/rig-proof/ruh-motion.mp4`). Every plant follows these rules, so the whole roster looks like one game.

## The look

- Flat cartoon shapes with an ink outline, in the spirit of Plants vs. Zombies. Not painted, not pixel art, not 3D.
- Ink colour is `PAL.line`. Outer outline 1.0–1.3 px, inner lines 0.6–0.9 px (game logical px). Use the same widths on every plant, whatever its size.
- Each part has 3 flat tones: light on the upper left, base, and shade on the lower right. No gradients, textures, glow or gloss.
- Use the colours in `PAL` (`src/rig-kit.js`). Add a new colour only for the plant's job part (its fruit, ember or flower), and keep it matte.
- Simple, bold silhouettes that read at phone size. Prefer odd numbers of leaves and a little asymmetry.

## The face

- Bead eyes from `beadEyes()`: black ovals with a small warm glint. No eye whites, no pupils.
- Short brows set the mood. Add a mouth only when the job needs one (Bilamagu's sour pucker).
- Every plant faces right, toward the spirits: the eyes sit right of centre and look right.
- Keep the face clear. Leaves and fruit never cover the eyes, in any pose.

## The shape comes from the job

The silhouette must say what the plant does before anyone reads its name.

| Plant | Job in the game | Shape | Game hooks to animate |
|---|---|---|---|
| Mirihi | makes Iru (sun) | Low leafy beach-shrub body with the face on the leaf mound. Three small yellow daisies on stems lift and glow when it makes Iru. Must not look like PvZ's Sunflower: no big flower head with a face. | `animTimer` 0.65 when it makes Iru |
| Dhivehi Ruh | throws coconuts down its lane | Done: coconut head, leans back, whips forward. | `animState` "windup" (`windupTimer` 0.18), then "throw" (`animTimer` 0.24) |
| Kashikeyo | front-line wall that spits kashi down its whole lane | Wide, low, heavy screwpine fruit made of wedge segments, with a crown of long saw-edged leaves. Stubborn flat brows. Segments crack and drop off as it gets hurt. | `animTimer` 0.6 = spit (src/kashikeyo-acting.js: swell, lurch, mouth opens, kashi leaves at 0.22 s); `hp / maxHp` below 0.68 and 0.35 = damage stages |
| Bilamagu | throws sour fruit that slows spirits | Short trunk splitting into 3 upright branches, leaves bunched at the tips, bunches of small green cucumber-shaped fruit hanging straight off the trunk. Sour, puckered face. | `animTimer` 0.25 = fling |
| Githeyo Mirus | fires two embers in a burst | Keep the approved shape: crooked stem, wide brim, uneven folds underneath, dot eyes and an angry scowl, no mouth. | `burstLeft > 0` = burst running (puff up); `animTimer` 0.22 per shot (recoil) |
| Banbukeyo | lobs breadfruit down her lane; it bursts over the 3x3 around the hit (src/breadfruit-splash.js) | Thick short trunk, round crown of big lobed leaves, big round green bumpy breadfruit. One branch is a throwing arm holding a fruit. The little white tern sits on top. | `animTimer` 0.6 = throw (src/banbukeyo-acting.js; the fruit leaves at 0.265) |
| Dhunburi | explodes about 1 s after planting | A folded leaf packet tied with coir string and a short fuse on top that burns down. Eyes widen and it shakes harder as the fuse runs out. | `fuseTimer` counts down from `fuseTime` (0.95) |

## Sizes

Height above the ground at the reference row (Mirihi = 42 px): Githeyo Mirus 31.5, Dhunburi 33.6, Kashikeyo 35.7, Mirihi 42, Bilamagu 58.8, Banbukeyo 69.3, Dhivehi Ruh 75.6. Keep crowns no wider than about one cell (50 px); Banbukeyo may reach 55. The rig gallery draws these heights as tick marks.

## Motion

Every plant moves in parts, never as one stiff image.

- **Idle:** a slow sway that travels up the body with a delay (base, then body, then head, then leaves), a small breathing squash, and a blink every 3–5 s (`blink()`; `bobPhase` keeps plants out of step).
- **Action:** anticipation (squash or lean back), then release (a fast snap with overshoot), then settle. Drive it from the game's own timers (table above).
- **Hit:** the game sets `pl.hitFlash`; draw with tint 0.55 toward white, plus a small squash.
- **Reduced motion:** when the registry passes `quiet`, skip idle sway and blinks; keep actions, but smaller.

## Grounding

A small base (leaves, a sand mound or a leaf rosette) sitting on the game's shadow. No feet, no legs, no costumes.

## Don't

- No painted or AI-generated images for plants in the game.
- Don't copy Plants vs. Zombies characters. Use its shape language, not its designs.
- Don't make one plant more detailed than the others.

## How to check

Open `tools/rig-gallery.html` (big poses, plus a true-size lineup with the height ticks). Then check the real board at 844x390, as `AGENTS.md` says.
