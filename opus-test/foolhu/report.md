# Foolhu Dhigu Handi art pass

I generated two paintings with built-in ImageGen and traced [painting 2](painting-2.png). Its hunch, long fringe, bare feet, and open rope loop stayed legible at 50 logical pixels. The prompts used Yaish's folklore image for the pose and costume, and Mirus and Kuda Fureytha for the thick brown ink, painted face, and broad gloss. Both prompts called for a left-facing, bloodless game spirit on white. [Painting 1](painting-1.png) explored a narrower figure with two hanging loops.

The arm and coil lash from the grip. The on-board cord continues from the painted tip to the same tether target, using the existing timer. The front hair lock sways, both eyes blink, and the red navel pulses. Damage, range, hitbox, and timings are unchanged.

- [Live tag and pass side by side](live-vs-pass-844x390.png) shows two 844×390 views of Wave 3 at 19.45 s. Both use the same Hulhangu background, eight planted cells, and tether target. The capture holds the one-use plant fuses open. The left panel comes from `live-2026-12-08` on `main`.
- [874×402 board shot](board-874x402.png) and [4× crop](tether-closeup-4x.png) show Foolhu tethering Kashikeyo. [Trace comparison](foolhu_dhigu_handi-match.png) and [pose strip](foolhu_dhigu_handi-poses.png) show the individual rig poses.
- `check.mjs`, `check-roster.mjs`, `check-rigs.mjs`, and `check-waves.mjs` passed. The rig check passed on an isolated rerun after a timing failure and a Chrome profile lock.

The eyes read as a single red accent between the hair locks at phone size. The Almanac and Wave 3 copy still describe the previous interpretation, including the indigo tether and female pronouns. The art is awaiting Yaish's review.

## Files changed

- `art/paintings/foolhu-dhigu-handi-1.png` and `art/paintings/foolhu-dhigu-handi.json`
- `src/spirit-rigs/foolhu_dhigu_handi.js`, `src/spirits.js`, and `src/world3d.js`
- `opus-test/board-shots.mjs` and `opus-test/approved-board.mjs`
- Both paintings, the board comparison, the board shot, the 4× crop, the trace and pose sheets, and this report under `opus-test/foolhu/`
