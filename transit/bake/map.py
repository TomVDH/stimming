# Writes transit/src/broadway/map.ts: the place on the map, in metres, turned so that the trench runs along x.
# Sources (not in git, eastvan/bake/raw/): OpenStreetMap (ODbL) and City of Vancouver open data (Open Government Licence - Vancouver).
# Run from the repository's root: python3 transit/bake/map.py
import json, math

RAW = 'eastvan/bake/raw/'
CITY = RAW + 'broadway/'
MIDDLE = (49.2624, -123.0688)
# The trench's way on the map: this many degrees from east to south.
TURN = 31.97
# The street beside the lower station, in metres over the sea. It is height 0 here.
ZERO = 34
X0, X1, BACK, FRONT = -126, 110, -124, 108
# The street's plane is fitted to the land on this side of it. The strip farther back only follows.
FIT = -100
# The lines run on past the block by this much.
MORE = 45

KX, KY = 111320 * math.cos(math.radians(MIDDLE[0])), 111195
C, S = math.cos(math.radians(TURN)), math.sin(math.radians(TURN))


def at(lon, lat):
    x, z = (lon - MIDDLE[1]) * KX, -(lat - MIDDLE[0]) * KY
    return C * x + S * z, C * z - S * x


def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


WAYS = {}
for path in ('east/e32.json', 'east/e33.json', 'osm/drive02.json', 'broadway/tracks.json'):
    for e in load(RAW + path)['elements']:
        if e['type'] == 'way' and e.get('geometry'):
            WAYS[e['id']] = (e.get('tags', {}), [at(q['lon'], q['lat']) for q in e['geometry'] if q])
line = lambda i: WAYS[i][1]


def clip(poly, keep, meet):
    out = []
    for i, b in enumerate(poly):
        a = poly[i - 1]
        if keep(a) != keep(b):
            out.append(meet(a, b))
        if keep(b):
            out.append(b)
    return out


def inside(poly, x0=X0, x1=X1, z0=BACK, z1=FRONT):
    """The part of an outline that lies on the block."""
    for k, v, sign in ((0, x0, 1), (0, x1, -1), (1, z0, 1), (1, z1, -1)):
        keep = lambda p: (p[k] - v) * sign >= 0
        def meet(a, b):
            t = (v - a[k]) / (b[k] - a[k])
            return tuple(a[j] + (b[j] - a[j]) * t for j in (0, 1))
        poly = clip(poly, keep, meet)
        if not poly:
            return []
    return poly


def cut_line(pts, more=MORE):
    """The part of a line that lies on the block or a little past it."""
    box = (X0 - more, X1 + more, BACK - more, FRONT + more)
    ok = lambda p: box[0] <= p[0] <= box[1] and box[2] <= p[1] <= box[3]
    out = []
    for a, b in zip(pts, pts[1:]):
        n = max(1, math.ceil(math.dist(a, b) / 2))
        for i in range(n + 1):
            p = tuple(a[j] + (b[j] - a[j]) * i / n for j in (0, 1))
            if ok(p):
                if not out or i in (0, n) or not ok(tuple(a[j] + (b[j] - a[j]) * (i - 1) / n for j in (0, 1))) or not ok(tuple(a[j] + (b[j] - a[j]) * (i + 1) / n for j in (0, 1))):
                    if not out or math.dist(out[-1], p) > 0.3:
                        out.append(p)
    return out


def join(ids):
    """Ways that touch, as one line."""
    out = list(line(ids[0]))
    for i in ids[1:]:
        q = line(i)
        best = min(((math.dist(e, f), w, r) for w, e in ((0, out[0]), (1, out[-1])) for r, f in ((0, q[0]), (1, q[-1]))))
        q = q[::-1] if (best[1] == 1) == (best[2] == 1) else q
        out = out + q[1:] if best[1] else q[:-1] + out
    return out


# The heights: contour lines, each as pieces with its height.
PIECES = []
for f in load(CITY + 'contours.geojson')['features']:
    g = f['geometry']
    for l in g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]:
        p = [at(*q[:2]) for q in l]
        PIECES += [(f['properties']['elevation'], a, b) for a, b in zip(p, p[1:]) if max(abs(a[0]), abs(a[1])) < 260]


