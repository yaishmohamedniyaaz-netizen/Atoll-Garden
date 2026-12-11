#!/usr/bin/env python3
"""Re-cut Santhi Mariyambu's legs (thigh, shin, foot on each side) from her current rig pieces.

Why: the first leg pieces were straight-edged blocks cut out of the painting. They also carried the dress
paint that hangs over the thighs, so in the walk those dress bits swung with the legs, the blocks' straight
edges showed against the dress, the knees opened straight seams and each foot was cut flat at the block edge.

What it does, per leg (everything in full.png pixels; the rig's (0, 0) is full.png (950, 1480)):
  * Takes the leg as the rig draws it now (its three old pieces over each other) and sorts every pixel that
    shows in the standing pose into dress, trouser or foot. Colour decides between red dress and grey trouser;
    the dark outline pixels go with the nearer of the two; a hand-drawn line along each trouser cuff
    separates the trouser from the foot.
  * Dress paint moves into the dress piece (or, for the dress's back hem behind the far leg, into the
    lining), so it now moves with the dress.
  * Trouser: the painted trouser, carried on up under the dress as a plain tube (nearest trouser colour,
    outline colour on its outer edge). Thigh and shin split at the knee, and both keep a disk round the
    knee, so a bent knee stays round and closed.
  * Foot: everything below the cuff line, plus the ankle carried on up under the cuff (nearest skin colour,
    foot outline on its sides), so a turning foot never shows a flat cut.
  * A pixel that shows in the standing pose keeps its exact colour, so she stands exactly as before. New
    paint goes only where a piece drawn later covers it in the standing pose.
The hip, knee and ankle points stay where they were. It reads the old pieces from git commit BASE, so a
second run gives the same result. Writes the PNGs of the six leg pieces, dress.png and lining.png and their
pivot / at entries in rig.json. Then: node tools/parts2rig/parts2rig.mjs art/parts/santhi4/rig.json
Needs numpy, Pillow and scipy.      python3 opus-test/fable/santhi-legs.py [--debug out.png]
"""
import io, json, re, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
DIR = ROOT / "art/parts/santhi4"
RIG = DIR / "rig.json"
BASE = "11ddbc5"                        # the rig whose leg pieces this re-cuts
ORIGIN = np.array([950, 1480])          # the torso's pivot in full.png: the rig's (0, 0)


def git(path):
    return subprocess.run(["git", "-C", str(ROOT), "show", f"{BASE}:{path}"], capture_output=True, check=True).stdout


def rgba(data):
    return np.asarray(Image.open(io.BytesIO(data)).convert("RGBA")).astype(np.float32) / 255


FULL = rgba(git("art/parts/santhi4/full.png"))
H, W = FULL.shape[:2]
yy, xx = np.mgrid[0:H, 0:W]
spec = json.loads(git("art/parts/santhi4/rig.json"))
parts = {p["id"]: p for p in spec["parts"]}
src = git("src/spirit-rigs/santhi_mariyambu.js").decode()
layers = [json.loads(m) for m in re.findall(r"^\s*(\{\"id\".*\})", src, re.M)]
order = [l["id"] for l in layers]
assert all(not parts[i].get("rest") for i in order), "a part has a rest angle: baked image != source png"


def full_size(img, x0, y0):
    rgb, a = np.zeros((H, W, 3), np.float32), np.zeros((H, W), np.float32)
    rgb[y0:y0 + img.shape[0], x0:x0 + img.shape[1]] = img[..., :3]
    a[y0:y0 + img.shape[0], x0:x0 + img.shape[1]] = img[..., 3]
    return rgb, a


old = {}                                 # id -> (rgb, alpha) full size, straight colour; and its png rect
rect = {}
for l in layers:
    img = rgba(git(str(Path("art/parts/santhi4") / parts[l["id"]]["png"])))
    x0, y0 = int(l["bounds"][0]) + ORIGIN[0], int(l["bounds"][1]) + ORIGIN[1]
    assert (l["bounds"][2] - l["bounds"][0], l["bounds"][3] - l["bounds"][1]) == (img.shape[1], img.shape[0])
    old[l["id"]] = full_size(img, x0, y0)
    rect[l["id"]] = (x0, y0, x0 + img.shape[1], y0 + img.shape[0])
joint = {l["id"]: np.array(l["pivot"]) + ORIGIN for l in layers}


