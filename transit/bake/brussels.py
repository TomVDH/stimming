# Writes transit/src/brussels/map.ts and city.ts: the north end of Brussels-Midi and the city behind it, in metres, with x along avenue Fonsny.
# Sources (not in git, eastvan/bake/raw/midi/): OpenStreetMap (ODbL) and UrbIS of the Brussels Region (CC0).
# Run from the repository's root: python3 -I transit/bake/brussels.py
import json, math, struct, zipfile

RAW = 'eastvan/bake/raw/midi/'
# The zero point by the mouth of the covered street, and the street's height there over the sea.
MIDDLE, ZERO = (50.83665, 4.33795), 21
# x points this many degrees from north to east.
TURN = 38.06
X0, X1, BACK, FRONT = -72, 178, -165, 80
# The streets and the tracks run on past the block by this much.
MORE = 45
# The city behind the block fades over this much.
BEHIND = 190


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


def load(name):
    with open(RAW + name, encoding='utf-8') as f:
        return json.load(f)


def table(b):
    count, head, row = struct.unpack('<IHH', b[4:12])
    cols, p, off = [], 32, 1
    while b[p] != 13:
        cols.append((b[p:p + 11].split(b'\0')[0].decode(), off, b[p + 16]))
        off += b[p + 16]
        p += 32
    return [{k: b[head + i * row + o:head + i * row + o + n].decode('utf-8', 'replace').strip() for k, o, n in cols} for i in range(count)]


def faces(kind):
    """The faces of a 3D layer: the row, and the outer ring as x, z and height."""
    out = []
    for t in ('b147', 'b148'):
        z = zipfile.ZipFile(f'{RAW}{t}/{t}.zip')
        name = next(n for n in z.namelist() if n.endswith(kind + '.shp'))
        b, rows, p, i = z.read(name), table(z.read(name[:-3] + 'dbf')), 100, 0
        while p < len(b):
            long, q = struct.unpack('>i', b[p + 4:p + 8])[0] * 2, p + 8
            if struct.unpack('<i', b[q:q + 4])[0] == 31:
                parts, n = struct.unpack('<2i', b[q + 36:q + 44])
                first = struct.unpack(f'<{parts}i', b[q + 44:q + 44 + 4 * parts])
                o = q + 44 + 8 * parts
                xy, zs = struct.unpack(f'<{2 * n}d', b[o:o + 16 * n]), struct.unpack(f'<{n}d', b[o + 16 * n + 16:o + 24 * n + 16])
                out.append((rows[i], [(*at(xy[2 * k], xy[2 * k + 1]), zs[k] - ZERO) for k in range(first[1] if parts > 1 else n)]))
            p += 8 + long
            i += 1
    return out


def clip(poly, x0=X0, x1=X1, z0=BACK, z1=FRONT):
    """The part of an outline that lies in a box. Every number of a point goes along."""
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


def pieces(line, x0=X0 - MORE, x1=X1 + MORE, z0=BACK - MORE, z1=FRONT + MORE):
    """The parts of an open line that lie in a box."""
    out, now = [], []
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
            if now:
                out.append(now)
            now = []
            continue
        p, q = (tuple(a[j] + (b[j] - a[j]) * t for j in (0, 1)) for t in (t0, t1))
        if t0 > 0 or not now:
            if now:
                out.append(now)
            now = [p]
        now.append(q)
        if t1 < 1:
            out.append(now)
            now = []
    if now:
        out.append(now)
    return [l for l in out if sum(math.dist(a, b) for a, b in zip(l, l[1:])) > 1]


def area(p):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))) / 2


def thin(poly, off=0.15):
    """The outline without the points that lie on a straight side. No point that goes lies more than off from the new outline."""
    ring = [p for i, p in enumerate(poly) if math.dist(p[:2], poly[i - 1][:2]) > 0.05]
    if len(ring) < 4:
        return ring if len(ring) == 3 else []

    def part(l):
        a, b = l[0], l[-1]
        long = math.dist(a[:2], b[:2])
        far = [abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / long if long > 0.01 else math.dist(a[:2], p[:2]) for p in l[1:-1]]
        if not far or max(far) <= off:
            return [a]
        k = far.index(max(far)) + 1
        return part(l[:k + 1]) + part(l[k:])
    # The two halves start at points that are corners for sure: the far ends of the outline.
    i = min(range(len(ring)), key=lambda k: ring[k][:2])
    ring = ring[i:] + ring[:i]
    k = max(range(len(ring)), key=lambda k: math.dist(ring[0][:2], ring[k][:2]))
    out = part(ring[:k + 1]) + part(ring[k:] + ring[:1])
    return out if len(out) > 2 else []


