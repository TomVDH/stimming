# Writes transit/src/drive/map.ts: Commercial Drive from North Grandview Highway to William Street, in metres.
# x runs along the street to the north, and z to the east. The street's middle is z 0.
# Sources (not in git, eastvan/bake/raw/drive/): OpenStreetMap (ODbL), and City of Vancouver open data (Open Government Licence - Vancouver):
# contour lines 1 m apart, and the building footprints of 2009.
# Run from the repository's root: python3 -I transit/bake/drive.py
import json, math

RAW = 'eastvan/bake/raw/drive/'
SOUTH, NORTH = 49.26365, 49.27415
# The block reaches this far to both sides: the shops, and the lanes behind them.
SIDE = 60
# Grandview Park on the west side: from x to x. Its own trees stand behind the pavement.
PARK = (1050.3, 1141)
# From this x on, a house's height counts from the middle of its ground. The houses before it keep their look.
LEVEL = 262
# There some of the map's houses lie too far from their true place, against the city's outlines and Street View.
# Each row: from x to x, the side (-1 west, 1 east, 0 both), and how far its houses move in z.
MOVES = [(0, 262, 0, 1.4), (262, 311, -1, 1.4), (311, 366, -1, 2.3), (366, 411, -1, 2), (411, 452, -1, 2.7), (388, 452, 1, -2.2), (566, 640, -1, 1.5), (566, 655, 1, -1.3), (766, 803, 1, 0.6), (858, 938, 1, -0.5), (1011, 1035, 1, 0.4), (1125, 1136, 1, 0.5)]
# The city's outlines lie a little too far to the east and the south there.
CITY = (0.6, -0.5)
# Read from above and from Street View: a point in a house, its true outline or None, and its height or None.
DRAWN = [
    # The car repair: only its shed is a house. The yard before it lies under a canopy.
    ((441, -30), [(450.1, -37.4), (432.1, -37.4), (432.1, -20.9), (450.1, -20.9)], 8.2),
    # The grey house at East 4th has its corner cut off.
    ((380, -20), [(390, -43.2), (370.8, -43.2), (370.8, -14.2), (373.1, -11.9), (390, -11.9), (390, -28.3), (380.3, -28.4), (380.3, -34.1), (390, -34.1)], None),
    # A glass floor stands on this house since 2009.
    ((535, 20), None, 9.2),
    # The grey boards: read from Street View.
    ((528, -20), None, 14.2),
    # The grey green house at East 2nd has its corner cut off.
    ((580, 20), [(590.8, 11.8), (574.2, 11.9), (571.2, 14.9), (571.3, 29.4), (591, 29.3)], None),
    # The shopping centre: a round corner at each end, and the gate that stands back between them. Cars park behind it.
    ((730, -20), [(674.8, -42.9), (674.8, -18.6), (680.7, -12.6), (701.2, -12.6), (701.2, -17.2), (711, -17.2), (711, -12.6), (747.2, -12.6), (752.6, -18), (752.6, -42.9)], None),
    # The plant shop at Graveley: a low roof over the corner, and the brick house beside it.
    ((785, -20), [(791.9, -37.5), (781.8, -37.5), (781.8, -19), (774.6, -19), (774.6, -10.8), (791.9, -10.8)], None),
    # The long white house stands farther back than on the map.
    ((820, 30), [(804.3, 11.6), (841, 11.5), (841.1, 42), (804.5, 42.4)], None),
    # The house in the park has one low floor.
    ((1127, -23), None, 3),
    # The corner of William is cut where the strip ends.
    ((1160, 20), [(1154.6, 11.6), (1167.4, 11.6), (1167.4, 32), (1154.6, 32)], None),
]
# From East 2nd on: a point in a house, and how far its top stands over the pavement of the Drive. Read from the distances and the angles in Street View.
TOPS = [((575, -20), 6.2), ((586, -20), 5.7), ((600, -20), 8.3), ((615, -20), 5), ((630, -20), 6.5), ((730, -20), 8.1),
        ((580, 20), 8.8), ((596, 20), 5.9), ((610, 20), 8.6), ((626, 20), 12.4), ((637, 20), 7.9), ((647, 20), 12.2),
        ((679, 20), 6.4), ((688, 20), 6.4), ((698, 20), 9), ((708, 20), 6.2), ((718, 20), 6.2), ((728, 20), 13), ((738, 20), 12.6), ((748, 20), 5.4),
        ((785, -20), 2.9), ((796, -20), 7.8), ((806, -20), 5.2), ((821, -20), 7.7), ((831, -20), 9.4), ((840, -20), 6.8), ((849, -20), 8.2),
        ((880, -20), 7.1), ((890, -20), 5), ((900, -20), 9.2), ((909, -20), 8.6), ((926, -20), 12.3),
        ((779, 20), 12.2), ((789, 20), 6.9), ((799, 20), 8.1), ((820, 30), 4.8), ((867, 13), 8), ((885, 20), 8.2), ((899, 20), 9.9), ((908, 20), 6.3), ((920, 20), 5.9), ((931, 20), 9.9),
        ((970, -20), 9.6), ((1000, -20), 6.3), ((1019, -20), 4.1), ((1029, -20), 6.7), ((1160, -20), 4.5),
        ((960, 20), 4.9), ((980, 20), 8.5), ((1000, 20), 8.5), ((1015, 15), 4.2), ((1027, 20), 11.7), ((1075, 20), 11.5), ((1100, 20), 4.7), ((1115, 20), 5.6), ((1130, 20), 5.2), ((1160, 20), 6)]
