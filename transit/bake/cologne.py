# Writes transit/src/cologne/map.ts: Cologne main station and the cathedral, in metres, with x to the west and z to the north.
# So the first view looks from the north-east, and the cathedral stands at the back.
# Source (not in git, eastvan/bake/raw/cologne/): OpenStreetMap (ODbL).
# Run from the repository's root: python3 -I transit/bake/cologne.py
import heapq, json, math

RAW = 'eastvan/bake/raw/cologne/osm/all.json'
MIDDLE = (50.94225, 6.95900)
X0, X1, BACK, FRONT = -310, 150, -155, 65
KX, KY = 111320 * math.cos(math.radians(MIDDLE[0])), 111250
at = lambda g: (-(g['lon'] - MIDDLE[1]) * KX, (g['lat'] - MIDDLE[0]) * KY)

with open(RAW, encoding='utf-8') as f:
    OSM = json.load(f)['elements']
WAYS = {e['id']: (e.get('tags', {}), [at(g) for g in e['geometry'] if g], e['nodes']) for e in OSM if e['type'] == 'way' and e.get('geometry')}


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


outline = lambda i, off=0.15: thin(clip(WAYS[i][1][:-1]), off)
inside = lambda p: X0 < p[0] < X1 and BACK < p[1] < FRONT

# The tracks on the block, and each platform track's own way from the hall to the bridge.
RAIL = {i: w for i, w in WAYS.items() if w[0].get('railway') == 'rail'}
tracks = [thin(l, 0.03, False) for l in (cut(w[1]) for w in RAIL.values()) if len(l) > 1 and math.dist(l[0], l[-1]) > 0.3]
AT, NEXT = {}, {}
for t, l, n in RAIL.values():
    AT.update(zip(n, l))
    for a, b in zip(n, n[1:]):
        NEXT.setdefault(a, set()).add(b)
        NEXT.setdefault(b, set()).add(a)


def bend(a, b, c):
    u, v = (math.atan2(q[1] - p[1], q[0] - p[0]) for p, q in ((AT[a], AT[b]), (AT[b], AT[c])))
    return abs(math.atan2(math.sin(v - u), math.cos(v - u)))


def run(a, b, done):
    """The shortest way over the switches that starts from a to b, with no sharp turn."""
    heap, seen = [(0, (a, b))], set()
    while heap:
        far, way = heapq.heappop(heap)
        p, q = way[-2:]
        if done(AT[q]):
            return list(way)
        if (p, q) in seen:
            continue
        seen.add((p, q))
        for r in NEXT[q]:
            if r != p and bend(p, q, r) < 0.35:
                heapq.heappush(heap, (far + math.dist(AT[q], AT[r]), way + (r,)))
    raise SystemExit(f'no way from {AT[a]}')


def clear(line, lines, least):
    """Moves the edge of a platform to its place beside the tracks: the map puts some of it too near."""
    out = []
    for a, b in zip(line, line[1:] + line[:1]):
        n = max(1, math.ceil(math.dist(a, b) / 3))
        out += [tuple(p + (q - p) * i / n for p, q in zip(a, b)) for i in range(n)]
    for _ in range(3):
        for i, p in enumerate(out):
            near = []
            for l in lines:
                for a, b in zip(l, l[1:]):
                    d = [b[0] - a[0], b[1] - a[1]]
                    s = min(1, max(0, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / max(1e-9, d[0] ** 2 + d[1] ** 2)))
                    near.append((math.dist(p, q := (a[0] + d[0] * s, a[1] + d[1] * s)), q))
            far, q = min(near)
            if far < least:
                p = tuple(v + (u - v) * least / max(far, 0.01) for u, v in zip(p, q))
                out[i] = p
    return thin(clip(out), 0.04)


gates = sorted({(a, b) for a in NEXT for b in NEXT[a] if AT[a][1] > FRONT >= AT[b][1]}, key=lambda g: -AT[g[1]][0])
runs = []
for a, b in gates:
    south = run(a, b, lambda p: p[0] < -420)
    north = run(b, a, lambda p: p[1] > 330)
    runs.append(thin([AT[n] for n in reversed(north[2:])] + [AT[n] for n in south], 0.03, False))

# The platforms: rings from the pieces of each relation, and the wells of their stairs.
platforms, wells = [], []
for e in OSM:
    if e['type'] == 'relation' and e.get('tags', {}).get('railway') == 'platform':
        pieces = [[at(g) for g in m['geometry'] if g] for m in e['members'] if m['role'] == 'outer']
        ring = pieces.pop(0)
        while pieces:
            i = min(range(len(pieces)), key=lambda i: min(math.dist(ring[-1], pieces[i][0]), math.dist(ring[-1], pieces[i][-1])))
            p = pieces.pop(i)
            ring += p[1:] if math.dist(ring[-1], p[0]) < math.dist(ring[-1], p[-1]) else p[-2::-1]
        platforms.append((e['tags'].get('ref', ''), float(e['tags']['height']), clear(thin(clip(ring), 0.05), tracks, 1.62)))
        wells += [thin([at(g) for g in m['geometry']], 0.1) for m in e['members'] if m['role'] == 'inner' and all(inside(at(g)) for g in m['geometry'])]