OSM = [e for e in load('osm/all.json')['elements'] if e.get('tags')]
WAYS = [(e['id'], e['tags'], [at(*lambert(g['lat'], g['lon'])) for g in e['geometry'] if g]) for e in OSM if e['type'] == 'way' and e.get('geometry')]
WAY = {i: (t, l) for i, t, l in WAYS}

# The streets by their surface. A roadway runs on past the block; a pavement ends with it.
KINDS_OF = KINDS = {'S': 'road', 'I': 'road', 'A': 'road', 'C': 'tram', 'IC': 'tram', 'SC': 'tram', 'SW': 'walk', 'P': 'square', 'M': 'island'}
streets = []
for f in load('urbis/StreetSurfaces.json')['features']:
    kind, g = KINDS.get(f['properties']['TYPE']), f['geometry']
    if not kind or f['properties']['LVL']:
        continue
    m = MORE if kind in ('road', 'tram') else 0
    for rings in [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']:
        line, *holes = [thin(clip([at(*p[:2]) for p in r], X0 - m, X1 + m, BACK - m, FRONT + m)) for r in rings]
        if len(line) > 2 and area(line) > 3:
            streets.append((kind, line, [h for h in holes if len(h) > 2 and area(h) > 3]))

# The survey calls the whole floor of the tram stop a pavement. Its middle is the bed of the tracks, and the platforms lie on it.
streets = [('tram' if kind == 'walk' and abs(area(line) - area(clip(line, -17, 3.1))) < 0.1 and min(p[1] for p in line) < -80 and max(p[1] for p in line) > 26 and min(p[0] for p in line) < -16 else kind, line, holes) for kind, line, holes in streets]
# They end a little before the bend, where the end of a tram swings out. At the other end they go on to the crossing of the map.
halts = [[(x, -43.8) if z < -39 else (x, z) for x, z in thin(clip(WAY[i][1], z1=14))] for i in (493976524, 493976526)]

# The viaduct: its deck, and the walls that hold it.
ALL = faces('BuildingFaces')
name = lambda r: r['BUSOLID_ID'].split('/')[-1]
STATION, HALL, TOWER, HOTEL = '588440', '568743', '563409', '602904'
own = lambda i, kind: [p for r, p in ALL if name(r) == i and r['TYPE'] == kind]
deck = max(own(STATION, 'ROOFSURFACE'), key=area)
grounds = sorted(own(STATION, 'GROUNDSURFACE'), key=area)
east, west = grounds[0], grounds[-1]
bridge = next(f for f in load('urbis/Bridges.json')['features'] if f['properties']['AREA'] == 2271)
bridge = [at(*p[:2]) for p in bridge['geometry']['coordinates'][0]]
# It reaches under both decks, or a slit shows between them.
bridge = [(x - 2.6 if x < 157 else x + 3.5, z) for x, z in bridge]
# The viaduct past the bridge runs on until it fades.
past = WAY[972636143][1]

platforms = sorted(((t['ref'], thin(clip(l, X0 - MORE, X1))) for i, t, l in WAYS if t.get('railway') == 'platform' and t.get('level') == '1' and t.get('ref')), key=lambda p: int(p[0].split(';')[0]))

# The data leaves the north platform out of the deck, as a notch. Its points go, and the corner comes back.
deck = clip([p[:2] for p in deck], X0 - MORE, X1, -140, 30)
first = next(i for i, p in enumerate(deck) if p[0] < X0 - MORE + 0.1 and p[1] < 0)
last = max(i for i, p in enumerate(deck) if p[0] < X0 + 10 and p[1] < 0 and i >= first)
deck[first:last + 1] = [(X0 - MORE, -126)]
tracks = [l for i, t, l in WAYS if t.get('railway') == 'rail' and t.get('layer', '1') != '-1']
tracks = [p for l in tracks for p in pieces(l, z0=-140, z1=40)]


def nearest(p, lines):
    """How far a point lies from the nearest line, and where that is."""
    best = (1e9, p)
    for l in lines:
        for a, b in zip(l, l[1:]):
            u = (b[0] - a[0], b[1] - a[1])
            k = min(1, max(0, ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]) / max(u[0] ** 2 + u[1] ** 2, 1e-9)))
            q = (a[0] + u[0] * k, a[1] + u[1] * k)
            best = min(best, (math.dist(p, q), q))
    return best