def heights(x):
    """The heights along the line across the trench at x, by depth."""
    out = []
    for e, a, b in PIECES:
        if (a[0] - x) * (b[0] - x) < 0:
            t = (x - a[0]) / (b[0] - a[0])
            z = a[1] + (b[1] - a[1]) * t
            if -100 < z < 0:
                out.append((z, e))
    return sorted(out)


def profile(x):
    s = heights(x)
    low = min(e for z, e in s if -75 < z < -40)
    floor = [z for z, e in s if e <= low + 1 and -80 < z < -35]
    def top(side):
        side = sorted(side, key=lambda q: abs(q[0] - floor_mid))
        best = side[0]
        for a, b in zip(side, side[1:]):
            if b[1] <= a[1] or abs(b[0] - a[0]) > 4:
                break
            best = b
        return best
    floor_mid = sum(floor) / len(floor)
    north, south = top([q for q in s if q[0] <= min(floor)]), top([q for q in s if q[0] >= max(floor)])
    return north[0], min(floor), max(floor), south[0], low


def smooth(rows):
    """Each value becomes the middle one of five, then the mean of three: one wrong contour does no harm."""
    cols = list(zip(*rows))
    mid = [[sorted(c[max(0, i - 2):i + 3])[len(c[max(0, i - 2):i + 3]) // 2] for i in range(len(c))] for c in cols]
    return list(zip(*[[sum(c[max(0, i - 1):i + 2]) / len(c[max(0, i - 1):i + 2]) for i in range(len(c))] for c in mid]))


STEP = 8
xs = [X0 + i * (X1 - X0) / round((X1 - X0) / STEP) for i in range(round((X1 - X0) / STEP) + 1)]
rows = [(x, *r) for x, r in zip(xs, smooth([profile(x) for x in xs]))]


def depth(l, x):
    """The z of a line at x."""
    return next((a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) for a, b in zip(l, l[1:]) if a[0] != b[0] and min(a[0], b[0]) <= x <= max(a[0], b[0])), None)


# The contours round the floor's edges, so the floor reaches at least past the outer tracks.
NORTH, SOUTH = line(426697396), line(85244171)
rows = [(x, n, min(fn, depth(NORTH, x) - 2.6), max(fs, depth(SOUTH, x) + 2.8), s, low) for x, n, fn, fs, s, low in rows]

# The street's height as one plane: least squares on the contours outside the trench.
pts = [(p[0], p[1], e) for e, a, b in PIECES for p in (a, b) if X0 < p[0] < X1 and FIT < p[1] < FRONT and (p[1] > -20 or p[1] < -80)]
M = [[0.0] * 4 for _ in range(3)]
for x, z, e in pts:
    r = (1, x, z)
    for i in range(3):
        for j in range(3):
            M[i][j] += r[i] * r[j]
        M[i][3] += r[i] * (e - ZERO)
for i in range(3):
    p = M[i][i]
    M[i] = [v / p for v in M[i]]
    for j in range(3):
        if j != i:
            k = M[j][i]
            M[j] = [a - k * b for a, b in zip(M[j], M[i])]
plane = [M[i][3] for i in range(3)]
off = sorted(abs(plane[0] + plane[1] * x + plane[2] * z - e + ZERO) for x, z, e in pts)
print('street plane', [round(v, 4) for v in plane], 'off by', round(off[len(off) // 2], 2), 'in the middle and', round(off[-1], 2), 'at most')

# The streets, with their width between the kerbs from the lanes.
LANE = 3.2
roads = []
for i, (t, g) in WAYS.items():
    kind = t.get('highway')
    if kind not in ('primary', 'secondary', 'residential', 'service'):
        continue
    g = cut_line(g, MORE if kind in ('primary', 'secondary') else 0)
    # A big street counts up to where it fades.
    m = MORE if kind in ('primary', 'secondary') else 0
    if len(g) < 2 or not any(X0 - m < p[0] < X1 + m and BACK - m < p[1] < FRONT + m for p in g):
        continue
    n = int(t.get('lanes', 0) or 0)
    wide = 5 if kind == 'service' else 8.5 if kind == 'residential' else max(n, 4) * LANE if n != 3 else 10.5
    roads.append((kind, round(wide, 1), g))

STATION = (655260172, 667980382, 655260173, 655260174, 655260175, 655260176, 805874702, 1171009818, 1171847060, 1171009802)


def within(p, poly):
    odd = False
    for a, b in zip(poly, poly[1:] + poly[:1]):
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]:
            odd = not odd
    return odd


def area(p):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))) / 2


def thin(poly):
    """The outline without the points that lie on a straight side."""
    poly = [p for i, p in enumerate(poly) if math.dist(p, poly[i - 1]) > 0.15]
    out = []
    for i, p in enumerate(poly):
        a, b = poly[i - 1], poly[(i + 1) % len(poly)]
        if abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / max(math.dist(a, b), 0.01) > 0.2:
            out.append(p)
    return out


# The outer edge of the new platform, and a metre for its wall.
STATION_EDGE = [(p[0] + 0.85, p[1] - 0.52) for p in (line(667980382)[7], line(667980382)[6])]
buildings, north, left = [], [], []
for f in load(CITY + 'buildings.geojson')['features']:
    g, k = f['geometry'], f['properties']
    q = [at(*p[:2]) for p in (g['coordinates'] if g['type'] == 'Polygon' else g['coordinates'][0])[0]][:-1]
    m = (sum(p[0] for p in q) / len(q), sum(p[1] for p in q) / len(q))
    q = inside(q)
    # The new platform took the west side of the shop beside it.
    a, b = STATION_EDGE
    if q and any(within(p, line(667980382)) for p in q):
        side = lambda p: (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
        q = clip(q, lambda p: side(p) >= 0, lambda p, r: tuple(p[j] + (r[j] - p[j]) * side(p) / (side(p) - side(r)) for j in (0, 1)))
    q = thin(q)
    if len(q) < 3 or area(q) < 12:
        continue
    # The old station and what stands in the trench are not there today.
    if k['baseelev_m'] < 27 or any(within(m, line(i)) for i in STATION):
        left.append((k['id'], [round(v) for v in m], round(k['hgt_agl'], 1)))
        continue
    # The houses behind the trench: the roof's top, its height over the ground, and whether it is pitched.
    if m[1] < -95:
        north.append((round(k['topelev_m'] - ZERO, 1), round(k['hgt_agl'], 1), k['rooftype'] == 'Pitched', q))
        continue
    buildings.append((round(k['topelev_m'] - ZERO, 1), q))
# The health centre beside the bank on the north-west corner is newer than the city's outlines. Street View (July 2024) gives its height.
# It runs from the bank's west end to the block's edge, as deep as the bank.
bank, old = (next(b for b in buildings if within(p, b[1])) for p in ((-88, 40), (-122, 45)))
east, west, back = bank[1][3], bank[1][4], bank[1][2]
way = lambda a, b: tuple((b[i] - a[i]) / math.dist(a, b) for i in (0, 1))
w, n, deep = way(east, west), way(east, back), math.dist(east, back)
far = (west[0] + n[0] * deep, west[1] + n[1] * deep)
edge = lambda p: (X0, p[1] + w[1] * (X0 - p[0]) / w[0])
# Both stand back from the streets here, or the map's wide roads leave a pavement of 1.4 m: metres west, then north.
AWAY = (1.9, 1.0)
moved = lambda p: (p[0] + w[0] * AWAY[0] + n[0] * AWAY[1], p[1] + w[1] * AWAY[0] + n[1] * AWAY[1])
buildings[buildings.index(bank)] = (bank[0], [moved(p) for p in bank[1]])
west, far = moved(west), moved(far)
buildings[buildings.index(old)] = (13.9, [west, edge(west), edge(far), far])
print(len(buildings), 'buildings; left out:', left)

# The lamp posts along the two big streets. They hold the trolley wires too.
BIG = [g for kind, _, g in roads if kind in ('primary', 'secondary')]


def beside(p, l):
    """How far a point lies from a line."""
    best = 1e9
    for a, b in zip(l, l[1:]):
        u = (b[0] - a[0], b[1] - a[1])
        t = min(1, max(0, ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]) / max(u[0] ** 2 + u[1] ** 2, 1e-9)))
        best = min(best, math.dist(p, (a[0] + u[0] * t, a[1] + u[1] * t)))
    return best


