# Writes transit/src/waterfront/map.ts: Vancouver Waterfront, in metres, with x along the tracks to the east-south-east.
# Sources (not in git, eastvan/bake/raw/waterfront/): OpenStreetMap (ODbL) and City of Vancouver open data (Open Government Licence - Vancouver).
# Run from the repository's root: python3 -I transit/bake/waterfront.py
import json, math

RAW = 'eastvan/bake/raw/waterfront/'
MIDDLE = (49.2862, -123.1115)
# x points this many degrees from east to south. z points to the city.
TURN = 28.5
# The street at the old station, in metres over the city's zero. It is height 0 here.
ZERO = 13
X0, X1, BACK, FRONT = -65, 145, -340, 115
KX, KY = 111320 * math.cos(math.radians(MIDDLE[0])), 111195
C, S = math.cos(math.radians(TURN)), math.sin(math.radians(TURN))


def at(lon, lat):
    x, z = (lon - MIDDLE[1]) * KX, -(lat - MIDDLE[0]) * KY
    return C * x + S * z, C * z - S * x


def load(name):
    with open(RAW + name, encoding='utf-8') as f:
        return json.load(f)


def clip(poly, x0=X0, x1=X1, z0=BACK, z1=FRONT):
    """The part of an outline that lies in a box."""
    for k, v, sign in ((0, x0, 1), (0, x1, -1), (1, z0, 1), (1, z1, -1)):
        out = []
        for i, b in enumerate(poly):
            a = poly[i - 1]
            if ((a[k] - v) * sign >= 0) != ((b[k] - v) * sign >= 0):
                t = (v - a[k]) / (b[k] - a[k])
                out.append(tuple(p + (q - p) * t for p, q in zip(a, b)))
            if (b[k] - v) * sign >= 0:
                out.append(b)
        poly = out
        if not poly:
            return []
    return poly


def cut(line, x0=X0, x1=X1, z0=BACK, z1=FRONT):
    """The longest part of a line that lies in a box."""
    parts, now = [], []
    for a, b in zip(line, line[1:]):
        t0, t1 = 0, 1
        for k, lo, hi in ((0, x0, x1), (1, z0, z1)):
            d = b[k] - a[k]
            if abs(d) < 1e-9:
                if not lo <= a[k] <= hi:
                    t0, t1 = 1, 0
                continue
            u, v = sorted(((lo - a[k]) / d, (hi - a[k]) / d))
            t0, t1 = max(t0, u), min(t1, v)
        if t0 >= t1:
            continue
        p, q = (tuple(m + (n - m) * t for m, n in zip(a, b)) for t in (t0, t1))
        if now and math.dist(now[-1], p) < 1e-6:
            now.append(q)
        else:
            now = [p, q]
            parts.append(now)
    return max(parts, key=lambda l: sum(math.dist(a, b) for a, b in zip(l, l[1:])), default=[])


def thin(line, off, closed=True):
    """The line without the points that lie on a straight side."""
    if closed and math.dist(line[0], line[-1]) < 0.05:
        line = line[:-1]
    more = True
    while more:
        more = False
        for i in range(0 if closed else 1, len(line) - (0 if closed else 1)):
            if len(line) < 4 - (not closed):
                break
            a, p, b = line[i - 1], line[i], line[(i + 1) % len(line)]
            if abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / max(math.dist(a, b), 0.01) < off:
                line = line[:i] + line[i + 1:]
                more = True
                break
    return line


def cross(line, x):
    """Where a line crosses x."""
    return sorted(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) for a, b in zip(line, line[1:]) if (a[0] > x) != (b[0] > x))


OSM = load('osm.json')['elements']
WAYS = {e['id']: (e.get('tags', {}), [at(g['lon'], g['lat']) for g in e['geometry'] if g]) for e in OSM if e['type'] == 'way'}
line = lambda i: WAYS[i][1]
outline = lambda i, off=0.12, in_=0: thin(clip(line(i)[:-1], X0 + in_, X1 - in_, BACK + in_, FRONT - in_), off)