# A platform's edge lies this far from the middle of its track. The map is off by up to half a metre.
EDGE = 1.6
# An edge within this distance belongs to the track, so it moves up to it, or back from it.
NEAR = 2.8


def clear(line):
    """The platform with each point of its edge moved to its place beside the track."""
    out = []
    for a, b in zip(line, line[1:] + line[:1]):
        n = max(1, math.ceil(math.dist(a, b) / 6))
        for i in range(n):
            p = (a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)
            for _ in range(3):
                d, q = nearest(p, tracks)
                if 1e-6 < d < NEAR:
                    p = (q[0] + (p[0] - q[0]) * EDGE / d, q[1] + (p[1] - q[1]) * EDGE / d)
            out.append(p)
    return thin(out, 0.08)


platforms = [(r, clear(l)) for r, l in platforms]
trams = [p for i, t, l in WAYS if t.get('railway') == 'tram' and not t.get('tunnel') for p in pieces(l, z0=BACK - BEHIND - 6)]
# The streets that cars may use, each in the way that they drive.
CARS = ('primary', 'secondary', 'residential', 'unclassified')
near = lambda l: any(X0 - 66 < x < X1 + 66 and BACK - BEHIND - 60 < z < FRONT + 70 for x, z in l)
roads = [(l, t.get('oneway') != 'yes') for i, t, l in WAYS if t.get('highway') in CARS and t.get('access') != 'no' and near(l)]
switches = [at(*lambert(e['lat'], e['lon'])) for e in OSM if e['type'] == 'node' and e['tags'].get('railway') == 'switch']
switches = [p for p in switches if X0 < p[0] < X1 and -140 < p[1] < 40]


def join(ids, z0, z1):
    """Ways that touch, as one line from z0 to z1."""
    out = list(WAY[ids[0]][1])
    for i in ids[1:]:
        q = WAY[i][1]
        best = min((math.dist(e, f), w, r) for w, e in ((0, out[0]), (1, out[-1])) for r, f in ((0, q[0]), (1, q[-1])))
        q = q[::-1] if (best[1] == 1) == (best[2] == 1) else q
        out = out + q[1:] if best[1] else q[:-1] + out
    out = max(pieces(out, -80, 60, z0, z1), key=len)
    return out if out[0][1] < out[-1][1] else out[::-1]


# The metro station: its north end is where the tunnels part.
NORTH = -66
metro = {
    'upperMetro': join([496148051, 496074499, 497895819], NORTH, FRONT), 'upperTram': join([39972405], NORTH, FRONT),
    'lowerMetro': join([496074497], NORTH, FRONT), 'lowerTram': join([496074510], NORTH, FRONT),
}
stands = [(t['level'], thin(l, 0.3)) for i, t, l in WAYS if t.get('railway') == 'platform' and t.get('level') in ('-3', '-4') and i != 511510949 and l[0][1] < 200]


def chain(ids):
    """Ways of trams that touch, as one line in the way that they run. In the tunnel it ends a little past its mouth."""
    out = []
    for i in ids:
        t, q = WAY[i]
        if t.get('layer') == '-1':
            q = max(pieces(q, x1=62), key=len)
        elif q[0][0] < -150 or q[-1][0] < -150:
            q = max(pieces(q, x0=-150), key=len)
        if not out:
            # The first way ends where the second one starts.
            n = WAY[ids[1]][1]
            q = q if min(math.dist(q[-1], n[0]), math.dist(q[-1], n[-1])) < 0.1 else q[::-1]
            out = list(q)
            continue
        q = q if math.dist(out[-1], q[0]) < 0.1 else q[::-1]
        assert math.dist(out[-1], q[0]) < 0.1, i
        out += q[1:]
    return out


# The ways of the trams in the street, from the map's own lines: from the west into the tunnel, and back;
# and out of the tunnel to the second street, where the tram turns back, and home.
TUNNEL_IN, TUNNEL_OUT = [1423267737, 29063661, 1110253116, 308868887, 23195701], [308868906, 308868890, 408268380, 1110246218]
lines_of = {
    'in': chain([308868892, 308868883, *TUNNEL_IN]), 'out': chain([*TUNNEL_OUT, 308868879, 308868891]),
    'loop': chain([*TUNNEL_OUT, 308868888, 31250096, 589930171, 1109713974, 777471086, 1110246215]),
    'home': chain([1110246215, 1110246214, 1109713973, 589930173, 589930183, 31250121, *TUNNEL_IN]),
}