def over(top, bottom):
    (tr, ta), (br, ba) = top, bottom
    a = ta + ba * (1 - ta)
    rgb = (tr * ta[..., None] + br * (ba * (1 - ta))[..., None]) / np.maximum(a, 1e-6)[..., None]
    return rgb, a


def masked(piece, m):
    return piece[0], np.where(m, piece[1], 0).astype(np.float32)


def covered_after(pid, pieces):
    c = np.zeros((H, W), bool)
    for other in order[order.index(pid) + 1:]:
        c |= pieces[other][1] > 0.5
    return c


def polygon(points):
    im = Image.new("L", (W, H), 0)
    ImageDraw.Draw(im).polygon([tuple(p) for p in points], fill=1)
    return np.asarray(im).astype(bool)


def capsule(a, b, r):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((xx - a[0]) * d[0] + (yy - a[1]) * d[1]) / (d @ d), 0, 1)
    return (xx - a[0] - t * d[0]) ** 2 + (yy - a[1] - t * d[1]) ** 2 <= r * r


def nearest_fill(rgb, source, target):
    _, (iy, ix) = ndimage.distance_transform_edt(~source, return_indices=True)
    rgb[target] = rgb[iy[target], ix[target]]


# colour classes, from the painting itself
fr, fg, fb = FULL[..., 0], FULL[..., 1], FULL[..., 2]
fmax = FULL[..., :3].max(-1)
solid = FULL[..., 3] > 0.5
DRESS = solid & (fr > 0.30) & (fb < 0.55 * fr) & (fg < 0.62 * fr)
TROUSER = solid & (fb > 0.72 * fr) & (fmax > 0.16) & (fmax < 0.85)
SKIN = solid & (fr > 0.45) & (fg > 0.5 * fr) & (fr > fb) & (fr - fb > 0.12)
d_dress = ndimage.distance_transform_edt(~DRESS)
d_trouser = ndimage.distance_transform_edt(~TROUSER)

LEGS = {
    # cuff: the bottom edge of the trouser cuff; the foot is below it. trouser: a generous outline round
    # the trouser (colour sorts dress from trouser inside it; outside it all is dress). back: dress paint
    # below this line hangs behind the leg (the dress's back hem), so it goes to the lining.
    "near": dict(
        foot=[(470, 1835), (676, 1847), (700, 1855), (725, 1860), (760, 1862), (800, 1862), (822, 1859), (850, 1851),
              (872, 1838), (960, 1815), (960, 2048), (470, 2048)],
        trouser=[(684, 1380), (884, 1380), (884, 1700), (890, 1790), (900, 1840), (905, 1890), (650, 1890), (655, 1847),
                 (668, 1800), (684, 1720)],
        back=None,
        # below the dress tips: only trouser here (its outline's red-brown inner edge reads as dress by colour)
        pure=[[(678, 1730), (876, 1730), (878, 1790), (884, 1836), (905, 1890), (650, 1890), (655, 1847), (668, 1800),
               (674, 1760)]]),
    "far": dict(
        foot=[(1300, 1900), (1350, 1850), (1376, 1822), (1387, 1812), (1395, 1802), (1407, 1787), (1422, 1767),
              (1436, 1748), (1446, 1742), (1470, 1762), (1510, 1798), (1550, 1835), (1600, 1835), (1600, 2048),
              (1300, 2048)],
        trouser=[(1100, 1540), (1310, 1540), (1385, 1640), (1428, 1688), (1452, 1728), (1462, 1760), (1400, 1845),
                 (1330, 1845), (1288, 1800), (1236, 1754), (1186, 1718), (1134, 1684), (1092, 1650)],
        back=[(1000, 1640), (1130, 1690), (1160, 1703), (1200, 1708), (1220, 1725), (1240, 1742), (1260, 1759),
              (1280, 1779), (1300, 1803), (1317, 1823), (1340, 1852), (1340, 1900), (1000, 1900)],
        # the trouser's shaded underside: no dress hangs over it, but its dark brown reads as dress by colour
        pure=[[(1180, 1668), (1200, 1668), (1250, 1690), (1300, 1720), (1340, 1745), (1345, 1790), (1330, 1815),
               (1317, 1822), (1300, 1802), (1280, 1778), (1260, 1758), (1240, 1741), (1220, 1724), (1200, 1707),
               (1180, 1701)],
              # the cuff's front end, in shadow (dark maroon), up to its outline against the background
              [(1340, 1662), (1372, 1678), (1390, 1690), (1400, 1699), (1410, 1704), (1420, 1710), (1427, 1717),
               (1431, 1727), (1433, 1740), (1436, 1750), (1436, 1760), (1340, 1760)]]),
}

