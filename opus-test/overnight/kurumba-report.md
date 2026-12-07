# Dhivehi Ruh kurumba lobber

Phone-readability revision on `pass/kurumba-lobber`.

Five chunky green kurumba hang under the crown in a staggered stack. Each has an ink outline, three flat green tones and a tan cap. Ruh leans farther back and curls a frond around the top fruit. The throw leaves four visible, then a new top nut grows back on the stalk before the next windup.

The flying kurumba draws at 1.64× its previous scale and spins over a small shadow on the board. Its tan cap makes the rotation visible. At impact, cream and pale-blue droplets spread out as the nut kicks back, makes one short hop and fades. The hop lasts 0.34 seconds and deals no additional damage.

Ruh still arcs over Kashikeyo toward the first spirit ahead in its lane, including Kashi-Handi during a vault. Damage, targeting, attack cadence and the lob trajectory carry over from the reviewed pass.

## Balance

| Setting | Value |
| --- | --- |
| Plant cost, health, card recharge | 100 Iru, 135 HP, 5.5 s |
| Kurumba | 20 HP or armor damage |
| Kaashi | Every 5th throw, 38 HP or 50 armor damage, 0.20 world units of knockback against light spirits |
| Windup and repeat rate | 0.22 s windup, 1.62 s cooldown, about 1.84 s between throws at full speed |
| Flight | 0.42–0.70 s based on range, with 1.20 world units of added height at the midpoint |
| Stack | 5 fruits, drops to 4 on release, grows the top fruit from 0.77 to 1.27 s after release at full speed |
| Sustained damage if every throw lands | About 12.8 HP/s, down from 16.2 HP/s. Bilamagu does about 10.3 HP/s with slow. Banbukeyo does about 18.0 HP/s on direct hits plus area damage. |

The damage rates are theoretical and carry over from the reviewed combat pass.

## Phone captures

- Full stack, windup, release, flight, impact and regrowth at 844×390 per frame. [Action strip](kurumba-strip.png)
- The 844×390 board catches the nut rebounding beside the water spray. [Board shot](kurumba-board.png)
- The same planted cells and yard at the same time in the fixture with the latest tag reachable from `main`, `plants-painted-v1` (`957e3ad`), on the left. That tag predates the rig already on this branch. [Side-by-side comparison](kurumba-comparison.png)
- A short silent clip through the refill. [MP4](kurumba-motion.mp4)

## Checks

- `node opus-test/check.mjs` passes.
- `node opus-test/check-roster.mjs` passes. The resting silhouette measures 75.75 logical px from ground anchor to crown against the 75.6 px target in STYLE.md. The test also checks the parabola, damage to the nearest same-lane spirit behind Kashikeyo, the 5 → 4 → 5 stack, the rebound with a single damage event, and a hit during Kashi-Handi’s vault.
- The old roster harness tried to read a missing sibling proof folder before it could run its live checks. The default command now validates the local roster and runs the live checks. The existing painted-asset assertions still run with `--paint-baseline=<index.html>` when that proof is supplied. The captures can be regenerated with `node opus-test/check-roster.mjs --capture-kurumba`.

## What looks weak

- On the 844×390 board, the green silhouettes carry the count. The small tan caps are harder to see where the nuts overlap.
- The splash and the nut can overlap the spirit’s head during the first frames of impact. The hop reads more clearly as it travels away in the clip.
- Ruh commits to a landing point on release. A large knockback, dash change or sudden stop during flight can move the spirit out of reach.

## Files changed in this revision

- `game.js` and `src/data.js` for the cosmetic rebound, water spray and five-fruit stack count.
- `src/rigs/ruh.js` and `src/world3d.js` for the taller rig, stack, curl, projectile and shadow.
- `opus-test/kurumba-scene.mjs` for the height and rebound checks and the phone captures.
- `opus-test/overnight/kurumba-board.png`, `kurumba-comparison.png`, `kurumba-strip.png`, `kurumba-motion.mp4` and this report.
