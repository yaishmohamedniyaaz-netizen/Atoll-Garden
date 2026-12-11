#!/usr/bin/env python3
"""Cut Santhi Mariyambu's swinging pieces out of her painted torso (art/parts/santhi4/torso.png).

  upper.png   the torso without the pieces below: head, back hair, sack, hand on the sack, upper dress
  dress.png   the lower dress (front panels and the torn back flap); it hangs from the waist and swings
  locks.png   the hair locks hanging below her chin; they swing a beat behind the head
  lining.png  the dark inside of the dress, seen through the torn back between her legs (the painting
              had her back leg there; a walking leg leaves it, so this keeps the gap from showing the yard)

Every piece keeps a band that reaches under its neighbour, so nothing opens when the pieces turn.
The pieces are cropped; cut.json gives each crop's offset in torso.png pixels (rig.json uses it).
Only numpy and Pillow are needed:   python3 opus-test/fable/santhi-cut.py [--debug out.png]
Run opus-test/fable/santhi-arm.py after this one (it reads upper.png and dress.png), then parts2rig.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
DIR = ROOT / "art/parts/santhi4"
T = np.asarray(Image.open(DIR / "torso.png").convert("RGBA")).astype(np.float32)
H, W = T.shape[:2]
R, G, B, A = T[..., 0], T[..., 1], T[..., 2], T[..., 3]
present = A > 0
eps = 1e-3
gr = G / (R + eps)


def poly(points):
    im = Image.new("L", (W, H), 0)
    ImageDraw.Draw(im).polygon([tuple(p) for p in points], fill=255)
    return np.asarray(im) > 0


def grow(mask, px):
    """Dilate a boolean mask by px pixels (square-ish, via repeated 3x3 max filters on a PIL image)."""
    im = Image.fromarray((mask * 255).astype(np.uint8))
    while px > 0:
        k = min(px, 7)
        im = im.filter(ImageFilter.MaxFilter(2 * k + 1))
        px -= k
    return np.asarray(im) > 0


def flood(mask, seed):
    """Connected part of mask that contains seed (x, y)."""
    im = Image.fromarray((mask * 255).astype(np.uint8)).copy()   # fromarray shares a read-only buffer
    ImageDraw.floodfill(im, seed, 128)
    return np.asarray(im) == 128


def spread_into(rgba, own, target, steps):
    """Fill target pixels with the colour of the nearest own pixel, up to `steps` pixels away
    (a simple ring-by-ring nearest fill). Returns a new RGBA array."""
    out = rgba.copy()
    ys_, xs_ = np.nonzero(target)
    if not len(ys_):
        return out
    y0, y1 = max(0, ys_.min() - steps - 1), min(H, ys_.max() + steps + 2)
    x0, x1 = max(0, xs_.min() - steps - 1), min(W, xs_.max() + steps + 2)
    sub, have, tgt = out[y0:y1, x0:x1], own[y0:y1, x0:x1].copy(), target[y0:y1, x0:x1]
    for _ in range(steps):
        if not (tgt & ~have).any():
            break
        acc = np.zeros(sub.shape[:2] + (3,), np.float32)
        cnt = np.zeros(sub.shape[:2], np.float32)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dx == 0 and dy == 0:
                    continue
                h = np.roll(np.roll(have, dy, 0), dx, 1)
                c = np.roll(np.roll(sub[..., :3], dy, 0), dx, 1)
                acc += c * h[..., None]
                cnt += h
        new = tgt & ~have & (cnt > 0)
        sub[new, :3] = acc[new] / cnt[new, None]
        sub[new, 3] = 255
        have = have | new
    return out


# ---------------------------------------------------------------- the sack (stays on the torso)
# Its cloth is tan/brown (green about half of red); the dress is red (green under a third of red).
# The patches sewn on the dress are tan too, so the sack is the tan region joined to a seed in it,
# with a wall in front of the big patch so the fill cannot leak into it.
tan = present & (gr > 0.36) & (R > 80) & (B < G * 0.9)
wall = poly([[770, 1180], [955, 1180], [952, 1420], [770, 1420]])
sack = flood(tan & ~wall, (1100, 1000))
sack = grow(sack, 3)
# its ink line is thick and as dark as the dress's darkest red, so take the dark pixels near it
sack_ink = grow(sack, 36) & present & ~sack & (R + G + B < 300) & (gr < 0.5)
sack_all = grow(sack | sack_ink, 2) & present

# ---------------------------------------------------------------- the lower dress
WAIST = 1190            # cut line (torso px); the torso fades out over +-FEATHER below/above it
FEATHER = 26
below = np.zeros((H, W), bool)
below[WAIST - FEATHER:, :] = True
front_wall = poly([[0, 0], [330, 0], [330, 1060], [0, 1060]])     # keep the arm socket / locks out
back_wall = poly([[1290, 0], [W, 0], [W, H], [1290, H]])          # the sack's back rim (the flap ends sooner)
dress = present & below & ~sack_all & ~front_wall & ~back_wall
# The dress reaches under the sack's lower edge and above the cut line, so turning shows cloth.
outside = grow(~present, 40)                                     # near the sack's outer edge
under_sack = grow(dress, 60) & sack_all & ~outside
over_band = np.zeros((H, W), bool)
over_band[WAIST - FEATHER - 50:WAIST - FEATHER, :] = True
over_band &= present & ~sack_all & ~front_wall & ~back_wall
dress_rgba = T.copy()
dress_rgba[..., 3] = np.where(dress | over_band, 255, 0)
dress_rgba = spread_into(dress_rgba, dress | over_band, under_sack, 80)

# ---------------------------------------------------------------- hair locks below the chin
CHIN = 520
LOCK_FADE = 22
lock_area = poly([[0, CHIN - LOCK_FADE], [468, CHIN - LOCK_FADE], [488, 560], [476, 640], [452, 700],
                  [458, 760], [470, 860], [462, 945], [0, 945]])
hair_mid = present & (gr > 0.5) & (gr < 0.95) & (B > G * 0.88) & (R < 150)
hair_dark = present & (R + G + B < 150) & (gr > 0.2)
# the dress front edge behind the locks: right of this line is body (filled), left of it is open air,
# so everything painted there (strands and their light edge pixels) belongs to the locks
# (its lower part follows the outer side of the body's ink line, so the line stays on the body)
body_line = poly([[372, CHIN - 40], [W, CHIN - 40], [W, 1000], [430, 1000], [412, 950], [412, 940],
                  [415, 930], [418, 920], [427, 905], [431, 900], [427, 890], [423, 880], [418, 870],
                  [405, 860], [398, 850], [391, 840], [384, 830], [378, 820], [375, 810], [375, 790],
                  [371, 780], [369, 760], [368, 740], [360, 700], [356, 600]])
dress_red = (A > 128) & (gr < 0.3) & (R > 80)
over_body = lock_area & body_line & (hair_mid | (hair_dark & grow(hair_mid, 14)))
over_body = grow(over_body, 2) & lock_area & body_line & present & ~((gr < 0.25) & (R > 90))   # dress stays
# Below the hair mass the body's own ink line runs along that edge. Its outer pixels are as dark as
# hair and sit next to the paper's grey halo, so they would be taken for a strand: keep them on the body.
edge_keep = body_line & grow(~body_line, 16) & (np.arange(H)[:, None] >= 715)
over_body &= ~edge_keep
locks = (lock_area & ~body_line & present & ~grow(dress_red, 1)) | over_body
ys = np.arange(H)[:, None].astype(np.float32)
upper_rgba = T.copy()
upper_rgba[locks, 3] = 0
keep_body = present & ~locks & body_line & (ys >= CHIN - 60)
upper_rgba = spread_into(upper_rgba, keep_body, over_body, 60)
hole = over_body
locks_rgba = T.copy()
# Fade the locks' top edge into the head. The locks are solid from CHIN down; the torso keeps the hair
# down to CHIN + KEEP and lets it fade out there. So the two overlap by a wide band, and the seam
# stays closed when the locks turn (their far end rises and falls by about 20 px).
KEEP = 64
fade_in = np.clip((ys - (CHIN - LOCK_FADE)) / LOCK_FADE, 0, 1)
locks_rgba[..., 3] = np.where(locks, T[..., 3] * fade_in, 0)
keep_k = np.broadcast_to(np.clip(((CHIN + KEEP) - ys) / 40, 0, 1), (H, W))
top_band = locks & (ys < CHIN + KEEP)
filled = top_band & (upper_rgba[..., 3] > 0)                 # body colour already put under these strands
k = keep_k[top_band][:, None]
base = np.where(filled[top_band][:, None], upper_rgba[top_band, :3], T[top_band, :3])
upper_rgba[top_band, :3] = T[top_band, :3] * k + base * (1 - k)
upper_rgba[top_band, 3] = np.where(filled[top_band], 255, T[top_band, 3] * k[:, 0])

# ---------------------------------------------------------------- torso without the lower dress
fade_out = np.clip(((WAIST + FEATHER) - ys) / (2 * FEATHER), 0, 1)
upper_rgba[..., 3] = np.where(dress, upper_rgba[..., 3] * fade_out, upper_rgba[..., 3])

# ---------------------------------------------------------------- the lining (dark inside of the dress)
# The far half of the skirt, seen through the torn back: the middle front panel (with its torn tips),
# mirrored, moved back and up a little and put in shadow; a plain dark fill closes the gap's top.
SRC = (500, 1360, 770, 1772)            # x0, y0, x1, y1 in torso px
DST = (782, 1318)
panel = T[SRC[1]:SRC[3], SRC[0]:SRC[2]][:, ::-1].copy()
shade = np.array([64, 9, 11], np.float32)
panel[..., :3] = panel[..., :3] * 0.34 + shade * 0.4
lin = np.zeros((H, W, 4), np.float32)
lin[DST[1]:DST[1] + panel.shape[0], DST[0]:DST[0] + panel.shape[1]] = panel
top_fill = poly([[715, 1326], [1010, 1326], [1100, 1420], [1080, 1470], [822, 1470], [818, 1600], [760, 1600], [715, 1440]])
lin[top_fill & (lin[..., 3] < 255), :3] = shade * 1.05
lin[top_fill, 3] = 255
lining_shape = lin[..., 3] > 0

# ---------------------------------------------------------------- clean edge where the sleeve swings
# The paper's pale halo along the body's edge is hidden while the sleeve hangs over it, and shows as a
# white line once the sleeve swings away (santhi-arm.py puts dark cloth behind it). Take it off there.
ARM_BOX = poly([[340, 890], [540, 890], [540, 1230], [340, 1230]])


def defringe(rgba, zone, rounds=3):
    for _ in range(rounds):
        rgb, a = rgba[..., :3], rgba[..., 3]
        pale = (a > 0) & (rgb.min(2) > 115) & (rgb.max(2) - rgb.min(2) < 50)
        kill = pale & zone & grow(a < 40, 2)
        if not kill.any():
            break
        rgba[kill, 3] = 0
    return rgba


upper_rgba = defringe(upper_rgba, ARM_BOX)
dress_rgba = defringe(dress_rgba, ARM_BOX)
# The body's front edge behind the locks shows when they swing forward: no paper halo there, and no
# loose specks of dress left over in the open air in front of it.
EDGE_ZONE = poly([[320, CHIN + KEEP + 4], [480, CHIN + KEEP + 4], [480, 1000], [320, 1000]])
upper_rgba[EDGE_ZONE & ~body_line, 3] = 0
upper_rgba = defringe(upper_rgba, EDGE_ZONE)
locks_rgba = defringe(locks_rgba, EDGE_ZONE)
# ... and no dark red crumbs of the body's ink line left hanging on the locks (hair is grey-violet)
# (below the hair mass, where that line runs in the open, nothing of the locks is this close to it)
crumbs = EDGE_ZONE & (ys >= 712) & grow(body_line, 8) & ~body_line
locks_rgba[crumbs, 3] = 0

# ---------------------------------------------------------------- write cropped pieces
def save(name, rgba):
    a = rgba[..., 3] > 0
    ys_, xs_ = np.nonzero(a)
    x0, y0, x1, y1 = int(xs_.min()), int(ys_.min()), int(xs_.max()) + 1, int(ys_.max()) + 1
    if name == "upper":            # the root keeps torso.png's full canvas (rig bounds and scale stay the same)
        x0, y0, x1, y1 = 0, 0, W, H
    img = Image.fromarray(np.clip(rgba[y0:y1, x0:x1], 0, 255).astype(np.uint8), "RGBA")
    img.save(DIR / f"{name}.png", optimize=True)
    return [x0, y0]

offsets = {name: save(name, rgba) for name, rgba in
           [("upper", upper_rgba), ("dress", dress_rgba), ("locks", locks_rgba), ("lining", lin)]}
(DIR / "cut.json").write_text(json.dumps({"waist": WAIST, "chin": CHIN, "offsets": offsets}, indent=1) + "\n")
print("offsets", offsets)

if "--debug" in sys.argv:
    out = sys.argv[sys.argv.index("--debug") + 1]
    dbg = np.zeros((H, W, 3), np.uint8) + 255
    dbg[present] = (T[present, :3] * 0.35 + 160).astype(np.uint8)
    dbg[sack_all] = (60, 140, 220)
    dbg[dress] = (230, 60, 60)
    dbg[under_sack] = (255, 160, 0)
    dbg[locks] = (60, 200, 90)
    dbg[hole] = (0, 120, 40)
    dbg[lining_shape & ~present] = (120, 0, 160)
    Image.fromarray(dbg).resize((W // 2, H // 2)).save(out)
    print("debug", out)
