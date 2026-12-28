# Writes transit/src/antwerp/map.ts: Antwerpen-Centraal and Koningin Astridplein, in metres, with x along the tracks to the south.
# Sources (not in git, eastvan/bake/raw/antwerp/): OpenStreetMap (ODbL), and GRB and height model II of Digitaal Vlaanderen (free reuse, source named).
# Run from the repository's root: python3 -I transit/bake/antwerp.py
import json, math, struct

RAW = 'eastvan/bake/raw/antwerp/'
# The zero point under the stone building, and the height over the sea of the street before it.
MIDDLE, ZERO = (51.2172, 4.4210), 7.8
# x points this many degrees from north to east: to the south, with the tracks. So z points to the west.
TURN = 182.65
X0, X1, BACK, FRONT = -215, 225, -71, 39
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
    # Two points at one corner would hide each other from the test below.
    poly = [p for i, p in enumerate(poly) if math.dist(p, poly[i - 1]) > 0.2]
    if len(poly) < 3:
        return []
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


def line_in(line, x0=X0, x1=X1, z0=BACK, z1=FRONT):
    """The part of an open line that lies in a box. It takes the longest piece."""
    parts, cur = [], []
    for a, b in zip(line, line[1:]):
        t0, t1 = 0.0, 1.0
        for k, v, sign in ((0, x0, 1), (0, x1, -1), (1, z0, 1), (1, z1, -1)):
            p, q = (a[k] - v) * sign, (b[k] - v) * sign
            if p < 0 and q < 0:
                t0, t1 = 1, 0
            elif p < 0 or q < 0:
                t = p / (p - q)
                t0, t1 = (max(t0, t), t1) if p < 0 else (t0, min(t1, t))
        if t0 >= t1:
            continue
        u, w = (tuple(m + (n - m) * t for m, n in zip(a, b)) for t in (t0, t1))
        if cur and math.dist(cur[-1], u) < 0.01:
            cur.append(w)
        else:
            cur = [u, w]
            parts.append(cur)
    long = lambda l: sum(math.dist(p, q) for p, q in zip(l, l[1:]))
    return max(parts, key=long) if parts else []


def chain(*ids):
    """Ways that meet end to end, as one line."""
    out = list(WAY[ids[0]])
    for i in ids[1:]:
        l = WAY[i]
        ends = [(math.dist(out[-1], l[0]), 0), (math.dist(out[-1], l[-1]), 1), (math.dist(out[0], l[0]), 2), (math.dist(out[0], l[-1]), 3)]
        d, k = min(ends)
        assert d < 0.6, (i, d)
        out = [lambda: out + l[1:], lambda: out + l[::-1][1:], lambda: l[::-1] + out[1:], lambda: l + out[1:]][k]()
    return out


with open(RAW + 'osm/all.json', encoding='utf-8') as f:
    OSM = [e for e in json.load(f)['elements'] if e.get('tags')]
WAYS = [(e['id'], e['tags'], [at(*lambert(g['lat'], g['lon'])) for g in e['geometry'] if g]) for e in OSM if e['type'] == 'way' and e.get('geometry')]
WAY = {i: l for i, t, l in WAYS}
TAG = {i: t for i, t, l in WAYS}
NODES = [(t, at(*lambert(e['lat'], e['lon']))) for e in OSM if e['type'] == 'node' for t in [e['tags']]]
top, floor = heights('DSM'), heights('DTM')

# The tracks by their number, from the west. The line runs from the dead end, or from the north, to the south.
south = lambda l: l if l[0][0] < l[-1][0] else l[::-1]
TRACKS = {
    1: ('up', [791281108, 169680856]), 2: ('up', [169680805]), 3: ('up', [791281109, 772902653]), 4: ('up', [791281111, 169680806]), 5: ('up', [791281112, 31305574]), 6: ('up', [791281110, 31304977]),
    11: ('low', [787269274, 31311001]), 12: ('low', [787269273, 31311019]), 13: ('low', [31311029]), 14: ('low', [787269272, 31311035]),
    21: ('deep', [508249252, 31311514]), 22: ('deep', [13505527, 1317545540, 508251389, 478981463, 294820668]), 23: ('deep', [447846563, 778945059, 369347516]), 24: ('deep', [504548195, 31311525]),
}
# Two tracks with no platform between them lie 3.3 m apart on the map, and trains would touch in the bend. Each moves away from the other by this much.
APART = {1: 0.15, 2: -0.15, 5: 0.15, 6: -0.15}