# The tracks. The two platforms' tracks and the main line come first, from the city side.
KIND = {'subway': 'metro'}
tracks = []
for i, (t, l) in WAYS.items():
    if t.get('railway') in ('rail', 'subway') and 'Canada Line' not in t.get('name', ''):
        l = cut(l)
        if len(l) > 1 and math.dist(l[0], l[-1]) > 0.3:
            tracks.append(('metro' if t['railway'] == 'subway' else 'main' if t.get('usage') == 'main' else 'yard', thin(l, 0.05, False)))
tracks.sort(key=lambda t: -sum(p[1] for p in t[1]) / len(t[1]))

# The heights from the contours, by x: the shelf of the street, its edge, and the foot of the wall behind it.
PIECES = []
for f in load('contours.geojson')['features']:
    g = f['geometry']
    for l in g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]:
        p = [at(*q[:2]) for q in l]
        PIECES += [(f['properties']['elevation'], a, b) for a, b in zip(p, p[1:]) if -120 < a[0] < 200 and -20 < a[1] < 230]
# A train clears the wall by this much from the middle of its track.
CLEAR = 2.3
SOUTH = [l for k, l in tracks if k != 'yard' or min(p[1] for p in l) > 30]


def profile(x):
    """The heights across the block at x, from the city on: pairs of z and height."""
    out = []
    for e, a, b in PIECES:
        if (a[0] - x) * (b[0] - x) < 0:
            out.append((a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]), e))
    return sorted(out, reverse=True)


def shelf(x):
    rows = profile(x)
    keep = [rows[0]]
    for a, b in zip(rows, rows[1:]):
        # The wall starts where the ground falls faster than 1 in 3.
        if b[0] < 105 and (a[1] - b[1]) / max(a[0] - b[0], 0.01) > 0.33 or b[0] < 36:
            break
        keep.append(b)
    low = next((z for z, e in rows if e <= 6 and z < 105), 40)
    tracks_at = [z for l in SOUTH for z in cross(l, x)]
    foot = max([low, *[z + CLEAR for z in tracks_at]])
    if x < 101.5:
        # Under the plaza, behind the old station and at the car park the shelf ends in a steep wall beside the tracks.
        foot = max(z + CLEAR for z in tracks_at)
        return keep, foot + 0.6 if x < 52 else foot + 2.5, foot
    return keep, max(keep[-1][0], foot + 0.6), foot


def height(keep, z):
    if z >= keep[0][0]:
        return keep[0][1]
    for a, b in zip(keep, keep[1:]):
        if b[0] <= z:
            return b[1] + (a[1] - b[1]) * (z - b[0]) / max(a[0] - b[0], 0.01)
    return keep[-1][1]


