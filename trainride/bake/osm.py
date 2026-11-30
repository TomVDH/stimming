"""Fetches OpenStreetMap layers along the line, chunk by chunk, on both sides.

Reads raw/grid.npz (grid.py). Writes raw/osm/<layer>/<k>.json (cached per chunk).
Usage: python3 osm.py <bake folder> [layer ...]   (no layer: every layer but buildings)
Each layer is a query, a reach out from the line on both sides, and a chunk length along it.
"""
import json, sys
import numpy as np
from common import load, local, overpass

cfg, bake, raw, toy = load()
en, ll = local(cfg)
g = np.load(raw / 'grid.npz')
s10, E10, N10, L = g['s10'], g['E10'], g['N10'], float(g['L'])
HW = 'motorway|trunk|primary|secondary|tertiary|unclassified|residential|motorway_link|trunk_link|primary_link|secondary_link'
LAYERS = {
    'water': ('(way["natural"="water"]{P};relation["natural"="water"]{P};way["waterway"="riverbank"]{P};way["landuse"~"^(basin|reservoir)$"]{P};);out geom;', 18900, 20000),
    'places': ('node["place"~"^(city|town|village|suburb|hamlet)$"]{P};out;', 18900, 40000),
    'roads': (f'way["highway"~"^({HW})$"]{{P}};out geom;', 600, 40000),
    'waterways': ('way["waterway"~"^(river|canal)$"]{P};out geom;', 300, 40000),
    'over': ('way["highway"]["bridge"]{P};out geom;', 100, 40000),
    'buildings': ('way["building"]{P};out geom;', 4500, 20000),
    # Motorway detail: noise walls and sign gantries.
    'barriers': ('(way["barrier"="noise_barrier"]{P};way["wall"="noise_barrier"]{P};);out geom;', 700, 40000),
    'gantries': ('(node["man_made"="gantry"]{P};way["man_made"="gantry"]{P};);out geom;', 700, 40000),
    # Motorway exits: where sign gantries stand.
    'junctions': ('node["highway"="motorway_junction"]{P};out;', 1500, 60000),
    # Station buildings and halls, with their heights where mapped.
    'stations': ('(way["building"~"^(train_station|transportation)$"]{P};relation["building"~"^(train_station|transportation)$"]{P};way["railway"="platform"]{P};);out geom;', 400, 40000),
}
# Layers fetched on the window side only: metres they reach back past the line.
BACK = {'buildings': 200, 'barriers': 100, 'gantries': 100}
def smooth(a, sig):
    k = int(sig * 3 / 10); w = np.exp(-np.arange(-k, k + 1) ** 2 / (2 * (sig / 10) ** 2)); w /= w.sum()
    return np.convolve(np.pad(a, k, mode='edge'), w, 'valid')
# A gentle frame keeps the chunk outlines from folding on curves.
e, n = smooth(E10, 2000), smooth(N10, 2000)
de, dn = np.gradient(e), np.gradient(n); m = np.hypot(de, dn); lx, ly = -dn / m, de / m
def ring(s0, s1, reach, back=None):
    ss = np.append(np.arange(s0, s1, 500.0), s1).clip(0, L - 1)
    E, N, X, Y = (np.interp(ss, s10, a) for a in (E10, N10, lx, ly))
    side = 1.0 if cfg.get('side', 'left') == 'left' else -1.0
    out = reach if back is None else back
    a = list(zip(*ll(E + side * X * reach, N + side * Y * reach))); b = list(zip(*ll(E - side * X * out, N - side * Y * out)))
    return a + b[::-1]
names = sys.argv[2:] or ['places', 'water', 'waterways', 'over', 'roads']
for name in names:
    q, reach, step = LAYERS[name]
    d = raw / 'osm' / name; d.mkdir(parents=True, exist_ok=True)
    k, total = 0, 0
    for s0 in np.arange(0, L, step):
        r = ring(max(0, s0 - 200), min(L, s0 + step + 200), reach, BACK.get(name))
        poly = '(poly:"' + ' '.join(f'{a:.5f} {b:.5f}' for a, b in r) + '")'
        res = overpass(f'[out:json][timeout:600];' + q.replace('{P}', poly), d / f'{k}.json')
        total += len(res['elements']); k += 1
        print(f'{name} {k}: {len(res["elements"])} elements', flush=True)
    size = sum(p.stat().st_size for p in d.glob('*.json'))
    print(f'{name}: {k} chunks, {total} elements, {size / 1e6:.1f} MB', flush=True)
