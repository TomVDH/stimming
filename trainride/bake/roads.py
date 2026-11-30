"""Roads beside the line: OSM ways on the window side, baked as a distance map: roads.png, in the toy folder.

Reads raw/osm/roads (osm.py). roads.png is 8192 x 256: the route's first half over its second half, each 8192 x 128.
Joined, texel (c, r) is route metre (c + 0.5) * L / 16384 at offset t = 4 r + 2 m.
Value / 10 - 4 is the distance to the road's edge in metres; below zero is on the road.
"""
import json
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt
from common import load, local
from frame import Frame
from osmread import elements

cfg, bake, raw, toy = load()
en, ll = local(cfg)
F = Frame(cfg, raw); L = F.L
# Half widths in metres, by road class.
HW = {'motorway': 5.0, 'trunk': 4.5, 'primary': 4.0, 'secondary': 3.5, 'tertiary': 3.2, 'unclassified': 2.6, 'residential': 2.6,
      'motorway_link': 3.0, 'trunk_link': 3.0, 'primary_link': 3.0, 'secondary_link': 2.8}
ways = []
def width(c, t):
    """Half width: a motorway or trunk carriageway from its lanes (3.5 m each) and its shoulders (4 m in all)."""
    try: n = int(str(t.get('lanes', '')).split(';')[0])
    except ValueError: n = 0
    if c in ('motorway', 'trunk') and n: return (n * 3.5 + 4.0) / 2
    return HW[c]
for e in elements(raw, 'roads'):
    t = e.get('tags', {}); c = t.get('highway')
    if c in HW and 'geometry' in e:
        g = e['geometry']; x, y = en(np.array([p['lat'] for p in g]), np.array([p['lon'] for p in g]))
        ways.append((c, width(c, t), np.stack([np.asarray(x), np.asarray(y)], 1)))
# Noise walls go into the map as narrow strips: props keep off them, and a gravel foot shows.
for e in elements(raw, 'barriers'):
    if e['type'] == 'way' and 'geometry' in e:
        g = e['geometry']; x, y = en(np.array([p['lat'] for p in g]), np.array([p['lon'] for p in g]))
        ways.append(('wall', 0.6, np.stack([np.asarray(x), np.asarray(y)], 1)))
(raw / 'roads.json').write_text(json.dumps([[c, w.round(2).tolist()] for c, _, w in ways]))
print(len(ways), 'ways', round(sum(np.hypot(*np.diff(w, axis=0).T).sum() for _, _, w in ways) / 1000), 'km', flush=True)
NS, NT, DT, FS, FT = 16384, 128, 4.0, 2, 2
# The land texture draws route metre x - L / 8192 at world x; this bake follows the drawn land.
ss = ((np.arange(NS * FS) + 0.5) * L / (NS * FS) - L / 8192).clip(0, L)
tt = (np.arange(NT * FT) + 0.5) * DT / FT
inside = np.zeros((NS * FS, NT * FT), bool)
bx = [(w[:, 0].min(), w[:, 0].max(), w[:, 1].min(), w[:, 1].max()) for _, _, w in ways]
PX, CH = 1.0, 1024
for c0 in range(0, NS * FS, CH):
    pe, pn = F.band(ss[c0:c0 + CH], tt)
    e0, e1, n0, n1 = pe.min() - 12, pe.max() + 12, pn.min() - 12, pn.max() + 12
    w, h = int((e1 - e0) / PX) + 2, int((n1 - n0) / PX) + 2
    img = Image.new('L', (w, h), 0); dr = ImageDraw.Draw(img)
    for (_, hw, g), b in zip(ways, bx):
        if b[1] < e0 or b[0] > e1 or b[3] < n0 or b[2] > n1: continue
        dr.line([((x - e0) / PX, (n1 - y) / PX) for x, y in g], fill=255, width=max(2, round(2 * hw / PX)), joint='curve')
    a = np.asarray(img)
    inside[c0:c0 + CH] = a[np.clip(((n1 - pn) / PX).astype(int), 0, h - 1), np.clip(((pe - e0) / PX).astype(int), 0, w - 1)] > 0
ds, dt = L / (NS * FS), DT / FT
sd = distance_transform_edt(~inside, sampling=(ds, dt)) - distance_transform_edt(inside, sampling=(ds, dt))
sd = np.clip(sd, -4, 21.5)
# The ride loops: over the last 3 km the roads fade out, as the land eases to the start's.
K = int(3000 / ds)
w = (np.arange(K) + 1) / K; w = w * w * (3 - 2 * w)
sd[-K:] = sd[-K:] * (1 - w[:, None]) + 21.5 * w[:, None]
sd = sd.reshape(NS, FS, NT, FT).mean(axis=(1, 3))
q = np.clip(np.round((sd + 4) * 10), 0, 255).astype(np.uint8).T
Image.fromarray(np.vstack([q[:, :NS // 2], q[:, NS // 2:]])).save(toy / 'roads.png', optimize=True)
print(f'roads.png {(toy / "roads.png").stat().st_size / 1e6:.2f} MB; road share {float((sd < 0).mean()):.3f}')
