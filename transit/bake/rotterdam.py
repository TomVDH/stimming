# Writes transit/src/rotterdam/map.ts: Rotterdam Centraal, in metres, with x along the tracks to the east-north-east and z to the city.
# Sources (not in git, eastvan/bake/raw/rotterdam/): OpenStreetMap (ODbL), AHN and BGT (CC0).
# Run from the repository's root: python3 -I transit/bake/rotterdam.py
import json, math, struct, zlib

RAW = 'eastvan/bake/raw/rotterdam/'
# x 0 is the west end of the glass roof. z 0 is the line where its glass part ends.
ORIGIN, TURN = (91716.892, 437715.604), 17.5
# The square's height on the Dutch height map. It is height 0 here.
ZERO = -0.2
X0, X1, BACK, FRONT = -10, 250, -137, 240
C, S = math.cos(math.radians(TURN)), math.sin(math.radians(TURN))


def rd(lat, lon):
    """Dutch map metres, by the known series. Good to about 0.3 m."""
    f, l = 0.36 * (lat - 52.15517440), 0.36 * (lon - 5.38720621)
    r = [(0, 1, 190094.945), (1, 1, -11832.228), (2, 1, -114.221), (0, 3, -32.391), (1, 0, -0.705), (3, 1, -2.340), (1, 3, -0.608), (0, 2, -0.008), (2, 3, 0.148)]
    s = [(1, 0, 309056.544), (0, 2, 3638.893), (2, 0, 73.077), (1, 2, -157.984), (3, 0, 59.788), (0, 1, 0.433), (2, 2, -6.439), (1, 1, -0.032), (0, 4, 0.092), (1, 4, -0.054)]
    return 155000 + sum(c * f ** p * l ** q for p, q, c in r), 463000 + sum(c * f ** p * l ** q for p, q, c in s)


def at(e, n):
    x, y = e - ORIGIN[0], n - ORIGIN[1]
    return x * C + y * S, x * S - y * C


def load(name):
    with open(RAW + name, encoding='utf-8') as f:
        return json.load(f)


def heights(name):
    """The height picture as rows, with the corner of its first cell."""
    b = open(RAW + name, 'rb').read()
    p, t = struct.unpack('<I', b[4:8])[0], {}
    size, code = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 11: 4, 12: 8}, {1: 'B', 2: 'c', 3: 'H', 4: 'I', 5: 'Q', 11: 'f', 12: 'd'}
    for i in range(struct.unpack('<H', b[p:p + 2])[0]):
        q = p + 10 + 12 * i
        tag, ty, n = struct.unpack('<HHI', b[q - 8:q])
        if size[ty] * n > 4:
            q = struct.unpack('<I', b[q:q + 4])[0]
        t[tag] = struct.unpack('<' + code[ty] * n, b[q:q + size[ty] * n])
    w, rows = t[256][0], []
    assert t[317] == (3,) and 322 not in t
    for o, l in zip(t[273], t[279]):
        raw = zlib.decompress(b[o:o + l])
        for r in range(len(raw) // (4 * w)):
            line = bytearray(raw[r * 4 * w:(r + 1) * 4 * w])
            for k in range(1, len(line)):
                line[k] = (line[k] + line[k - 1]) & 255
            rows.append(struct.unpack(f'>{w}f', bytes(line[k * w + c] for c in range(w) for k in range(4))))
    return rows, t[33922][3], t[33922][4], t[33550][0]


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
    """The parts of a line that lie in a box."""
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
    return [l for l in parts if sum(math.dist(a, b) for a, b in zip(l, l[1:])) > 1]


def off(p, a, b):
    return abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / max(math.dist(a, b), 0.01)


def thin(line, by):
    """A line without the points that a straight piece passes within this many metres."""
    if len(line) < 3:
        return line
    k = max(range(1, len(line) - 1), key=lambda i: off(line[i], line[0], line[-1]) if math.dist(line[0], line[-1]) > 0.01 else math.dist(line[i], line[0]))
    far = off(line[k], line[0], line[-1]) if math.dist(line[0], line[-1]) > 0.01 else math.dist(line[k], line[0])
    return [line[0], line[-1]] if far < by else thin(line[:k + 1], by)[:-1] + thin(line[k:], by)


def ring(poly, by=0.12):
    """An outline without its spare points."""
    # A bend can have a point for each centimetre. Each kept point counts from the last kept one.
    out = []
    for p in poly:
        if not out or math.dist(p, out[-1]) > 0.05:
            out.append(p)
    while len(out) > 1 and math.dist(out[0], out[-1]) <= 0.05:
        out.pop()
    if len(out) < 3:
        return []
    k = max(range(len(out)), key=lambda i: math.dist(out[i], out[0]))
    out = thin(out[:k + 1], by)[:-1] + thin(out[k:] + out[:1], by)[:-1]
    return out if len(out) > 2 and area(out) > 0.8 else []


area = lambda l: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(l, l[1:] + l[:1]))) / 2
OSM = load('osm/osm.json')['elements']
WAYS = {e['id']: (e.get('tags') or {}, [at(*rd(g['lat'], g['lon'])) for g in e['geometry'] if g]) for e in OSM if e['type'] == 'way'}
line = lambda i: WAYS[i][1]
shape = lambda i, by=0.12: ring(clip(line(i)[:-1] if math.dist(line(i)[0], line(i)[-1]) < 0.05 else line(i)), by)
way = lambda kind: [(t, l) for t, w in WAYS.values() if t.get('railway') == kind for l in cut(w)]


