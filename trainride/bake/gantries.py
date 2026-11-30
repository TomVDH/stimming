"""Sign gantries over the roads beside the line: gantries.json, in the toy folder.

Reads raw/osm/gantries (osm.py): each gantry is a way from one support to the other.
gantries.json is a flat list, four numbers a gantry: centre x (route metres as the land draws them), centre z, heading of the span, span in metres.
"""
import json, math
import numpy as np
from common import load, local
from frame import to_route
from osmread import elements

cfg, bake, raw, toy = load()
en, ll = local(cfg)
L = float(np.load(raw / 'grid.npz')['L'])
out = []
for e in elements(raw, 'gantries'):
    if e['type'] != 'way' or len(e.get('geometry', [])) < 2: continue
    g = [e['geometry'][0], e['geometry'][-1]]
    x, y = en(np.array([p['lat'] for p in g]), np.array([p['lon'] for p in g]))
    s, t, err = to_route(raw, np.asarray(x), np.asarray(y), 1000)
    if err.max() > 8 or not ((-100 < t) & (t < 750)).all() or s.max() > L - 3000: continue
    # The land draws route metre x - L / 8192 at world x.
    X, Z = s + L / 8192, -t
    span = math.hypot(X[1] - X[0], Z[1] - Z[0])
    if not 6 < span < 70: continue
    out += [round(float(X.mean()), 2), round(float(Z.mean()), 2), round(math.atan2(Z[1] - Z[0], X[1] - X[0]), 3), round(span, 1)]
# Unmapped gantries: config gantry_roads puts sign gantries before each exit on a named motorway,
# at the given distances, across the carriageway the exit leaves.
for spec in cfg.get('gantry_roads', []):
    pts = []
    for e in elements(raw, 'roads'):
        t = e.get('tags', {})
        if t.get('highway') != 'motorway' or spec['ref'] not in (t.get('ref', '') + ';' + t.get('int_ref', '')) or 'geometry' not in e: continue
        try: lanes = int(str(t.get('lanes', '2')).split(';')[0])
        except ValueError: lanes = 2
        g = e['geometry']; x, y = en(np.array([p['lat'] for p in g]), np.array([p['lon'] for p in g]))
        x, y = np.asarray(x), np.asarray(y)
        d = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(y)))])
        if d[-1] < 20: continue
        u = np.arange(0, d[-1], 10.0)
        s, tt, err = to_route(raw, np.interp(u, d, x), np.interp(u, d, y), 1000)
        ok = err < 8
        if ok.sum() < 2: continue
        # The way's node order is its direction of travel: +1 runs with the train.
        sense = 1.0 if s[ok][-1] > s[ok][0] else -1.0
        for k in np.nonzero(ok)[0]: pts.append((s[k], tt[k], sense, lanes, e['id']))
    if not pts: continue
    P = np.array([p[:4] for p in pts])
    jn = [e for e in elements(raw, 'junctions') if e['type'] == 'node']
    jx, jy = en(np.array([e['lat'] for e in jn]), np.array([e['lon'] for e in jn]))
    js, jt, jerr = to_route(raw, np.asarray(jx), np.asarray(jy), 1000)
    made = 0
    for k in range(len(jn)):
        if jerr[k] > 8 or not (spec['s'][0] < js[k] < spec['s'][1]): continue
        d2 = (P[:, 0] - js[k]) ** 2 + (P[:, 1] - jt[k]) ** 2
        i = int(np.argmin(d2))
        if d2[i] > 30 ** 2: continue
        sense, lanes = P[i, 2], P[i, 3]
        for dist in spec['before']:
            sg = js[k] - sense * dist
            # The same carriageway at the gantry: same direction, nearest offset.
            m = (P[:, 2] == sense) & (np.abs(P[:, 0] - sg) < 15)
            if not m.any(): continue
            c = np.nonzero(m)[0][np.argmin(np.abs(P[m, 1] - P[i, 1]))]
            near = (P[:, 2] == sense) & (np.abs(P[:, 0] - sg) < 40) & (np.abs(P[:, 1] - P[c, 1]) < 12)
            q = P[near]; q = q[np.argsort(q[:, 0])]
            if len(q) < 2: continue
            # The span crosses the road square: the road's heading plus a quarter turn, in world x, z.
            road = math.atan2(-(q[-1, 1] - q[0, 1]), q[-1, 0] - q[0, 0])
            span = P[c, 3] * 3.5 + 4.0 + 3.0
            out += [round(float(sg + L / 8192), 2), round(float(-P[c, 1]), 2), round(road + math.pi / 2, 3), round(float(span), 1)]
            made += 1
    print(f"{spec['ref']}: {made} gantries before {len(jn)} exits in the band")
(toy / 'gantries.json').write_text(json.dumps(out, separators=(',', ':')))
n = len(out) // 4
print(f'{n} gantries; spans', sorted(round(v) for v in out[3::4]))
for i in range(n): print(f'  {out[4 * i] / 1000:7.2f} km, {-out[4 * i + 1]:5.0f} m out, span {out[4 * i + 3]:4.0f} m')
