"""Trench walls: where the track runs in a cutting, a concrete wall on the window side: trench.json, in the toy folder.

Reads the 1 m terrain squares (trackz.py), raw/route.npz (route.py), raw/grid.npz, the toy's tunnels.json and route.json.
Inside the config's track_profile windows, the ground 15 to 18 m out on the window side is set against our track top
(the rail level plus 3 m). Where it stands 1.2 m or more above it for 40 m or more, and some 2 m step
between 3 and 18 m out rises over 2 m (a wall, not a grass cutting), the wall rises to it.
trench.json: [x, h, ...] every 4 m: the route metre and the wall's height over the track top, in metres.
No wall in a tunnel, nor within 150 m of a station.
"""
import json
import numpy as np
from pyproj import Transformer
from scipy.ndimage import median_filter
from common import load
import trackz

cfg, bake, raw, toy = load()
g = np.load(raw / 'grid.npz'); ss = g['ss']
rail = np.load(raw / 'route.npz')['rail']
P, s = trackz._track(cfg, raw)
side = 1.0 if cfg.get('side', 'left') == 'left' else -1.0
out = []
for a, b in trackz._windows(cfg):
    xs = np.arange(a, b, 10.0)
    h = np.full(len(xs), np.nan, np.float32)
    for src in cfg.get('track_profile', {}).get('sources', []):
        la, lo = np.interp(xs, s, P[:, 0]), np.interp(xs, s, P[:, 1])
        lat = src.get('lat', (-90, 90))
        keep = (la >= lat[0]) & (la <= lat[1]) & np.isnan(h)
        if not keep.any(): continue
        T = Transformer.from_crs('EPSG:4326', src['crs'], always_xy=True)
        X, Y = map(np.asarray, T.transform(lo, la))
        # The window side's normal: left of travel turns the heading a quarter round.
        dx, dy = np.gradient(X), np.gradient(Y); m = np.hypot(dx, dy) + 1e-9
        nx, ny = -dy / m * side, dx / m * side
        # The ground every metre from 3 to 18 m out; the wall's top is the ground 15 to 18 m out.
        G = np.stack([trackz._sample(raw, src, 'dtm', X + nx * o, Y + ny * o) for o in range(3, 19)])
        gs = np.nanmedian(G[12:], 0)
        top = np.interp(xs, ss, rail) + 3.0
        # A wall jumps: some 2 m step rises more than 2 m. A grass cutting climbs at about 1 in 2; the land draws it.
        with np.errstate(invalid='ignore'):
            steep = np.nanmax(G[2:] - G[:-2], 0) > 2.0
        h[keep] = np.where(steep, gs - top, -9.0)[keep]
    h = median_filter(np.nan_to_num(h, nan=-9.0), size=3)
    ok = h >= 1.2
    for t0, t1 in trackz.toy_tunnels(raw): ok &= ~((xs >= t0 - 20) & (xs <= t1 + 20))
    for _, st in json.loads((toy / 'route.json').read_text())['stations']: ok &= np.abs(xs - st) > 150
    # Runs of 40 m or more keep their wall.
    i = 0
    while i < len(xs):
        if not ok[i]: i += 1; continue
        j = i
        while j < len(xs) and ok[j]: j += 1
        if xs[j - 1] - xs[i] >= 40:
            for x in np.arange(xs[i], xs[j - 1] + 0.1, 4.0):
                out += [round(float(x), 1), round(float(min(np.interp(x, xs, h), 12.0)), 2)]
        i = j
(toy / 'trench.json').write_text(json.dumps(out))
n = len(out) // 2
print(f'trench walls: {n * 4 / 1000:.2f} km in {n} sections; height median {np.median(out[1::2]) if n else 0:.1f} m, max {max(out[1::2]) if n else 0:.1f} m')
