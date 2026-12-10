#!/usr/bin/env python3
"""Contact sheets and GIFs from captured frames.
   sheet.py --out sheet.png [--cols 6] [--crop x,y,w,h] [--scale 0.5] [--pick N] frames...
   sheet.py --gif out.gif [--fps 30] [--crop x,y,w,h] [--scale 0.5] frames...
"""
import argparse
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument("--out")
ap.add_argument("--gif")
ap.add_argument("--cols", type=int, default=6)
ap.add_argument("--crop")
ap.add_argument("--scale", type=float, default=1.0)
ap.add_argument("--pick", type=int, default=0, help="use only N evenly spaced frames")
ap.add_argument("--fps", type=float, default=30)
ap.add_argument("frames", nargs="+")
a = ap.parse_args()

files = a.frames
if a.pick and len(files) > a.pick:
    step = (len(files) - 1) / (a.pick - 1)
    files = [files[round(i * step)] for i in range(a.pick)]


def load(f):
    im = Image.open(f).convert("RGB")
    if a.crop:
        x, y, w, h = [int(float(v)) for v in a.crop.split(",")]
        im = im.crop((x, y, x + w, y + h))
    if a.scale != 1:
        im = im.resize((max(1, round(im.width * a.scale)), max(1, round(im.height * a.scale))), Image.LANCZOS)
    return im


ims = [load(f) for f in files]
if a.out:
    cols = min(a.cols, len(ims))
    rows = (len(ims) + cols - 1) // cols
    w, h = ims[0].size
    sheet = Image.new("RGB", (cols * w + (cols - 1) * 2, rows * h + (rows - 1) * 2), (20, 14, 10))
    for i, im in enumerate(ims):
        sheet.paste(im, ((i % cols) * (w + 2), (i // cols) * (h + 2)))
    sheet.save(a.out)
    print("sheet", a.out, sheet.size, len(ims), "frames")
if a.gif:
    dur = round(1000 / a.fps / 10) * 10 or 20
    pal = [im.quantize(colors=160, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE) for im in ims]
    pal[0].save(a.gif, save_all=True, append_images=pal[1:], duration=dur, loop=0, optimize=False, disposal=1)
    import os
    print("gif", a.gif, ims[0].size, len(ims), "frames", round(os.path.getsize(a.gif) / 1e6, 2), "MB")