new = dict(old)          # id -> (rgb, alpha) as it will be drawn
klass = np.zeros((H, W), np.uint8)   # debug: 1 trouser, 2 dress, 3 lining, 4 foot, 5 made trouser, 6 made ankle
info = {}


def build_leg(side, cfg):
    ids = ["foot-" + side, "shin-" + side, "thigh-" + side]
    Hj, Kj, Aj = joint[ids[2]], joint[ids[1]], joint[ids[0]]
    leg = old[ids[0]]
    for pid in ids[1:]:
        leg = over(old[pid], leg)
    rgb, a = leg[0].copy(), leg[1].copy()
    cover = covered_after(ids[2], old)
    vis = (a > 0.004) & ~cover
    footzone, tz = polygon(cfg["foot"]), polygon(cfg["trouser"])
    back = polygon(cfg["back"]) if cfg["back"] else np.zeros((H, W), bool)
    pure = np.zeros((H, W), bool)
    for poly in cfg["pure"] or []:
        pure |= polygon(poly)
    foot = vis & footzone
    upper = vis & ~footzone
    # dark outline pixels go with the nearer of front dress and trouser (the back hem is not asked)
    d_front = ndimage.distance_transform_edt(~(DRESS & ~back))
    is_trouser = upper & tz & ~back & (TROUSER | (~DRESS & (d_trouser < d_front)) | pure)
    # thin slivers (a dress tip's outline next to the trouser) and tiny islands are dress
    disk5 = (np.add.outer(np.arange(-5, 6) ** 2, np.arange(-5, 6) ** 2) <= 25)
    opened = ndimage.binary_opening(is_trouser, structure=disk5) | (is_trouser & pure)
    lab, n = ndimage.label(opened)
    sizes = ndimage.sum(np.ones_like(lab), lab, range(n + 1))
    is_trouser = opened & (sizes >= 400)[lab]
    is_dress = upper & ~is_trouser
    to_back = is_dress & back
    to_front = is_dress & ~back
    # dress paint into the dress (drawn over the legs) and the lining (drawn under them)
    new["dress"] = over(new["dress"], masked(leg, to_front))
    new["lining"] = over(masked(leg, to_back), new["lining"])
    # trouser: what shows, plus a tube up under whatever covers it now
    hidden = covered_after(ids[2], new) | (new["dress"][1] > 0.5)
    tro_rgb = rgb.copy()
    u1 = (Kj - Hj) / np.linalg.norm(Kj - Hj)
    u2 = (Aj - Kj) / np.linalg.norm(Aj - Kj)

    def half_width(P, Q, ts):
        u = (Q - P) / np.linalg.norm(Q - P); nrm = np.array([-u[1], u[0]])
        out = []
        for t in ts:
            c = P + t * (Q - P)
            s = np.arange(-160, 161)
            px = (c[None] + s[:, None] * nrm[None]).round().astype(int)
            on = is_trouser[px[:, 1], px[:, 0]] & (a[px[:, 1], px[:, 0]] > 0.5)
            if on.any():
                out.append((s[on].max() - s[on].min()) / 2)
        return float(np.median(out)) if out else 60.0
    # the trouser is one baggy tube: its width where the shin shows whole (under the dress hem, over the cuff)
    wT = wS = half_width(Kj, Aj, np.linspace(0.1, 0.5, 9)) + 2
    tube = capsule(Hj, Kj, wT) | capsule(Kj, Aj, wS)
    made = tube & hidden & ~is_trouser & ~footzone
    trouser = is_trouser | made
    solid_tro = is_trouser & (a > 0.9) & TROUSER
    nearest_fill(tro_rgb, solid_tro, made)
    mf = made.astype(np.float32)
    den = ndimage.gaussian_filter(mf, 7)
    for ch in range(3):
        sm = ndimage.gaussian_filter(tro_rgb[..., ch] * mf, 7) / np.maximum(den, 1e-6)
        tro_rgb[..., ch] = np.where(made, sm * 0.55, tro_rgb[..., ch])    # in the shade under the dress
    ink_px = is_trouser & ~TROUSER & ~DRESS & (ndimage.distance_transform_edt(trouser) < 5)
    ink = np.median(rgb[ink_px], axis=0) if ink_px.sum() > 20 else np.array([0.2, 0.06, 0.06])
    rim = made & (ndimage.distance_transform_edt(ndimage.binary_fill_holes(trouser)) <= 6)
    tro_rgb[rim] = ink
    tro_a = np.where(is_trouser, a, 0) + np.where(made, 1, 0)
    # knee: both pieces keep a disk that spans the trouser at the knee
    bis = (u1 + u2) / np.linalg.norm(u1 + u2)
    side_of = (xx - Kj[0]) * bis[0] + (yy - Kj[1]) * bis[1]
    across = np.array([-bis[1], bis[0]])
    s = np.arange(-170, 171)
    px = (Kj[None] + s[:, None] * across[None]).round().astype(int)
    on = trouser[px[:, 1], px[:, 0]]
    rK = float(np.abs(s[on]).max()) + 3 if on.any() else 80.0
    knee = (xx - Kj[0]) ** 2 + (yy - Kj[1]) ** 2 <= rK * rK
    thigh_m = trouser & ((side_of < 0) | knee)
    shin_m = trouser & ((side_of >= 0) | knee)
    new[ids[2]] = (tro_rgb, np.where(thigh_m, tro_a, 0).astype(np.float32))
    new[ids[1]] = (tro_rgb, np.where(shin_m, tro_a, 0).astype(np.float32))
    # foot: below the cuff, plus the ankle carried up under the cuff as a disk round the ankle joint. The
    # foot keeps itself level while the shin tilts, so it turns a lot against the shin: a disk round its
    # own pivot turns in place and stays under the cuff, and fills the gap that opens under the cuff.
    f_rgb = rgb.copy()
    u_sh = (Aj - Kj) / np.linalg.norm(Aj - Kj)
    across = np.array([-u_sh[1], u_sh[0]])
    near_cuff = foot & (a > 0.9) & (ndimage.distance_transform_edt(~upper) < 8)
    off = (xx[near_cuff] - Aj[0]) * across[0] + (yy[near_cuff] - Aj[1]) * across[1]
    lo, hi = np.percentile(off, 1), np.percentile(off, 99)
    rA = float(np.clip(max(-lo, hi), 34, 62))
    ext = ((xx - Aj[0]) ** 2 + (yy - Aj[1]) ** 2 <= rA * rA) & ~footzone
    skin_px = foot & SKIN & (a > 0.9) & (np.hypot(xx - Aj[0], yy - Aj[1]) < 140)
    skin = np.median(rgb[skin_px], axis=0)
    f_ink_px = foot & ~SKIN & (a > 0.9) & (ndimage.distance_transform_edt(foot) < 5)
    f_ink = np.median(rgb[f_ink_px], axis=0) if f_ink_px.sum() > 20 else ink
    side_off = (xx - Aj[0]) * across[0] + (yy - Aj[1]) * across[1]
    f_rgb[ext] = skin * 0.85
    edge = ext & ((side_off < lo + 7) | (side_off > hi - 7))
    f_rgb[edge] = f_ink
    f_rgb[ext & ((side_off < lo) | (side_off > hi))] = f_ink
    f_a = np.where(foot, a, 0) + np.where(ext & ~foot, 1, 0)
    # close the seam along the cuff line and the pin holes the painting's white highlights left in the foot
    seam = ndimage.binary_dilation(ext, iterations=4) & footzone & (side_off > lo) & (side_off < hi) & (f_a < 0.9)
    holes = ndimage.binary_fill_holes(f_a > 0.5) & (f_a <= 0.5) & footzone
    fix = seam | holes
    nearest_fill(f_rgb, foot & (a > 0.9), fix)
    f_a[fix] = 1
    new[ids[0]] = (f_rgb, f_a.astype(np.float32))
    info.setdefault("fixed", {})[side] = dict(seam=int(seam.sum()), holes=int(holes.sum()))
    klass[is_trouser] = 1; klass[to_front] = 2; klass[to_back] = 3; klass[foot] = 4; klass[made] = 5; klass[ext] = 6
    info[side] = dict(trouser=int(is_trouser.sum()), dress=int(to_front.sum()), lining=int(to_back.sum()),
                      foot=int(foot.sum()), made=int(made.sum()), ankle=int(ext.sum()),
                      wT=round(wT, 1), wS=round(wS, 1), rK=round(rK, 1), rA=round(rA, 1), ankle_lo_hi=(round(lo), round(hi)))