posts = [p for p in (at(*f['geometry']['coordinates'][:2]) for f in load(CITY + 'poles.geojson')['features'] if f['geometry']) if X0 < p[0] < X1 and BACK < p[1] < FRONT and min(beside(p, l) for l in BIG) < 16]
# Those along the road behind the trench. The gardens' own lanes keep theirs.
back_posts = [p for p in (at(*f['geometry']['coordinates'][:2]) for f in load(CITY + 'poles.geojson')['features'] if f['geometry']) if X0 < p[0] < X1 and -99 < p[1] < -80]
print(len(posts), 'lamp posts, and', len(back_posts), 'behind the trench')

# The street trees, with their shape and their height. The city gives the kind of each one.
COLUMNS = ('BOWHALL', 'FASTIGIATA', 'ARMSTRONG', 'COLUMNARE', 'CHANTICLEER')


def shape(k):
    genus, own = k['genus_name'], (k.get('cultivar_name') or '') + ' ' + (k.get('common_name') or '')
    if any(c in own for c in COLUMNS) or 'COLUMNAR' in own or 'PYRAMIDAL' in own:
        return 'column'
    if 'LAUREL' in own or genus == 'ILEX':
        return 'laurel'
    if 'CRIMSON' in own:
        return 'red'
    return 'cone' if genus in ('THUJA', 'CRYPTOMERIA') else 'spread' if genus in ('PARROTIA', 'PRUNUS', 'CRATAEGUS', 'MAGNOLIA') else 'round'


