"""Bakes the line's bridges, the roads over it and its curvature: line.json, in the toy folder.

Reads raw/track.json, raw/rail.json, raw/osm/waterways, raw/osm/over (osm.py), and the toy's route.json and tunnels.json.
line.json: rail [[from, to, kind, name]] in route metres, kind 0 road or path, 1 water, 2 valley;
  over [[s, width, angle, class]], angle in radians from square, class 0 motorway to 3 path;
  curve { ds, k }: signed curvature every ds metres, in 1 / 10 km; positive turns toward the window.
config: open_start (metres of open terminus yard, default 2200), min_radius (metres, default 280).
"""
import json, math
import numpy as np
from common import load, local
from osmread import elements

cfg, bake, raw, toy = load()
en, ll = local(cfg)
tr = json.loads((raw / 'track.json').read_text())
pts = [tuple(p) for p in tr['pts']]
E, N = en(np.array([p[0] for p in pts]), np.array([p[1] for p in pts])); E, N = np.asarray(E), np.asarray(N)
cum = np.concatenate([[0], np.cumsum(np.hypot(np.diff(E), np.diff(N)))])
meta = json.loads((toy / 'route.json').read_text()); L = meta['L']
tun = json.loads((toy / 'tunnels.json').read_text())
OPEN = cfg.get('open_start', 2200)
key = lambda p: (round(p[0], 6), round(p[1], 6))
# Rail bridges: runs of traced edges whose OSM way is a bridge.
edge = {}
for e in json.loads((raw / 'rail.json').read_text())['elements']:
    if e['type'] != 'way': continue
    t = e.get('tags', {})
    g = [(p['lat'], p['lon']) for p in e['geometry']]
    for a, b in zip(g, g[1:]):
        edge[frozenset((key(a), key(b)))] = (t.get('bridge') in ('yes', 'viaduct'), t.get('bridge:name') or t.get('name', ''))
runs = []
for i in range(len(pts) - 1):
    br, nm = edge.get(frozenset((key(pts[i]), key(pts[i + 1]))), (False, ''))
    if not br: continue
    # Runs closer than 20 m join: two decks on one pier are one bridge.
    if runs and cum[i] - runs[-1][1] < 20: runs[-1][1] = float(cum[i + 1])
    else: runs.append([float(cum[i]), float(cum[i + 1]), nm])
# Segment intersection with the track: route metre and the crossing angle.
dxT, dyT = E[1:] - E[:-1], N[1:] - N[:-1]
def crossings(x, y):
    out = []
    for k in range(len(x) - 1):
        ax, ay, bx, by = x[k], y[k], x[k + 1], y[k + 1]
        den = (bx - ax) * dyT - (by - ay) * dxT
        ok = np.abs(den) > 1e-9
        with np.errstate(divide='ignore', invalid='ignore'):
            u = ((E[:-1] - ax) * dyT - (N[:-1] - ay) * dxT) / den
            v = ((E[:-1] - ax) * (by - ay) - (N[:-1] - ay) * (bx - ax)) / den
        for i in np.where(ok & (u >= 0) & (u <= 1) & (v >= 0) & (v <= 1))[0]:
            s = cum[i] + v[i] * math.hypot(dxT[i], dyT[i])
            c = abs((bx - ax) * dxT[i] + (by - ay) * dyT[i]) / (math.hypot(bx - ax, by - ay) * math.hypot(dxT[i], dyT[i]) + 1e-9)
            out.append((float(s), math.acos(min(1.0, c))))
    return out
geom = lambda e: tuple(np.asarray(v) for v in en(np.array([p['lat'] for p in e['geometry']]), np.array([p['lon'] for p in e['geometry']])))
# What each rail bridge crosses: water if a river or canal passes under it.
wet = []
for e in elements(raw, 'waterways'):
    if e['type'] == 'way' and 'geometry' in e: wet += [s for s, _ in crossings(*geom(e))]
rail = []
for a, b, nm in runs:
    if b - a < 8 or a < OPEN: continue
    kind = 1 if any(a - 15 < s < b + 15 for s in wet) else 2 if b - a > 90 else 0
    rail.append([round(a, 1), round(b, 1), kind, nm])
