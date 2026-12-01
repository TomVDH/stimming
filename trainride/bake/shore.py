"""Near shore: a signed distance to the water outlines, in the band beside the line: shore.png, in the toy folder.

Reads raw/osm/water (osm.py). shore.png is 8192 x 128, 8 bit.
Texel (c, r): route metre (c + 0.5) * L / 8192, offset t = 6 r + 3 m. Value: 128 + 4 * metres; land is above 128.
config: water_min_area (m2; smaller ponds drop out, default 5000).
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt
from common import load, local
from frame import Frame
from osmread import areas

cfg, bake, raw, toy = load()
en, ll = local(cfg)
F = Frame(cfg, raw); L = F.L
outer, inner = areas(raw, 'water', en, cfg.get('water_min_area', 5000))
print(len(outer), 'water outlines', flush=True)
NS, NT, DT, FS, FT = 8192, 128, 6.0, 4, 3
# The land texture holds route metre i * L / 4096 at texel i, but draws it at the texel's centre.
# So world x shows route metre x - L / 8192; this bake follows the drawn land.
ss = ((np.arange(NS * FS) + 0.5) * L / (NS * FS) - L / 8192).clip(0, L)
tt = (np.arange(NT * FT) + 0.5) * DT / FT
inside = np.zeros((NS * FS, NT * FT), bool)
box = lambda a: (a[:, 0].min(), a[:, 0].max(), a[:, 1].min(), a[:, 1].max())
ob, ib = [box(a) for a in outer], [box(a) for a in inner]
PX, CH = 1.5, 1024
for c0 in range(0, NS * FS, CH):
    pe, pn = F.band(ss[c0:c0 + CH], tt)
    e0, e1, n0, n1 = pe.min() - 10, pe.max() + 10, pn.min() - 10, pn.max() + 10
    w, h = int((e1 - e0) / PX) + 2, int((n1 - n0) / PX) + 2
    img = Image.new('L', (w, h), 0); dr = ImageDraw.Draw(img)
    for r, b in zip(outer, ob):
        if b[1] < e0 or b[0] > e1 or b[3] < n0 or b[2] > n1: continue
        dr.polygon([((x - e0) / PX, (n1 - y) / PX) for x, y in r], fill=255)
    for r, b in zip(inner, ib):
        if b[1] < e0 or b[0] > e1 or b[3] < n0 or b[2] > n1: continue
        dr.polygon([((x - e0) / PX, (n1 - y) / PX) for x, y in r], fill=0)
    a = np.asarray(img)
    inside[c0:c0 + CH] = a[np.clip(((n1 - pn) / PX).astype(int), 0, h - 1), np.clip(((pe - e0) / PX).astype(int), 0, w - 1)] > 0
ds, dt = L / (NS * FS), DT / FT
sd = distance_transform_edt(~inside, sampling=(ds, dt)) - distance_transform_edt(inside, sampling=(ds, dt))
sd = np.clip(sd, -40, 40)
# The ride loops: over the last 3 km the shore eases to the start's, as the land does.
K = int(3000 / ds)
w = (np.arange(K) + 1) / K; w = w * w * (3 - 2 * w)
sd[-K:] = sd[-K:] * (1 - w[:, None]) + sd[0][None, :] * w[:, None]
sd = sd.reshape(NS, FS, NT, FT).mean(axis=(1, 3))
q = np.clip(np.round(128 + 4 * sd), 0, 255).astype(np.uint8)
Image.fromarray(q.T).save(toy / 'shore.png', optimize=True)
print(f'shore.png {(toy / "shore.png").stat().st_size / 1e6:.2f} MB; water share {float((sd < 0).mean()):.3f}, columns with water {float((sd < 0).any(axis=1).mean()):.3f}')