build_leg("near", LEGS["near"])
build_leg("far", LEGS["far"])


def composite(pieces):
    c = (np.zeros((H, W, 3), np.float32), np.zeros((H, W), np.float32))
    for pid in order:
        c = over(pieces[pid], c)
    return c


# --- write the changed pieces; a png keeps at least its old rect so the rig's outer bounds stay put ---
changed = ["lining", "foot-far", "shin-far", "thigh-far", "foot-near", "shin-near", "thigh-near", "dress"]
spec_out = json.loads(RIG.read_text()) if "--keep-rig" in sys.argv else json.loads(git("art/parts/santhi4/rig.json"))
pout = {p["id"]: p for p in spec_out["parts"]}
origin = {}
for pid in changed:
    rgb, a = new[pid]
    ys, xs = np.nonzero(a > 0.002)
    r0 = rect[pid]
    x0, y0 = min(xs.min(), r0[0]), min(ys.min(), r0[1])
    x1, y1 = max(xs.max() + 1, r0[2]), max(ys.max() + 1, r0[3])
    out = np.dstack([np.clip(rgb, 0, 1) * 255, np.clip(a, 0, 1) * 255]).round().astype(np.uint8)
    out[..., :3][a <= 0.002] = 0
    Image.fromarray(out[y0:y1, x0:x1]).save(DIR / parts[pid]["png"])
    origin[pid] = np.array([x0, y0])