trees = []
for f in load(CITY + 'trees.geojson')['features']:
    if f['geometry']:
        p = at(*f['geometry']['coordinates'][:2])
        if X0 + 1 < p[0] < X1 - 1 and BACK + 1 < p[1] < FRONT - 1:
            trees.append((p, f['properties']['height_m'] or 4.6, shape(f['properties'])))
print(len(trees), 'street trees')

EXPO = [cut_line(join([923573491, 923573500, 1044143595])), cut_line(join([923573490, 1044143596]))]
MILLENNIUM = [cut_line(line(426697396)), cut_line(line(426697400))]
FREIGHT = cut_line(line(85244171))
one = lambda v: ('%.1f' % v).replace('-0.0', '0.0').rstrip('0').rstrip('.') if '%.1f' % v not in ('0.0', '-0.0') else '0'
pt = lambda p: '[%s, %s]' % (one(p[0]), one(p[1]))
ln = lambda l: '[' + ', '.join(pt(p) for p in l) + ']'
shut = lambda i: thin(line(i)[:-1])


def smooth(l, wide=7):
    """The line with its corners rounded, as rails are bent: a mean over about wide metres to each side. Its ends stay."""
    far = [0]
    for p, q in zip(l, l[1:]):
        far.append(far[-1] + math.dist(p, q))

    def at(d):
        # Past an end the line runs straight on.
        i = max(1, min(len(l) - 1, next((k for k, f in enumerate(far) if f >= d), len(l) - 1)))
        t = (d - far[i - 1]) / (far[i] - far[i - 1])
        return tuple(l[i - 1][k] + (l[i][k] - l[i - 1][k]) * t for k in (0, 1))

    bell = [(d, math.exp(-(d / wide) ** 2 / 2)) for d in range(-3 * wide, 3 * wide + 1)]
    total = sum(w for _, w in bell)
    n = round(far[-1])
    out = [tuple(sum(at(s * far[-1] / n + d)[k] * w for d, w in bell) / total for k in (0, 1)) for s in range(n + 1)]
    # Only the points that a bend needs stay, a centimetre off at most.
    keep, stack = {0, n}, [(0, n)]
    while stack:
        a, b = stack.pop()
        off, i = max(((beside(out[i], [out[a], out[b]]), i) for i in range(a + 1, b)), default=(0, 0))
        if off > 0.01:
            keep.add(i)
            stack += [(a, i), (i, b)]
    return [out[i] for i in sorted(keep)]


