# Atoll Garden character workflow

The aim is to keep a familiar character recognisable while making one new idea easy to evaluate. Use this workflow for a revision or a new actor. The two worked examples are editable in [Plant studies](tools/plant-studies.html).

## Before drawing

1. Write down the game role in a sentence. Name the one visual cue that makes the role readable from a phone. Check the current definition and live action in `src/data.js` and `game.js`.
2. Assign each reference one job. For a revision use the current character first, species photos second, then a phone screenshot for scale and finish. For a new character use the clearest real specimen first, a second view of its distinguishing parts, then the approved lineup. List the files or links. Never describe a missing image as attached.
3. Choose what must stay identical. Name the face, silhouette, pivots, feet, pose, framing and palette as appropriate. Specify which parts may change. If the face must stay exact, reuse its actual paths and animation layers. A generative edit alone cannot guarantee this.
4. Fill the six fields in the prompt builder. Request one neutral pose at a time. Match the approved line weight, light direction and readable scale. Keep a plain white background for concept review. Use the approved concept as the first reference for later poses. In a revision, change only the named parts. Preserve the owner's latest instructions if a reference board conflicts.
5. Compare the concept at actual board scale before adding detail. For approval, show the old and new versions in the same lane, same light, same height and same action. Say which details were inferred.

## From concept to playable study

- For an existing painted character, inspect the source rig and its part names. Keep generated files intact. An optional `AG.paintVariants[id]` can replace specific layers before caching. Preserve their IDs, parents, anchors and timing. A layer's `decorate(ctx)` draws once in source coordinates, within its bounds. Check every edge during motion.
- For new original art, follow STYLE.md and AGENTS.md. Keep concept images separate from game assets. A hand-authored rig can use `RigKit.register` with its box, poses and draw method. For an approved source painting use the existing paint2rig tool with a temporary output directory and compare before replacing a rig. Split each part that moves independently, including anything that occludes the character.
- Bind gameplay to simulation time. Keep the sprite's visual pose separate from hit handling. Register the actor in the game and gallery, test the seed tray, deck order, cost, cooldown, ability, reduced motion and reset. Give the owner a way back to the original.
- For an isolated experiment, document the query, mechanics and temporary values. Keep saved decks and scores separate when gameplay changes. Review a real 844 × 390 board and a phone portrait before promoting a study.

## Current examples

**Dhiggaa** has Yaish’s visual approval. Keep its drawing unchanged. The trial uses `index.html?study=dhiggaa`. Its internal ID remains `mirihi`. The face, body drawing, footprint, blink and three flower pivots come from the live Mirihi source. Each bloom has five yellow overlapping petals, a dark maroon throat and a small stamen. Two upper leaves have the pointed heart shape. The existing low shrub and sleepy expression take precedence over the earlier flower-face suggestion. This adapts the species to the character. No change to Iru production.

**Kattala** uses `index.html?study=kattala`. The mound masks the lower root. Use Yaish’s two harvest and sprouting photos. The first guides the uneven dusty rose tuber, with a few small growth scars and fine roots. The second guides the plum stems, purple veins and folded shoulder bud. Two broad pointed leaves, a young shoot and a sliver of skin show while buried. The sweet potato stands upright, narrowing at the crown, swelling through the middle and tapering down behind the sand. Keep the soil line fixed as it rises. The face stays on the tapered sweet potato. The trial uses 25 Iru, 14 seconds to recharge, 8 seconds to arm, and 240 damage. Grounded spirits within 0.46 tile trigger a single burst affecting grounded spirits within 0.83 tile in that lane. These numbers are provisional.

**Together** use `index.html?study=both`. The regular game remains at `index.html`. See `src/rigs/garden-study.js` for both rigs. In the motion viewer open `tools/rig-gallery.html?study=both&lab=mirihi` or replace the lab ID with `kattala`. Run `node opus-test/check-studies.cjs` and the standard checks in AGENTS.md.

## Reference roles

From the saved Atoll Garden photo board. These are links to the original sources named on that board. Availability varies.

- Dhiggaa — [flower and foliage](https://dlnr.hawaii.gov/forestry/files/2022/06/9IMG_6301.jpg), [yellow and ageing blooms](https://pikirangi.co.nz/products/hibiscus-tiliaceus-sea-hibiscus), [local identity](https://explore.mv/trees/sea-hibiscus).
- Kattala — [harvest and root profile](https://govorise.metropolitan.si/media/cache/upload/Photo/2017/07/26/ja30_62_sladki-sh-1-0138792712_biggalleryimage.jpg), [skin and foliage](https://www.promessedefleurs.ie/media/catalog/product/p/a/patate-douce-ipomoea-batatas-sakura-copyright-18444-1.jpg), [botanical plate](https://wild-wuchs.com/images/sukartoffel.png).

## Message for the original Claude thread

Please look back at the actual prompts, attachments and revisions you used for the approved Atoll Garden plants. Quote one successful new-character prompt and one targeted edit prompt exactly if available. Give the attachment order and purpose, which details you held fixed, how you matched the roster at phone size, and how you took the approved result into the game. Separate what you actually did from new suggestions. If a prompt is missing, mark it missing. Return a reusable template and flag any differences from CHARACTERS.md. Do not change the project.

### Optional Kattala signals

Compare the two playable directions in tools/kattala-signals.html. Ember bud uses a side light on a curved vine and skin seams. Reef cap keeps the same face on a low, wide tuber with a striped brow and rising central light. Both use the actual cooldown. The bud stays dark until ready, then pulses in game time or shines steadily with reduced motion. Keep the silhouette change visible independently of colour. Neither experiment changes damage, trigger range, timing or cost. The previous Kattala remains available without the signal parameter.

### Selected Kattala design

Yaish chose Reef Cap. This supersedes the upright pose for Kattala. Keep the low wide root, purple shoots, striped brow and central lamp. When Kattala is enabled the default is Reef Cap. The earlier shape remains at signal=original. The cap presses down just before contact. On the damage frame start the sand burst and the airborne cap in src/reef-cap-fx.js. Pause freezes its clock. Reduced motion keeps the local burst and omits the flying cap. Keep the actual damage event in game.js.
