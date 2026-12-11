"""Foolhu open-mouth pieces, cut from the shut-mouth painting so they match it exactly.
   fangs.png: the two top fangs only (drawn over the open mouth, so they stay where they are).
   jaw.png:   the lower lip and chin with the fang tips painted out, plus bottom teeth made from the
              top fang's own pixels (flipped), so they are the same cream. Opaque core, soft edges.
   Run from the repo root: python3 opus-test/fable/foolhu-mouth.py"""
from PIL import Image
import numpy as np
src = np.array(Image.open("art/paintings/foolhu-dhigu-handi-5.png").convert("RGBA")).astype(float)
L = src[..., :3].mean(-1)
FANGS = [(531, 543, 282, 304), (561, 575, 280, 303)]          # x0, x1, y0, y1 boxes in the painting
X0, Y0, W, H = 522, 268, 62, 56                                # piece canvas in painting px

fang_alpha = np.zeros(L.shape)
for x0, x1, y0, y1 in FANGS:
    box = L[y0:y1, x0:x1]
    fang_alpha[y0:y1, x0:x1] = np.clip((box - 38) / 45, 0, 1)

def crop(a): return a[Y0:Y0 + H, X0:X0 + W]

# fangs.png
f = crop(src).copy()
f[..., 3] = crop(fang_alpha) * 255
Image.fromarray(f.astype(np.uint8)).save("art/paintings/foolhu-dhigu-handi-fangs.png")

# jaw: paint the fangs out of the lip by blending the colours on each side of each fang, row by row
paint = src.copy()
from PIL import ImageFilter, ImageDraw
grow = np.array(Image.fromarray((fang_alpha > 0.04).astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5))) / 255
FANGS = [(x0 - 2, x1 + 2, y0, y1 + 2) for x0, x1, y0, y1 in FANGS]
for x0, x1, y0, y1 in FANGS:
    for y in range(y0, y1):
        a, b = paint[y, x0 - 1, :3], paint[y, x1, :3]
        for x in range(x0, x1):
            t = (x - x0 + 0.5) / (x1 - x0)
            k = grow[y, x]
            paint[y, x, :3] = paint[y, x, :3] * (1 - k) + (a * (1 - t) + b * t) * k
jaw = np.zeros((H, W, 4))
# bottom teeth, drawn 8x and shrunk: the cream, shade and outline colours of the top fangs
SS = 8
big = Image.new("RGBA", (W * SS, H * SS), (0, 0, 0, 0))
dr = ImageDraw.Draw(big)
OUT, SHADE, CREAM, LIGHT = (38, 26, 20, 255), (150, 126, 106, 255), (214, 203, 186, 255), (248, 244, 236, 255)
teeth = [(545.5, 8, 13, 1), (550.5, 5, 8, 0), (555.5, 5, 8, 0), (560.5, 8, 13, -1)]   # centre x, width, height, lean
base_y = 290
def P(x, y): return ((x - X0) * SS, (y - Y0) * SS)
for cx, w, h, lean in teeth:
    tip = (cx + lean * 1.5, base_y - h)
    for grow_px, col in ((0.9, OUT), (0, SHADE), (-0.9, CREAM), (-1.8, LIGHT)):
        hw = w / 2 + grow_px
        if hw <= 0.3: continue
        ty = tip[1] - grow_px * 1.2 + (0 if grow_px >= 0 else 1.2 * -grow_px)
        dr.polygon([P(cx - hw, base_y + 1), P(tip[0] - grow_px * 0.15 - (0.4 if lean <= 0 else 0), ty), P(tip[0] + grow_px * 0.15 + (0.4 if lean >= 0 else 0), ty), P(cx + hw, base_y + 1)], fill=col)
canvas = big.resize((W, H), Image.LANCZOS)
jaw = np.array(canvas).astype(float)
# lip and chin over the tooth roots, opaque inside a soft ellipse below the lip line
yy, xx = np.mgrid[Y0:Y0 + H, X0:X0 + W]
cx, cy, rx, ry = 553, 297, 27, 20
d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
lip_top = 283.5
a = np.clip((1.0 - d) / 0.25, 0, 1) * np.clip(yy - lip_top + 0.5, 0, 1)
lip = crop(paint)
out = jaw.copy()
out[..., :3] = lip[..., :3] * a[..., None] + jaw[..., :3] * (1 - a[..., None]) * (jaw[..., 3:] / 255 > 0)
out[..., 3] = np.maximum(a * 255, jaw[..., 3] * (1 - a))
# where both exist, colour is mixed by alpha properly
ta = jaw[..., 3] / 255
oa = a + ta * (1 - a)
out[..., :3] = np.where(oa[..., None] > 0, (lip[..., :3] * a[..., None] + jaw[..., :3] * ta[..., None] * (1 - a[..., None])) / np.maximum(oa, 1e-6)[..., None], 0)
out[..., 3] = oa * 255
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save("art/paintings/foolhu-dhigu-handi-jaw.png")
print("ok", X0, Y0, W, H)