platforms.sort(key=lambda p: int(p[0].split(';')[0]))
wells = [w for w in wells if len(w) > 3]

# The viaduct in two outlines. A slit lies between them on the map, with a track over it: a third piece fills it.
def within(p, line):
    return sum((a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0] for a, b in zip(line, line[1:] + line[:1])) % 2


deck = [outline(4532023, 0.1), outline(191250682)]
slit = max(([p for a, b in zip(l, l[1:]) for i in range(20) if (p := tuple(u + (v - u) * i / 20 for u, v in zip(a, b)))[0] > -262 and p[1] < FRONT - 1 and not any(within(p, d) for d in deck)] for l in tracks), key=len)
(a, b) = slit[0], slit[-1]
u = [(b[0] - a[0]) / math.dist(a, b), (b[1] - a[1]) / math.dist(a, b)]
a, b = (a[0] - u[0] * 6, a[1] - u[1] * 6), (b[0] + u[0] * 6, b[1] + u[1] * 6)
deck.append([(p[0] - u[1] * s, p[1] + u[0] * s) for p, s in ((a, -2.6), (b, -2.6), (b, 2.6), (a, 2.6))])

# The Stadtbahn: its tracks, a little past the block, and its two platforms.
city = [thin(l, 0.05, False) for l in (cut(w[1], X0 - 4, X1 + 4, BACK - 4, FRONT + 4) for w in WAYS.values() if w[0].get('railway') == 'light_rail') if len(l) > 1]

# The streets: name, width and middle. The road tunnel by the river shows only its mouth.
WIDE = {'primary': 7.5, 'secondary': 9, 'tertiary': 9, 'residential': 8, 'unclassified': 7, 'service': 5}
roads = []
for i, (t, l, n) in WAYS.items():
    kind = t.get('highway')
    if kind not in WIDE or t.get('service') == 'parking_aisle' or t.get('name') == 'Parkhaus am Dom' or 'indoor' in t:
        continue
    deep = t.get('name') == 'Rheinufertunnel' and t.get('layer') == '-2'
    if t.get('layer') == '-2' and not deep or kind == 'service' and (t.get('layer') == '-1' or t.get('tunnel') == 'yes'):
        continue
    l = cut(l, X0 - 2, X1 + 12, -76 if deep else BACK - 12, FRONT + 12)
    if len(l) > 1 and sum(math.dist(a, b) for a, b in zip(l, l[1:])) > 2:
        roads.append((t.get('name', ''), WIDE[kind], thin(l, 0.08, False)))

HOUSES = [
    # way, name, foot, top, kind, tone
    (328470779, 'Deichmannhaus', 0, 24, 'right', 'pale'), (27274443, 'office', 0, 27, 'right', 'pale'),
    (176438290, 'station wing', 0, 14, 'solid', 'pale'), (176438284, 'old waiting room', 0, 9, 'solid', 'wall'),
    (16367389, 'theatre tent', 0, 20, 'front', 'blue'),
    (10154135, 'museum', 0, 17, 'back', 'zinc'), (27567143, 'museum workshop', 0, 13, 'back', 'zinc'),
    (207377050, 'sacristy', 0, 16, 'back', 'wall'), (38578888, 'treasury', 0, 12.5, 'back', 'black'), (33175188, 'cathedral shop', 5, 9, 'back', 'pale'),
]
houses = [(name, low, high, kind, tone, outline(i, 0.3)) for i, name, low, high, kind, tone in HOUSES]
sheds = [thin(l[:-1], 0.2) for t, l, n in WAYS.values() if t.get('building') and all(X0 < p[0] < -268 and BACK < p[1] < FRONT for p in l)]
lots = [outline(i) for i in (31509029, 23562438, 1548125067, 1510675917)]
lawns = [outline(i) for i in (38589965, 980237191, 980237192, 4532046)]
bank = sorted(cut(WAYS[402387185][1], X0, X1, BACK, FRONT), key=lambda p: p[1])
kings = [at(e) for e in OSM if e['type'] == 'node' and e.get('tags', {}).get('statue') == 'equestrian']
trees = sorted(p for p in (at(e) for e in OSM if e['type'] == 'node' and e.get('tags', {}).get('natural') == 'tree') if X0 + 1 < p[0] < X1 - 1 and BACK + 1 < p[1] < FRONT - 1)

