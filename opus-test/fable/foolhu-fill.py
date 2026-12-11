"""Foolhu painting clean-up (in place, run once on the v5 painting):
   1. white paper slivers left between hair strands are repainted dark, so they don't read as holes;
   2. a dark side of the torso is painted BEHIND the hair between the cord arm and the body, so the gaps
      between the strands there show body, not background, and the arm reads as attached.
   Run from the repo root: python3 opus-test/fable/foolhu-fill.py"""
from PIL import Image, ImageDraw
import numpy as np
from scipy import ndimage
P = "art/paintings/foolhu-dhigu-handi-5.png"
im = Image.open(P).convert("RGBA")
a = np.array(im).astype(float)
L = a[..., :3].mean(-1)
# 1. paper slivers: bright, near-grey blobs at these spots (found with a scan for L > 200)
white = (L > 185) & (a[..., 3] > 0) & (np.ptp(a[..., :3], -1) < 30)
lab, _ = ndimage.label(ndimage.binary_dilation(white, iterations=1))
for x, y in [(512, 455), (628, 575), (836, 393)]:
    j = lab[y, x]
    if not j: print("no sliver at", x, y); continue
    m = (lab == j) & (L > 60)
    a[m, :3] = [24, 18, 17]
    print("sliver", (x, y), int(m.sum()), "px")
# 2. torso side behind the hair
SS = 4
shape = [(520, 470), (600, 440), (652, 452), (656, 600), (622, 612), (586, 602), (556, 586), (532, 562), (516, 520)]
big = Image.new("L", (im.width * SS, im.height * SS), 0)
ImageDraw.Draw(big).polygon([(x * SS, y * SS) for x, y in shape], fill=255)
mask = np.array(big.resize(im.size, Image.LANCZOS)).astype(float) / 255
yy = np.mgrid[0:im.height, 0:im.width][0]
skin = np.zeros(a.shape)
shade = np.clip((yy - 440) / 170, 0, 1)[..., None]
skin[..., :3] = np.array([34, 27, 26]) * (1 - shade) + np.array([20, 15, 14]) * shade
skin[..., 3] = mask * 255
behind = Image.fromarray(skin.astype(np.uint8))
behind.alpha_composite(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)))
behind.save(P)
print("ok")
