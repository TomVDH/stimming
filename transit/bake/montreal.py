# Writes transit/src/montreal/map.ts: Gare Centrale in Montréal, in metres, with x up the hill along the tracks and z to the north-east.
# Sources (not in git, eastvan/bake/raw/montreal/): OpenStreetMap (ODbL), and the city's height model of 2015 (CC BY 4.0).
# Run from the repository's root: python3 -I transit/bake/montreal.py
import json, math, os, statistics, struct, zipfile
from array import array

RAW = 'eastvan/bake/raw/montreal/'
MIDDLE = (45.4997, -73.5665)
X0, X1, BACK, FRONT = -275, 205, -80, 107
# Height 0 is rue Saint-Antoine beside the viaduct, in metres over the sea.
SEA = 16.5
# The land goes on a grid with these steps.
DX, DZ = 8, 11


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


O, EAST = tm(*MIDDLE), tm(MIDDLE[0], MIDDLE[1] + 0.001)
# x turns against the way of the tracks to the south-east, which falls 206 m for 304 m to the east.
TURN = math.atan2(-206, 304) + math.atan2(EAST[1] - O[1], EAST[0] - O[0])
CA, SA = math.cos(TURN), math.sin(TURN)


def at(g):
    e, n = (a - b for a, b in zip(tm(g['lat'], g['lon']), O))
    return (-(e * CA + n * SA), n * CA - e * SA)


with open(RAW + 'osm/all.json', encoding='utf-8') as f:
    OSM = json.load(f)['elements']
WAYS = {e['id']: (e.get('tags', {}), [at(g) for g in e['geometry'] if g]) for e in OSM if e['type'] == 'way' and e.get('geometry')}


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
outline = lambda i, off=0.4: thin(clip(WAYS[i][1][:-1]), off)

# The city's height model: ground and roofs, one plain number a metre.
W, H, LEFT, TOP_ = 6849, 5910, 296449.683, 5044444.35997
with zipfile.ZipFile(RAW + 'mns/ville-marie.zip') as z, z.open(next(n for n in z.namelist() if n.endswith('.tif'))) as f:
    f.seek(161934254)
    starts = struct.unpack(f'<{H}I', f.read(4 * H))
    FIRST = int(TOP_ - O[1]) - 420
    f.seek(starts[FIRST])
    ROWS = []
    for _ in range(840):
        r = array('f')
        r.frombytes(f.read(W * 4))
        ROWS.append(r)


def roof(x, z):
    e, n = O[0] - x * CA - z * SA, O[1] - x * SA + z * CA
    return ROWS[round(TOP_ - n) - FIRST][round(e - LEFT)]


# The land: the height model where no house stands, and an even fill between those places.
HOMES = [[at(g) for g in l if g] for e in OSM if e.get('tags', {}).get('building') and e['tags']['building'] != 'roof'
         for l in ([e['geometry']] if e['type'] == 'way' else [m['geometry'] for m in e['members'] if m.get('role') == 'outer' and m.get('geometry')])]
