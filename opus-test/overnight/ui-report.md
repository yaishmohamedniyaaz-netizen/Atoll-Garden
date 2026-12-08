# Atoll Garden UI remaster

Local review pass on `pass/ui-remaster`, based on `pass/overnight` at `6f05307`.

The HUD groups the Iru counter, Foth, sound, and pause into one carved toolbar. Collect Iru and Start Wave fit directly below it when available. The seed rack uses tinted paper, coir bindings, the game's existing plant portraits, and stamped cost seals. Fraunces supplies the heavy Latin headings and numerals. The existing Noto Sans Thaana supplies the Dhivehi text. Four material textures add about 10.4 KiB. The local Fraunces file adds about 65.7 KiB. [Fraunces and its OFL license](https://github.com/undercasetype/Fraunces/blob/master/OFL.txt)

The yard, camera, gameplay, and input handlers stay on the overnight implementation. The visual work in the world renderer is limited to the temporary banner plaque and its type. Card cooldown, affordability, selection, tool recharge, audio, wave surge, and result states still use the game's existing data.

## Screens for review

| File | What to look at |
| --- | --- |
| [ui-before-after.png](ui-before-after.png) | Primary comparison. Overnight HUD and current HUD, each at 844×390, with the same planted cells, spirit lineup, and Mendhuru backdrop. |
| [ui-approved-comparison.png](ui-approved-comparison.png) | `plants-painted-v1`, the most recent tagged commit on `main`, beside the current branch. Same planted cells. The tag renders its older geometric yard. |
| [ui-mockup-vs-build.png](ui-mockup-vs-build.png) | Painted concept beside the build at 844×390, used to iterate on frame bulk, spacing, and readability. |
| [ui-mockup.png](ui-mockup.png) | ImageGen concept at 844×390. |
| [ui-844.png](ui-844.png) | Phone landscape with both actions available. |
| [ui-1280.png](ui-1280.png) | Desktop wave in progress with the tide meter partially filled. |
| [ui-portrait.png](ui-portrait.png) | Phone portrait with two rows of seed packets. |
| [ui-title.png](ui-title.png) | Title screen at 844×390. |

The screenshot fixture plants the same seven cards through the normal touch controls, then stages Iru and spirits for the captures. The brighter Mendhuru art is selected through the existing backdrop preview parameter on the overnight and current screenshots. The running wave label still reads Hendhunu. Run `node opus-test/overnight/ui-shots.mjs` to regenerate the captures. The fixture reads the baseline and tag directly from Git.

## Verification

- `node opus-test/check.mjs` passed. It checked all 40 cell centers at desktop and phone landscape, plus all three viewport layouts. The screenshot comparison also matched the overnight canvas bounds at 844×390 and 390×844.
- `node opus-test/check-roster.mjs` passed the full roster on desktop and phone, including both throwable fruit paths.
- `node opus-test/check-rigs.mjs` passed with a 5.10 ms maximum in the sampled 40-plant desktop run.
- `node opus-test/check-waves.mjs` passed, including the transition into endless play and advancement to wave 7.
- `node opus-test/overnight/check-tips.mjs` passed. All 19 checked tips and plant hints fit in two lines at both phone sizes.
- A separate key check exercised 1–7, Q, X, Escape, ArrowRight, S, Enter, M, F, C, and G. The layout check exercised Space. The existing test selectors passed as written.

## What still feels weak

- The mockup has deeper carved edges, bolder coir wraps, and a stronger silhouette around the tide gauge. The build uses shallower edges and tighter parts to leave space for the illustrated courtyard and countdowns. The smaller toolbar icons, especially the horn for sound, are the most dependent on familiarity at 844×390.
- Githeyo Mirus takes two lines in the phone landscape rack. All seven labels stay visible, with less vertical room for the Githeyo Mirus portrait.
- Portrait still has broad bands above and below the 16:9 board. Their color and texture now tie into the controls. The board retains its existing size and input geometry.
- The capture and input review used desktop Chromium with touch emulation. Physical phone review, including safe-area behavior on a notched phone, is still open.