def smooth(line):
    """The line with each corner cut twice, so that a train turns gently."""
    for _ in range(2):
        line = line[:1] + [tuple(p * u + q * (1 - u) for p, q in zip(a, b)) for a, b in zip(line, line[1:]) for u in (0.75, 0.25)] + line[-1:]
    return line


tracks = [(n, k, [(x, z + APART.get(n, 0)) for x, z in smooth(line_in(south(chain(*ids))))]) for n, (k, ids) in TRACKS.items()]
# The two tracks that cross between tracks 22 and 23 in the tunnel. Each starts and ends 12 m along its main track, so that it bends gently.
MAIN = {n: l for n, k, l in tracks}


def switch(i, north, to):
    """A crossing track from the main track north to the main track to, from the north to the south."""
    l = south(WAY[i])
    a, b = (x for x, z in (l[0], l[-1]))
    on = lambda n, x: (x, cross(MAIN[n], x)[0])
    return smooth([on(north, a - 12), on(north, a), *l[1:-1], on(to, b), on(to, b + 12)])


crossing = [switch(31311641, 22, 23), switch(31311680, 23, 22)]
# The platforms by the numbers of their tracks.
PLATFORMS = {'1': ('up', 1199457849), '2, 3': ('up', 1199457848), '4, 5': ('up', 1199457847), '6': ('up', 1199457846), '11, 12': ('low', 1199457851), '13, 14': ('low', 1199457850), '21, 22': ('deep', 469218448), '23, 24': ('deep', 469218447)}


def cross(line, x):
    """Where a line crosses x."""
    return sorted(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) for a, b in zip(line, line[1:]) if (a[0] > x) != (b[0] > x))


def edges(level, ring):
    """A platform as two edges, read every 8 m. The map is good to half a metre, so each edge keeps EDGE from the tracks."""
    x0, x1, lows, highs = min(p[0] for p in ring), min(X1, max(p[0] for p in ring)), [], []
    n = max(2, round((x1 - x0) / 8))
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        zs = cross(ring + ring[:1], min(max(x, x0 + 0.3), x1 - 0.3))
        lo, hi = zs[0], zs[-1]
        for num_, k, l in tracks:
            for z in cross(l, min(x, X1 - 0.01)) if k == level else []:
                if abs(z - lo) < 3 and z < (lo + hi) / 2:
                    lo = z + EDGE
                if abs(z - hi) < 3 and z > (lo + hi) / 2:
                    hi = z - EDGE
        lows.append((x, lo))
        highs.append((x, hi))
    return thin(lows + highs[::-1], 0.08)


