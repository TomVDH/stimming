"""Traces the line through the config's station sequence on the OSM rail network.

Reads raw/rail.json (rail.py). Writes raw/track.json: points (lat, lon), stations with route metres, station coordinates.
config: seq (OSM station names, in order), highspeed_bias (cost factor on ways not tagged highspeed=yes; 1 for none).
"""
import json, math, heapq
from common import load, local

cfg, bake, raw, toy = load()
en, ll = local(cfg)
d = json.loads((raw / 'rail.json').read_text())
st, ways = {}, []
for x in d['elements']:
    if x['type'] == 'node':
        n = x.get('tags', {}).get('name')
        if n: st.setdefault(n, (x['lat'], x['lon']))
    elif x['type'] == 'way':
        ways.append(([(p['lat'], p['lon']) for p in x['geometry']], x.get('tags', {}).get('highspeed') == 'yes'))
seq = cfg['seq']
missing = [s for s in seq if s not in st]
if missing: raise SystemExit(f'missing stations: {missing}')
bias = cfg.get('highspeed_bias', 1.0)
key = lambda p: (round(p[0], 6), round(p[1], 6))
G, XY = {}, {}
def xy(k):
    if k not in XY: XY[k] = en(*k)
    return XY[k]
for pts, hs in ways:
    for a, b in zip(pts, pts[1:]):
        ka, kb = key(a), key(b)
        (ax, ay), (bx, by) = xy(ka), xy(kb)
        dd = math.hypot(ax - bx, ay - by)
        c = dd * (1.0 if hs else bias)
        G.setdefault(ka, []).append((kb, c, dd)); G.setdefault(kb, []).append((ka, c, dd))
nodes = list(G)
# Gaps in the map data: bridge any two nodes within 150 m, at a cost.
cell = {}
for k in nodes: cell.setdefault((int(XY[k][0] // 150), int(XY[k][1] // 150)), []).append(k)
for k in nodes:
    cx, cy = int(XY[k][0] // 150), int(XY[k][1] // 150)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            for m in cell.get((cx + i, cy + j), []):
                if m <= k: continue
                dd = math.hypot(XY[k][0] - XY[m][0], XY[k][1] - XY[m][1])
                if dd < 150: G[k].append((m, dd * 4 + 20, dd)); G[m].append((k, dd * 4 + 20, dd))
def nearest(p):
    x, y = en(*p)
    return min(nodes, key=lambda k: (XY[k][0] - x) ** 2 + (XY[k][1] - y) ** 2)
def path(a, b):
    cost = {a: 0.0}; prev = {}; q = [(0.0, a)]
    while q:
        c, u = heapq.heappop(q)
        if u == b: break
        if c > cost[u]: continue
        for v, w, _ in G[u]:
            nc = c + w
            if nc < cost.get(v, 1e18): cost[v] = nc; prev[v] = u; heapq.heappush(q, (nc, v))
    out = [b]
    while out[-1] != a: out.append(prev[out[-1]])
    out.reverse()
    L = sum(math.hypot(XY[p][0] - XY[q][0], XY[p][1] - XY[q][1]) for p, q in zip(out, out[1:]))
    return out, L
pts, stations, total = [], [], 0.0
for s0, s1 in zip(seq, seq[1:]):
    p, L = path(nearest(st[s0]), nearest(st[s1]))
    if not pts: stations.append((s0, 0.0))
    pts += p if not pts else p[1:]
    total += L
    stations.append((s1, total))
    print(f'{s1:40s} {total / 1000:7.2f} km  (+{L / 1000:.2f})', flush=True)
(raw / 'track.json').write_text(json.dumps({'pts': pts, 'stations': stations, 'coords': {n: st[n] for n in seq}}, ensure_ascii=False))
lats = [p[0] for p in pts]; lons = [p[1] for p in pts]
print(len(pts), 'points; lat', min(lats), max(lats), 'lon', min(lons), max(lons))
