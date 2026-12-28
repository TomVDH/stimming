# Writes transit/src/berri/map.ts: Berri-UQAM in Montréal, in metres, with x down rue Berri to the river and z to rue Saint-Denis.
# Sources (not in git, eastvan/bake/raw/montreal/): OpenStreetMap (ODbL), and the city's height model of 2015 (CC BY 4.0).
# Run from the repository's root: python3 -I transit/bake/berri.py
import json, math, os, statistics, struct, zipfile
from array import array

RAW = 'eastvan/bake/raw/montreal/'
MIDDLE = (45.51515, -73.56117)
X0, X1, BACK, FRONT = -115, 142, -133, 112
# Height 0 is the corner of rue Berri and boulevard De Maisonneuve, in metres over the sea.
SEA = 27.8
# The land goes on a grid with these many steps.
NX, NZ = 32, 35
DX, DZ = (X1 - X0) / NX, (FRONT - BACK) / NZ


def tm(lat, lon):
    """The city's own grid: MTM zone 8, NAD83 (CSRS)."""
    a, f, k0 = 6378137, 1 / 298.257222101, 0.9999
    e2 = f * (2 - f)
    ep = e2 / (1 - e2)
    p, l = math.radians(lat), math.radians(lon + 73.5)
    s, c, t = math.sin(p), math.cos(p), math.tan(p)
    n, T, C, A = a / math.sqrt(1 - e2 * s * s), t * t, ep * c * c, l * c
    m = a * ((1 - e2 / 4 - 3 * e2**2 / 64 - 5 * e2**3 / 256) * p - (3 * e2 / 8 + 3 * e2**2 / 32 + 45 * e2**3 / 1024) * math.sin(2 * p) + (15 * e2**2 / 256 + 45 * e2**3 / 1024) * math.sin(4 * p) - 35 * e2**3 / 3072 * math.sin(6 * p))
    return (304800 + k0 * n * (A + (1 - T + C) * A**3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep) * A**5 / 120),
            k0 * (m + n * t * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A**4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep) * A**6 / 720)))


O = tm(*MIDDLE)
# Rue Berri runs down to the river at this angle under the grid's east.
CA, SA = math.cos(math.radians(-33.4)), math.sin(math.radians(-33.4))


def at(g):
    e, n = (a - b for a, b in zip(tm(g['lat'], g['lon']), O))
    return (e * CA + n * SA, e * SA - n * CA)


with open(RAW + 'osm/berri.json', encoding='utf-8') as f:
    OSM = json.load(f)['elements']
WAYS = {e['id']: (e.get('tags', {}), [at(g) for g in e['geometry'] if g]) for e in OSM if e['type'] == 'way' and e.get('geometry')}


def clip(poly):
    """The part of an outline that lies on the block."""
    for k, v, sign in ((0, X0, 1), (0, X1, -1), (1, BACK, 1), (1, FRONT, -1)):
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


def cut(line):
    """The longest part of a line that lies on the block."""
    parts, now = [], []
    for a, b in zip(line, line[1:]):
        t0, t1 = 0, 1
        for k, lo, hi in ((0, X0, X1), (1, BACK, FRONT)):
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


def within(p, line):
    return sum((a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0] for a, b in zip(line, line[1:] + line[:1])) % 2


def near(p, line):
    """How far a point lies from a line."""
    best = 1e9
    for a, b in zip(line, line[1:]):
        d = (b[0] - a[0], b[1] - a[1])
        s = min(1, max(0, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / max(1e-9, d[0]**2 + d[1]**2)))
        best = min(best, math.dist(p, (a[0] + d[0] * s, a[1] + d[1] * s)))
    return best


long = lambda l: sum(math.dist(a, b) for a, b in zip(l, l[1:]))
area = lambda l: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(l, l[1:] + l[:1]))) / 2

# The city's height model: ground and roofs, one plain number a metre.
W, H, LEFT, TOP = 6849, 5910, 296449.683, 5044444.35997
with zipfile.ZipFile(RAW + 'mns/ville-marie.zip') as z, z.open(next(n for n in z.namelist() if n.endswith('.tif'))) as f:
    f.seek(161934254)
    starts = struct.unpack(f'<{H}I', f.read(4 * H))
    FIRST = int(TOP - O[1]) - 300
    f.seek(starts[FIRST])
    ROWS = []
    for _ in range(600):
        r = array('f')
        r.frombytes(f.read(W * 4))
        ROWS.append(r)


def roof(x, z):
    e, n = O[0] + x * CA + z * SA, O[1] + x * SA - z * CA
    return ROWS[round(TOP - n) - FIRST][round(e - LEFT)] - SEA


# The houses. Each has the median height of its roof.
rings = [([at(g) for g in l if g], e.get('tags', {}), e['id']) for e in OSM if e.get('tags', {}).get('building') and e['tags']['building'] != 'roof'
         for l in ([e['geometry']] if e['type'] == 'way' else [m['geometry'] for m in e.get('members', []) if m.get('role') == 'outer' and m.get('geometry')])]
NAMES = {23028929: 'library', 26134661: 'terminal', 119612954: 'university'}
houses = []
for l, t, i in rings:
    c = clip(l[:-1])
    if len(c) < 3 or area(c) < 60:
        continue
    c = thin(c, 0.4)
    xs, zs = [p[0] for p in c], [p[1] for p in c]
    tops = [roof(x + 0.5, z + 0.5) for x in range(int(min(xs)), int(max(xs)) + 1, 2) for z in range(int(min(zs)), int(max(zs)) + 1, 2) if within((x + 0.5, z + 0.5), c) and near((x + 0.5, z + 0.5), c + c[:1]) > 1]
    if tops and statistics.median(tops) > 2 - SEA:
        houses.append((NAMES.get(i, ''), round(statistics.median(tops), 1), c))