num = lambda v, d=1: '%g' % (round(v, d) + 0)
ln = lambda l, d=1: '[' + ', '.join('[' + ', '.join(num(v, d) for v in p) + ']' for p in l) + ']'
out = ['// The place on the map, in metres: x to the west, z to the north. No three.js here.',
       '// Written by bake/cologne.py. Do not edit it by hand.',
       '// OpenStreetMap contributors (ODbL).',
       "import type { Point } from '../lines.ts';",
       '/** The block on the map. */',
       f'export const BLOCK = {{ x0: {X0}, x1: {X1}, back: {BACK}, front: {FRONT} }};',
       '/** The middle of each piece of track. */',
       'export const TRACKS: Point[][] = [', *(f'  {ln(l, 2)},' for l in tracks), '];',
       '/** One way for each of the platform tracks 1 to 11: from the north, through the hall, to the bridge. */',
       'export const RUNS: Point[][] = [', *(f'  {ln(l, 2)},' for l in runs), '];',
       '/** The platforms: their tracks, how high they stand over the rails, and their outline. */',
       'export const PLATFORMS: { tracks: string; high: number; line: Point[] }[] = [', *(f"  {{ tracks: '{r}', high: {h}, line: {ln(l, 2)} }}," for r, h, l in platforms), '];',
       '/** The wells of the stairs in the platforms. */', f'export const WELLS: Point[][] = [{", ".join(map(ln, wells))}];',
       '/** The tracks of the Stadtbahn, a little past the block. */', 'export const CITY: Point[][] = [', *(f'  {ln(l, 2)},' for l in city), '];',
       '/** Its two platforms. They run on past the block. */', f'export const STOPS: Point[][] = [{ln(clear(outline(119317753), city, 1.45), 2)}, {ln(clear(outline(119317771), city, 1.45), 2)}];',
       '/** The streets: their width and their middle. */',
       'export const ROADS: { name: string; wide: number; line: Point[] }[] = [', *(f"  {{ name: '{n}', wide: {w}, line: {ln(l)} }}," for n, w, l in roads), '];',
       '/** The viaduct that carries the tracks: the station, then the curve, then a slit between the two. */', f'export const DECK: Point[][] = [{", ".join(map(ln, deck))}];',
       '/** The terrace round the cathedral, the squares behind it, and the walk beside the tracks. */',
       f'export const TERRACE: Point[][] = [{", ".join(ln(outline(i, 0.3)) for i in (18639364, 24592958, 232024442, 10154138, 15993541, 9807548, 685385299, 329041019))}];',
       '/** The wide stairs from the square to the terrace. */', f'export const STEPS: Point[] = {ln(outline(1424827997, 0.4))};',
       '/** The grass: the graveyard behind the choir first, then the strips by the river and the garden. */', f'export const LAWNS: Point[][] = [{", ".join(ln(l) for l in lawns)}];',
       '/** The car parks. */', f'export const LOTS: Point[][] = [{", ".join(ln(l) for l in lots)}];',
       '/** The old hall, whole: the two corners of its south end, then those of its north end. */', f'export const HALL: Point[] = {ln([WAYS[461757215][1][k] for k in (2, 3, 0, 1)])};',
       '/** All the roofs beside and behind it. */', f'export const ROOFS: Point[] = {ln(outline(461757217))};',
       '/** The roof of the S-Bahn\'s platform. */', f'export const SIDE_ROOF: Point[] = {ln(outline(189870933))};',
       '/** The entrance hall. */', f'export const ENTRANCE: Point[] = {ln(outline(176438283, 0.4))};',
       '/** The houses: foot, top, how they open, and their grey. */',
       "export const HOUSES: { name: string; low: number; high: number; kind: 'solid' | 'back' | 'front' | 'right'; tone: 'pale' | 'wall' | 'zinc' | 'blue' | 'black'; line: Point[] }[] = [",
       *(f"  {{ name: '{n}', low: {a}, high: {b}, kind: '{k}', tone: '{t}', line: {ln(l)} }}," for n, a, b, k, t, l in houses), '];',
       '/** The small houses on the quay. */', f'export const SHEDS: Point[][] = [{", ".join(map(ln, sheds))}];',
       '/** The edge of the river, from the back to the front. */', f'export const BANK: Point[] = {ln(bank)};',
       '/** The two kings on horseback. */', f'export const KINGS: Point[] = {ln(kings)};',
       '/** The cathedral\'s outline on the ground. */', f'export const CATHEDRAL: Point[] = {ln(outline(4532022, 0.6))};',
       '/** The trees. */', f'export const TREES: Point[] = {ln(trees)};', '']
with open('transit/src/cologne/map.ts', 'w', encoding='utf-8') as f:
    f.write('\n'.join(out))
print(len(tracks), 'tracks,', len(runs), 'runs,', len(platforms), 'platforms,', len(wells), 'wells,', len(city), 'city tracks,', len(roads), 'roads,', len(trees), 'trees,', len(sheds), 'sheds')