def join(parts):
    """Joins lines that end where another one starts, all of them from left to right."""
    left = [l if l[0][0] <= l[-1][0] else l[::-1] for l in parts]
    more = True
    while more:
        more = False
        for a in left:
            # Over a switch the line goes on where it bends least.
            turn = lambda q: abs(math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]) - math.atan2(a[-1][1] - a[-2][1], a[-1][0] - a[-2][0]))
            b = min((q for q in left if q is not a and math.dist(a[-1], q[0]) < 0.6), key=turn, default=None)
            if b:
                left = [l for l in left if l is not a and l is not b] + [a + b[1:]]
                more = True
                break
    return left


# The tracks from the city side to the back. Short links of a crossover stay out.
tracks = sorted((thin(l, 0.06) for l in join([l for t, l in way('rail')]) if l[-1][0] - l[0][0] > 60 and abs(l[-1][1] - l[0][1]) < 3), key=lambda l: -l[0][1])
metro = sorted((thin(l, 0.06) for l in join([l for t, l in way('subway')]) if l[-1][0] - l[0][0] > 60), key=lambda l: l[len(l) // 2][1])
trams = [thin(l, 0.05) for t, l in way('tram')]
stands = [shape(i) for i, (t, w) in WAYS.items() if t.get('railway') == 'platform' and t.get('tram') and t.get('ref') in ('A', 'B', 'C', 'D')] + [shape(i) for i in (1251965967, 1251965968)]

# The leaning roofs: each outline with the plane that fits its heights best.
ROWS, EAST, NORTH, CELL = heights('ahn/dsm.tif')


def plane(poly):
    pts = []
    x0, x1, z0, z1 = (f(p[k] for p in poly) for k in (0, 1) for f in (min, max))
    x = x0
    while x < x1:
        z = z0
        while z < z1:
            if inside((x, z), poly) and min(off_edge((x, z), poly)) > 1.6:
                e, n = ORIGIN[0] + x * C + z * S, ORIGIN[1] + x * S - z * C
                h = ROWS[int((NORTH - n) / CELL)][int((e - EAST) / CELL)]
                if -5 < h < 60:
                    pts.append((x, z, h - ZERO))
            z += 1.5
        x += 1.5
    keep = pts
    for _ in range(6):
        a = [[sum(p * q for p, q in zip(u, v)) for v in zip(*[(1, x, z) for x, z, _ in keep])] for u in zip(*[(1, x, z) for x, z, _ in keep])]
        b = [sum(p * h for p, (_, _, h) in zip(u, keep)) for u in zip(*[(1, x, z) for x, z, _ in keep])]
        m = [r + [v] for r, v in zip(a, b)]
        for i in range(3):
            m[i] = [v / m[i][i] for v in m[i]]
            for k in range(3):
                if k != i:
                    m[k] = [u - m[k][i] * v for u, v in zip(m[k], m[i])]
        f = [r[3] for r in m]
        miss = sorted(abs(f[0] + f[1] * x + f[2] * z - h) for x, z, h in pts)
        # Skylights and drains stand off the plane, so the worst fifth stays out.
        far = max(0.15, miss[int(len(miss) * 0.8)])
        keep = [p for p in pts if abs(f[0] + f[1] * p[0] + f[2] * p[1] - p[2]) <= far]
    return f, miss[len(miss) // 2], miss[int(len(miss) * 0.8)]


def inside(p, poly):
    odd = False
    for a, b in zip(poly, poly[1:] + poly[:1]):
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]:
            odd = not odd
    return odd


def off_edge(p, poly):
    for a, b in zip(poly, poly[1:] + poly[:1]):
        d = math.dist(a, b) or 1e-9
        t = max(0, min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / d / d))
        yield math.dist(p, (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))


roofs = []
for name, i in (('strip', 1080778636), ('west', 1080778630), ('top', 1080778631), ('valley', 1080778635), ('east', 1080778634)):
    l = shape(i, 0.5)
    f, mid, far = plane(l)
    print(f'{name}: {len(l)} corners, off by {mid:.2f} m, and {far:.2f} m for a fifth')
    roofs.append((name, l, f))

# The ground by its surface, from the base map.
BGT = load('bgt/bgt.json')
SURFACE = {'fietspad': 'cycle', 'parkeervlak': 'road', 'groenvoorziening': 'grass', 'struiken': 'grass', 'berm': 'grass', 'verkeerseiland': 'island'}
paved = []
for layer in ('wegdeel', 'ondersteunendwegdeel', 'begroeidterreindeel'):
    for f in BGT[layer]:
        q = f['properties']
        kind = q.get('functie') or q.get('fysiek_voorkomen')
        kind = 'road' if kind.startswith('rijbaan') or kind == 'OV-baan' else SURFACE.get(kind)
        if not kind or q['relatieve_hoogteligging'] != 0:
            continue
        g = f['geometry']
        for rings in [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']:
            outer, *inner = [[at(*rd(p[1], p[0])) for p in r[:-1]] for r in rings]
            outer = ring(clip(outer))
            # The banks beside the tracks are part of the dam.
            if len(outer) < 3 or -126 < sum(p[1] for p in outer) / len(outer) < 27:
                continue
            # The trams' own lanes keep the stone of the square.
            if q.get('functie') == 'OV-baan' and outer[0][0] > 100:
                continue
            holes = [h for h in (ring(clip(r, X0 - 2, X1 + 2, BACK - 2, FRONT + 2)) for r in inner) if h]
            paved.append((kind, outer, holes))
paved.sort(key=lambda p: ('road', 'cycle', 'island', 'grass').index(p[0]))

# The office block: its outline and its two courts.
block = next(e for e in OSM if e['id'] == 3419101)
office = [[at(*rd(g['lat'], g['lon'])) for g in m['geometry'] if g] for role in ('outer', 'inner') for m in block['members'] if m['role'] == role]
office = [ring(l[:-1] if math.dist(l[0], l[-1]) < 0.05 else l, 0.4) for l in office]
# The glass roofs over the tram platforms.
canopies = [shape(i) for i in (1251965970, 1251965976, 1251965977, 1251965980, 1251965981, 1251965986, 1251965987, 1251965988)]

# The two tubes of the road tunnel: the middle of each, over the whole block.
tubes = []
for z in (202, 221):
    parts = [l for t, w in WAYS.values() if t.get('highway') == 'secondary' and t.get('name') == 'Weenatunnel' for l in cut(w) if abs(l[0][1] - z) < 7]
    tubes.append(thin(max(join(parts), key=lambda l: l[-1][0] - l[0][0]), 0.1))
# One tree of the map stands on a tram track, so it stays out.
trees = sorted(p for p in (at(*rd(e['lat'], e['lon'])) for e in OSM if e['type'] == 'node' and (e.get('tags') or {}).get('natural') == 'tree') if X0 + 1 < p[0] < X1 - 1 and BACK + 1 < p[1] < FRONT - 1 and all(min(list(off_edge(p, l))[:-1]) > 1.8 for l in trams))

num = lambda v, d=1: '%g' % (round(v, d) + 0)
bollards = sorted(p for p in (at(*rd(e['lat'], e['lon'])) for e in OSM if e['type'] == 'node' and (e.get('tags') or {}).get('barrier') == 'bollard') if X0 + 1 < p[0] < X1 - 1 and 40 < p[1] < FRONT - 1)
# The streets that cars and bicycles drive, piece by piece in the way of the traffic. They run on past the block.
NAMES = {'north': (47367743, 342063315, 7525588), 'link': (7525980,), 'south': (60062721, 421641052, 7525969), 'out': (411031863,), 'in': (7525926, 411031861),
         'cycleWest': (488658838, 68014260, 589529355, 68014255), 'cycleEast': (466068849, 589529357, 411031866, 68014253, 411031867, 1464452889), 'cycleCross': (27958744,), 'cycleNorth': (88600528, 236247086, 270659698)}


def chain(ids):
    """The lines of these ways as one line."""
    out = []
    for i in ids:
        l = line(i)
        assert not out or math.dist(out[-1], l[0]) < 0.05, (i, out[-1], l[0])
        out += l[1:] if out else l
    parts = cut(out, X0 - 60, X1 + 60, BACK - 8, FRONT + 60)
    assert len(parts) == 1, ids
    return parts[0]


streets = {k: chain(v) for k, v in NAMES.items()}
ln = lambda l, d=1: '[' + ', '.join('[' + ', '.join(num(v, d) for v in p) + ']' for p in l) + ']'
out = ['// The place on the map, in metres: x along the tracks to the east-north-east, z to the city. No three.js here.',
       '// Written by bake/rotterdam.py. Do not edit it by hand.',
       '// OpenStreetMap contributors (ODbL). AHN and BGT (CC0).',
       "import type { Point } from '../lines.ts';",
       '/** The block on the map. */',
       f'export const BLOCK = {{ x0: {X0}, x1: {X1}, back: {BACK}, front: {FRONT} }};',
       '/** x points this many degrees from east to north. */',
       f'export const TURN = {TURN};',
       '/** The middle of each track, from the city to the back. */',
       f'export const TRACKS: Point[][] = [\n  {("," + chr(10) + "  ").join(ln(l, 2) for l in tracks)},\n];',
       '/** The middle of the three metro tracks, from the back to the city. */',
       f'export const METRO: Point[][] = [\n  {("," + chr(10) + "  ").join(ln(l, 2) for l in metro)},\n];',
       '/** The middle of the tram tracks, piece by piece. */',
       f'export const TRAMS: Point[][] = [\n  {("," + chr(10) + "  ").join(ln(l, 2) for l in trams)},\n];',
       '/** The tram platforms. */',
       f'export const STANDS: Point[][] = [{", ".join(ln(l) for l in stands)}];',
       '/** The leaning steel roofs. The height at x and z is lean[0] + lean[1] * x + lean[2] * z. */',
       "export const ROOFS: Record<'strip' | 'west' | 'top' | 'valley' | 'east', { line: Point[]; lean: [number, number, number] }> = {",
       *(f'  {n}: {{ line: {ln(l)}, lean: [{num(f[0], 3)}, {num(f[1], 5)}, {num(f[2], 5)}] }},' for n, l, f in roofs), '};',
       '/** The outline of the hall and the passage under the tracks. */',
       f'export const HOUSE: Point[] = {ln(shape(255337450, 0.4))};',
       '/** The rooms under the square: the bicycle park, its glass entrance, and the metro station. */',
       f'export const BIKES: Point[] = {ln(shape(255337440, 0.4))};',
       f'export const ENTRY: Point[] = {ln(shape(248238288))};',
       f'export const METRO_HALL: Point[] = {ln(shape(255337442, 0.8))};',
       '/** The middle of the two tubes under the Weena. */',
       f'export const TUBES: Point[][] = [{", ".join(ln(l) for l in tubes)}];',
       '/** The ground by its surface. Pale stone lies where nothing else does. */',
       "export type Surface = 'road' | 'cycle' | 'island' | 'grass';",
       'export const PAVED: { kind: Surface; line: Point[]; holes?: Point[][] }[] = [',
       *(f"  {{ kind: '{k}', line: {ln(l)}{', holes: [' + ', '.join(ln(h) for h in hs) + ']' if hs else ''} }}," for k, l, hs in paved), '];',
       '/** The office block, and its courts. It runs on past the left side of the block. */',
       f'export const OFFICE: {{ line: Point[]; courts: Point[][] }} = {{ line: {ln(office[0])}, courts: [{", ".join(ln(l) for l in office[1:])}] }};',
       '/** The roofs over the tram platforms. */',
       f'export const CANOPIES: Point[][] = [{", ".join(ln(l) for l in canopies)}];',
       '/** The trees. */', f'export const TREES: Point[] = {ln(trees)};',
       '/** The bollards of the square and the bus station. */', f'export const BOLLARDS: Point[] = {ln(bollards)};',
       '/** The middle of the streets and the cycle paths, in the way of the traffic. They run on past the block. */',
       f"export const WAYS: Record<{' | '.join(repr(k) for k in streets)}, Point[]> = {{", *(f'  {k}: {ln(l)},' for k, l in streets.items()), '};', '']
with open('transit/src/rotterdam/map.ts', 'w', encoding='utf-8') as f:
    f.write('\n'.join(out))
print(len(tracks), 'tracks,', len(metro), 'metro,', len(trams), 'tram pieces,', len(stands), 'stands,', len(paved), 'surfaces with', sum(len(l) for _, l, _ in paved), 'points,', len(trees), 'trees,', len(bollards), 'bollards')