HOMES = [l for l in HOMES if clip(l[:-1], X0 - 30, X1 + 30, BACK - 30, FRONT + 30)]
free = lambda p: not any(within(p, l) or near(p, l + l[:1]) < 4 for l in HOMES)
# The grid runs on past the block by this many steps, so that its edges have ground on both sides.
MORE = 4
xs, zs = [X0 + i * DX for i in range(-MORE, (X1 - X0) // DX + 1 + MORE)], [BACK + i * DZ for i in range(-MORE, (FRONT - BACK) // DZ + 1 + MORE)]
assert xs[-1 - MORE] == X1 and zs[-1 - MORE] == FRONT
land, known = [], []
for z in zs:
    spots = [[roof(x + a, z + b) for a in (-3, -1.5, 0, 1.5, 3) for b in (-3, -1.5, 0, 1.5, 3) if free((x + a, z + b))] for x in xs]
    # A place where a house that the map does not know stands is no ground.
    mids = [statistics.median(s) if len(s) > 8 else 99 for s in spots]
    known.append([m < 39 for m in mids])
    land.append([m if m < 39 else 25.0 for m in mids])
# A place that stands far over the known places round it is a roof edge.
for k, i in [(k, i) for k in range(len(zs)) for i in range(len(xs)) if known[k][i]]:
    round_ = [land[q][j] for q in range(max(0, k - 2), min(len(zs), k + 3)) for j in range(max(0, i - 1), min(len(xs), i + 2)) if known[q][j]]
    if land[k][i] - statistics.median(round_) > 3:
        known[k][i] = False
# Rue Saint-Antoine falls evenly under the house and the viaduct.
for i in range(xs.index(-203), xs.index(-171) + 1):
    a, b = max(k for k in range(len(zs)) if known[k][i] and zs[k] < 0), min(k for k in range(len(zs)) if known[k][i] and zs[k] > 80)
    for k in range(a + 1, b):
        land[k][i] = land[a][i] + (land[b][i] - land[a][i]) * (k - a) / (b - a)
        known[k][i] = True
for _ in range(1500):
    for k in range(len(zs)):
        for i in range(len(xs)):
            if not known[k][i]:
                # The two steps differ, so the nearer neighbours count for more.
                w = [(land[k][j], 1 / DX**2) for j in (i - 1, i + 1) if 0 <= j < len(xs)] + [(land[j][i], 1 / DZ**2) for j in (k - 1, k + 1) if 0 <= j < len(zs)]
                land[k][i] = sum(v * u for v, u in w) / sum(u for v, u in w)
# Rue De La Gauchetière runs level to the edge of the concrete block, whose own ground nobody can see.
street = xs.index(-27)
for r, k in zip(land, known):
    for i in range(street - 3, street):
        if not k[i]:
            r[i] = r[street]
land = [[v - SEA for v in r[MORE:-MORE]] for r in land[MORE:-MORE]]

# The tracks on the block, each with its number: those of the REM, and those of the other trains.
name = lambda t: 'REM' if t['railway'] == 'light_rail' else t.get('railway:track_ref', '')
tracks = sorted((name(t), thin(sorted(l), 0.03, False)) for t, l in ((t, cut(l)) for t, l in WAYS.values() if t.get('railway') in ('rail', 'light_rail')) if len(l) > 1 and long(l) > 1)
# The metro's two tracks under the hill, a little past the block.
metro = [thin(l, 0.05, False) for l in (cut(l, X0, X1, BACK - 6, FRONT + 6) for t, l in WAYS.values() if t.get('railway') == 'subway' and t.get('ref') == '2') if len(l) > 1]


def over(line, x):
    """Where a line lies across the block at x."""
    return [a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) for a, b in zip(line, line[1:]) if a[0] <= x < b[0]]


# Each platform fills the room between its two tracks. The map gives only its line, with its two ends.
PLATFORMS = {752898890: 'REM', 752898891: '13;14', 1316756710: '13;14', 752898892: '15;16', 752898917: '17;18', 752898918: '19;20', 752898923: '21;22'}
platforms = []
for i, refs in PLATFORMS.items():
    l = cut(WAYS[i][1])
    # Tracks 13 to 16 end just before the block does, and so do their platforms.
    a, b = min(p[0] for p in l), min(max(p[0] for p in l), X1 if int(refs[:2] if refs[0] != 'R' else 0) > 16 else 203.5)
    low, high = [], []
    n = max(2, round((b - a) / 6))
    for k in range(n + 1):
        x = min(b - 0.01, max(a + 0.01, a + (b - a) * k / n))
        m = over(sorted(l), x)[0]
        every = [v for _, t in tracks for v in over(t, x)]
        below, above = max(v for v in every if v < m), min(v for v in every if v > m)
        # Where the tracks bend, a car's corner reaches farther out.
        room = 1.72 + 0.4 * min(1, max(0, (-20 - x) / 18)) * (x > -164)
        low.append((x, below + room))
        high.append((x, above - room))
    # A platform ends where its two tracks come together.
    keep = [k for k in range(n + 1) if high[k][1] - low[k][1] > 1.8]
    line = thin([low[k] for k in keep] + [high[k] for k in reversed(keep)], 0.02)
    platforms.append((refs, line))

# The streets: their width comes from their lanes.
KINDS = {'primary': 3, 'secondary': 3, 'tertiary': 2, 'residential': 2, 'unclassified': 1}
roads = []
for t, l in WAYS.values():
    kind = t.get('highway')
    if kind not in KINDS or t.get('tunnel') == 'yes' or int(t.get('layer', 0)) < 0:
        continue
    l = cut(l, X0, X1, BACK, FRONT)
    if len(l) > 1 and long(l) > 2:
        lanes = int(t.get('lanes', KINDS[kind]))
        roads.append((t.get('name', ''), round(3.3 * lanes + 1, 1), thin(l, 0.08, False)))
roads.sort()
yard = [thin(l, 0.1, False) for l in (cut(l, X0, -176, -70, -8) for t, l in WAYS.values() if t.get('highway') == 'service' and t.get('service') != 'parking_aisle') if len(l) > 1 and long(l) > 6]
sheds = [thin(l[:-1], 0.2) for t, l in WAYS.values() if t.get('building') and all(X0 < p[0] < -190 and -70 < p[1] < -8 for p in l) and long(l) < 25]
trees = sorted(p for p in (at(e) for e in OSM if e['type'] == 'node' and e.get('tags', {}).get('natural') == 'tree') if X0 + 1 < p[0] < X1 - 1 and BACK + 1 < p[1] < FRONT - 1)

num = lambda v, d=1: '%g' % (round(v, d) + 0)
ln = lambda l, d=1: '[' + ', '.join('[' + ', '.join(num(v, d) for v in p) + ']' for p in l) + ']'
out = ['// The place on the map, in metres: x up the hill to the north-west, z to the north-east. No three.js here.',
       '// Written by bake/montreal.py. Do not edit it by hand.',
       '// OpenStreetMap contributors (ODbL). Ville de Montréal, height model of 2015 (CC BY 4.0).',
       "import type { Point } from '../lines.ts';",
       '/** The block on the map. */',
       f'export const BLOCK = {{ x0: {X0}, x1: {X1}, back: {BACK}, front: {FRONT} }};',
       '/** The land without its houses, on a grid from the corner x0, back: one row for each z. */',
       f'export const LAND = {{ dx: {DX}, dz: {DZ}, high: [', *(f"  [{', '.join(num(v, 2) for v in r)}]," for r in land), '] };',
       '/** The tracks: their number, and their middle from the foot of the hill up. */',
       'export const TRACKS: { track: string; line: Point[] }[] = [', *(f"  {{ track: '{r}', line: {ln(l, 2)} }}," for r, l in tracks), '];',
       "/** The platforms: their tracks and their outline. The map gives their ends, and the tracks give their sides. */",
       'export const PLATFORMS: { tracks: string; line: Point[] }[] = [', *(f"  {{ tracks: '{r}', line: {ln(l, 2)} }}," for r, l in platforms), '];',
       "/** The metro's two tracks under the hill, a little past the block. */", 'export const METRO: Point[][] = [', *(f'  {ln(l, 2)},' for l in metro), '];',
       '/** The streets: their width and their middle. */',
       'export const ROADS: { name: string; wide: number; line: Point[] }[] = [', *(f"  {{ name: '{n}', wide: {num(w)}, line: {ln(l)} }}," for n, w, l in roads), '];',
       '/** The ways of the buses in their yard, and its shelters. */', f'export const YARD: Point[][] = [{", ".join(map(ln, yard))}];', f'export const SHEDS: Point[][] = [{", ".join(map(ln, sheds))}];',
       '/** The outlines of the houses on the block. */',
       'export const HOUSES = {', *(f'  {n}: {ln(outline(i))} as Point[],' for n, i in (('bonaventure', 21259418), ('over', 1335956396), ('hotel', 21260475), ('podium', 115802117), ('west', 115802108), ('tower', 115802106), ('offices', 115802110), ('hall', 555875141), ('annex', 1177468336))), '};',
       '/** The trees. */', f'export const TREES: Point[] = {ln(trees)};', '']
os.makedirs('transit/src/montreal', exist_ok=True)
with open('transit/src/montreal/map.ts', 'w', encoding='utf-8') as f:
    f.write('\n'.join(out))
print(len(tracks), 'tracks,', [r for r, _ in tracks], len(platforms), 'platforms,', len(metro), 'metro,', len(roads), 'roads,', len(yard), 'yard,', len(sheds), 'sheds,', len(trees), 'trees')
print('land', round(min(map(min, land)), 1), 'to', round(max(map(max, land)), 1), 'known', sum(map(sum, known)), 'of', len(xs) * len(zs))
