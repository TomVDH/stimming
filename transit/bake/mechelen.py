# Writes transit/src/mechelen/map.ts: Mechelen station, in metres, with x along the tracks to the north-east.
# Sources (not in git, eastvan/bake/raw/mechelen/): OpenStreetMap (ODbL), and GRB and height model II of Digitaal Vlaanderen (free reuse, source named).
# Run from the repository's root: python3 -I transit/bake/mechelen.py
import json, math, struct

RAW = 'eastvan/bake/raw/mechelen/'
# The zero point under the middle of the platforms, and the square's height over the sea.
MIDDLE, ZERO = (51.01775, 4.48395), 12
# x points this many degrees from north to east.
TURN = 38.5
X0, X1, BACK, FRONT = -140, 135, -165, 108
# The tracks and the roads run on past the block by this much.
MORE = 45
# The town runs on behind the block by this much.
BEHIND = 95
# A platform's edge lies this far from the middle of its track.
EDGE = 1.6


def lambert(lat, lon):
    """WGS 84 to Belgian Lambert 72, in metres."""
    def geo(a, f):
        return a, f * (2 - f)
    a, e2 = geo(6378137.0, 1 / 298.257223563)
    la, lo = math.radians(lat), math.radians(lon)
    n = a / math.sqrt(1 - e2 * math.sin(la) ** 2)
    x, y, z = n * math.cos(la) * math.cos(lo) + 125.8, n * math.cos(la) * math.sin(lo) - 79.9, n * (1 - e2) * math.sin(la) + 100.5
    a, e2 = geo(6378388.0, 1 / 297)
    p, la, lo = math.hypot(x, y), math.atan2(z, math.hypot(x, y) * (1 - e2)), math.atan2(y, x)
    for _ in range(6):
        la = math.atan2(z + e2 * a / math.sqrt(1 - e2 * math.sin(la) ** 2) * math.sin(la), p)
    e = math.sqrt(e2)
    s = e * math.sin(la)
    r = 11565915.812935 * (math.tan(math.pi / 4 - la / 2) / ((1 - s) / (1 + s)) ** (e / 2)) ** 0.7716421928
    t = 0.7716421928 * (lo - 0.076042943) - 0.00014204
    return 150000.01256 + r * math.sin(t), 5400088.4378 - r * math.cos(t)


OX, OY = lambert(*MIDDLE)
C, S = math.sin(math.radians(TURN)), math.cos(math.radians(TURN))


def at(x, y):
    """Lambert 72 to the block's x and z."""
    return (x - OX) * C + (y - OY) * S, (x - OX) * S - (y - OY) * C


def heights(name):
    """The height over the square at x and z, from a picture with cells of 1 m."""
    with open(f'{RAW}height/{name}.tif', 'rb') as f:
        b = f.read()
    b = b[b.index(b'II*\0'):]
    size, form, tags, p = {3: 2, 4: 4, 11: 4, 12: 8}, {3: 'H', 4: 'I', 11: 'f', 12: 'd'}, {}, struct.unpack('<I', b[4:8])[0]
    for i in range(struct.unpack('<H', b[p:p + 2])[0]):
        tag, kind, n = struct.unpack('<HHI', b[p + 2 + 12 * i:p + 10 + 12 * i])
        if kind in size:
            q = p + 10 + 12 * i
            q = struct.unpack('<I', b[q:q + 4])[0] if size[kind] * n > 4 else q
            tags[tag] = struct.unpack(f'<{n}{form[kind]}', b[q:q + size[kind] * n])
    wide, high = tags[256][0], tags[257][0]
    assert tags.get(259, (1,))[0] == 1, 'the picture is packed'
    left, top = tags[33922][3:5]

    def height(x, z):
        i, j = int(OX + x * C + z * S - left), int(top - (OY + x * S - z * C))
        if not (0 <= i < wide and 0 <= j < high):
            return 0
        if 322 in tags:
            w, h = tags[322][0], tags[323][0]
            o = tags[324][j // h * -(-wide // w) + i // w] + 4 * (j % h * w + i % w)
        else:
            rows = tags[278][0]
            o = tags[273][j // rows] + 4 * (j % rows * wide + i)
        return struct.unpack('<f', b[o:o + 4])[0] - ZERO
    return height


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


def thin(poly, off=0.15):
    """The outline without the points that lie on a straight side."""
    if math.dist(poly[0], poly[-1]) < 0.05:
        poly = poly[:-1]
    more = True
    while more and len(poly) > 3:
        more, out = False, []
        for i, p in enumerate(poly):
            a, b = out[-1] if out else poly[-1], poly[(i + 1) % len(poly)]
            if abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / max(math.dist(a, b), 0.01) > off and math.dist(a, p) > 0.2:
                out.append(p)
            else:
                more = True
        if len(out) < 3:
            return []
        poly = out
    return poly


def area(p):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))) / 2


def within(p, line):
    odd = False
    for a, b in zip(line[-1:] + line[:-1], line):
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]:
            odd = not odd
    return odd


