"""Find see-through spots: the same frames drawn over two background colours. A pixel that changes is
   not fully covered by the spirit. Changed pixels that connect to the picture edge are just the outside;
   changed pixels walled in by the spirit are holes. Usage: holes.py <dirA-prefix> <dirB-prefix> <n>"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
a_pre, b_pre, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
worst = []
for i in range(n):
    a = np.array(Image.open(f"{a_pre}-{i:03d}.png").convert("RGB")).astype(int)
    b = np.array(Image.open(f"{b_pre}-{i:03d}.png").convert("RGB")).astype(int)
    see = np.abs(a - b).sum(-1) > 24          # background shows here (fully or partly)
    lab, k = ndimage.label(see)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    sizes = ndimage.sum(see, lab, range(1, k + 1))
    holes = [(int(sizes[j - 1]), ndimage.center_of_mass(see, lab, j)) for j in range(1, k + 1) if j not in edge and sizes[j - 1] >= 3]
    holes.sort(reverse=True)
    worst.append((i, holes[:5]))
for i, h in worst:
    if h: print(i, [(s, (int(c[1]), int(c[0]))) for s, c in h])
print("frames with holes:", sum(1 for _, h in worst if h), "of", n)
