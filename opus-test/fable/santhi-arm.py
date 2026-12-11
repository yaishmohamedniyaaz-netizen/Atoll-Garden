#!/usr/bin/env python3
"""Make Santhi Mariyambu's swinging arm hold together (art/parts/santhi4).

Her sleeve (upper-arm.png) and her hand with its forearm stub (hand.png) were cut edge to edge: the
sleeve ends exactly where the body starts and the forearm ends exactly where the cuff starts. So the
moment the arm turns, the cuts open and the yard shows through. This writes three pieces that overlap:

  sleeve.png        the sleeve, with the light halo of the white paper taken off its edges
  sleeve-under.png  more sleeve cloth, in shadow, that reaches under the body's edge. It turns with the
                    sleeve and is painted under the body, so a forward swing uncovers cloth, not yard.
  forearm.png       the hand, halo taken off, with more forearm reaching up into the cuff and sleeve

At rest every added pixel is hidden (under the body or under the sleeve), so the still pose is unchanged.
arm.json gives the padding added to each canvas (rig.json pivots use it).
Run it after opus-test/fable/santhi-cut.py (it reads that script's upper.png and dress.png), then
run parts2rig. Only numpy and Pillow are needed:   python3 opus-test/fable/santhi-arm.py [--debug out.png]
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
DIR = ROOT / "art/parts/santhi4"
RIG = json.loads((DIR / "rig.json").read_text())
CUT = json.loads((DIR / "cut.json").read_text())
PART = {p["id"]: p for p in RIG["parts"]}

# Where the pieces sit at rest, in torso.png pixels (from rig.json: at - pivot).
SLEEVE_AT = (265, 928)          # upper-arm.png top-left
HAND_IN_SLEEVE = (-180, 80)     # hand.png top-left, in upper-arm.png pixels

REACH = 140                     # how far the hidden sleeve cloth reaches under the body (painting px)
STUB = 85                       # how far the added forearm reaches into the sleeve
STUB_UP = 30                    # ... and up under the cuff
PAD_SLEEVE = dict(l=0, t=50, r=REACH + 10, b=0)
PAD_HAND = dict(l=0, t=48, r=STUB + 10, b=0)


def load(name):
    return np.asarray(Image.open(DIR / name).convert("RGBA")).astype(np.float32)


def filt(mask, size, mode):
    im = Image.fromarray((mask * 255).astype(np.uint8))
    f = ImageFilter.MaxFilter if mode == "grow" else ImageFilter.MinFilter
    px = size
    while px > 0:
        k = min(px, 7)
        im = im.filter(f(2 * k + 1))
        px -= k
    return np.asarray(im) > 127


def defringe(img, rounds=3):
    """Take the pale, colourless edge pixels (left from the white paper) off a cut-out."""
    out = img.copy()
    for _ in range(rounds):
        rgb, a = out[..., :3], out[..., 3]
        pale = (a > 0) & (rgb.min(2) > 115) & (rgb.max(2) - rgb.min(2) < 50)
        near_air = filt(a < 40, 2, "grow")
        kill = pale & near_air
        if not kill.any():
            break
        out[kill, 3] = 0
    # soften what is left of the half-clear edge pixels that are still pale
    rgb, a = out[..., :3], out[..., 3]
    half = (a > 0) & (a < 250) & (rgb.min(2) > 105) & (rgb.max(2) - rgb.min(2) < 60)
    out[half, 3] = 0
    return out


def pad(img, p):
    h, w = img.shape[:2]
    out = np.zeros((h + p["t"] + p["b"], w + p["l"] + p["r"], 4), np.float32)
    out[p["t"]:p["t"] + h, p["l"]:p["l"] + w] = img
    return out


def nearest_fill(src, sources, targets, max_d):
    """For every target pixel: the colour of the nearest source pixel and its distance (inf beyond max_d)."""
    sy, sx = np.nonzero(sources)
    ty, tx = np.nonzero(targets)
    col = np.zeros((len(ty), 3), np.float32)
    dist = np.full(len(ty), np.inf, np.float32)
    S = np.stack([sx, sy], 1).astype(np.float32)
    for i in range(0, len(ty), 4000):
        Tp = np.stack([tx[i:i + 4000], ty[i:i + 4000]], 1).astype(np.float32)
        d2 = ((Tp[:, None, :] - S[None, :, :]) ** 2).sum(2)
        j = d2.argmin(1)
        d = np.sqrt(d2[np.arange(len(j)), j])
        col[i:i + 4000] = src[sy[j], sx[j], :3]
        dist[i:i + 4000] = d
    dist[dist > max_d] = np.inf
    return ty, tx, col, dist


def boundary(opaque):
    """Opaque pixels that touch a clear pixel (4 neighbours)."""
    p = np.pad(opaque, 1)
    inner = p[1:-1, 1:-1] & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
    return opaque & ~inner


def body_alpha(x0, y0, w, h):
    """Alpha of the body at rest (upper torso + lower dress) in a window of torso.png pixels."""
    out = np.zeros((h, w), np.float32)
    for name, off in (("upper.png", CUT["offsets"]["upper"]), ("dress.png", CUT["offsets"]["dress"])):
        a = load(name)[..., 3]
        ah, aw = a.shape
        # window pixel (i, j) is torso pixel (x0 + j, y0 + i); the piece covers torso (off .. off + size)
        jx0, jy0 = max(0, off[0] - x0), max(0, off[1] - y0)
        jx1, jy1 = min(w, off[0] + aw - x0), min(h, off[1] + ah - y0)
        if jx1 <= jx0 or jy1 <= jy0:
            continue
        piece = a[jy0 + y0 - off[1]:jy1 + y0 - off[1], jx0 + x0 - off[0]:jx1 + x0 - off[0]]
        out[jy0:jy1, jx0:jx1] = np.maximum(out[jy0:jy1, jx0:jx1], piece)
    return out


def main_piece(img, seed):
    """Drop the loose crumbs: keep only the pixels joined to the seed (x, y)."""
    from PIL import ImageDraw
    m = Image.fromarray(((img[..., 3] > 40) * 255).astype(np.uint8)).copy()
    ImageDraw.floodfill(m, seed, 128)
    out = img.copy()
    out[np.asarray(m) != 128, 3] = 0
    return out


# ---------------------------------------------------------------- sleeve
sleeve0 = load("upper-arm.png")
sleeve = main_piece(defringe(sleeve0), (130, 150))     # the torn tips had a few loose crumbs floating below
SH, SW = sleeve.shape[:2]
P = PAD_SLEEVE
S = pad(sleeve, P)                               # padded canvas, sleeve at (P.l, P.t)
op = S[..., 3] > 200
bd = boundary(op)
yy, xx = np.mgrid[0:S.shape[0], 0:S.shape[1]]
# The cut that faced the body: the straight right edge and the slanted top-right corner.
right_air = ~np.roll(op, -1, axis=1)
cut_edge = bd & right_air & (xx - P["l"] >= 150) & (yy - P["t"] >= 18) & (yy - P["t"] <= 238)
cut_edge &= ~((S[..., :3].min(2) > 105) & (S[..., :3].max(2) - S[..., :3].min(2) < 60))   # no paper-grey sources
# Every clear pixel whose nearest sleeve edge is that cut, up to REACH away.
clear = ~op
ty, tx, col_all, d_all = nearest_fill(S, bd, clear & filt(op, REACH, "grow"), REACH)
_, _, col_cut, d_cut = nearest_fill(S, cut_edge, clear & filt(op, REACH, "grow"), REACH)
faces_cut = np.isfinite(d_cut) & (d_cut <= d_all + 0.75)
# Hidden at rest: under the body (shrunk a little so no edge peeks out).
body = body_alpha(SLEEVE_AT[0] - P["l"], SLEEVE_AT[1] - P["t"], S.shape[1], S.shape[0])
hidden = (body > 250) & (filt(body > 250, 3, "shrink") | filt(cut_edge, 7, "grow"))
under = np.zeros_like(S)
keep = faces_cut & hidden[ty, tx]
shade = 1 - 0.34 * np.clip(d_cut[keep] / 80, 0, 1)        # deeper shadow further under the body
under[ty[keep], tx[keep], :3] = col_cut[keep] * shade[:, None]
under[ty[keep], tx[keep], 3] = 255
# A band of the sleeve's own pixels next to the cut, so the two pieces overlap instead of meeting.
band = op & filt(cut_edge, 26, "grow")
under[band] = S[band]
under[band, 3] = 255
# Smooth the streaks of the spread a little (not the copied band).
sm = np.asarray(Image.fromarray(under.astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2))).astype(np.float32)
fill_only = (under[..., 3] > 0) & ~band
a_keep = under[..., 3].copy()
inside = filt(under[..., 3] > 0, 4, "shrink")            # do not let the blur fade the outer edge
blend = fill_only & inside
under[blend, :3] = sm[blend, :3]
under[..., 3] = a_keep
# Feather the far edge of the hidden cloth so no hard line could ever show.
far = np.zeros(S.shape[:2], np.float32)
far[ty[keep], tx[keep]] = np.clip((REACH - d_cut[keep]) / 22, 0, 1)
far[band] = 1
under[..., 3] *= np.where(under[..., 3] > 0, far, 0)
# ... and let its lower end fade out, below where the cut against the body stops.
low = np.clip(1 - (yy - (P["t"] + 224)) / 26, 0, 1)
under[..., 3] *= np.where(band, 1, low)

# ---------------------------------------------------------------- hand and forearm
hand0 = load("hand.png")
hand = defringe(hand0)
Q = PAD_HAND
Hd = pad(hand, Q)
hop = Hd[..., 3] > 200
hbd = boundary(hop)
hy, hx = np.mgrid[0:Hd.shape[0], 0:Hd.shape[1]]
lx, ly = hx - Q["l"], hy - Q["t"]                 # hand.png pixel of each canvas pixel
right_cut = hbd & (lx >= 252) & (ly >= 36) & (ly <= 122)        # the stub's end, inside the sleeve
top_cut = hbd & (ly <= 40) & (lx >= 204) & ~right_cut             # its top, under the cuff
stub_edge = right_cut | top_cut
hclear = ~hop
zone = hclear & filt(hop, STUB, "grow")
ty2, tx2, hcol_all, hd_all = nearest_fill(Hd, hbd, zone, STUB)
_, _, hcol_cut, hd_cut = nearest_fill(Hd, stub_edge, zone, STUB)
_, _, _, hd_top = nearest_fill(Hd, top_cut, zone, STUB)
faces = np.isfinite(hd_cut) & (hd_cut <= hd_all + 0.75)
faces &= ~((hd_top <= hd_cut + 0.5) & (hd_top > STUB_UP))        # above the top cut: only a short way up
# Hidden at rest: under the sleeve (its cloth is painted over the hand).
sl_a = np.zeros(Hd.shape[:2], bool)
ox, oy = HAND_IN_SLEEVE[0] - Q["l"], HAND_IN_SLEEVE[1] - Q["t"]     # canvas pixel (j, i) = sleeve pixel (j + ox, i + oy)
sop_full = sleeve[..., 3] > 250
sop = filt(sop_full, 2, "shrink")
sx0, sy0 = max(0, -ox), max(0, -oy)
sx1, sy1 = min(Hd.shape[1], SW - ox), min(Hd.shape[0], SH - oy)
sl_a[sy0:sy1, sx0:sx1] = sop[sy0 + oy:sy1 + oy, sx0 + ox:sx1 + ox]
sl_full = np.zeros(Hd.shape[:2], bool)
sl_full[sy0:sy1, sx0:sx1] = sop_full[sy0 + oy:sy1 + oy, sx0 + ox:sx1 + ox]
sl_a |= sl_full & filt(stub_edge, 7, "grow")                      # right at the cut the two pieces touch
keep2 = faces & sl_a[ty2, tx2]
fore = Hd.copy()
fore[ty2[keep2], tx2[keep2], :3] = hcol_cut[keep2]
fore[ty2[keep2], tx2[keep2], 3] = 255
added = np.zeros(Hd.shape[:2], bool)
added[ty2[keep2], tx2[keep2]] = True
sm2 = np.asarray(Image.fromarray(fore.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6))).astype(np.float32)
soft = added & filt(fore[..., 3] > 0, 3, "shrink")
fore[soft, :3] = sm2[soft, :3]

# ---------------------------------------------------------------- save
Image.fromarray(sleeve.astype(np.uint8)).save(DIR / "sleeve.png")
Image.fromarray(under.astype(np.uint8)).save(DIR / "sleeve-under.png")
Image.fromarray(fore.astype(np.uint8)).save(DIR / "forearm.png")
(DIR / "arm.json").write_text(json.dumps({"pad": {"sleeve-under": [P["l"], P["t"]], "forearm": [Q["l"], Q["t"]]},
                                          "reach": REACH, "stub": STUB}, indent=1) + "\n")
print("sleeve", sleeve.shape[1::-1], "fringe off:", int((sleeve0[..., 3] > 0).sum() - (sleeve[..., 3] > 0).sum()),
      "| under", under.shape[1::-1], "hidden cloth px:", int(keep.sum()),
      "| forearm", fore.shape[1::-1], "added px:", int(keep2.sum()),
      "fringe off:", int((hand0[..., 3] > 0).sum() - (hand[..., 3] > 0).sum()))

if "--debug" in sys.argv:
    out = sys.argv[sys.argv.index("--debug") + 1]
    def on(img, bg=(120, 160, 255)):
        a = img[..., 3:4] / 255
        return Image.fromarray((img[..., :3] * a + np.array(bg, np.float32) * (1 - a)).astype(np.uint8))
    ims = [on(sleeve), on(under), on(fore)]
    Wd = sum(i.width for i in ims) + 20 * len(ims)
    sheet = Image.new("RGB", (Wd, max(i.height for i in ims) + 20), "white")
    x = 10
    for i in ims:
        sheet.paste(i, (x, 10)); x += i.width + 20
    sheet.save(out)
    print(out)
