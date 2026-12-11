# Atoll Garden — Maldivian Goathi Defense

Open `index.html` in any modern browser. The game runs locally with zero build step, server, or external network dependencies. Keep `index.html`, `style.css`, `game.js`, `manifest.webmanifest`, `src/`, and `assets/` together.

Defend a 3D-projected, HD pixel-art **Feydhoo coral-stone *goathi*** (inspired by *Bidheysi Ge* in Addu Atoll, Maldives) across five escalating waves (each introduces a new spirit, ends in a flagged "huge wave", and the last finishes on a *Bodu Fureytha* boss) — from golden *Hendhunu* lagoon morning through *Mendhuru* noon, *Hulhangu* monsoon squalls, crimson *Maghrib* dusk, and *Handhuvaru* full-moon night (plus **Endless *Handhuvaru*** mode after victory).

## Maldivian Plant Characters & Traditional Tools

| Key | Defender | Thaana | Role |
| --- | --- | --- | --- |
| `1` | **Mirihi** | `މިރިހި` | Coastal beach daisy that pops golden **Iru** (+25) sun orbs. |
| `2` | **Dhivehi Ruh** | `ދިވެހި ރުއް` | Lobs green *kurumba* (18 damage) from a regrowing stack over your plants at the first spirit in its lane. Cheap and reliable early, but a lane of Ruh alone will not hold the later spirits. Every fifth throw is a heavy *kaashi* that cracks armor. Can hit *Kashi-Handi* mid-vault and stands tall enough to stop her jumping over it. |
| `3` | **Kashikeyo** | `ކަށިކެޔޮ` | Stilt-rooted screwpine wall that absorbs heavy hits, shoves spirits back with saw-toothed fronds, and stuns charging *Vigani*. |
| `4` | **Bilamagu** | `ބިލަމަގު` | Cauliflorous sour bilimbi tree that splashes tart juice to halve spirit speed. |
| `5` | **Githeyo Mirus** | `ގިތެޔޮ މިރުސް` | Fiery Maldivian Scotch bonnet chili firing twin burning bursts — deals bonus damage and sends *Foolhu Dhigu Handi* scrambling backward! |
| `6` | **Banbukeyo** | `ބަނބުކެޔޮ` | Addu breadfruit matriarch (with a perched white *Dhon Dheeni* tern) lobbing heavy 3D parabolic mortars down its lane; each breadfruit bursts over the 3x3 squares around it and cracks coral armor. |
| `7` | **Dhunburi** | `ދުނބުރި` | Instant crackling coastal leaf ward that detonates in a 3×3 ember blast — extra effective against *Safaru Kaiydha*! |
| `Q` | **Iloshi Fathi** | `އިލޮށިފަތި` | Coconut-midrib yard broom that sweeps an entire lane back in a wave of coral sand. |
| `X` | **Udhali** | `އުދަލި` | Gardening hoe that clears a plot and refunds 50% of its *Iru* cost. |

Five coconut-laden wooden **Gaadiyaa** handcarts guard the *fenda* porch apron as one-time last-line lane savers.

## Waves

| Wave | Stage | New spirit(s) | Counter |
| --- | --- | --- | --- |
| 1 | *Hendhunu* morning | Kuda Fureytha | **Dhivehi Ruh** |
| 2 | *Mendhuru* noon | Kashi-Handi, Santhi Mariyambu | tall Ruh palm blocks her vault; **Bilamagu** slows |
| 3 | *Hulhangu* monsoon | Vigani, Foolhu Dhigu Handi | **Kashikeyo** stuns Vigani; **Githeyo Mirus** vs Foolhu |
| 4 | *Maghrib* dusk | Safaru Kaiydha | **Dhunburi** |
| 5 | *Handhuvaru* night | Bodu Fureytha (final boss) | **Banbukeyo** (plus Dhunburi) |

Every wave ends in a flagged huge wave. *Iru* is tight: sun orbs fall every 13 s, the well gifts one every 36 s, and *Mirihi* blooms every 13 s, so spend on counters rather than extra Ruh. Endless *Fire Land* (after victory) mixes the whole roster, spawns faster each night and adds more *Bodu Fureytha* as the wave counter climbs.

## Maldivian Folklore Spirits

- **Kuda Fureytha (`ކުޑަ ފުރޭތަ`)** — Nimble reef-edge imps marching ashore from the lagoon.
- **Santhi Mariyambu (`ސަންތި މަރިޔަނބު`)** — Hunched island legend carrying her bursting pearly *dhaiygoani* tooth-sack, hushing close defenders.
- **Kashi-Handi (`ކަށި ހަންޑި`)** — Swift crimson-shawled sea spirit whose clicking heel-spurs announce her arrival before she vaults over the first low plant.
- **Vigani (`ވިގަނި`)** — Shadowy straight-line charger crowned with an amber *avahtehi* flame.
- **Foolhu Dhigu Handi (`ފޫޅުދިގު ހަންޑި`)** — Long-reaching spirit wielding a coiled glowing tether across two tiles; vulnerable to spicy *Githeyo Mirus*.
- **Safaru Kaiydha (`ސަފަރު ކަތްދަ`)** — Sea-mist matriarch rattling a coconut-shell *dhaani* dipper, summoning mischievous shore attendants and chilling nearby *Mirihi*; startled by crackling *Dhunburi* pops.
- **Bodu Fureytha (`ބޮޑު ފުރޭތަ`)** — One-eyed reef giant clad in pale *hirigaa* coral-stone armor hefting a weathered *dhoni* beam.

## Controls

- **Mouse / Touch**: Tap a seed card, then tap any swept *kashiveli* courtyard tile. Tap or hover over golden **Iru** orbs to collect them.
- **Keyboard**: `1`–`7` plants, `Q` *Iloshi Fathi*, `X` *Udhali*, `Arrow` keys or `WASD` + `Enter` to plant, `C` collect all *Iru*, `G` start wave early, `Space` pause, `M` mute, `F` open *Rashuge Foth* Almanac, `Esc` cancel tool or close modal.

## Setting, Folklore & Attribution

Open **Rashuge Foth (`ރަށުގެ ފޮތް`)** inside the game for plant botany notes, documented Maldivian folklore references (Hasan Ahmed Manik's *Maldivian Myths*, Xavier Romero-Frias's *Folk Tales of the Maldives* & *The Maldive Islanders*, Aishath Naazneen's oral accounts, *Dhauru*, *Maldives Heritage Association*'s Bidheysi Ge restoration, and contemporary Dhivehi picturebook research), and clear distinctions between documented oral tradition and playful game adaptation.

All 3D scenery, character animations, and pixel-art sprites are generated cleanly at runtime via integer pixel-art rasterization (`src/pixel.js`, `src/sprites.js`, `src/world3d.js`) with bundled [Noto Sans Thaana](assets/noto-sans-thaana.ttf) under the [SIL Open Font License](assets/noto-sans-thaana-OFL.txt).
