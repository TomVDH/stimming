# Writes transit/src/drive/map.ts: Commercial Drive from North Grandview Highway to William Street, in metres.
# x runs along the street to the north, and z to the east. The street's middle is z 0.
# Source (not in git, eastvan/bake/raw/): OpenStreetMap (ODbL).
# Run from the repository's root: python3 -I transit/bake/drive.py
import json, math

RAW = 'eastvan/bake/raw/'
SOUTH, NORTH = 49.26365, 49.27415
# The block reaches this far to both sides: the shops, and the lanes behind them.
SIDE = 60
# A house whose middle lies farther out than this belongs to the next street.
NEAR = 52
KX, KY = 111320 * math.cos(math.radians((SOUTH + NORTH) / 2)), 111195

els = {}
for name in ('osm/drive02.json', 'east/e32.json', 'east/e33.json', 'east/e42.json', 'map/roads.json'):
    with open(RAW + name, encoding='utf-8') as f:
        for e in json.load(f)['elements']:
            if e['type'] == 'way' and e.get('geometry'):
                els[e['id']] = (e.get('tags', {}), [(g['lat'], g['lon']) for g in e['geometry'] if g])

drive = [p for t, l in els.values() if t.get('name') == 'Commercial Drive' and 'highway' in t for p in l if SOUTH - 0.001 < p[0] < NORTH + 0.001]
# The straight line that fits the street best.
n = len(drive)
ma, mo = sum(p[0] for p in drive) / n, sum(p[1] for p in drive) / n
k = sum((p[0] - ma) * (p[1] - mo) for p in drive) / sum((p[0] - ma) ** 2 for p in drive)
turn = math.atan(k * KX / KY)
C, S = math.cos(turn), math.sin(turn)


def at(p):
    """x to the north along the street, z to the east of it."""
    north, east = (p[0] - SOUTH) * KY, (p[1] - (mo + k * (SOUTH - ma))) * KX
    return north * C + east * S, east * C - north * S


LONG = round(at((NORTH, mo + k * (NORTH - ma)))[0])
off = max(abs(at(p)[1]) for p in drive)


def thin(line, tol):
    """The outline without the points that lie on a straight side."""
    more = True
    while more and len(line) > 3:
        more = False
        for i, p in enumerate(line):
            a, b = line[i - 1], line[(i + 1) % len(line)]
            if abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / max(math.dist(a, b), 0.01) < tol:
                line = line[:i] + line[i + 1:]
                more = True
                break
    return line


houses, real = [], 0
for i, (t, l) in sorted(els.items()):
    if 'building' not in t:
        continue
    line = [at(p) for p in (l[:-1] if l[0] == l[-1] else l)]
    x, z = (sum(p[j] for p in line) / len(line) for j in (0, 1))
    if not (0 < x < LONG and abs(z) < NEAR) or min(p[0] for p in line) < 0.5 or max(p[0] for p in line) > LONG - 0.5:
        continue
    line = [(p[0], max(-SIDE + 0.5, min(SIDE - 0.5, p[1]))) for p in line]
    area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(line, line[1:] + line[:1]))) / 2
    if area < 12:
        continue
    known = t.get('height', '').split()[0] if t.get('height') else ''
    if known.replace('.', '').isdigit():
        high = float(known)
    elif t.get('building:levels', '').isdigit():
        high = int(t['building:levels']) * 3.4 + 1
    else:
        # A guess: a shed is low, a house or a shop has two floors.
        high = (3.2 if area < 45 else 7.8) + (i * 7919 % 100) / 100 * 1.4
        known = None
    real += known is not None
    houses.append((thin(line, 0.15), high))

# The cross streets: where each meets the Drive, and how wide it is.
WIDE = {'East 1st Avenue': 15, 'North Grandview Highway': 7}
streets = {}
for t, l in els.values():
    if t.get('highway') in ('residential', 'secondary', 'tertiary') and t.get('name') not in (None, 'Commercial Drive'):
        for p, q in zip(l, l[1:]):
            a, b = at(p), at(q)
            for edge, side in ((-20, -1), (20, 1)):
                if (a[1] - edge) * (b[1] - edge) <= 0 and a[1] != b[1]:
                    x = a[0] + (b[0] - a[0]) * (edge - a[1]) / (b[1] - a[1])
                    if -8 < x < LONG + 8:
                        streets.setdefault(t['name'], {}).setdefault(side, []).append(x)
mean = lambda v: sum(v) / len(v)
cross = sorted((mean([mean(v) for v in s.values()]), name, s) for name, s in streets.items())
# The lanes behind the shops, as pieces of line.
lanes = []
for t, l in els.values():
    if t.get('service') == 'alley':
        line = [at(p) for p in l]
        line = [p for p in line if -5 < p[0] < LONG + 5 and abs(p[1]) < SIDE]
        if len(line) > 1 and math.dist(line[0], line[-1]) > 12:
            lanes.append(line)

num = lambda v: '%g' % (round(v, 1) + 0)
ln = lambda l: '[' + ', '.join(f'[{num(a)}, {num(b)}]' for a, b in l) + ']'
out = ['// The place on the map, in metres: x along Commercial Drive to the north, z to the east. No three.js here.',
       '// Written by bake/drive.py. Do not edit it by hand.',
       '// OpenStreetMap contributors (ODbL).',
       "import type { Point } from '../lines.ts';",
       '/** The strip on the map: North Grandview Highway lies at x 0, and William Street at the far end. */',
       f'export const BLOCK = {{ x0: 0, x1: {LONG}, back: {-SIDE}, front: {SIDE} }};',
       '/** The cross streets: name, where each meets the Drive on its west and its east side, and its width. A side with no street has null. */',
       'export const CROSS: { name: string; west: number | null; east: number | null; wide: number }[] = [']
for x, name, s in cross:
    west, east = (num(mean(s[k])) if k in s else 'null' for k in (-1, 1))
    out.append(f"  {{ name: '{name}', west: {west}, east: {east}, wide: {WIDE.get(name, 9)} }},")
out += ['];', '/** The lanes behind the shops. */', f'export const LANES: Point[][] = [{", ".join(map(ln, lanes))}];',
        '/** The houses: outline and height. Most heights are guesses. */', 'export const HOUSES: { line: Point[]; high: number }[] = [',
        *(f'  {{ line: {ln(l)}, high: {num(h)} }},' for l, h in houses), '];', '']
import os
os.makedirs('transit/src/drive', exist_ok=True)
with open('transit/src/drive/map.ts', 'w', encoding='utf-8') as f:
    f.write('\n'.join(out))
print(f'{LONG} m, {len(houses)} houses ({real} with a known height or floors), {len(cross)} streets, {len(lanes)} lanes; the street leaves its line by {off:.1f} m at most, turned {math.degrees(turn):.2f} degrees')