# Roads over the line: road bridges that cross the track where the track is not itself on a bridge.
CLS = {'motorway': (0, 26), 'trunk': (0, 20), 'motorway_link': (1, 9), 'trunk_link': (1, 9), 'primary': (1, 13), 'secondary': (1, 11),
       'tertiary': (2, 9), 'unclassified': (2, 7), 'residential': (2, 8), 'service': (2, 6), 'living_street': (2, 7),
       'footway': (3, 3), 'path': (3, 3), 'cycleway': (3, 4), 'pedestrian': (3, 5), 'track': (3, 4), 'steps': (3, 3)}
over = []
for e in elements(raw, 'over'):
    t = e.get('tags', {})
    if e['type'] != 'way' or 'geometry' not in e or t.get('highway') not in CLS: continue
    if t.get('layer', '1').lstrip('-').isdigit() and int(t.get('layer', '1')) < 0: continue
    for s, ang in crossings(*geom(e)):
        if s < OPEN or any(a - 10 < s < b + 10 for a, b, *_ in rail) or any(a - 5 < s < b + 5 for a, b, *_ in tun): continue
        # Platforms keep their canopies clear: no road deck within 190 m of a station mark.
        if any(abs(s - st) < 190 for _, st in meta['stations']): continue
        c, w = CLS[t['highway']]
        try: w = max(w, float(str(t.get('width', '')).split()[0]))
        except (ValueError, IndexError): pass
        over.append([round(s, 1), round(min(w / max(math.sin(ang), 0.35), 60), 1), round(math.pi / 2 - ang, 2), c])
over.sort()
# Dual carriageways cross twice a few metres apart; they make one wide deck.
merged = []
for o in over:
    if merged and o[0] - merged[-1][0] < (o[1] + merged[-1][1]) / 2 + 6:
        m = merged[-1]; a0 = min(m[0] - m[1] / 2, o[0] - o[1] / 2); a1 = max(m[0] + m[1] / 2, o[0] + o[1] / 2)
        merged[-1] = [round((a0 + a1) / 2, 1), round(a1 - a0, 1), m[2], min(m[3], o[3])]
    else: merged.append(o)
over = merged
# Curvature: heading every 10 m, smoothed over some 60 m, differentiated.
s10 = np.arange(0, cum[-1], 10.0)
e10, n10 = np.interp(s10, cum, E), np.interp(s10, cum, N)
def smooth(a, sig):
    k = int(sig * 3 / 10); g = np.exp(-np.arange(-k, k + 1) ** 2 / (2 * (sig / 10) ** 2)); g /= g.sum()
    return np.convolve(np.pad(a, k, mode='edge'), g, 'valid')
e10, n10 = smooth(e10, 60), smooth(n10, 60)
th = np.unwrap(np.arctan2(np.gradient(n10), np.gradient(e10)))
# A left turn raises the heading; positive curvature turns toward the window.
side = 1.0 if cfg.get('side', 'left') == 'left' else -1.0
kap = side * smooth(np.gradient(th) / 10.0, 30)
DS = 20.0
sk = np.arange(0, L, DS)
k = np.interp(sk, s10, kap)
# The ride loops: the last 3 km ease back to the start, as the land does.
k = np.where(sk > L - 3000, k * np.clip((L - sk) / 3000, 0, 1), k)
# The ride shows the terminus yard, so it runs straight to the end of the open start.
k = k * np.clip((sk - (OPEN + 100)) / 300, 0, 1)
R = cfg.get('min_radius', 280)
k = np.clip(k, -1 / R, 1 / R)
line = {'rail': rail, 'over': over, 'curve': {'ds': DS, 'k': [round(float(v) * 1e4, 2) for v in k]}}
(toy / 'line.json').write_text(json.dumps(line, ensure_ascii=False, separators=(',', ':')))
for a, b, kd, nm in rail: print(f'bridge {a / 1000:7.3f} {b / 1000:7.3f} km {b - a:5.0f} m {"road water valley".split()[kd]:6s} {nm}')
print(len(over), 'roads over; tightest radius', round(1 / max(np.abs(k).max(), 1e-6)), 'm')
