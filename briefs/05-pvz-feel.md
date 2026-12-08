read AGENTS.md + STYLE.md. ur in AG-neon on branch pass/pvz-feel-gemini (off main, which is whats live on github pages now). stay here, dont push, dont touch other worktrees.

ok i opened the live game on my iphone and its still not the same level as the pvz experience. look at ../yaish-refs/his-phone-live.png (my phone, iphone landscape, screenshot is 2622x1206 so css viewport is around 874x402 w safe area notch on the left) vs ../yaish-refs/pvz-reference.jpeg (real pvz on phone, for FEEL only, dont copy its art or designs, AGENTS.md rules).

whats wrong:
1. BROKEN: on my phone the seed packets on the left r squished into thin strips and the names r written vertically one letter per line (M i r i h i...), no plant pictures, cost badge gone. half the left side is just empty wood. fix the layout for real phone sizes: test 874x402, 932x430, 844x390, 812x375, 667x375 + safe-area insets (env(safe-area-inset-left) etc). use playwright/cdp device emulation w iphone UA + dpr 3.
2. seed packets should feel like pvz ones: the plant portrait BIG filling most of the packet, cost on a badge in the corner, name small or hidden on phone (long press / almanac has the name). chunky, tappable, clearly selected/greyed when not affordable/cooldown sweep like pvz.
3. the board doesnt read as a grid. its flat sand w thin lines. pvz has the checkered lawn so u instantly see every cell. give us that: alternating light/dark swept coral sand tiles (kashiveli courtyard), maybe subtle raked sand pattern, painted feel matching the backdrop, so 5x8 cells read at a glance. hover/placement highlight on the cell.
4. too much dead space, everything feels small and far. let the board fill more of the screen like pvz, top bar slimmer, the house/porch can crop more on the left. plants + spirits should feel bigger on phone.
5. juice like pvz: iru sun falls from the sky slowly and is satisfying to tap (bounce, fly to counter, counter pops), planting has a thump + dust puff, spirits get knocked when hit, "a huge wave is approaching" style big banner, final wave banner, seed cooldown sweep, progress bar w flags filling as the wave goes, win screen moment. use our own maldivian words for banners.
6. top bar: iru counter big + clear like pvz sun bank, seed bank style.

image first: mock the phone screen at 874x402 w ur image gen (nano banana) in this direction (our painted world, our characters), then build to match, compare side by side, iterate. keep it OUR game, maldivian, not pvz clone.

dont break gameplay/controls/keyboard. node opus-test/check.mjs, check-roster.mjs, check-rigs.mjs, check-waves.mjs must pass (update selectors only if u renamed, say so). shots in opus-test/pvz-feel-gemini/: iphone-874x402.png (mid wave w plants + spirits), 932x430, 844x390, 1280x720, portrait, and a before/after vs ../yaish-refs/his-phone-live.png. commit often, report opus-test/pvz-feel-gemini/report.md honest.


also after that: slow the spirits down at the start of wave 1 so u can build up iru, and make the first level easy by doubling the iru u get from every pickup in wave 1. codex is doing the same task in ../AG-pvzfeel, dont look at or touch that folder, i want to compare both.