# A house whose middle lies farther out than this belongs to the next street.
NEAR = 52
KX, KY = 111320 * math.cos(math.radians((SOUTH + NORTH) / 2)), 111195

els = {}
halts = []
with open(RAW + 'osm.json', encoding='utf-8') as f:
    for e in json.load(f)['elements']:
        if e.get('tags', {}).get('highway') == 'bus_stop':
            halts.append((e['lat'], e['lon']))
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


def city(name):
    with open(RAW + name + '.geojson', encoding='utf-8') as f:
        return json.load(f)['features']


# The land. Height 0 is this many metres over the sea, a little under the lowest land of the strip.
ZERO = 28
points = {}
for q in city('contours'):
    g = q['geometry']
    for l in g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]:
        for a, b in zip(l, l[1:]):
            a, b = at((a[1], a[0])), at((b[1], b[0]))
            n = max(1, int(math.dist(a, b) // 2))
            for i in range(n):
                x, z = a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n
                if -100 < x < LONG + 130 and abs(z) < 150:
                    points.setdefault(q['properties']['elevation'], []).append((x, z))


def land(x, z):
    """The height between the two nearest contour lines."""
    # South of the strip lies the railway's trench. The street crosses it on a bridge, level.
    x = max(x, 14)
    near = sorted((min((p[0] - x) ** 2 + (p[1] - z) ** 2 for p in l), e) for e, l in points.items())
    (r1, e1), (r2, e2) = near[0], next(q for q in near[1:] if abs(q[1] - near[0][1]) == 1)
    r1, r2 = math.sqrt(r1), math.sqrt(r2)
    # The bank of the trench in the south-west corner belongs to the next place.
    return max((e1 * r2 + e2 * r1) / (r1 + r2) - ZERO, 1)


# The street is level across. The land beside it goes over to the contour lines.
STEP, ROWS = 10, (-60, -48, -36, -24, -12, 12, 24, 36, 48, 60)
xs = range(-50, LONG + 60, STEP)
rough = {z: [land(x, z) for x in xs] for z in (*ROWS, -6, 0, 6)}
soft = lambda v: [sum(w * v[min(max(i + d, 0), len(v) - 1)] for d, w in ((-2, 1), (-1, 2), (0, 3), (1, 2), (2, 1))) / 9 for i in range(len(v))]
street = soft(soft([sum(rough[z][i] for z in (-6, 0, 6)) / 3 for i in range(len(xs))]))
grid = [street if abs(z) == 12 else soft(rough[z]) for z in ROWS]


def within(p, line):
    odd = False
    for a, b in zip(line, line[1:] + line[:1]):
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]:
            odd = not odd
    return odd


def level(x, z):
    """The ground at a place, between the points of the grid."""
    u = (x - xs[0]) / STEP
    i, k = int(u), max(1, next((j for j, v in enumerate(ROWS) if v >= z), len(ROWS) - 1))
    t = min(1, max(0, (z - ROWS[k - 1]) / (ROWS[k] - ROWS[k - 1])))
    a, b = (grid[r][i] * (1 - u + i) + grid[r][i + 1] * (u - i) for r in (k - 1, k))
    return a * (1 - t) + b * t


# The city's houses of 2009: outline and height over the ground.
move = lambda l: [(p[0] + CITY[0], p[1] + CITY[1]) for p in l]
roofs = [(move([at((p[1], p[0])) for p in ring[:-1]]), q['properties']['hgt_agl'], q['properties']) for q in city('buildings') if q['properties']['hgt_agl']
         for ring in ([q['geometry']['coordinates'][0]] if q['geometry']['type'] == 'Polygon' else [g[0] for g in q['geometry']['coordinates']])]


def measured(line):
    """The height of the city's houses on an outline, or None when they fill less than half of it."""
    x0, x1, z0, z1 = min(p[0] for p in line), max(p[0] for p in line), min(p[1] for p in line), max(p[1] for p in line)
    own = [r for r in roofs if min(p[0] for p in r[0]) < x1 and max(p[0] for p in r[0]) > x0 and min(p[1] for p in r[0]) < z1 and max(p[1] for p in r[0]) > z0]
    spots = [p for i in range(12) for j in range(12) if within(p := (x0 + (x1 - x0) * (i + 0.5) / 12, z0 + (z1 - z0) * (j + 0.5) / 12), line)]
    hits = [h for p in spots for l, h, _ in own if within(p, l)]
    return sum(hits) / len(hits) if len(hits) > len(spots) / 2 else None


houses, real = [], 0
for i, (t, l) in sorted(els.items()):
    if 'building' not in t:
        continue
    line = [at(p) for p in (l[:-1] if l[0] == l[-1] else l)]
    x, z = (sum(p[j] for p in line) / len(line) for j in (0, 1))
    # A row with a side moves only the houses at the Drive.
    z += (by := sum(dz for a, b, side, dz in MOVES if a <= x < b and (not side or side * z > 0 and min(abs(p[1]) for p in line) < 16)))
    line = [(p[0], p[1] + by) for p in line]
    drawn, own_high = next((d[1:] for d in DRAWN if within(d[0], line)), (None, None))
    line = drawn or line
    if not (0 < x < LONG and abs(z) < NEAR) or min(p[0] for p in line) < -0.5 or max(p[0] for p in line) > LONG - 0.5:
        continue
    line = [(max(p[0], 0.3), max(-SIDE + 0.5, min(SIDE - 0.5, p[1]))) for p in line]
    area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(line, line[1:] + line[:1]))) / 2
    if area < 12:
        continue
    known = t.get('height', '').split()[0] if t.get('height') else ''
    if top := next((h for p, h in TOPS if within(p, line)), None):
        own_high = top + level(x, 0) + 0.15 - min(level(*p) for p in line)
    if own_high:
        high = own_high
    elif known.replace('.', '').isdigit():
        high = float(known)
    elif (own := measured(line)) and int(t.get('building:levels') or 0) * 3 < own * 1.5:
        high = own
    # A house that is much higher now than in 2009 is a new one.
    elif t.get('building:levels', '').isdigit():
        high = int(t['building:levels']) * 3.4 + 1
    else:
        # A guess: a shed is low, a house or a shop has two floors.
        high = (3.2 if area < 45 else 7.8) + (i * 7919 % 100) / 100 * 1.4
        known = None
    # The city counts from the middle of the ground, and the model from its lowest point.
    if LEVEL <= x and not own_high:
        under = [level(*p) for p in line]
        high += sum(under) / len(under) - min(under)
    real += known is not None
    # A pitched roof covers one house of the city's, and the map may have it as two halves.
    pitched = next((q for q in roofs if q[2]['rooftype'] == 'Pitched' and within((x, z), q[0])), None)
    if pitched:
        house = (thin(pitched[0], 0.3), pitched[1], pitched[2]['med_slope'])
        if house not in houses:
            houses.append(house)
        continue
    houses.append((thin(line, 0.15), high, 0))

