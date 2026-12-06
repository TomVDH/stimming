"""Tunnels on the line, from the OSM ways the traced track follows: tunnels.json, in the toy folder.

Reads raw/rail.json, raw/track.json and the toy's route.json (route.py). Lists [start, end, name] in route metres.
config: open_start (metres; the terminus hall and yard stand in the open up to here, default 2100).
config: underground (route.json station names; a tunnel runs on through these stations).
"""
import json
import numpy as np
from common import load, local

cfg, bake, raw, toy = load()
en, ll = local(cfg)
tr = json.loads((raw / 'track.json').read_text())
pts = [tuple(p) for p in tr['pts']]
E, N = en(np.array([p[0] for p in pts]), np.array([p[1] for p in pts]))
cum = np.concatenate([[0], np.cumsum(np.hypot(np.diff(E), np.diff(N)))])
key = lambda p: (round(p[0], 6), round(p[1], 6))
edge = {}
for e in json.loads((raw / 'rail.json').read_text())['elements']:
    if e['type'] != 'way': continue
    t = e.get('tags', {})
    g = [(p['lat'], p['lon']) for p in e['geometry']]
    for a, b in zip(g, g[1:]):
        edge[frozenset((key(a), key(b)))] = (t.get('tunnel') in ('yes', 'building_passage'), t.get('tunnel:name') or t.get('name', ''))
runs = []
for i in range(len(pts) - 1):
    tun, nm = edge.get(frozenset((key(pts[i]), key(pts[i + 1]))), (False, ''))
    if not tun: continue
    # Runs closer than 40 m join: a short gap is a cutting between two bores.
    if runs and cum[i] - runs[-1][1] < 40: runs[-1][1] = cum[i + 1]; runs[-1][2] = runs[-1][2] or nm
    else: runs.append([float(cum[i]), float(cum[i + 1]), nm])
# An underground station keeps its tunnel; every other station needs open air.
under = set(cfg.get('underground', []))
st = [s for n, s in json.loads((toy / 'route.json').read_text())['stations'] if n not in under]
out = []
for a, b, nm in runs:
    # The terminus hall and its yard stand in the open.
    a = max(a, float(cfg.get('open_start', 2100)))
    # A platform needs open air: each mouth keeps 200 m from a station.
    for s in st:
        if a - 200 < s < b + 200:
            if s < (a + b) / 2: a = max(a, s + 200)
            else: b = min(b, s - 200)
    if b - a >= 80: out.append([round(a, 1), round(b, 1), nm])
(toy / 'tunnels.json').write_text(json.dumps(out, ensure_ascii=False))
for a, b, nm in out: print(f'{a / 1000:7.3f} {b / 1000:7.3f} km {b - a:6.0f} m {nm}')