# The ways of the buses that no car may use: round the covered street and back to the bend, from there to the side street, over the avenue to the tram lane, and round the bus station.
buses_of = {
    'covered': chain([31275936, 14622087, 442601787, 31275937, 351522303, 408211682, 791336247, 442601783]), 'side': chain([308868849, 14622085, 108931599]),
    'cross': WAY[31250116][1], 'station': chain([373585082, 419709593, 419709590, 419709587, 256454390, 256454389, 256454395, 256454394, 256454393, 256644379, 256644283, 256644282, 256644281, 256454392, 256454391, 419709588, 419709589]),
}

# The mouth of the tram tunnel, cut into the solid part under the tracks: this wide beside the outer tracks, and up to this x.
WIDE, DEEP = 2.1, 22


def mouth(line):
    south = [(x, z + WIDE) for x, z in WAY[308868887][1] if 12 < x < DEEP]
    north = [(x, z - WIDE) for x, z in WAY[308868890][1] if 12 < x < DEEP]
    north.sort()
    k = next(i for i, p in enumerate(line) if {round(p[0], 1), round(line[(i + 1) % len(line)][0], 1)} == {3.5, 15.2})
    a, b = line[k], line[(k + 1) % len(line)]
    on = lambda z: (a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]), z)
    cut = [on(south[0][1]), *south, *north[::-1], on(north[0][1])]
    return line[:k + 1] + (cut if a[1] > b[1] else cut[::-1]) + line[k + 1:]


def plane(p):
    """The height as a + b x + c z: least squares on the points of a face."""
    n, mx, mz, my = len(p), *(sum(q[k] for q in p) / len(p) for k in (0, 1, 2))
    xx, zz, xz = (sum((q[a] - m) * (q[b] - o) for q in p) for a, b, m, o in ((0, 0, mx, mx), (1, 1, mz, mz), (0, 1, mx, mz)))
    xy, zy = (sum((q[a] - m) * (q[2] - my) for q in p) for a, m in ((0, mx), (1, mz)))
    d = xx * zz - xz * xz
    b, c = ((xy * zz - zy * xz) / d, (zy * xx - xy * xz) / d) if abs(d) > 1e-6 and max(q[2] for q in p) - min(q[2] for q in p) > 0.4 else (0, 0)
    return my - b * mx - c * mz, b, c


buildings = []
for r, p in ALL:
    i = name(r)
    if r['TYPE'] != 'ROOFSURFACE' or i == STATION or max(q[2] for q in p) < 2.5:
        continue
    q = thin(clip(p))
    # The houses past the front edge are off the block.
    if len(q) < 3 or area(q) < 8 or min(a[1] for a in q) > 70:
        continue
    part = 'tower' if i == TOWER else 'hotel' if i == HOTEL else 'station' if i == HALL else 'house'
    buildings.append((part, plane(p), q))
buildings.sort(key=lambda b: (b[0], -area(b[2])))
# Each tree has its kind, its class of height and the girth of its trunk on the map.
KINDS = {'Gleditsia triacanthos': 'locust', 'Quercus palustris': 'oak', 'Pyrus calleryana': 'pear', 'Fraxinus ornus': 'ash', 'Tilia tomentosa': 'linden', 'Alnus x spaethii': 'alder', 'Corylus colurna': 'hazel', 'Acer platanoides': 'maple'}
trees = [(*at(*lambert(e['lat'], e['lon'])), KINDS[e['tags']['species']], int(e['tags']['height']), float(e['tags'].get('circumference', 0.45))) for e in OSM if e['type'] == 'node' and e['tags'].get('natural') == 'tree' and e['tags'].get('species') in KINDS]
trees = sorted(p for p in trees if X0 + 1 < p[0] < X1 - 1 and BACK + 1 < p[1] < FRONT - 1)