platforms = [(n, k, edges(k, WAY[i][:-1])) for n, (k, i) in PLATFORMS.items()]
# The tram tunnels: the two that lie one over the other from north to south, then the two side by side from west to east.
tubes = [line_in(south(chain(150644476, 150644474, 18652046, 255344376))), line_in(south(chain(255383187, 255383185, 255407953, 781500804)))]
cross_tubes = [line_in(chain(258379756, 340288499)), line_in(WAY[258379759])]
# The trams on the square: every way of the loop and of the street.
trams = [l for i, t, w in WAYS if t.get('railway') == 'tram' and t.get('tunnel') != 'yes' for l in [line_in(w)] if len(l) > 1]
ROADS = {8061267: 7.5, 8061263: 7.5, 210281518: 4, 210281519: 4, 749792249: 4, 8061264: 4, 22975914: 7, 35429410: 7, 550003023: 5, 693624488: 5, 1241040847: 5, 248991918: 5, 665972080: 4, 178568808: 3.6, 178568809: 3.6, 1531668839: 2}
roads = [(w, l) for i, w in ROADS.items() for l in [line_in(WAY[i])] if len(l) > 1]
# The stone building, and the station's floor at the street, from the map of its rooms.
house = thin(WAY[681382478][:-1], 0.35)
gallery = thin(WAY[1470339698][:-1], 0.5)
greens = [thin(clip(l[:-1]), 0.3) for i, t, l in WAYS if (t.get('landuse') in ('grass', 'village_green') or t.get('leisure') == 'garden') and all(-185 < x < -90 and -35 < z < 25 for x, z in l)]
# The stairs and escalators between the levels, by their two ends as the map gives them.
steps = []
for i, t, l in WAYS:
    if t.get('highway') == 'steps' and ';' in t.get('level', '') and all(35 < x < 218 and -50 < z < 28 for x, z in l):
        a, b = sorted(float(v) for v in t['level'].split(';'))
        lo, hi = (l[0], l[-1]) if (t.get('incline') == 'up') else (l[-1], l[0])
        # The map turns two of them round: the deck at -1.5 lies at x 118, so the upper end is the one near it.
        if b == -1.5 and abs(hi[0] - 118) > abs(lo[0] - 118):
            lo, hi = hi, lo
        steps.append((a, b, lo, hi, bool(t.get('conveying'))))
steps.sort(key=lambda s: (-s[1], s[2]))

