"""Noise walls beside the line, as 4 m sections in the land's world frame: walls.json, in the toy folder.

Reads raw/osm/barriers (osm.py). walls.json is a flat list, four numbers a section:
x (route metres as the land draws them), z (minus the offset from the line), heading (radians in x, z), height (metres).
A wall without a mapped height stands 4 m tall.
"""
import json, math
import numpy as np
from common import load, local
from frame import to_route
from osmread import elements

cfg, bake, raw, toy = load()
en, ll = local(cfg)
L = float(np.load(raw / 'grid.npz')['L'])
out, nw = [], 0
for e in elements(raw, 'barriers'):
    if e['type'] != 'way' or 'geometry' not in e: continue
    t = e.get('tags', {})
    try: h = float(str(t.get('height', '')).replace(',', '.').split()[0])
    except (ValueError, IndexError): h = 4.0
    x, y = en(np.array([p['lat'] for p in e['geometry']]), np.array([p['lon'] for p in e['geometry']]))
    x, y = np.asarray(x), np.asarray(y)
    d = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(y)))])
    if d[-1] < 8: continue
    u = np.arange(0, d[-1] + 0.01, 4.0)
    s, tt, err = to_route(raw, np.interp(u, d, x), np.interp(u, d, y), 1000)
    # The land draws route metre x - L / 8192 at world x; the walls follow the drawn land.
    X, Z = s + L / 8192, -tt
    for k in range(len(u) - 1):
        if err[k] > 8 or err[k + 1] > 8 or not (-100 < tt[k] < 750) or s[k] > L - 3000: continue
        out += [round(float((X[k] + X[k + 1]) / 2), 2), round(float((Z[k] + Z[k + 1]) / 2), 2),
                round(math.atan2(Z[k + 1] - Z[k], X[k + 1] - X[k]), 3), round(min(max(h, 1.0), 9.5), 1)]
    nw += 1
(toy / 'walls.json').write_text(json.dumps(out, separators=(',', ':')))
n = len(out) // 4
xs = np.array(out[0::4]) if n else np.zeros(0)
print(f'{nw} walls, {n} sections ({n * 4 / 1000:.1f} km), walls.json {(toy / "walls.json").stat().st_size / 1e3:.0f} KB')
if n:
    for a in range(0, int(L), 10000):
        k = int(((xs >= a) & (xs < a + 10000)).sum())
        if k: print(f'  {a / 1000:5.0f}-{(a + 10000) / 1000:3.0f} km: {k * 4 / 1000:.2f} km of wall')
