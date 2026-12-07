# Dhivehi Ruh kurumba lobber

Review pass on `pass/kurumba-lobber`.

Ruh now takes the top green kurumba from its three-fruit stack, leans back, and whips it up over Kashikeyo toward the first spirit ahead in its lane. The fruit spins in flight, then lands with the coconut bonk and a small spray of pale water. The empty slot grows back before the next windup. Every fifth throw swaps in a heavier russet kaashi.

The lob shares Banbukeyo’s world-space projectile update. Ruh’s height follows a quadratic curve between launch and predicted impact. The aim accounts for a Kashi-Handi vault in progress or about to start. Ruh still stops her if she tries to vault over the palm itself. Each shot can damage one spirit. A miss carries through to the ground.

## Balance

| Setting | Value |
| --- | --- |
| Plant cost, health, card recharge | 100 Iru, 135 HP, 5.5 s |
| Kurumba | 20 HP or armor damage |
| Kaashi | Every 5th throw, 38 HP or 50 armor damage, 0.20 world units of knockback against light spirits |
| Windup and repeat rate | 0.22 s windup, 1.62 s cooldown, about 1.84 s between throws at full speed |
| Flight | 0.42–0.70 s based on range, with 1.20 world units of added height at the midpoint |
| Stack | 3 fruits, drops to 2 on release, grows the top fruit from 0.77 to 1.27 s after release at full speed |
| Sustained damage if every throw lands | About 12.8 HP/s, down from 16.2 HP/s. Bilamagu does about 10.3 HP/s with slow. Banbukeyo does about 18.0 HP/s on direct hits plus area damage. |

The lower damage gives Ruh room for safer placement and more reliable hits on moving spirits. The figures are theoretical attack rates. Full-wave balance still needs playtesting.

## Phone captures

- Windup, release, flight and impact at 844×390 per frame. [Action strip](kurumba-strip.png)
- Mid-throw board at 844×390. [Board shot](kurumba-board.png)
- The same planted cells and yard at the same time in the fixture with the latest tag reachable from `main`, `plants-painted-v1` (`957e3ad`), on the left. That tag predates the rig already on this branch. [Side-by-side comparison](kurumba-comparison.png)
- A short silent clip through the refill. [MP4](kurumba-motion.mp4)

## Checks

- `node opus-test/check.mjs` passes.
- `node opus-test/check-roster.mjs` passes. The new checks cover an actual parabola, damage to the nearest same-lane spirit behind Kashikeyo, the stack spending and regrowing a fruit, and a hit during Kashi-Handi’s vault.
- The old roster harness tried to read a missing sibling proof folder before it could run its live checks. The default command now validates the local roster and runs the live checks. The existing painted-asset assertions still run with `--paint-baseline=<index.html>` when that proof is supplied. The captures can be regenerated with `node opus-test/check-roster.mjs --capture-kurumba`.

## What looks weak

- The fruit count reads at phone size, but the frond’s grip is brief and spans only a few pixels. The release is easier to read than the moment it grabs the coconut.
- The pale spray can blend into a pale spirit or armor. The audio bonk carries more of the impact there.
- Ruh commits to a landing point on release. A large knockback, dash change or sudden stop during flight can move the spirit out of reach.

## Files changed

- `game.js` and `src/data.js` for aiming, ammo, cooldown, damage and Almanac copy.
- `src/rigs/ruh.js` and `src/world3d.js` for Ruh’s stack, action, projectile and droplets.
- `tools/rig-gallery.html` to load the same timing data as the game.
- `README.md` for the roster description.
- `opus-test/check-roster.mjs` and `opus-test/kurumba-scene.mjs` for the live checks and repeatable captures.
- `opus-test/overnight/kurumba-board.png`, `kurumba-comparison.png`, `kurumba-strip.png`, `kurumba-motion.mp4` and this report.
