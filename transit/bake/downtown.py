"""Bakes the outline of downtown's towers, as seen from Commercial-Broadway, into src/broadway/downtown.ts.

Run from the repo root: python3 transit/bake/downtown.py
Raw data (local only): eastvan/bake/raw/osm/*.json (OpenStreetMap) and eastvan/bake/raw/roofs/downtown.geojson (City of Vancouver). Credit: CREDITS.md.
"""
import glob
import json
import math
import re

LAT, LON, EYE = 49.2624, -123.0688, 40
KN, KE = 111195, 111320 * math.cos(math.radians(49.27))
FROM, UPTO, STEP = 275, 320, 0.04
# A lower house does not count. A storey without a height is this high.
LEAST, STOREY = 30, 3.1
OUT = 'transit/src/broadway/downtown.ts'


def seen(points):
    """The headings and the distances of an outline's corners."""
    far = [((lon - LON) * KE, (lat - LAT) * KN) for lon, lat in points]
    return [math.degrees(math.atan2(x, y)) % 360 for x, y in far], [math.hypot(x, y) for x, y in far]


def number(text):
    found = re.match(r'[\d.]+', str(text))
    return float(found[0]) if found else 0


count = round((UPTO - FROM) / STEP) + 1
rise, ground, towers, km = [0.0] * count, [], 0, []


def stand(points, high):
    """Lifts the outline where a tower with its top at high metres over the sea stands."""
    global towers
    ways, far = seen(points)
    # The near towers of the east side are not downtown.
    if min(ways) < FROM or max(ways) > UPTO or min(far) < 2300:
        return
    d = sum(far) / len(far)
    up = math.degrees(math.atan((high - EYE) / d))
    for i in range(round((min(ways) - FROM) / STEP), round((max(ways) - FROM) / STEP) + 1):
        rise[i] = max(rise[i], up)
    towers += 1
    km.append(d / 1000)


for f in json.load(open('eastvan/bake/raw/roofs/downtown.geojson'))['features']:
    p, shape = f['properties'], f['geometry']
    ring = shape['coordinates'][0] if shape['type'] == 'Polygon' else shape['coordinates'][0][0]
    ground.append((ring[0][0], ring[0][1], p['baseelev_m'] or 0))
    if (p['hgt_agl'] or 0) >= LEAST:
        stand(ring, p['topelev_m'])
measured = towers


def foot(lon, lat):
    return min(ground, key=lambda g: (g[0] - lon) ** 2 + (g[1] - lat) ** 2)[2]


houses = {(e['type'], e['id']): e for f in glob.glob('eastvan/bake/raw/osm/*.json') for e in json.load(open(f)).get('elements', []) if 'building' in e.get('tags', {}) or 'building:part' in e.get('tags', {})}
for e in houses.values():
    tags = e['tags']
    high = number(tags.get('height', 0)) or number(tags.get('building:levels', 0)) * STOREY
    points = [(p['lon'], p['lat']) for p in e.get('geometry') or [q for m in e.get('members', []) for q in m.get('geometry') or []]]
    if high >= LEAST and points:
        stand(points, foot(*points[0]) + high)

middle = sorted(km)[len(km) // 2]
print(measured, 'measured roofs and', towers - measured, 'towers from the map, the middle one', round(middle, 1), 'km away; up to', round(max(rise), 2), 'degrees')
print(' '.join(f'{round(FROM + i * STEP)}:{max(rise[i:i + 25]):.1f}' for i in range(0, count, 25)))
lines = ['// Written by transit/bake/downtown.py. Do not edit. The outline of downtown\'s towers from this corner, from OpenStreetMap and the City of Vancouver (CREDITS.md).',
         "import type { Band } from '../../../shared/diorama/ridge.js';", '',
         '/** rise is in hundredths of a degree over the horizon, for each step of the compass. */',
         f'export const DOWNTOWN: Band = {{ km: {round(middle, 1)}, from: {FROM}, step: {STEP}, rise: [{", ".join(str(max(0, round(v * 100))) for v in rise)}] }};', '']
with open(OUT, 'w') as f:
    f.write('\n'.join(lines))