mean = lambda c: [sum(c[max(0, i - 1):i + 2]) / len(c[max(0, i - 1):i + 2]) for i in range(len(c))]
STEP = 10
XS = [X0 + i * STEP for i in range((X1 - X0) // STEP + 1)]
ZS = list(range(FRONT, 25, -10))
raw = [shelf(x + (0.5 if x == X0 else -0.5 if x == X1 else 0)) for x in XS]
grid = [[height(k, z) - ZERO for z in ZS] for k, e, f in raw]
for _ in range(2):
    grid = [list(r) for r in zip(*[mean(c) for c in zip(*grid)])]
    grid = [mean(r) for r in grid]
wall = [(x, *shelf(min(X1 - 0.5, max(X0 + 0.5, x)))[1:]) for x in sorted(XS + [101, 102])]

# The streets: name, width and middle.
WIDE = {'West Cordova Street': 15, 'Seymour Street': 13, 'Water Street': 8, 'Granville Street': 11, 'West Waterfront Road': 8}
roads = []
for i, (t, l) in WAYS.items():
    if t.get('name') in WIDE and t.get('highway') in ('secondary', 'unclassified'):
        l = cut(l, X0 - 12, X1 + 12, BACK, FRONT + 12)
        if len(l) > 1:
            roads.append((t['name'], WIDE[t['name']], thin(l, 0.1, False)))

# The shore. The inner edges of the two rock banks and the quay beside the pier.
coast, west, east = line(1216968926), line(1216968928), line(1217193827)
land = [(X0, cross(coast, X0 + 0.1)[0])] + [p for p in reversed(coast) if X0 < p[0] < -48.5 and p[1] < -76]
inner = lambda l, a, b: [min(l, key=lambda p: math.dist(p, q)) for q in (a, b)]
a, b = inner(west, (-48, -70), (-7, -67))
c = min(west, key=lambda p: math.dist(p, (40, -138)))
d, e, f = (min(east, key=lambda p, q=q: math.dist(p, q)) for q in ((118, -81), (122, -78), (140, -79)))
land += [a, b, c, d, e, f, (X1, cross([f, min(east, key=lambda p: math.dist(p, (149, -83)))], X1 - 0.01)[0])]
rocks = [outline(1216968928, 0.4), outline(1217193827, 0.4)]

station, hall, plaza = outline(78393326), outline(208599561), outline(116527978, 0.3)
walk = line(208599552)
houses = [('landing', outline(136252471, 0.12, 0.4), 5.5 - ZERO, 37.35 - ZERO), ('yard', outline(244231464), 4.5 - ZERO, 9.55 - ZERO)]
# These two stand between the first view and the station. No outline lies in the block's own faces.
front = [('low tower', outline(128059871, 0.5, 0.4), 63), ('tall tower', outline(1173159900, 0.5, 0.4), 111)]
lots = [outline(i) for i in (136252469, 119721447, 119721446)]
docks = [outline(i) for i in (195060107, 195060109)]
posts = [outline(i) for i in (195060106, 195060110)]
trees = [at(e['lon'], e['lat']) for e in OSM if e['type'] == 'node' and e.get('tags', {}).get('natural') == 'tree']
for f in load('trees.geojson')['features']:
    p = at(*f['geometry']['coordinates'][:2])
    if all(math.dist(p, q) > 3 for q in trees):
        trees.append(p)
trees = sorted(p for p in trees if X0 + 1 < p[0] < X1 - 1 and BACK < p[1] < FRONT - 1)
north = clip(line(87223387)[:-1])
# The metro's platform keeps this far from the middle of its tracks: the cars are 2.65 m wide.
EDGE = 1.42
beside = lambda x: sorted(z for k, l in tracks if k == 'metro' for z in cross(l, x) if 18 < z < 38)
xs = [X0 + 0.01, -48, -40, max(p[0] for p in north) - 0.1]
sides = [(x, beside(x)[0] + EDGE, beside(x)[-1] - EDGE) for x in xs]
metro = [(x, a) for x, a, b in sides] + [(x, b) for x, a, b in reversed(sides)]

# The city's street poles beside Cordova Street and Seymour Street. Those just before the front hold wires that reach over the edge.
BIG = [l for n, _, l in roads if n in ('West Cordova Street', 'Seymour Street')]
near = lambda p, l: min(math.hypot(a[0] + (b[0] - a[0]) * t - p[0], a[1] + (b[1] - a[1]) * t - p[1]) for a, b in zip(l, l[1:]) for t in [min(1, max(0, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / math.dist(a, b) ** 2))])
poles = sorted(p for p in (at(*f['geometry']['coordinates'][:2]) for f in load('poles.geojson')['features'] if f['geometry']) if X0 < p[0] < 98 and 50 < p[1] < FRONT + 5 and min(near(p, l) for l in BIG) < 16)

num = lambda v, d=1: '%g' % (round(v, d) + 0)
ln = lambda l, d=1: '[' + ', '.join('[' + ', '.join(num(v, d) for v in p) + ']' for p in l) + ']'
out = ['// The place on the map, in metres: x along the tracks to the east-south-east, z to the city. No three.js here.',
       '// Written by bake/waterfront.py. Do not edit it by hand.',
       '// OpenStreetMap contributors (ODbL). Contains information licensed under the Open Government Licence - Vancouver.',
       "import type { Point } from '../lines.ts';",
       '/** The block on the map. */',
       f'export const BLOCK = {{ x0: {X0}, x1: {X1}, back: {BACK}, front: {FRONT} }};',
       '/** x points this many degrees from east to south. */',
       f'export const TURN = {TURN};',
       '/** The height of the street at the old station, over the city\'s zero. It is height 0 here. */',
       f'export const ZERO = {ZERO};',
       '/** The shelf that carries the streets: its height at each x and z. */',
       f'export const SHELF = {{ xs: [{", ".join(map(str, XS))}], zs: [{", ".join(map(str, ZS))}], y: [', *(f'  [{", ".join(num(v, 2) for v in r)}],' for r in grid), '] };',
       '/** The wall behind the shelf: x, the z of its top, and the z of its foot. */',
       f'export const WALL: [x: number, top: number, foot: number][] = {ln(wall)};',
       '/** The middle of each track, from the city to the harbour. */',
       "export const TRACKS: { kind: 'metro' | 'main' | 'yard'; line: Point[] }[] = [", *(f"  {{ kind: '{k}', line: {ln(l, 2)} }}," for k, l in tracks), '];',
       '/** The streets: their width and their middle. */',
       'export const ROADS: { name: string; wide: number; line: Point[] }[] = [', *(f"  {{ name: '{n}', wide: {w}, line: {ln(l)} }}," for n, w, l in roads), '];',
       '/** The edge of the land, from west to east. */',
       f'export const SHORE: Point[] = {ln(land)};',
       '/** The two banks of rock in front of it. */',
       f'export const ROCKS: Point[][] = [{", ".join(map(ln, rocks))}];']
for name, text, value in (
        ('STATION', 'The old station.', station), ('HALL', 'The hall over the tracks, behind the old station.', hall), ('PLAZA', 'The plaza over the tracks.', plaza),
        ('METRO', 'The metro\'s island platform.', metro), ('COACH', 'The commuter train\'s island platform.', thin(clip(line(85214039)[:-1]), 0.1)),
        ('SHED', 'The house where the walkway ends.', outline(208599550)), ('PIER', 'The floating pier.', outline(598231691)), ('TERMINAL', 'The roof on the pier.', outline(208599551))):
    out += [f'/** {text} */', f'export const {name}: Point[] = {ln(value)};']
out += ['/** The middle of the walkway, from the hall to the pier\'s house, and its width. */',
        f'export const WALK = {{ line: {ln([p for p in line(75138198)[:-1] + line(75138212)[-1:]])} as Point[], wide: 6 }};',
        '/** The houses that always stand: outline, foot and top. */',
        'export const HOUSES: { name: string; line: Point[]; low: number; high: number }[] = [', *(f"  {{ name: '{n}', line: {ln(l)}, low: {num(a)}, high: {num(b)} }}," for n, l, a, b in houses), '];',
        '/** The houses on the city side of the street. They sink when the view comes over them. */',
        'export const TOWERS: { name: string; line: Point[]; high: number }[] = [', *(f"  {{ name: '{n}', line: {ln(l)}, high: {h} }}," for n, l, h in front), '];',
        '/** The car parks. The first lies on the shelf, the others beside the pier. */',
        f'export const LOTS: Point[][] = [{", ".join(map(ln, lots))}];',
        '/** Two floating docks, and two posts that hold the pier. */',
        f'export const DOCKS: Point[][] = [{", ".join(map(ln, docks))}];',
        f'export const HOLDS: Point[][] = [{", ".join(map(ln, posts))}];',
        '/** The street poles beside Cordova Street and Seymour Street. They carry the lamps and the trolley wires. */', f'export const POLES: Point[] = {ln(poles)};',
        '/** The trees. */', f'export const TREES: Point[] = {ln(trees)};', '']
with open('transit/src/waterfront/map.ts', 'w', encoding='utf-8') as f:
    f.write('\n'.join(out))
print(len(tracks), 'tracks,', len(trees), 'trees,', len(roads), 'pieces of road')