# The cross streets: where each meets the Drive, and how wide it is.
WIDE = {'East 1st Avenue': 15, 'East 4th Avenue': 7, 'North Grandview Highway': 7}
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
# North Grandview Highway meets the Drive at an angle. Its corners are read from above: from x to x on the west and the east side.
OPEN = {'North Grandview Highway': {-1: (6, 27), 1: (-10, 9)}}
# The crossings with painted lines, each as the line that one walks.
zebras = [[at(p) for p in l] for t, l in els.values() if t.get('footway') == 'crossing' and t.get('crossing:markings', '').split(';')[0] == 'lines']
zebras = sorted([l if l[0][0] + l[0][1] < l[-1][0] + l[-1][1] else l[::-1] for l in zebras if any(-5 < x < LONG and abs(z) < 20 for x, z in l)])
cross = sorted((mean([mean(v) for v in s.values()]), name, s) for name, s in streets.items())
# The bus stops on the Drive. The one at the end of a side belongs to the next street.
halts = sorted((x, 1 if z > 0 else -1) for x, z in map(at, halts) if 0 < x < LONG and abs(z) < 16)
# The city's posts along the Drive carry the trolley wires. They lie this far to the east against the kerbs, on both sides.
POSTS = 1.2
# None stands on the road, which gets narrower to the north and is not drawn so yet.
posts = sorted((x, math.copysign(max(abs(z - POSTS), 8.3), z)) for x, z in (at((q['geometry']['coordinates'][1], q['geometry']['coordinates'][0])) for q in city('poles')) if -50 < x < LONG + 50 and abs(z - POSTS) < 10.2)
# The city's other poles in the strip: beside the side streets, in the lanes and in the park. lamps.ts gives each its place beside the road.
side_posts = sorted((x, z - POSTS) for x, z in (at((q['geometry']['coordinates'][1], q['geometry']['coordinates'][0])) for q in city('poles')) if 0 < x < LONG and 10.2 <= abs(z - POSTS) < SIDE - 1)
# The city's street trees: place, height and shape. They need the same move as the posts.
SHAPES = {'column': ('DAWYCK', 'BOWHALL', 'PILLAR', 'PYRAMIDAL', 'COLUMN', 'FASTIGIATE', 'ARMSTRONG'), 'spread': ('CHERRY', 'PLUM', 'CRABAPPLE', 'MAGNOLIA', 'IRONWOOD', 'SNOWBELL', 'DOGWOOD', 'JAPANESE MAPLE'),
          'cone': ('CEDAR', 'FIR', 'PINE', 'SPRUCE', 'CYPRESS'), 'gold': ('LINDEN', 'GOLDEN')}
