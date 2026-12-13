# Atoll Garden | V2 listening notes

## Findings
V1 used a drum under routine actions, then added 4 dB of bass at 110 Hz to the entire mix. Skin drums, the arrival cue, the voice and the warning could all arrive together. V2 removes the global boost, reduces the shared reverb return from 16% to 8.5%, and separates jobs.

- Planting uses granular soil, wood and leaves. Throws are quieter than contact. Coconut impacts have a short wet accent with the shell sound intact. Kashikeyo gets a distinct woody bite.
- Iru collection owns the bright musical response. Falling, landing and recharge sit behind it. V2 preserves the nine-note progression.
- Santhi keeps her voice synthesis, pitch, syllable timing and laugh. The cackle replaces the redundant entrance call in battle. Boss roars likewise take precedence over a spawn. Standalone arrival cues remain available in the reviewer.
- The huge-wave call is two rim hits, a horn and a delayed drum. V1 stacked a six-hit roll and sustained horns with a second horn pattern and another drum. The regular and rush arrangements now have less low-end sustain.
- Reef Cap retains two bouncing accents. Dhunburi has a low, broken husk impact. Mirus emphasizes moving air and crackle. Those are deliberately different silhouettes.
- Keep V1 available for comparison. Check the Iru ring, Santhi over the boss drum and the cap bounces on a physical phone before signing off.

## Reference method
The two supplied Drive walkthroughs exceeded the file transfer limit. A Drive preview did not provide audio for analysis. The comparisons below use public user-labeled clips from Myinstants. They may be edited, normalized or duplicated. These are timing and spectral references, not official stems or a measured game mix. No reference samples are included in Atoll Garden.

