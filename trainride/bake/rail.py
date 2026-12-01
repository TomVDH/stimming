"""Fetches the rail network and its stations inside the config's bbox from OpenStreetMap.

Writes raw/rail.json (Overpass JSON, cached) and prints the station names it found.
"""
from common import load, overpass

cfg, bake, raw, toy = load()
s, w, n, e = cfg['bbox']
B = f'{s},{w},{n},{e}'
q = (f'[out:json][timeout:600];('
     f'way["railway"="rail"]["service"!~"."]({B});'
     f'node["railway"~"^(station|halt)$"]({B});'
     f');out geom;')
d = overpass(q, raw / 'rail.json')
ways = [x for x in d['elements'] if x['type'] == 'way']
nodes = [x for x in d['elements'] if x['type'] == 'node']
print(len(ways), 'rail ways,', len(nodes), 'stations')
hs = sum(1 for x in ways if x.get('tags', {}).get('highspeed') == 'yes')
print(hs, 'ways tagged highspeed=yes')