trees = []
for q in city('trees'):
    if q['geometry']:
        x, z = at((q['geometry']['coordinates'][1], q['geometry']['coordinates'][0]))
        z -= POSTS
        name = q['properties']['common_name'] or ''
        # In the park the trees at its two side streets stand behind the pavement.
        if PARK[0] < x < PARK[1] and z < -12.5:
            x = min(max(x, PARK[0] + 3.6), PARK[1] - 3.6)
        # On the Drive a tree stands between the kerb and the middle of the pavement.
        if PARK[0] < x < PARK[1] and -12.5 < z < -10.4:
            z = -12.7
        elif abs(z) < 12.5:
            z = math.copysign(min(max(abs(z), 8.7), 9.6), z)
        if 0.5 < x < LONG - 0.5 and abs(z) < SIDE - 1:
            trees.append((x, z, q['properties']['height_m'] or 6, next((k for k, v in SHAPES.items() if any(w in name for w in v)), 'round')))
trees.sort()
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
       '// OpenStreetMap contributors (ODbL). Contains information licensed under the Open Government Licence - Vancouver.',
       "import type { Point } from '../lines.ts';",
       '/** The strip on the map: North Grandview Highway lies at x 0, and William Street at the far end. */',
       f'export const BLOCK = {{ x0: 0, x1: {LONG}, back: {-SIDE}, front: {SIDE} }};',
       f'/** The land: heights over {ZERO} m above the sea, one row for each z, and one number each {STEP} m of x from the first one on. The street lies level from z -12 to 12. */',
       f'export const LAND = {{ x0: {xs[0]}, step: {STEP}, z: [{", ".join(map(str, ROWS))}], high: [',
       *('  [' + ', '.join(f'{v:.2f}' for v in l) + '],' for l in grid), '] };',
       '/** The cross streets: name, where each meets the Drive on its west and its east side, and its width. A side with no street has null. open is where the pavement stops, for a street at an angle. */',
       'export const CROSS: { name: string; west: number | null; east: number | null; wide: number; open?: { west: [number, number]; east: [number, number] } }[] = [']
