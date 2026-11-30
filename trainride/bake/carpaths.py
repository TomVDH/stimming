"""Car paths: the bigger mapped roads beside the line, as lines the cars drive along: paths.bin, in the toy folder.

Reads raw/roads.json (roads.py). Writes pairs of 16 bit numbers.
A pair (65535, k) opens a path of class k (0 motorway and trunk, 1 primary, 2 secondary, 3 tertiary, 4 minor).
Each other pair is one point, 12 m after the last: x = a * L / 65535 metres along the drawn line, t = b / 100 metres out from it.
"""
import json, struct
import numpy as np
from scipy.spatial import cKDTree
from common import load, local
from frame import Frame

cfg, bake, raw, toy = load()
F = Frame(cfg, raw); L = F.L
CLS = {'motorway': 0, 'trunk': 0, 'motorway_link': 0, 'trunk_link': 0, 'primary': 1, 'primary_link': 1, 'secondary': 2, 'secondary_link': 2, 'tertiary': 3, 'unclassified': 4}
# The band's grid, to turn a map point back into metres along the line and out from it.
ss = np.arange(0, L - 3000, 4.0); tt = np.arange(4.0, 500.0, 3.0)
pe, pn = F.band(ss, tt)
tree = cKDTree(np.stack([pe.ravel(), pn.ravel()], 1))
out = bytearray(); npaths = 0; total = 0.0
for c, g in json.loads((raw / 'roads.json').read_text()):
    if c not in CLS: continue
    g = np.array(g); x, y = g[:, 0], g[:, 1]
    d = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(y)))])
    if d[-1] < 30: continue
    u = np.arange(0, d[-1], 4.0)
    dist, idx = tree.query(np.stack([np.interp(u, d, x), np.interp(u, d, y)], 1))
    s = ss[idx // len(tt)]; t = tt[idx % len(tt)]; ok = dist < 4.5
    # Each run inside the band is one path; it gets a light smoothing, then points 12 m apart.
    i = 0
    while i < len(u):
        if not ok[i]: i += 1; continue
        j = i
        while j < len(u) and ok[j]: j += 1
        if (j - i) * 4.0 >= 90:
            k = np.ones(5) / 5
            sm = np.convolve(np.pad(s[i:j], 2, mode='edge'), k, 'valid'); tm = np.convolve(np.pad(t[i:j], 2, mode='edge'), k, 'valid')
            dd = np.concatenate([[0], np.cumsum(np.hypot(np.diff(sm), np.diff(tm)))])
            q = np.arange(0, dd[-1], 12.0)
            if len(q) >= 6:
                # The land draws route metre x - L / 8192 at world x; the paths follow the drawn land.
                xs = np.interp(q, dd, sm) + L / 8192; ts = np.interp(q, dd, tm)
                out += struct.pack('<HH', 65535, CLS[c])
                for a, b in zip(xs, ts): out += struct.pack('<HH', min(65534, int(round(a / L * 65535))), int(round(b * 100)))
                npaths += 1; total += dd[-1]
        i = j
(toy / 'paths.bin').write_bytes(out)
print(npaths, 'paths', round(total / 1000, 1), 'km', len(out), 'bytes')