def cross(line, x):
    """Where a line crosses x."""
    return sorted(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) for a, b in zip(line, line[1:]) if (a[0] > x) != (b[0] > x))


with open(RAW + 'osm/all.json', encoding='utf-8') as f:
    OSM = [e for e in json.load(f)['elements'] if e.get('tags')]
WAYS = [(e['id'], e['tags'], [at(*lambert(g['lat'], g['lon'])) for g in e['geometry'] if g]) for e in OSM if e['type'] == 'way' and e.get('geometry')]
WAY = {i: l for i, t, l in WAYS}

# The tracks, read every 10 m. Twelve of them cross the block, and no switch lies on it. The first switches lie past x -176.
STEPS = list(range(X0 - 30, X1 + MORE + 1, 10))
RAILS = [l for i, t, l in WAYS if t.get('railway') in ('rail', 'construction', 'disused')]
found = []
for x in STEPS:
    zs = [z for l in RAILS for z in cross(l, x) if -60 < z < 70]
    # Two pieces that meet at x count once.
    found.append([z for i, z in enumerate(sorted(zs)) if not i or z - sorted(zs)[i - 1] > 0.8])
assert all(len(f) == 12 for f in found), [len(f) for f in found]
tracks = [[(x, f[i]) for x, f in zip(STEPS, found)] for i in range(12)]

# The platforms as their two edges. In the finished station track 7 lies beside the island of 7 and 8, so it moves there.
REFS = [('1', '1'), ('2;3', '2, 3'), ('4;5', '4, 5'), ('6', '6'), ('7', '7, 8'), ('9;10', '9, 10'), ('10;11', '11'), ('12', '12')]
own = {t['ref']: l + l[:1] for i, t, l in WAYS if t.get('railway') == 'platform' and t.get('ref')}
# The widths of the platforms with one track, where the map shows them whole.
WIDE = {'1': 5.6, '6': 4.8, '11': 6.2, '12': 7}
near = lambda line, x: min(line, key=lambda p: abs(p[0] - x))[1]
side7 = {x: cross(own['7'], x)[0] for x in STEPS if len(cross(own['7'], x)) > 1}
tracks[6] = [(x, side7[min(side7, key=lambda v: abs(v - x))] - EDGE) for x in STEPS]
platforms = []
for ref, name in REFS:
    sides = []
    for x in STEPS:
        zs = cross(own[ref], x)
        if len(zs) < 2:
            continue
        lo, hi = zs[0], zs[-1]
        # Each edge goes to its track. A platform with one track gets this width: the map shows the building site there.
        edges = [int(v) - 1 for v in name.split(', ')]
        for n in edges:
            z = near(tracks[n], x)
            if z < (lo + hi) / 2:
                lo = z + EDGE
            else:
                hi = z - EDGE
        if len(edges) == 1:
            lo, hi = (lo, lo + WIDE[name]) if near(tracks[edges[0]], x) < lo else (hi - WIDE[name], hi)
        sides.append((x, lo, hi))
    platforms.append((name, sides))

# The Tangent: the road to the south-west, then the one to the north-east.
tangent = []
for ids in ([316104528, 445737103], [551932789, 1391160409, 492845304]):
    line = sorted(p for i in ids for p in WAY[i])
    tangent.append([(x, cross(line, x)[0]) for x in STEPS])
roof = next(l for i, t, l in WAYS if i == 1085708402)