opened = lambda name: f", open: {{ west: {list(OPEN[name][-1])}, east: {list(OPEN[name][1])} }}" if name in OPEN else ''
for x, name, s in cross:
    west, east = (num(mean(s[k])) if k in s else 'null' for k in (-1, 1))
    out.append(f"  {{ name: '{name}', west: {west}, east: {east}, wide: {WIDE.get(name, 9)}{opened(name)} }},")
out += ['];', '/** The crossings with painted lines, each as the line that one walks. */', f'export const ZEBRAS: Point[][] = [{", ".join(map(ln, zebras))}];',
        '/** The bus stops on the Drive: the place of the sign, and 1 on the east side or -1 on the west side. */', f'export const HALTS: [x: number, side: 1 | -1][] = [{", ".join(f"[{num(x)}, {k}]" for x, k in halts)}];',
        '/** The city\'s posts at the kerbs of the Drive. */', f'export const POSTS: Point[] = {ln(posts)};',
        '/** The city\'s other poles: beside the side streets, in the lanes and in the park, as the city has them. */', f'export const SIDE_POSTS: Point[] = {ln(side_posts)};',
        '/** The city\'s street trees: x, z, height and shape. gold is a round one with yellow leaves. */', "export const TREES: [x: number, z: number, high: number, kind: 'round' | 'gold' | 'column' | 'spread' | 'cone'][] = [", *('  ' + ', '.join(f"[{num(x)}, {num(z)}, {num(h)}, '{k}']" for x, z, h, k in trees[i:i + 8]) + ',' for i in range(0, len(trees), 8)), '];',
        '/** The lanes behind the shops. */', f'export const LANES: Point[][] = [{", ".join(map(ln, lanes))}];',
        f'/** The houses: outline and height over their ground. slope is that of a pitched roof, in degrees. {len(houses) - real} of the {len(houses)} heights are guesses. */', 'export const HOUSES: { line: Point[]; high: number; slope?: number }[] = [',
        *(f"  {{ line: {ln(l)}, high: {num(h)}{f', slope: {num(k)}' if k else ''} }}," for l, h, k in houses), '];', '']
import os
os.makedirs('transit/src/drive', exist_ok=True)
with open('transit/src/drive/map.ts', 'w', encoding='utf-8') as f:
    f.write('\n'.join(out))
print(f'{LONG} m, {len(houses)} houses ({real} with a known height), {len(cross)} streets, {len(lanes)} lanes; the street leaves its line by {off:.1f} m at most, turned {math.degrees(turn):.2f} degrees')
print('street', ' '.join(f'{x}:{v + ZERO:.1f}' for x, v in list(zip(xs, street))[::6]), '| least', round(min(map(min, grid)), 2), 'most', round(max(map(max, grid)), 2), '| steepest', round(max(abs(b - a) / STEP * 100 for a, b in zip(street, street[1:])), 1), '%')