num = lambda v, d=1: '%g' % (round(v, d) + 0)
pt = lambda p: '[%s, %s]' % (num(p[0]), num(p[1]))
ln = lambda l: '[' + ', '.join(pt(p) for p in l) + ']'
lines = lambda ls: [f'  {ln(l)},' for l in ls]
out = ['// The place on the map, in metres: x along avenue Fonsny to the north-east, z across it to the south-east. No three.js here.',
       '// Written by bake/brussels.py. Do not edit it by hand.',
       '// OpenStreetMap contributors (ODbL), and UrbIS of the Brussels Region (CC0).',
       "import type { Point } from '../lines.ts';",
       '/** The block on the map. */',
       f'export const BLOCK = {{ x0: {X0}, x1: {X1}, back: {BACK}, front: {FRONT} }};',
       '/** x points this many degrees from north to east. */',
       f'export const TURN = {TURN};',
       '/** The streets by their surface: the roads and the tram ways run on past the block. */',
       "export type Surface = 'road' | 'tram' | 'walk' | 'square' | 'island';",
       'export const STREETS: { kind: Surface; line: Point[]; holes?: Point[][] }[] = [',
       *("  { kind: '%s', line: %s%s }," % (k, ln(l), ', holes: [%s]' % ', '.join(ln(h) for h in hs) if hs else '') for k, l, hs in streets), '];',
       '/** The viaduct: the deck of the station, the bridge over the second street, and the deck past it. pastFoot is what holds the last one on the block. east is the solid part under the tracks, and west the station. */',
       'export const VIADUCT = {',
       *(f'  {k}: {ln(l)} as Point[],' for k, l in (('deck', thin(deck)), ('bridge', thin(bridge)), ('past', thin(clip(past, X0, X1 + MORE, -140, 60))), ('pastFoot', thin(clip(past))), ('east', thin(mouth([p[:2] for p in clip(east)]))), ('west', thin(clip(west, X0, X1, -140, 30))))), '};',
       '/** The train platforms, by the numbers of their two tracks. */',
       'export const PLATFORMS: { tracks: string; line: Point[] }[] = [', *("  { tracks: '%s', line: %s }," % (r.replace(';', ', '), ln(l)) for r, l in platforms), '];',
       '/** The middle of each piece of train track, and the switches. */',
       'export const TRACKS: Point[][] = [', *lines(tracks), '];',
       f'export const SWITCHES: Point[] = {ln(switches)};',
       '/** The middle of each piece of tram track in the street. */',
       'export const TRAMS: Point[][] = [', *lines(trams), '];',
       '/** The ways of the trams in the street, each in the way that they run. in and home end in the tunnel; out and loop start there. loop ends where the tram turns back, and home starts there. */',
       "export const TRAM_WAYS: Record<'in' | 'out' | 'loop' | 'home', Point[]> = {", *(f"  {k}: {ln(l)}," for k, l in lines_of.items()), '};',
       '/** The ways of the buses where no car may drive: round the covered street, from the bend to the side street, from the avenue to the trams, and round the bus station. */',
       "export const BUS_WAYS: Record<'covered' | 'side' | 'cross' | 'station', Point[]> = {", *(f"  {k}: {ln(l)}," for k, l in buses_of.items()), '};',
       '/** The two platforms of the tram stop in the covered street: for the trams to the south, and to the north. */',
       'export const HALTS: Point[][] = [', *lines(halts), '];',
       '/** The middle of each street that cars use, in the way that they drive. Where both is true they drive in both ways. */',
       'export const ROADS: { both: boolean; line: Point[] }[] = [', *("  { both: %s, line: %s }," % (str(b).lower(), ln(l)) for l, b in roads), '];',
       '/** The four tracks under the covered street, from north to south, and the platforms of the two levels. */',
       "export const METRO: Record<'upperMetro' | 'upperTram' | 'lowerMetro' | 'lowerTram', Point[]> = {", *(f'  {k}: {ln(l)},' for k, l in metro.items()), '};',
       "export const STANDS: { level: 'upper' | 'lower'; line: Point[] }[] = [", *("  { level: '%s', line: %s }," % ('upper' if v == '-3' else 'lower', ln(l)) for v, l in stands), '];',
       '/** The roofs of the buildings: the height as a + b x + c z, and the outline. */',
       "export const BUILDINGS: { part: 'tower' | 'hotel' | 'station' | 'house'; top: readonly [a: number, b: number, c: number]; line: Point[] }[] = [",
       *("  { part: '%s', top: [%s, %s, %s], line: %s }," % (k, num(t[0], 2), num(t[1], 4), num(t[2], 4), ln(q)) for k, t, q in buildings), '];',
       "export type TreeKind = 'locust' | 'oak' | 'pear' | 'ash' | 'linden' | 'alder' | 'hazel' | 'maple';",
       '/** The street trees: their kind, their height on the map in steps of 5 m, and the girth of the trunk in metres. */',
       'export const TREES: { at: Point; kind: TreeKind; high: number; girth: number }[] = [', *(f"  {{ at: {pt(t)}, kind: '{t[2]}', high: {t[3]}, girth: {num(t[4], 2)} }}," for t in trees), '];', '']
