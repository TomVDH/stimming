"""Woods along the line from a tree-cover raster: woods.png, in the toy folder.

Reads raw/grid.npz. Reads only the window round the line from each Cloud-Optimized GeoTIFF, by HTTP range (GDAL /vsicurl/).
woods.png is 8192 x 256, RGB, on the route map's rows: row j sits at t = -400 + 8 j + b j * j.
Texel (c, j) is route metre (c + 0.5) * L / 8192 - L / 8192, as the drawn land.
R: share of the texel under trees, in 16 steps. G: conifer share, in 8 steps.
B: canopy height in metres, times 5, in 4 m steps; G and B are zero far from woods.
config.woods: {tiles: [COG URLs in EPSG:4326], tree: [class values that are trees], conifer: share, height: metres}.
"""
import numpy as np
import rasterio
from rasterio.windows import from_bounds
from PIL import Image
from scipy.ndimage import maximum_filter
from common import load, local
from frame import Frame

cfg, bake, raw, toy = load()
en, ll = local(cfg)
F = Frame(cfg, raw)
g = np.load(raw / 'grid.npz'); L, b, NT = F.L, float(g['b']), g['pe'].shape[1]
W = cfg['woods']
NS, SA = 8192, 4
row = lambda j: -400 + 8 * j + b * j * j
ss = ((np.arange(NS * SA) + 0.5) * L / (NS * SA) - L / 8192 - L / (2 * NS) + L / (2 * NS * SA)).clip(0, L)
la0, la1, lo0, lo1 = g['lat'].min() - 0.01, g['lat'].max() + 0.01, g['lon'].min() - 0.01, g['lon'].max() + 0.01
# Each tile gives its window round the line.
parts = []
for url in W['tiles']:
    with rasterio.open('/vsicurl/' + url) as r:
        bx = r.bounds
        a0, a1, o0, o1 = max(la0, bx.bottom), min(la1, bx.top), max(lo0, bx.left), min(lo1, bx.right)
        if a0 >= a1 or o0 >= o1: continue
        w = from_bounds(o0, a0, o1, a1, r.transform).round_offsets().round_lengths()
        parts.append((r.read(1, window=w), r.window_transform(w)))
        print('read', url.rsplit('/', 1)[-1], parts[-1][0].shape, flush=True)
tree_vals = np.array(W.get('tree', [10]))
def look(lat, lon):
    v = np.zeros(lat.shape, bool)
    for a, t in parts:
        H, Wd = a.shape
        cx = np.floor((lon - t.c) / t.a).astype(int); cy = np.floor((lat - t.f) / t.e).astype(int)
        ok = (cx >= 0) & (cx < Wd) & (cy >= 0) & (cy < H)
        v[ok] = np.isin(a[cy[ok], cx[ok]], tree_vals)
    return v
out = np.zeros((NT, NS, 3), np.float32)
for j in range(NT):
    t0, t1 = (row(j - 0.5) if j else -400), row(j + 0.5)
    k = int(np.clip(np.ceil((t1 - t0) / 10), 1, 12))
    tt = t0 + (np.arange(k) + 0.5) * (t1 - t0) / k
    pe, pn = F.band(ss, tt)
    la, lo = ll(pe.ravel(), pn.ravel())
    tv = look(np.asarray(la), np.asarray(lo)).reshape(pe.shape)
    out[j, :, 0] = tv.reshape(NS, SA, k).mean(axis=(1, 2))
    if j % 64 == 0: print('row', j, round(t0), 'm', k, 'taps', flush=True)
# No conifer or height map spans both countries: one share and one height, where there are trees.
out[..., 1] = W.get('conifer', 0.25)
out[..., 2] = W.get('height', 18.0)
# The ride loops: over the last 3 km the woods ease to the start's, as the land does.
K = int(3000 / (L / NS))
w = (np.arange(K) + 1) / K; w = w * w * (3 - 2 * w)
out[:, -K:] = out[:, -K:] * (1 - w[None, :, None]) + out[:, :1] * w[None, :, None]
# Away from any wood, share and height hold one value: a flat field compresses well.
near = maximum_filter(out[..., 0], size=3) > 0
q = np.stack([np.round(out[..., 0] * 15) * 17, np.round(out[..., 1] * 7) * 36, np.round(np.clip(out[..., 2], 0, 48) / 4) * 20], -1)
q[~near, 1:] = 0
Image.fromarray(q.astype(np.uint8)).save(toy / 'woods.png', optimize=True)
print(f'woods.png {(toy / "woods.png").stat().st_size / 1e6:.2f} MB; cover {float(out[..., 0].mean()):.3f}')