## Files changed

- `index.html`, `style.css`, `game.js`, `src/world3d.js`
- `assets/fraunces-latin.woff2`, `assets/fraunces-OFL.txt`
- `assets/ui-wood.webp`, `assets/ui-coral.webp`, `assets/ui-paper.webp`, `assets/ui-coir.webp`
- `opus-test/overnight/ui-shots.mjs`, `opus-test/overnight/ui-report.md`, and the eight review PNGs above

## ImageGen inputs

The built-in ImageGen tool used the prior phone gameplay screenshot for the concept and the resulting concept for the four material swatches. The material sheet was cropped and resized to WebP for the interface. The PNG concept is for review. The packet portraits come from existing game rigs.

<details>
<summary>Concept prompt</summary>

Use case: original game UI concept sketch, full-bleed 844x390 landscape phone screen (2.164:1), no outer mat or captions. Reference image is an edit target: preserve the existing painted Maldivian tropical courtyard, sunny cyan ocean, palms, orange tile veranda, sand board perspective, spirit and plant placement. Replace ONLY interface. Design an art-directed cohesive original HUD composed of chunky carved warm brown coconut wood with shallow asymmetric grain, a few pale coral stone inlays, thin tan coir binding, and cream block slab serif lettering, darker tawny shadow edges. Matte storybook gouache. Same footprint or smaller as current overlays; game board has priority. Along LEFT screen edge ONLY, show seven tiny seed packets stacked vertically in a narrow wood holder, maximum 84 px wide: varied muted sage, turmeric yellow, burnt coral and pale paper, existing little plant illustrations, each with bold 50, 100, 50, 125, 150, 175, 125 cost on brass sun stamped seals and tiny name. Group the two small planting tool controls at upper left over the veranda, a short paired carved tool block. At TOP RIGHT create two connected compact rows: first an inset amber sun medallion and large serif 425, then two small square bark keycaps for the field book and pause, with audio between. Second row two adjoining rectangular touch buttons, ochre “Collect Iru” and deep tilled green “Start Wave”, with simple dedicated engraved sun and little pennant glyphs, no additional copy. Keep the picture middle and top center open. At bottom right, a compact broad wood wave ruler in a brown frame with engraved tide lines and a red pennant marking the advancing tidal teal bar, tiny “Wave 1 / 5”. Bottom left a small carved cart status and an attached pale horizontal coral plaque with tiny help copy. Omit the wide central tooltip in the reference. The wood is shaded with brush marks and minimal rope detail. Use thick clear shapes and readable chunky digits. Avoid modern glass, flat SaaS UI, rounded pills, floating decorative badges, huge ornaments, or external game logos. Paint it as a 2D in-engine screenshot, not a photograph of a board or a device.

</details>

<details>
<summary>Material prompt</summary>

Use case: UI material source for the original Atoll Garden game. Reference only the tactile, illustrated wood and coral finish of the supplied UI concept. Flat orthographic macro entirely FILLED by a sheet of 2x2 square swatches, edge to edge, four equal exact quadrants and no frames, no lettering or objects, no surface cast shadows. Top left medium warm dark reddish coconut wood board with thin horizontal handmade grain and a few spaced lighter subtly wavy streaks (no joins). Top right pale warm coral limestone (vanilla apricot) with subtle tiny dark irregular pores and brushed chalk. Bottom left light ecru unprinted handmade paper with slight pigment variation and scattered tiny pulp flecks. Bottom right darker fine light ochre woven coconut fibre/coir in diagonal chevrons, no large knots. The full image is all material, with no unrelated background or extra swatches. Low tonal contrast within each swatch so labels remain readable over it. Distinctly hand-painted matte tropical game setting, coherent flat gouache, tasteful believable texture.

</details>