# The city behind: its streets, its roofs with one height each, and its trees.
FAR = BACK - BEHIND - 6
city = []
for f in load('urbis/StreetSurfaces.json')['features']:
    kind, g = KINDS_OF.get(f['properties']['TYPE']), f['geometry']
    if not kind or f['properties']['LVL']:
        continue
    for rings in [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']:
        # The roads of the block go on past its edge already.
        line = thin(clip([at(*p[:2]) for p in rings[0]], X0 - MORE, X1 + MORE, FAR, BACK - MORE if kind in ('road', 'tram') else BACK), 0.4)
        if len(line) > 2 and area(line) > 12:
            city.append((kind, line, [h for h in (thin(clip([at(*p[:2]) for p in r], X0 - MORE, X1 + MORE, FAR, BACK), 0.4) for r in rings[1:]) if len(h) > 2 and area(h) > 12]))
roofs = []
for r, p in ALL:
    if r['TYPE'] != 'ROOFSURFACE' or max(q[2] for q in p) < 3:
        continue
    q = thin(clip(p, X0 - MORE, X1 + MORE, FAR, BACK), 0.4)
    if len(q) > 2 and area(q) > 14:
        roofs.append(('hotel' if name(r) == HOTEL else 'hall' if name(r) == TOWER else 'house', plane(p), q))
roofs.sort(key=lambda b: (b[0], -area(b[2])))
green = [(*at(*lambert(e['lat'], e['lon'])), float(e['tags'].get('height', 10))) for e in OSM if e['type'] == 'node' and e['tags'].get('natural') == 'tree']
green = sorted(t for t in green if X0 - MORE < t[0] < X1 + MORE and FAR < t[1] < BACK - 1)
city_out = ['// The city behind the block, on the map of map.ts. No three.js here.', '// Written by bake/brussels.py. Do not edit it by hand.', '// OpenStreetMap contributors (ODbL), and UrbIS of the Brussels Region (CC0).',
            "import type { Point } from '../lines.ts';", "import type { Surface } from './map.ts';",
            '/** The city fades over this many metres past the back of the block. */', f'export const BEHIND = {BEHIND};',
            '/** The streets by their surface. */', 'export const CITY_STREETS: { kind: Surface; line: Point[]; holes?: Point[][] }[] = [',
            *("  { kind: '%s', line: %s%s }," % (k, ln(l), ', holes: [%s]' % ', '.join(ln(h) for h in hs) if hs else '') for k, l, hs in city), '];',
            '/** The roofs: the height as a + b x + c z, and the outline. hotel and hall go on from the block. */',
            "export const CITY: { part: 'hotel' | 'hall' | 'house'; top: readonly [a: number, b: number, c: number]; line: Point[] }[] = [",
            *("  { part: '%s', top: [%s, %s, %s], line: %s }," % (k, num(t[0], 2), num(t[1], 4), num(t[2], 4), ln(q)) for k, t, q in roofs), '];',
            '/** The trees: x, z and the height. */', 'export const CITY_TREES: [x: number, z: number, high: number][] = ' + '[' + ', '.join(f'[{num(x)}, {num(z)}, {num(h)}]' for x, z, h in green) + '];', '']
with open('transit/src/brussels/city.ts', 'w', encoding='utf-8') as f:
    f.write('\n'.join(city_out))
print(len(city), 'city surfaces,', len(roofs), 'city roofs,', len(green), 'city trees')
with open('transit/src/brussels/map.ts', 'w', encoding='utf-8') as f:
    f.write('\n'.join(out))
print(len(streets), 'surfaces,', len(tracks), 'tracks,', len(switches), 'switches,', len(trams), 'tram tracks,', len(roads), 'roads,', len(buildings), 'roofs,', len(stands), 'stands,', len(trees), 'trees')