# The houses past the old bus station, with their height in the surface picture. One that crosses the block's edge keeps its whole outline.
# The houses that stand clear of the block go to a list of their own, so the places in the first list stay.
top, floor = heights('DSM'), heights('DTM')
houses, town = [], []
wide = lambda poly: clip(poly, X0, X1 + MORE, BACK - BEHIND, FRONT)
with open(RAW + 'grb/GBG.json', encoding='utf-8') as f:
    for g in json.load(f)['features']:
        rings = g['geometry']['coordinates']
        for ring in [rings[0]] if g['geometry']['type'] == 'Polygon' else [r[0] for r in rings]:
            whole = wide([at(*p[:2]) for p in ring])
            line = clip(whole)
            line = thin(line) if len(line) > 2 else []
            far = not line or area(line) < 12
            if far:
                line = thin(whole) if len(whole) > 2 else []
            if not line or area(line) < 12 or max(p[1] for p in line) > -100:
                continue
            xs, zs = [p[0] for p in line], [p[1] for p in line]
            tops = sorted(top(x, z) for x in range(math.ceil(min(xs)), math.ceil(max(xs))) for z in range(math.ceil(min(zs)), math.ceil(max(zs))) if within((x, z), line))
            high = tops[len(tops) * 3 // 4] if tops else 0
            # Over 20 m a tree hangs over the house.
            if high > 20:
                high = tops[len(tops) // 4]
            if high > 2.5:
                (town if far else houses).append((high, line, line if far else thin(whole)))
for l in (houses, town):
    l.sort(key=lambda h: h[1][0][0])
houses, town = ([(h, w) for h, _, w in l] for l in (houses, town))
# The streets for cars that stay, by the middle of the road.
streets = [(t.get('name', ''), l) for i, t, l in WAYS if t.get('highway') in ('secondary', 'tertiary', 'residential', 'unclassified') and not t.get('bridge') and any(X0 < p[0] < X1 + MORE and BACK - BEHIND < p[1] < -60 for p in l)]
# The trees among the houses behind: the high points of the surface picture that stand clear of houses and streets.
rise = lambda x, z: top(x, z) - floor(x, z)
walls = [l for _, l in houses + town]
spots = []
for x in range(X0 + 4, X1 + MORE, 3):
    for z in range(BACK - BEHIND, -96, 3):
        if (X0 < x < X1 and z > BACK - 18) or not 4.5 < rise(x, z) < 17:
            continue
        if any(within((x + i, z + j), l) for l in walls for i, j in ((0, 0), (2, 0), (-2, 0), (0, 2), (0, -2))):
            continue
        if any(math.dist((x, z), (a[0] + (b[0] - a[0]) * k / 40, a[1] + (b[1] - a[1]) * k / 40)) < 5 for _, l in streets for a, b in zip(l, l[1:]) for k in range(41)):
            continue
        spots.append((x, z, rise(x, z)))
# The highest one of each group stands for a tree.
trees = []
for t in sorted(spots, key=lambda t: -t[2]):
    if all(math.dist(t[:2], o[:2]) > 7 for o in trees):
        trees.append(t)
# The parts of the square for people on foot, as they lie today.
plazas = [thin(clip(l)) for i, t, l in WAYS if t.get('highway') == 'pedestrian' and t.get('area') == 'yes']
plazas = [l for l in plazas if len(l) > 2 and area(l) > 100 and max(p[1] for p in l) < -60]
base = [round(floor(x, z), 1) for x in range(-100, 131, 20) for z in (-34, -19, -4)]

num = lambda v, d=1: '%g' % (round(v, d) + 0)
ln = lambda l: '[' + ', '.join('[' + ', '.join(num(v) for v in p) + ']' for p in l) + ']'
out = ['// The place on the map, in metres: x along the tracks to the north-east, z across them to the south-east. No three.js here.',
       '// Written by bake/mechelen.py. Do not edit it by hand.',
       '// OpenStreetMap contributors (ODbL). Bron: Grootschalig Referentie Bestand Vlaanderen and Digitaal Hoogtemodel Vlaanderen II, Digitaal Vlaanderen.',
       "import type { Point } from '../lines.ts';",
       '/** The block on the map. */',
       f'export const BLOCK = {{ x0: {X0}, x1: {X1}, back: {BACK}, front: {FRONT} }};',
       '/** x points this many degrees from north to east. */',
       f'export const TURN = {TURN};',
       '/** The middle of the twelve tracks, from the city side. Track 7 lies where the finished station has it. */',
       'export const TRACKS: Point[][] = [', *(f'  {ln(l)},' for l in tracks), '];',
       '/** The platforms by the numbers of their tracks. Each row is x and the two edges. */',
       'export const PLATFORMS: { tracks: string; rows: [x: number, back: number, front: number][] }[] = [', *(f"  {{ tracks: '{n}', rows: {ln(l)} }}," for n, l in platforms), '];',
       '/** The two roads of the Tangent under the tracks. */',
       'export const TANGENT: Point[][] = [', *(f'  {ln(l)},' for l in tangent), '];',
       '/** The ends of the roof that stands over tracks 11 and 12. */',
       f'export const ROOF = {{ x0: {num(min(p[0] for p in roof))}, x1: {num(max(p[0] for p in roof))} }};',
       '/** The houses behind the square: height and outline. */',
       'export const HOUSES: { high: number; line: Point[] }[] = [', *(f'  {{ high: {num(h)}, line: {ln(l)} }},' for h, l in houses), '];',
       '/** The houses behind the block and past its right end: height and outline. */',
       'export const TOWN: { high: number; line: Point[] }[] = [', *(f'  {{ high: {num(h)}, line: {ln(l)} }},' for h, l in town), '];',
       '/** The trees among them: x, z and height. */',
       f'export const TOWN_TREES: [x: number, z: number, high: number][] = {ln(trees)};',
       '/** The middle of the streets on the city side, as they lie today. */',
       'export const ROADS: Point[][] = [', *(f'  {ln(l)},' for n, l in streets), '];',
       '/** The paved parts of the square, as they lie today. */',
       'export const PLAZAS: Point[][] = [', *(f'  {ln(l)},' for l in plazas), '];', '']
with open('transit/src/mechelen/map.ts', 'w', encoding='utf-8') as f:
    f.write('\n'.join(out))
print(len(houses), 'houses,', len(town), 'behind,', len(trees), 'trees,', len(plazas), 'plazas,', len(streets), 'roads', sorted({n for n, l in streets}), 'track bed over the square', sorted(base)[len(base) // 2])