houses.sort(key=lambda h: (-area(h[2])))

# The land: the height model where no house stands, and an even fill between those places.
free = lambda p: not any(within(p, l) or near(p, l + l[:1]) < 3 for l, _, _ in rings if min(math.dist(p, q) for q in l) < 160)
land, known = [], []
for k in range(NZ + 1):
    row = []
    for i in range(NX + 1):
        x, z = X0 + i * DX, BACK + k * DZ
        s = [roof(x + a, z + b) for a in (-3, -1.5, 0, 1.5, 3) for b in (-3, -1.5, 0, 1.5, 3) if free((x + a, z + b))]
        row.append(statistics.median(s) if len(s) > 8 else 99)
    # A place where a house that the map does not know stands is no ground.
    known.append([v < 3 for v in row])
    land.append([v if v < 3 else 0 for v in row])
for _ in range(1500):
    for k in range(NZ + 1):
        for i in range(NX + 1):
            if not known[k][i]:
                w = [(land[k][j], 1 / DX**2) for j in (i - 1, i + 1) if 0 <= j <= NX] + [(land[j][i], 1 / DZ**2) for j in (k - 1, k + 1) if 0 <= j <= NZ]
                land[k][i] = sum(v * u for v, u in w) / sum(u for _, u in w)

# The metro. Orange has a line for each track, and the other two have one line for both.
lines = lambda *ids: [thin(sorted(cut(WAYS[i][1])), 0.05, False) for i in ids]
orange = sorted(lines(766379925, 1431614170), key=lambda l: l[0][1])
green = sorted(cut(WAYS[164831271][1]), key=lambda p: p[1])
yellow = sorted({(round(x, 2), round(z, 2)) for i in (1453096117, 20426407) for x, z in cut(WAYS[i][1])})

# The streets: their width comes from their lanes.
KINDS = {'primary': 3, 'secondary': 3, 'tertiary': 2, 'residential': 2, 'unclassified': 1}
roads = []
for t, l in WAYS.values():
    if t.get('highway') not in KINDS or t.get('tunnel') == 'yes' or int(t.get('layer', 0)) < 0:
        continue
    l = cut(l)
    if len(l) > 1 and long(l) > 2:
        roads.append((t.get('name', ''), round(3.3 * int(t.get('lanes', KINDS[t['highway']])) + 1, 1), thin(l, 0.08, False)))
roads.sort()
trees = sorted(p for p in (at(e) for e in OSM if e['type'] == 'node' and e.get('tags', {}).get('natural') == 'tree')
               if X0 + 1 < p[0] < X1 - 1 and BACK + 1 < p[1] < FRONT - 1 and all(near(p, l) > w / 2 + 0.3 for _, w, l in roads) and not any(within(p, h[2]) for h in houses))

num = lambda v, d=1: '%g' % (round(v, d) + 0)
ln = lambda l, d=1: '[' + ', '.join('[' + ', '.join(num(v, d) for v in p) + ']' for p in l) + ']'
out = ['// The place on the map, in metres: x down rue Berri to the south-east, z to the south-west. No three.js here.',
       '// Written by bake/berri.py. Do not edit it by hand.',
       '// OpenStreetMap contributors (ODbL). Ville de Montréal, height model of 2015 (CC BY 4.0).',
       "import type { Point } from '../lines.ts';",
       '/** The block on the map. */',
       f'export const BLOCK = {{ x0: {X0}, x1: {X1}, back: {BACK}, front: {FRONT} }};',
       '/** The land without its houses, on a grid from the corner x0, back: one row for each z. */',
       f'export const LAND = {{ dx: (BLOCK.x1 - BLOCK.x0) / {NX}, dz: (BLOCK.front - BLOCK.back) / {NZ}, high: [', *(f"  [{', '.join(num(v, 2) for v in r)}]," for r in land), '] };',
       "/** The metro's lines: both tracks of the orange one, and the middle of the green and the yellow one. */",
       'export const ORANGE: Point[][] = [', *(f'  {ln(l, 2)},' for l in orange), '];',
       f'export const GREEN: Point[] = {ln(thin(green, 0.03, False), 2)};', f'export const YELLOW: Point[] = {ln(thin(yellow, 0.03, False), 2)};',
       '/** The streets: their width and their middle. */',
       'export const ROADS: { name: string; wide: number; line: Point[] }[] = [', *(f"  {{ name: '{n}', wide: {num(w)}, line: {ln(l)} }}," for n, w, l in roads), '];',
       "/** The houses: a name for the big ones, the height of the roof, and the outline. */",
       'export const HOUSES: { name: string; roof: number; line: Point[] }[] = [', *(f"  {{ name: '{n}', roof: {num(h)}, line: {ln(l)} }}," for n, h, l in houses), '];',
       '/** The trees. */', f'export const TREES: Point[] = {ln(trees)};', '']
os.makedirs('transit/src/berri', exist_ok=True)
with open('transit/src/berri/map.ts', 'w', encoding='utf-8') as f:
    f.write('\n'.join(out))
print(len(roads), 'roads,', len(houses), 'houses,', len(trees), 'trees, land', round(min(map(min, land)), 1), 'to', round(max(map(max, land)), 1), 'known', sum(map(sum, known)), 'of', (NX + 1) * (NZ + 1))
# The church tower: its rows of heights, for dims.ts.
for z in range(78, 95, 2):
    print(z, [round(roof(x, z)) for x in range(54, 76, 2)])
