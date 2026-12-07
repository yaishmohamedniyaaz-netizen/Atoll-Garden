# Waves and progression pass (pass/overnight)

## What changed
- `src/data.js`: the five waves are rewritten as an arc, one new spirit (or two) per wave, each with an `intro`
  banner line, almanac banners/announce lines on first appearance, one huge-wave flag at about 70-85% of the wave
  with a tight burst behind it, and Bodu Fureytha as the very last spawn of wave 5. `buildEndlessWave` is rewritten.
- `game.js`: spawn loop shows a spawn's own `banner` (flag spawns use the urgent huge-wave banner, others the
  quiet almanac banner) and still posts `announce` to the feedback bar; the wave-start banner now shows the
  wave's `intro` line instead of the generic "THE SPIRITS APPROACH". No art touched.
- `opus-test/check-waves.mjs`: headless simulation (see below).

## Wave table
| # | Stage | Spawns | Last spawn | New spirit(s) | Counter (all unlocked from the start) | Huge-wave flag | Bonus |
|---|-------|-------:|-----------:|---------------|---------------------------------------|----------------|------:|
| 1 | Hendhunu morning | 12 | 49 s | Kuda Fureytha | Dhivehi Ruh (2) | 41 s, 6 in burst | 50 |
| 2 | Mendhuru noon | 16 | 50.5 s | Kashi-Handi, Santhi Mariyambu | Ruh's tall palm blocks the vault, Bilamagu (4) slows | 42 s, 6 in burst | 75 |
| 3 | Hulhangu monsoon | 23 | 54.4 s | Vigani, Foolhu Dhigu Handi | Kashikeyo (3) stuns Vigani, Githeyo Mirus (5) | 43 s, 10 in burst | 100 |
| 4 | Maghrib dusk | 26 | 55.5 s | Safaru Kaiydha | Dhunburi (7) | 46 s, 16 in burst | 125 |
| 5 | Handhuvaru night | 30 | 66 s | Bodu Fureytha (boss, last spawn) | Banbukeyo (6) | 46 s, 22 in burst | 175 |

Prep times 16/13/13/14/15 s. Waves 1-2 have 12 and 16 spawns on a 150 Iru start; the first Kuda lands at 6 s and
needs ~22 s to walk the board, so with the 16 s prep a player has ~44 s and two sun sources before first contact.

### Endless Fire Land (after victory, `buildEndlessWave(n)`, n = 6, 7, ...)
- Wave counter: HUD reads "Wave 6 · ∞", stage "Fire Land · Endless Night k", intro banner names the night.
- Count `min(60, 20 + 4k)`; spawn gap `max(0.85, 2.6 - 0.14k)` s; huge wave flag at 60% with a burst
  (gap x0.4) of `4 + k` spirits.
- Bodu Fureytha: `min(6, 1 + floor(k/2))`, spaced through the wave (waves 6..10: 1,2,2,3,3; wave 14: 5).
- Whole roster mixed by weights; Kuda thins out as k rises and Safaru rises. Seeded, so reproducible.
- Wave 6: 24 spawns, wave 7: 28, wave 10: 40.

## Simulation (`node opus-test/check-waves.mjs [--shots]`, ~35 s)
Real game in headless Chrome, `requestAnimationFrame` swapped for a manual 50 ms ticker, seeded `Math.random`, real
touch taps for planting. A scripted player plants a fixed priority layout (4 Mirihi col 0, 5 Ruh col 2, 3 Bilamagu
col 3 from wave 2, 5 Kashikeyo col 5 from wave 3, 3 Banbukeyo col 1 from wave 4), presses C to collect Iru, and reacts
with Mirus on Foolhu and Dhunburi on Safaru (they have never walked into range in the runs, see weak spots).
Static checks on the wave data (one flag each, burst, sorted times, Bodu only last, counters on the shelf, endless
escalation) plus these runs:

| Run | Result |
|-----|--------|
| Full layout, waves 1-5 | WIN. 0 Gaadiyaa carts used, 1-2 plants lost in the whole run, 424 s sim time (~75-95 s per wave). Then Endless starts at "Wave 6 · ∞" and the bot reaches wave 7. |
| Starter player (4 Mirihi + 5 Ruh only, never adapts) | Clears waves 1-2 with 0 carts, dies in wave 3 (asserted: it cannot coast through the arc). |
| Empty board | Loses at ~79 s (all 5 carts spent). |

## Checks
- `node opus-test/check.mjs`: ALL PASS
- `node opus-test/check-roster.mjs`: ALL PASS
- `node opus-test/check-rigs.mjs`: ALL PASS on 3 of 3 runs (8 ms max-frame did not flake this time)
- `node opus-test/check-waves.mjs --shots`: ALL PASS
- Screenshots: `opus-test/overnight/wave3.png` (50 s into wave 3, five spirits spread across the board, banner gone) and
  `wave5.png` (60 s into wave 5, seven spirits in the huge wave). Both are natural walk-ins from the headless run.
  Plants/spirit art looks right; spirits that overlap in the wave-5 crowd read as a blob at 844x390.

## What is still weak
1. A competent player is never in danger. The scripted full layout wins every wave with zero carts used and ends
   with several thousand unspent Iru. Mirus and Dhunburi are never needed because five Ruh kill Foolhu and Safaru
   before they get inside col 6.8. The counters matter only for a player who skimps (the starter dies in wave 3), not
   for one who builds wide. Real tuning needs unit stats (Ruh 12 dps range-unlimited, Foolhu/Safaru HP), which I did
   not touch: this pass is wave data only.
2. Iru economy is generous: 4 Mirihi + passive sky orbs + Well drops produce thousands of surplus Iru by wave 3.
3. Bodu Fureytha is not very scary as the boss; with Banbukeyo he dies before reaching the plants.
4. The sim bot is perfect (collects every orb, rebuilds instantly), so human difficulty is higher than shown; I
   have not had a person play it. Wave 1-2 timing (first contact ~44 s in) is a guess.
5. Banner length: lines are capped near 53 characters to fit the 390 px banner at 844x390; the almanac lines are
   short and only the first spirit of each kind gets one.
6. README says "five escalating waves"; its wave text was not updated.