fines = lambda l: '[' + ', '.join('[%.2f, %.2f]' % p for p in smooth(l)) + ']'
out = ['// The place on the map, in metres: x along the trench to the south-east, z across it to the south-west. No three.js here.',
       '// Written by bake/map.py. Do not edit it by hand.',
       '// OpenStreetMap contributors (ODbL), and the City of Vancouver (Open Government Licence - Vancouver).',
       'export type Point = [x: number, z: number];',
       '/** The block on the map. */',
       f'export const BLOCK = {{ x0: {X0}, x1: {X1}, back: {BACK}, front: {FRONT} }};',
       '/** The map is turned by this many degrees: x points this far from east to south. */',
       f'export const TURN = {TURN};',
       '/** The street\'s height at x and z: a plane through the city\'s contours. Height 0 is %d m over the sea. */' % ZERO,
       'export const PLANE = [%s] as const;' % ', '.join('%.4f' % v for v in plane),
       '/** The trench across x: the top of the north side, the floor\'s two edges, the top of the south bank, and the floor\'s height. */',
       'export const TRENCH: readonly (readonly [x: number, north: number, floorNorth: number, floorSouth: number, south: number, floor: number])[] = [',
       *('  [%s],' % ', '.join(one(v) for v in (*r[:5], r[5] - ZERO)) for r in rows), '];',
       '/** The streets: the kind, the width between the kerbs, and the middle line. */',
       "export const ROADS: { kind: 'primary' | 'secondary' | 'residential' | 'service'; wide: number; line: Point[] }[] = [",
       *("  { kind: '%s', wide: %s, line: %s }," % (k, one(w), ln(g)) for k, w, g in roads), '];',
       '/** The decks of the two bridges over the trench. */',
       'export const DECKS: Record<\'broadway\' | \'drive\', Point[]> = {', f'  broadway: {ln(shut(500808922))},', f'  drive: {ln(shut(502793889))},', '};',
       '/** The middle of each track, with smooth bends: two on the guideway, two in the trench, and the freight line. */',
       'export const TRACKS: Record<\'upperWest\' | \'upperEast\' | \'lowerNorth\' | \'lowerSouth\' | \'freight\', Point[]> = {',
       *(f'  {k}: {fines(v)},' for k, v in (('upperWest', EXPO[0]), ('upperEast', EXPO[1]), ('lowerNorth', MILLENNIUM[0]), ('lowerSouth', MILLENNIUM[1]), ('freight', FREIGHT))), '};',
       '/** The station\'s outlines. */',
       'export const STATION = {',
       *(f'  {k}: {ln(shut(i))} as Point[],' for k, i in (('island', 84971614), ('outer', 667980382), ('upper', 655260172), ('arch', 655260173), ('lower', 655260174), ('houseEast', 655260175), ('houseWest', 1171847060), ('overTrench', 655260176), ('overEast', 1171009818), ('overWest', 805874702), ('canopy', 1171009802), ('store', 390750152), ('market', 290619192))), '};',
       '/** The buildings: the roof\'s height and the outline. */',
       'export const BUILDINGS: { top: number; line: Point[] }[] = [', *('  { top: %s, line: %s },' % (one(h), ln(q)) for h, q in buildings), '];',
       '/** The houses behind the trench: the roof\'s top, its height over the ground, whether the roof is pitched, and the outline. */',
       'export const NORTH: { top: number; high: number; pitched: boolean; line: Point[] }[] = [', *('  { top: %s, high: %s, pitched: %s, line: %s },' % (one(h), one(t), 'true' if r else 'false', ln(q)) for h, t, r, q in north), '];',
       '/** The lamp posts along the two big streets. */',
       f'export const POSTS: readonly Point[] = {ln(sorted(posts))};',
       '/** The lamp posts along the road behind the trench. */',
       f'export const BACK_POSTS: readonly Point[] = {ln(sorted(back_posts))};',
       '/** The street trees: the place, the height and the shape. */',
       "export const TREES: readonly (readonly [x: number, z: number, high: number, shape: 'round' | 'column' | 'spread' | 'cone' | 'laurel' | 'red'])[] = [", *("  [%s, %s, %s, '%s']," % (one(p[0]), one(p[1]), one(h), k) for p, h, k in sorted(trees)), '];', '']
with open('transit/src/broadway/map.ts', 'w', encoding='utf-8') as f:
    f.write('\n'.join(out))