for pid in changed:
    pout[pid]["pivot"] = [int(v) for v in joint[pid] - origin[pid]]
    for child in pout.values():
        if child.get("parent") == pid:
            child["at"] = [int(v) for v in joint[child["id"]] - origin[pid]]
ground = json.loads(re.search(r"ground: (\[[^\]]*\])", src).group(1))
spec_out["groundX"], spec_out["groundY"] = ground
RIG.write_text(json.dumps(spec_out, indent=1) + "\n")
print(json.dumps(info))

if "--debug" in sys.argv:
    outp = sys.argv[sys.argv.index("--debug") + 1]
    def on(c, bgc):
        rgb, a = c
        return rgb * a[..., None] + np.array(bgc, np.float32) * (1 - a[..., None])
    A, B = composite(old), composite(new)
    a8, b8 = on(A, (1, 0, 1)), on(B, (1, 0, 1))
    diff = np.abs(a8 - b8).max(-1) > 0.06
    d = b8.copy(); d[diff] = (0, 1, 1)
    cols = np.array([(0, 0, 0), (0.2, 0.4, 1), (1, 0.15, 0.1), (1, 0.9, 0), (0.2, 0.9, 0.3), (0.5, 0.75, 1), (0.6, 1, 0.6)], np.float32)
    k = a8 * 0.35 + cols[klass] * 0.65 * (klass > 0)[..., None]
    k[klass == 0] = a8[klass == 0] * 0.35
    legs = (np.zeros((H, W, 3), np.float32), np.zeros((H, W), np.float32))
    for pid in ["foot-far", "shin-far", "thigh-far", "foot-near", "shin-near", "thigh-near"]:
        legs = over(new[pid], legs)
    alone = on(legs, (1, 0, 1))
    if "--knee" in sys.argv:
        cr = (slice(1560, 1800), slice(1080, 1400))
        z = np.concatenate([on((FULL[..., :3], FULL[..., 3]), (1, 0, 1))[cr], k[cr]], 1)
        Image.fromarray((z * 255).round().astype(np.uint8)).resize((z.shape[1] * 2, z.shape[0] * 2), Image.NEAREST).save(outp.replace(".png", "-knee.png"))
    if "--zoom" in sys.argv:
        for nm, cr in (("near", (slice(1380, 2048), slice(480, 960))), ("far", (slice(1450, 2048), slice(1040, 1560)))):
            z = np.concatenate([alone[cr], k[cr], d[cr]], 1)
            Image.fromarray((z * 255).round().astype(np.uint8)).save(outp.replace(".png", f"-{nm}.png"))
    crop = (slice(1380, 2048), slice(520, 1600))
    sheet = np.concatenate([np.concatenate([a8[crop], b8[crop]], 1), np.concatenate([d[crop], k[crop]], 1),
                            np.concatenate([alone[crop], on(new["dress"], (0.1, 0.1, 0.1))[crop]], 1)], 0)
    Image.fromarray((sheet * 255).round().astype(np.uint8)).resize((sheet.shape[1] // 2, sheet.shape[0] // 2), Image.LANCZOS).save(outp)
    print("debug", outp, "standing-pose pixels that changed:", int(diff.sum()))
