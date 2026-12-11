# Paint to rig

From the repo root, install once with Node 22 or newer.

```sh
npm ci --prefix tools/paint2rig
```

Run one command per painting. It writes `src/rigs/<id>.js` and two PNGs under `opus-test/rig-output/paint2rig/`. The PNGs show the painting and rig at 4× and 1×, plus a strip with idle, action and hit poses.

```sh
node tools/paint2rig/paint2rig.mjs art/paintings/mirihi-2.png art/paintings/mirihi.json
```

Use `--rig-dir folder` to try a trace without replacing a game rig. `--preview-dir folder` changes the PNG destination. `--compare-existing src/rigs/<id>.js` adds a third panel. The console prints silhouette intersection over union and mean color error on a 0–255 scale over the union of the two sprites.

## Mark up the painting

```json
{
  "id": "example",
  "height": 42,
  "ground": [510, 870],
  "parts": [
    {
      "id": "leaf", "pivot": [480, 480],
      "points": [[280, 150], [620, 140], [540, 505], [360, 450]],
      "colors": ["#367835", "#94bc4d"], "tolerance": 40, "expand": 12
    }
  ],
  "action": {
    "timer": "animTimer", "duration": 0.65,
    "body": { "sy": 0.06 }, "parts": { "leaf": { "angle": -0.1 } }
  }
}
```

- `height` is the height above ground in game pixels. Points, pivots and mask expansion use source PNG pixels, measured from the upper left. The PNG needs a clear white background or transparency with some space around the plant. Add `backgroundHoles` seed points for any enclosed paper showing through.
- Parts use a polygon, RGB color matches, or both. Later parts render on top and take priority at overlapping pixels. The rest becomes `body`. Set `parent` to an earlier part to inherit its motion. Place pivots on painted seams and keep eyes in small masks with `blink: true`. `hideBelow` gives a part an HP fraction at which it disappears.
- The trace adds brown exterior ink with the same 1.5 px stroke used by Mirus. Set `inkWidth` lower for thick pre-painted outlines. Adjust `trace.resolution`, `trace.layerDifference` and `trace.filterSpeckle` if the preview loses detail. A small underlap over the next part covers the seam as it moves. A part with `behind: true` can also take `underBody` (game pixels): it reaches that far under the body's own paint, so a leg that swings out from under clothes shows its own colour instead of a hole. Give such a part `bodyOver: false` as well, so the body's own `bodyUnderlap` does not smear body colours over it. Where one surface is cut in two (cloth across a waist, a mass of hair), list the later part in the earlier part's `copyUnder` (or in `bodyCopyUnder` for the body): the underlap under that part is then the painting's own paint instead of the nearest colour, so the seam cannot show at rest. Keep the default where the later part is a different thing lying on top (a hand over a robe), or its picture would stay behind when it moves. Where a part on top swings far away (an arm hanging in front of a robe), the edge of the underlap would show as a stepped line. Give the part underneath an `underShade` (or `bodyUnderShade` for the body): a list of `{ "under": [part ids], "points": [...], "color": "#rrggbb", "fade": game px }`. Under those parts its paint then fills the drawn shape and fades from the nearest own colour to that one shadow colour, so the edge that shows is a line you drew.
- Actions read the game's own timers in seconds. The default snap anticipates, overshoots and settles. Set `mode: "countdown"` for a fuse. For custom state, assign `AG.RIGS[id].action = (plant, time, quiet, timerAmount) => ({ amount, body, parts })` in a separate script after registration. Rotation uses radians. Translations use game pixels. Scale values are changes from 1.
- For a new in-game ID, load its generated file after `src/paint-rig.js` in `index.html` and in the rig gallery. Existing IDs are replaced by the generated module. A monster can use the same output, with a draw caller that supplies its own state and timers.

VTracer clusters and traces the paint into Path2D shapes. The runtime caches the painted pieces, hit-flash tiles and common board idle poses. The painting PNGs are authoring inputs. [VTracer Node library](https://github.com/neplextech/vectorizer)