Reviewed the [community reconstruction](https://github.com/ruslan831/PlantsVsZombies-decompilation/tree/master/Lawn) for event roles in Projectile.cpp, Plant.cpp, Board.cpp and Zombie.cpp. Relevant patterns include different impact materials, distinct throw and impact events, soft versus regular bites, and a separate lane ignition. V2 uses original recordings synthesized from Atoll recipes.

Measured dry clips after decoding to 44.1 kHz mono. Body is the time from 1% to 99% cumulative squared amplitude. Bass is the percentage of spectral energy below 150 Hz. The 50 ms peak is the strongest five consecutive 10 ms RMS bins combined, in dBFS. Values under 0.05% round to 0.0. Use numbers for diagnostics. Absolute levels across different reference uploads are unreliable.

## Reference measurements

| Clip | Body ms | Bass % | Garden comparison |
|---|---:|---:|---|
| [cherry-bomb-pvz1](https://www.myinstants.com/media/sounds/cherry-bomb-pvz1.mp3) | 1122 | 78.4 | Dhunburi |
| [plants-vs-zombies-groan-5](https://www.myinstants.com/media/sounds/plants-vs-zombies-groan-5.mp3) | 1274 | 26.5 | Spirit calls |
| [plants-vs-zombies-groan](https://www.myinstants.com/media/sounds/plants-vs-zombies-groan.mp3) | 915 | 25.6 | Spirit calls |
| [plants-vs-zombies-hit-2](https://www.myinstants.com/media/sounds/plants-vs-zombies-hit-2.mp3) | 96 | 54.5 | Coconut contact |
| [plants-vs-zombies-hit](https://www.myinstants.com/media/sounds/plants-vs-zombies-hit.mp3) | 140 | 37.1 | Coconut contact |
| [plants-vs-zombies-planting-sound-2](https://www.myinstants.com/media/sounds/plants-vs-zombies-planting-sound-2.mp3) | 181 | 0.5 | Plant |
| [plants-vs-zombies-planting-sound](https://www.myinstants.com/media/sounds/plants-vs-zombies-planting-sound.mp3) | 325 | 0.2 | Plant |
| [plants-vs-zombies-sun-pickup](https://www.myinstants.com/media/sounds/plants-vs-zombies-sun-pickup.mp3) | 598 | 1.6 | Iru collection |
| [plants-vs-zombies-victory-jingle](https://www.myinstants.com/media/sounds/plants-vs-zombies-victory-jingle.mp3) | 3255 | 42.3 | Victory |
| [plants-vs-zombies-wave](https://www.myinstants.com/media/sounds/plants-vs-zombies-wave.mp3) | 4101 | 63.6 | Warning sequence |
| [potato-mine-spudow](https://www.myinstants.com/media/sounds/potato-mine-spudow.mp3) | 1052 | 93.1 | Reef Cap |
| [pvz-puff-shroom-attack](https://www.myinstants.com/media/sounds/pvz-puff-shroom-attack.mp3) | 121 | 1.4 | Kashi launch |
| [pvz-pea-splat](https://www.myinstants.com/media/sounds/pvz-pea-splat.mp3) | 140 | 37.1 | Coconut contact |

## All 79 cues

Each pair shows V1 followed by V2. Loops are measured across one full cycle.

| Cue | Body ms | Bass % | 50 ms peak dBFS |
|---|---:|---:|---:|
| Kattala · Reef Cap | 701 → 859 | 63.3 → 30.6 | -15.1 → -16.1 |
| Mirus · lane fire | 956 → 695 | 54.4 → 6.7 | -15.4 → -17.0 |
| Dhunburi · burst | 472 → 431 | 60.9 → 47.1 | -16.4 → -17.4 |
| Coconut · light throw | 223 → 121 | 3.0 → 0.4 | -22.2 → -27.2 |
| Coconut · light hit | 178 → 97 | 21.6 → 21.3 | -19.9 → -21.8 |
| Coconut · heavy throw | 313 → 151 | 3.3 → 0.3 | -22.2 → -27.2 |
| Coconut · heavy hit | 235 → 138 | 32.9 → 25.6 | -18.0 → -20.0 |
| Sour splash | 361 → 207 | 0.3 → 0.1 | -20.9 → -23.9 |
| Breadfruit · lob | 372 → 303 | 8.2 → 4.5 | -20.9 → -24.9 |
| Breadfruit · smash | 287 → 167 | 68.8 → 3.5 | -17.5 → -19.5 |
| Kashikeyo · brace | 283 → 190 | 29.8 → 12.5 | -20.9 → -23.9 |
| Kashi · launch | 130 → 93 | 0.0 → 0.0 | -21.0 → -25.9 |
| Kashi · strike | 115 → 85 | 0.1 → 0.0 | -20.9 → -22.9 |
| Bite | 152 → 130 | 0.1 → 0.0 | -21.7 → -24.8 |
| Heavy bite | 162 → 131 | 30.0 → 0.7 | -21.8 → -23.8 |
| Tether whip | 197 → 168 | 1.6 → 0.6 | -20.9 → -23.8 |
| Plant in soil | 221 → 188 | 30.0 → 0.0 | -20.9 → -21.9 |
| Lift roots | 218 → 170 | 1.7 → 0.3 | -20.9 → -22.9 |
| Plant lost | 424 → 291 | 0.2 → 0.0 | -19.8 → -22.9 |
| Iru · collect | 350 → 510 | 0.0 → 0.0 | -25.3 → -24.3 |
| Iru · deposit | 355 → 80 | 0.0 → 0.0 | -25.3 → -31.3 |
| Card recharged | 379 → 235 | 0.1 → 0.0 | -25.3 → -31.3 |
| Iru · falling | 453 → 242 | 0.0 → 0.0 | -25.3 → -33.4 |
| Broom sweep | 408 → 375 | 5.3 → 1.1 | -20.9 → -23.9 |
| Gaadiyaa · roll | 1093 → 1095 | 27.9 → 14.9 | -20.9 → -23.9 |
| Kuda Fureytha · voice | 657 → 761 | 23.5 → 24.3 | -23.8 → -24.8 |
| Kuda Fureytha · arrival | 429 → 278 | 2.7 → 0.6 | -23.8 → -30.8 |
| Santhi Mariyambu · voice | 757 → 735 | 0.3 → 0.2 | -23.8 → -24.8 |
| Santhi Mariyambu · arrival | 469 → 459 | 1.3 → 1.0 | -23.8 → -24.8 |
| Foolhu Dhigu Handi · voice | 821 → 908 | 68.0 → 36.6 | -23.8 → -24.8 |
| Foolhu Dhigu Handi · arrival | 468 → 293 | 54.8 → 0.8 | -23.8 → -30.8 |
| Foolhu Dhigu Handi · boss | 1524 → 1490 | 66.0 → 26.7 | -17.9 → -19.9 |
| Safaru Kaiydha · voice | 802 → 874 | 55.7 → 39.9 | -23.8 → -24.8 |
| Safaru Kaiydha · arrival | 508 → 301 | 36.0 → 0.4 | -23.8 → -30.8 |
| Safaru Kaiydha · boss | 1546 → 1521 | 64.6 → 38.3 | -17.9 → -19.9 |
| Kashi Handi · voice | 783 → 777 | 4.6 → 8.4 | -23.8 → -24.8 |
| Kashi Handi · arrival | 436 → 281 | 1.3 → 0.7 | -23.8 → -30.8 |
| Vigani · voice | 784 → 781 | 1.5 → 0.9 | -23.8 → -24.8 |
| Vigani · arrival | 458 → 290 | 1.7 → 0.4 | -23.8 → -30.8 |
| Bodu Fureytha · voice | 841 → 924 | 65.7 → 28.2 | -23.8 → -24.8 |
| Bodu Fureytha · arrival | 479 → 296 | 62.5 → 0.8 | -23.8 → -30.8 |
| Santhi · laugh | 615 → 607 | 0.1 → 0.1 | -22.5 → -23.5 |
| Santhi · boss laugh | 1042 → 1003 | 6.6 → 5.5 | -18.6 → -19.6 |
| Spirit disperses | 284 → 245 | 1.5 → 0.2 | -22.7 → -26.7 |
| Spur clack | 183 → 175 | 0.1 → 0.0 | -20.9 → -22.9 |
| Sack rattle | 272 → 269 | 0.1 → 0.1 | -20.9 → -22.9 |
| Island opening | 1304 → 1053 | 42.9 → 43.7 | -19.8 → -21.8 |
| Camera glide | 674 → 630 | 5.8 → 2.6 | -24.3 → -26.3 |
| Ready | 329 → 204 | 59.0 → 6.3 | -19.3 → -21.3 |
| Set | 338 → 211 | 57.3 → 0.0 | -19.3 → -21.3 |
| Plant! | 522 → 440 | 33.3 → 18.7 | -17.6 → -19.6 |
| Wave banner | 507 → 357 | 57.9 → 10.2 | -19.5 → -23.5 |
| Huge wave · banner | 1199 → 293 | 53.8 → 0.0 | -17.8 → -21.8 |
| Boss · drum echo | 964 → 503 | 84.5 → 56.0 | -16.9 → -19.9 |
| Huge wave · warning | 1447 → 1350 | 24.0 → 0.0 | -19.6 → -21.6 |
| Final wave | 1389 → 1404 | 54.5 → 45.2 | -18.3 → -20.3 |
| Wave cleared | 840 → 684 | 16.1 → 7.0 | -18.9 → -20.9 |
| Victory | 1888 → 1877 | 6.9 → 4.3 | -18.8 → -19.9 |
| Defeat | 1519 → 1508 | 23.4 → 20.6 | -18.9 → -20.9 |
| Button | 69 → 67 | 0.0 → 0.0 | -26.0 → -29.0 |
| Select card | 141 → 131 | 0.0 → 0.0 | -26.0 → -28.9 |
| Pick up | 164 → 131 | 0.3 → 0.0 | -25.9 → -29.0 |
| Return seed | 146 → 122 | 0.7 → 0.1 | -26.0 → -29.0 |
| Cannot place | 179 → 153 | 25.9 → 11.4 | -26.0 → -29.0 |
| Pause | 192 → 161 | 0.1 → 0.0 | -26.0 → -28.9 |
| Resume | 205 → 158 | 0.2 → 0.0 | -25.9 → -29.0 |
| Confirm lineup | 335 → 242 | 0.1 → 0.0 | -22.6 → -25.6 |
| Seed slot 1 | 198 → 136 | 0.1 → 0.0 | -25.8 → -28.8 |
| Seed slot 2 | 204 → 144 | 0.1 → 0.0 | -25.8 → -28.8 |
| Seed slot 3 | 181 → 142 | 0.1 → 0.0 | -25.8 → -28.8 |
| Seed slot 4 | 184 → 139 | 0.1 → 0.0 | -25.8 → -28.8 |
| Seed slot 5 | 189 → 146 | 0.1 → 0.0 | -25.8 → -28.8 |
| Seed slot 6 | 189 → 143 | 0.1 → 0.0 | -25.8 → -28.8 |
| Seed slot 7 | 204 → 139 | 0.1 → 0.0 | -25.8 → -28.8 |
| Seed slot 8 | 172 → 145 | 0.1 → 0.0 | -25.8 → -28.8 |
| Seed slot 9 | 196 → 142 | 0.1 → 0.0 | -25.8 → -28.8 |
| Lagoon shore | 11610 → 11576 | 8.8 → 3.9 | -36.4 → -38.4 |
| Garden rhythm | 15504 → 15786 | 57.1 → 19.1 | -30.1 → -32.1 |
| Rush rhythm | 15733 → 15742 | 50.1 → 13.4 | -27.2 → -29.2 |