# The houses, with their height in the surface picture. One that crosses the block's edge is cut there.
houses, sheds = [], []
for kind in ('GBG', 'GBA'):
    with open(RAW + f'grb/{kind}.json', encoding='utf-8') as f:
        for g in json.load(f)['features']:
            rings = g['geometry']['coordinates']
            for ring in [rings[0]] if g['geometry']['type'] == 'Polygon' else [r[0] for r in rings]:
                line = clip([at(*p[:2]) for p in ring])
                line = thin(line) if len(line) > 2 else []
                if not line or area(line) < 16:
                    continue
                xs, zs = [p[0] for p in line], [p[1] for p in line]
                # The station has its own shape, the ramps are no houses, and the hotel over the street stays out.
                if (max(xs) < -203 and min(zs) > -40) or (max(xs) > -36 and max(zs) > -48) or min(zs) > 20 or max(zs) - min(zs) < 3:
                    continue
                tops = sorted(top(x, z) for x in range(math.ceil(min(xs)), math.ceil(max(xs))) for z in range(math.ceil(min(zs)), math.ceil(max(zs))) if within((x, z), line))
                high = tops[len(tops) * 3 // 4] if tops else 0
                if high > 13:
                    houses.append((high, line))
                elif high > 2.5:
                    sheds.append((high, line))
for i, t, l in WAYS:
    if t.get('amenity') == 'shelter' and all(X0 < x < X1 and BACK < z < FRONT for x, z in l):
        sheds.append((2.7, l[:-1]))
houses.sort(key=lambda h: h[1][0][0])
sheds.sort(key=lambda h: h[1][0][0])
trees = [p for t, p in NODES if t.get('natural') == 'tree' and X0 + 2 < p[0] < X1 - 2 and BACK + 2 < p[1] < FRONT - 1]
# The zoo's trees: the high points of the surface picture that stand clear of all houses.
rise = lambda x, z: top(x, z) - floor(x, z)
walls = [l for _, l in houses + sheds]
spots = []
for x in range(-30, X1 - 2, 2):
    for z in range(BACK + 2, -51, 2):
        if 5 < rise(x, z) < 24 and rise(x + 1, z) != rise(x, z) and not any(within((x + i, z + j), l) for l in walls for i, j in ((0, 0), (2, 0), (-2, 0), (0, 2), (0, -2))):
            spots.append((x, z, rise(x, z)))
zoo = []
for t in sorted(spots, key=lambda t: -t[2]):
    if all(math.dist(t[:2], o[:2]) > 6.5 for o in zoo):
        zoo.append(t)

num = lambda v, d=1: '%g' % (round(v, d) + 0)
ln = lambda l, d=1: '[' + ', '.join('[' + ', '.join(num(v, d) for v in p) + ']' for p in l) + ']'
out = ['// The place on the map, in metres: x along the tracks to the south, z to the west. No three.js here.',
       '// Written by bake/antwerp.py. Do not edit it by hand.',
       '// OpenStreetMap contributors (ODbL). Bron: Grootschalig Referentie Bestand Vlaanderen and Digitaal Hoogtemodel Vlaanderen II, Digitaal Vlaanderen.',
       "import type { Point } from '../lines.ts';",
       '/** The block on the map. */',
       f'export const BLOCK = {{ x0: {X0}, x1: {X1}, back: {BACK}, front: {FRONT} }};',
       '/** x points this many degrees from north to east. */',
       f'export const TURN = {TURN};',
       '/** The three levels with trains: up on the deck, then one and two floors under the street. */',
       "export type Level = 'up' | 'low' | 'deep';",
       '/** The middle of each track, from the north to the south. */',
       'export const TRACKS: { track: number; level: Level; line: Point[] }[] = [', *(f"  {{ track: {n}, level: '{k}', line: {ln(l, 2)} }}," for n, k, l in tracks), '];',
       '/** The two tracks that cross between tracks 22 and 23, from the north to the south. */',
       'export const CROSSING: Point[][] = [', *(f'  {ln(l, 2)},' for l in crossing), '];',
       '/** The platforms by the numbers of their tracks. */',
       'export const PLATFORMS: { tracks: string; level: Level; line: Point[] }[] = [', *(f"  {{ tracks: '{n}', level: '{k}', line: {ln(l)} }}," for n, k, l in platforms), '];',
       '/** The tram tunnels from north to south: the lower one, then the upper one. */',
       'export const TUBES: Point[][] = [', *(f'  {ln(l, 2)},' for l in tubes), '];',
       '/** The two tram tracks that cross the square from west to east, under the street. */',
       'export const ACROSS: Point[][] = [', *(f'  {ln(l, 2)},' for l in cross_tubes), '];',
       '/** The tram tracks on the square. */',
       'export const TRAMS: Point[][] = [', *(f'  {ln(l, 2)},' for l in trams), '];',
       '/** The roads: their width and their middle. */',
       'export const ROADS: { wide: number; line: Point[] }[] = [', *(f'  {{ wide: {num(w)}, line: {ln(l)} }},' for w, l in roads), '];',
       '/** The stone building at the street. */',
       f'export const HOUSE: Point[] = {ln(house)};',
       '/** The opening in the street floor, over the lower tracks. */',
       f'export const OPENING: Point[] = {ln(gallery)};',
       '/** The stairs in the train hall: the two levels as the station numbers them, the lower end, the upper end, and if it moves. */',
       'export const STEPS: { from: number; to: number; low: Point; high: Point; moves: boolean }[] = [', *(f"  {{ from: {num(a)}, to: {num(b)}, low: [{num(p[0])}, {num(p[1])}], high: [{num(q[0])}, {num(q[1])}], moves: {str(m).lower()} }}," for a, b, p, q, m in steps), '];',
       '/** The green parts of the square. */',
       'export const GREENS: Point[][] = [', *(f'  {ln(l)},' for l in greens if len(l) > 2), '];',
       '/** The houses: height and outline. */',
       'export const HOUSES: { high: number; line: Point[] }[] = [', *(f'  {{ high: {num(h)}, line: {ln(l)} }},' for h, l in houses), '];',
       '/** The low buildings and the shelters: height and outline. */',
       'export const SHEDS: { high: number; line: Point[] }[] = [', *(f'  {{ high: {num(h)}, line: {ln(l)} }},' for h, l in sheds), '];',
       '/** The trees on the square. */',
       f'export const TREES: Point[] = {ln(trees)};',
       '/** The trees of the zoo: x, z and height. */',
       f'export const ZOO: [x: number, z: number, high: number][] = {ln(zoo)};', '']
with open('transit/src/antwerp/map.ts', 'w', encoding='utf-8') as f:
    f.write('\n'.join(out))
print(len(houses), 'houses,', len(sheds), 'sheds,', len(trees), 'trees,', len(zoo), 'in the zoo,', len(steps), 'stairs,', len(trams), 'tram pieces')
