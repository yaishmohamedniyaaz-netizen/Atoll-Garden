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

# Balance pass (follow-up)

Goal: competent play feels pressure and counters matter; Ruh alone cannot hold waves 3-5. Wave spawn lists are unchanged
(this pass is `src/data.js` numbers only, plus the README and `check-waves.mjs`).

## Number changes
| Item | Before | After |
|------|--------|-------|
| Sky Iru orb interval | 9.5 s | 13 s |
| Valhu well gift interval | 24 s | 36 s |
| Mirihi Iru cooldown | 9.2 s | 13 s |
| Dhivehi Ruh kurumba / kaashi damage / kaashi armour damage | 20 / 38 / 50 | 18 / 36 / 46 |
| Vigani hp / damage | 140 / 22 | 300 / 36 |
| Foolhu Dhigu Handi hp / damage / tether cooldown | 175 / 16 / 2.35 s | 380 / 34 / 1.9 s |
| Safaru Kaiydha hp / armour | 245 / 60 | 420 / 180 |
| Bodu Fureytha hp / armour / damage | 420 / 220 / 46 | 700 / 520 / 60 |
Kuda, Santhi, Kashi-Handi and all other plants are unchanged, so waves 1-2 keep their feel.

## Before / after (simulation, same seed and layouts)
| Run | Before | After |
|-----|--------|-------|
| Full counter layout | Win, 0 carts, 2 plants lost, ~5750 Iru left | Win, 1 cart (wave 3), 21 plants lost over the run (9/4/7 in waves 3/4/5), ~2750 Iru left, 467 s |
| Ruh spam (5 Mirihi + up to 20 Ruh, no counters) | Win, 1 cart, 25 Ruh never in danger, 5525 Iru left | LOSE in wave 5 (3 carts gone by wave 4, 25 plants lost in wave 4, 45 planted) |
| Starter (4 Mirihi + 5 Ruh) | Clears waves 1-2 cart-free, dies wave 3 | Clears wave 1 cart-free, loses 2 carts in wave 2, dies in wave 3 |
| Empty board | Loses at 79 s | Loses at 79 s |
| Waves 1-2, full layout | 0 carts | 0 carts |
Leftover Iru at the end of the full run fell from about 5750 to about 2750 (about -52%).

## Added to check-waves.mjs
`ruhspam` bot (must lose in wave 4-5), full layout must win with 1-3 carts used and 0 in waves 1-2, starter must clear
wave 1 cart-free and die in wave 3, empty board must lose. README wave table, Ruh damage and Iru lines updated.

## Still weak after this pass
- A perfect-collection bot still ends with ~2750 Iru spare; humans will be tighter, but a second Iru sink or a higher
  late-wave cost would make it stricter.
- The starter now bleeds 2 carts in wave 2 (Ruh is 10% weaker); wave 2 is the hardest wave for a pure-Ruh opening.
- Ruh spam only dies in wave 5, the last possible moment; I did not isolate a Banbukeyo-less run to prove Bodu alone
  forces Banbukeyo/Dhunburi, I only know the counter-less layout loses by then.
- Wave 3 and 5 screenshots were regenerated from the new run (wave3 at 27 s, wave5 at 53 s).
