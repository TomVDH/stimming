"""The parked cars in Blender: three plain shapes with no make, seven cars, and a night of snow on each.
Run by build.py. The side views, the places and the snow's height are the toy's own (src/scene/cars.ts,
src/scene/street.ts). The rear plates stay in the toy.
"""
import math

import bpy
from mathutils import Matrix, Vector

from model import UP, finish_snow, lump, rim, wob
from shop import Local, tube
from things import lathe, nut

# name, colour, roughness, wear, metal, snow
KINDS = [
    ('red', (.262, .017, .013), .33, .05, .08, 0),
    ('grey', (.120, .132, .146), .34, .05, .25, 0),
    ('navy', (.013, .028, .078), .32, .05, .10, 0),
    ('sand', (.278, .234, .157), .36, .05, .10, 0),
    ('green', (.017, .065, .041), .33, .05, .08, 0),
    ('black', (.012, .012, .013), .62, .10, 0, 0),
    ('chrome', (.215, .220, .226), .24, .08, .85, 0),
    ('glass', (.007, .008, .010), .09, 0, 0, 0),
    ('lens', (.400, .410, .425), .14, 0, 0, 0),
    ('tail', (.165, .006, .006), .16, 0, 0, 0),
    ('amber', (.640, .130, .010), .16, 0, 0, 0),
    ('tyre', (.010, .010, .011), .82, .12, 0, 0),
    ('rim', (.150, .155, .160), .42, .14, .35, 0),
    ('seal', (.007, .007, .008), .55, 0, 0, 0),
    ('snow', (.775, .810, .848), 1, 0, 0, 1),
]
RED, GREY, NAVY, SAND, GREEN, BLACK, CHROME, GLASS, LENS, TAIL, AMBER, TYRE, RIM, SEAL, SNOW = range(15)

SHAPES = {
    'sedan': dict(long=4.5, half=.87, axles=(.9, 3.5), wheel=.32, panes=((1.66, 2.5), (2.6, 3.46)), seams=(1.5, 2.55, 3.3),
                  belt=((0, .6), (.06, .7), (.3, .8), (1.1, .93), (1.5, .96), (3.4, 1), (3.75, 1.02), (4.2, 1), (4.42, .93), (4.5, .7)),
                  roof=((1.15, .92), (1.55, 1.13), (2.05, 1.38), (2.5, 1.45), (2.9, 1.43), (3.3, 1.31), (3.72, 1.06), (3.85, 1))),
    'hatch': dict(long=4, half=.85, axles=(.78, 3.3), wheel=.31, panes=((1.45, 2.25), (2.35, 3.2)), seams=(1.3, 2.3, 3.05),
                  belt=((0, .6), (.06, .72), (.28, .83), (.95, .97), (2.4, 1), (3.85, 1.03), (3.95, .95), (4, .72)),
                  roof=((.92, .95), (1.35, 1.2), (1.8, 1.45), (2.4, 1.53), (3.2, 1.49), (3.6, 1.36), (3.92, .98))),
    'tall': dict(long=4.5, half=.91, axles=(.88, 3.56), wheel=.36, panes=((1.6, 2.45), (2.55, 3.35), (3.46, 4.02)), seams=(1.42, 2.5, 3.38),
                 belt=((0, .74), (.06, .88), (.28, .99), (1.05, 1.1), (2.5, 1.13), (4.35, 1.15), (4.45, 1.08), (4.5, .8)),
                 roof=((1.02, 1.08), (1.45, 1.35), (1.92, 1.62), (2.5, 1.7), (3.7, 1.68), (4.1, 1.55), (4.42, 1.1))),
}
ROAD, ARCH, SILL = -.15, .07, .24
# x, z, turn, shape, paint, snow on the roof, seed, detail (2 near, 1 middle, 0 far), wipers up
TURN = math.pi / 2
CARS = [
    (4.5, -7.7, TURN, 'hatch', RED, .2, 1, 2, True),
    (-14.2, 4.5, 0, 'tall', GREY, .24, 2, 1, True),
    (4.5, -12.7, TURN, 'tall', NAVY, .26, 5, 1, False),
    (-19.4, 4.5, 0, 'sedan', NAVY, .2, 3, 0, False),
    (-24.6, 4.5, 0, 'hatch', SAND, .2, 4, 0, False),
    (4.5, -17.9, TURN, 'sedan', SAND, .2, 6, 0, False),
    (4.5, -23, TURN, 'hatch', GREEN, .2, 7, 0, False),
]


# --- The toy's own curves and noise ------------------------------------------
def smooth(a, b, v):
    t = min(1, max(0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


def hashed(x, z, seed):
    s = math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453
    return s - math.floor(s)


def grain(x, z, seed):
    i, j = math.floor(x), math.floor(z)
    u, v = smooth(0, 1, x - i), smooth(0, 1, z - j)
    a, b, c, d = hashed(i, j, seed), hashed(i + 1, j, seed), hashed(i, j + 1, seed), hashed(i + 1, j + 1, seed)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v


def line(pts):
    n = len(pts)
    d = [(b[1] - a[1]) / (b[0] - a[0]) for a, b in zip(pts, pts[1:])]
    m = [d[0] if i == 0 else d[-1] if i == n - 1 else 0 if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) for i in range(n)]

    def at(x):
        if x <= pts[0][0]:
            return pts[0][1]
        if x >= pts[-1][0]:
            return pts[-1][1]
        i = 0
        while x > pts[i + 1][0]:
            i += 1
        w = pts[i + 1][0] - pts[i][0]
        t = (x - pts[i][0]) / w
        a, b, c = t * t * (3 - 2 * t), t * (1 - t) * (1 - t), t * t * (t - 1)
        return pts[i][1] * (1 - a) + pts[i + 1][1] * a + (b * m[i] + c * m[i + 1]) * w

    return at


class Car:
    """One car's measures, all from its side view. u runs in metres from the nose."""

    def __init__(self, shape):
        s = SHAPES[shape]
        self.shape, self.long, self.half, self.axles, self.wheel, self.panes, self.seams = shape, s['long'], s['half'], s['axles'], s['wheel'], s['panes'], s['seams']
        self.belt, self.roof = line(s['belt']), line(s['roof'])
        self.r0, self.r1, self.peak = s['roof'][0][0], s['roof'][-1][0], max(y for _, y in s['roof'])
        self.full = self.peak - self.belt((self.r0 + self.r1) / 2)
        # The crease under the handles, and the rub strip.
        self.crease, self.rub = (.86 if shape == 'tall' else .755), (.62 if shape == 'tall' else .53)

    def at(self, u):
        return self.long / 2 - u

    def wide(self, u):
        return self.half * (1 - .2 * max(0, 1 - u / .6) ** 2.2 - .13 * max(0, 1 - (self.long - u) / .45) ** 2.2)

    def under(self, u):
        return max(SILL, *(self.wheel + math.sqrt(d) if d > 0 else 0 for d in ((self.wheel + ARCH) ** 2 - (u - a) ** 2 for a in self.axles)))

    def flank(self, u, y):
        return self.wide(u) * (1 - .075 * ((y - .62) / .4) ** 2)

    def side(self, u, y):
        """The real skin: the flank with its crease, its door gaps and the lips of its arches."""
        z = self.flank(u, y) + .007 * smooth(self.crease - .05, self.crease, y) * (1 - smooth(self.crease + .004, self.crease + .02, y))
        for a in self.axles:
            e = math.hypot(u - a, y - self.wheel) - self.wheel - ARCH
            z += .024 * math.exp(-(max(0, e) / .04) ** 2) * smooth(self.wheel - .16, self.wheel + .02, y)
        for q in self.seams:
            z -= .013 * math.exp(-((u - q) / .0032) ** 2)
        return z

    def tall(self, u):
        return max(0, self.roof(u) - self.belt(u))

    def brow(self, u):
        return self.flank(u, self.belt(u)) - .05 - .2 * self.tall(u) / self.full


def grid(p, rows, pick):
    """A skin over rows of points. pick gives the surface of each cell; None leaves a hole."""
    n, k = len(rows), len(rows[0])
    verts = [Vector(q) for r in rows for q in r]
    cells = {}
    for i in range(n - 1):
        for j in range(k - 1):
            m = pick(i, j)
            if m is not None:
                cells.setdefault(m, []).append((i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j))
    # One set of points for all the surfaces: no crease where the paint meets the glass.
    at = len(p.v)
    p.v += [p.frame @ q for q in verts]
    for m, faces in cells.items():
        p.f += [tuple(at + i for i in f) for f in faces]
        p.m += [m] * len(faces)


def spots(lo, hi, n, marks):
    """Even stops from lo to hi, with the marks among them and none too close to a mark."""
    out = sorted(m for m in marks if lo <= m <= hi)
    for i in range(n + 1):
        t = i / n
        u = lo + (hi - lo) * (t - math.sin(t * math.tau) * .06)
        if all(abs(u - m) > .009 for m in out):
            out.append(u)
    return sorted(out)


def mirrored(x, half):
    return [Vector((x, y, z)) for z, y in half] + [Vector((x, y, -z)) for z, y in half[-2::-1]]


# --- The body ----------------------------------------------------------------
def body(p, c, mat, fine):
    n, sides, bend, top = (112, 20, 5, 5) if fine == 2 else (46, 9, 3, 3) if fine else (26, 5, 2, 2)
    gaps = [q + d for q in c.seams for d in ((-.012, -.004, 0, .004, .012) if fine else (-.01, 0, .01))]
    arches = [a + (c.wheel + ARCH) * math.cos(t * math.pi / 12) for a in c.axles for t in range(13)] if fine == 2 else []
    us = spots(0, c.long, n, gaps + arches)
    cells = 1 + sides + bend + top

    def half(u):
        high, r = c.belt(u), .06
        low = min(c.under(u), high - .12)
        # The sheet turns in under its edge.
        out = [(c.side(u, low) - .15, low + .012), (c.side(u, low) - .008, low)]
        for j in range(1, sides + 1):
            y = low + (high - r - low) * j / sides
            out.append((c.side(u, y), y))
        edge = c.side(u, high - r) - r
        out += [(edge + r * math.cos(a), high - r + r * math.sin(a)) for a in (j / bend * math.pi / 2 for j in range(1, bend + 1))]
        out += [(edge * k, high + .035 * (1 - k * k)) for k in (1 - j / top for j in range(1, top + 1))]
        return out

    rows = [mirrored(c.at(u), half(u)) for u in us]
    close = lambda row: [Vector((q.x, q.y, 0)) for q in row]
    last, m = 2 * cells - 1, len(us)

    def pick(i, j):
        k = min(j, last - j)
        return BLACK if k < 1 or (k < 2 and not 1 < i < m) else mat

    grid(p, [close(rows[0]), *rows, close(rows[-1])], pick)
    # The floor and the wells keep the light out.
    h = c.long / 2
    p.box((-h + .25, .18, -c.half + .2), (h - .25, .62, c.half - .2), BLACK, 0)
    for a in c.axles:
        p.box((c.at(a) - c.wheel - .1, .3, -c.half + .19), (c.at(a) + c.wheel + .1, c.wheel * 2 + .12, c.half - .19), BLACK, 0)


def cabin(p, c, mat, fine):
    n, bend, top = (56, 5, 5) if fine == 2 else (26, 3, 3) if fine else (15, 2, 2)
    ks = [0, .07, .105, .125, .3, .5, .7, .815, .835, .87, 1] if fine else [0, .1, .4, .7, .86, 1]
    marks = [v for a, b in c.panes for v in ((a - .018, a, a + .014, b - .014, b, b + .018) if fine else (a, b))]
    us = spots(c.r0, c.r1, n, marks)
    inside = lambda u, k: any(a < u < b for a, b in c.panes) and .1 < k < .84 and c.tall(u) > .16
    deep = lambda u, k: any(a + .012 < u < b - .012 for a, b in c.panes) and .12 < k < .82 and c.tall(u) > .16
    screen = lambda u: c.roof(u) < c.peak - .1 and c.tall(u) > .05

    def half(u):
        h, y0 = c.tall(u), c.belt(u) - .03
        z0, r = c.flank(u, c.belt(u)) - .05, .09 * min(1, h / .3)
        # The side glass sits behind its seal.
        out = [(z0 + (c.brow(u) - z0) * k + .012 * math.sin(k * math.pi) - (.011 if fine and deep(u, k) else 0), y0 + (h + .03 - r) * k) for k in ks]
        edge = c.brow(u) - r
        out += [(edge + r * math.cos(a), y0 + h + .03 - r + r * math.sin(a)) for a in (j / bend * math.pi / 2 for j in range(1, bend + 1))]
        out += [(edge * k, y0 + h + .03 + .03 * (1 - k * k) * min(1, h / .2)) for k in ([.965] if fine else []) + [1 - j / top for j in range(1, top + 1)]]
        return out

    size = len(ks) - 1 + bend + top + (1 if fine else 0)
    last = 2 * size - 1

    def pick(i, j):
        k, u = min(j, last - j), (us[i] + us[i + 1]) / 2
        if k < len(ks) - 1:
            v = (ks[k] + ks[k + 1]) / 2
            if deep(u, v):
                return GLASS
            return SEAL if inside(u, v) else mat
        if k >= len(ks) - 1 + bend and screen(u):
            return SEAL if fine and (k == len(ks) - 1 + bend or not screen(us[max(0, i - 1)]) or not screen(us[min(len(us) - 1, i + 2)])) else GLASS
        return mat

    grid(p, [mirrored(c.at(u), half(u)) for u in us], pick)
    if not fine:
        return
    for way in (-1, 1):
        # The rain gutter over the doors, and the bright strip under the glass.
        run = [u for u in us if c.tall(u) > .27]
        r = .09
        tube(p, [Vector((c.at(u), c.belt(u) + c.tall(u) - r + .012, way * (c.brow(u) + .004))) for u in run[::2]], .0075, CHROME if c.shape == 'sedan' else BLACK, 6 if fine == 2 else 4)
        run = [u for u in us if c.panes[0][0] - .06 < u < c.panes[-1][1] + .06]
        tube(p, [Vector((c.at(u), c.belt(u) + .004, way * (c.flank(u, c.belt(u)) - .046))) for u in run[::2]], .0065, CHROME, 6 if fine == 2 else 4)


# --- What is on it -----------------------------------------------------------
def along(c, u0, u1, y, off, n=14):
    """A line on the flank at one height, and the way out of it."""
    pts = [Vector((c.at(u), y(u) if callable(y) else y, 0)) for u in (u0 + (u1 - u0) * i / n for i in range(n + 1))]
    return pts, [u0 + (u1 - u0) * i / n for i in range(n + 1)]


def trim(p, c, fine):
    soft = 1 if fine else 0
    for way in (-1, 1):
        lo, hi = c.axles[0] + c.wheel + ARCH + .05, c.axles[1] - c.wheel - ARCH - .05
        stops = [lo, *(q for q in c.seams if lo < q < hi), hi]
        for a, b in zip(stops, stops[1:]):
            us = [a + .008 + (b - a - .016) * i / (8 if fine == 2 else 4) for i in range(9 if fine == 2 else 5)]
            for h, d, mat in ((.026, .013, BLACK), (.006, .0155, CHROME)) if fine else ((.024, .012, BLACK),):
                p.rings([[Vector((c.at(u), c.rub + dy, way * (c.flank(u, c.rub) + dz))) for dy, dz in ((-h, -.004), (-h * .8, d), (h * .8, d), (h, -.004))] for u in us], mat)
        # The sill's edge: the gap under the doors.
        us = [c.seams[0] + (min(c.seams[-1], hi) - c.seams[0]) * i / 10 for i in range(11)]
        if fine:
            tube(p, [Vector((c.at(u), .325, way * (c.flank(u, .325) + .0005))) for u in us], .0045, SEAL, 4)
        for q in c.seams[1:]:
            y = c.belt(q) - .145
            u = q - .14
            z = way * c.side(u, y)
            p.box((c.at(u) - .098, y - .027, min(z, z + way * .005)), (c.at(u) + .098, y + .027, max(z, z + way * .005)), SEAL, 0)
            p.box((c.at(u) - .084, y - .009, min(z, z + way * .024)), (c.at(u) + .084, y + .019, max(z, z + way * .024)), CHROME, .006 * soft)
            if fine == 2:
                lathe(p, (c.at(u) - .118, y - .002, z), (0, 0, way), [(.012, 0), (.012, .003), (.008, .004)], CHROME, 10)
        # The markers bend with the wings.
        for u, mat in ((.305, AMBER), (c.long - .236, TAIL)):
            y = c.belt(u) - .22
            cut = lambda w, h, a, b, m: p.rings([[Vector((c.at(q), y + dy, way * (c.flank(q, y) + dz))) for dy, dz in ((-h, a), (-h, b), (h, b), (h, a))] for q in (u - w + 2 * w * i / 4 for i in range(5))], m)
            cut(.073, .03, -.004, .009, SEAL)
            cut(.062, .021, 0, .0135, mat)
        # The mirror: a wind-shaped shell on a black foot, with its glass to the rear.
        u = c.panes[0][0] + .02
        m = Vector((c.at(u), c.belt(u) + .09, way * (c.flank(u, c.belt(u)) + .085)))
        k = 16 if fine == 2 else 10 if fine else 6
        p.rings([[m + Vector((dx, .062 * s * math.sin(a), .096 * s * math.cos(a) * abs(math.cos(a)) ** -.25 if abs(math.cos(a)) > 1e-6 else 0)) for a in (j * math.tau / k + .01 for j in range(k))]
                 for dx, s in ((.075, .25), (.068, .55), (.045, .82), (.01, .98), (-.03, 1), (-.036, .97))], c.paint)
        if fine:
            p.rings([[m + Vector((-.0365, .052 * math.sin(a), .083 * math.cos(a))) for a in (j * math.tau / 16 for j in range(16))], [m + Vector((-.038, .05 * math.sin(a), .081 * math.cos(a))) for a in (j * math.tau / 16 for j in range(16))]], GLASS)
        p.box((m.x - .03, m.y - .075, min(m.z - way * .15, m.z - way * .02)), (m.x + .032, m.y - .035, max(m.z - way * .15, m.z - way * .02)), BLACK, .008 * soft)
    if fine:
        # The fuel door, the aerial and the exhaust.
        u, y = c.axles[1] + .06, c.crease + .03
        ring = [(u + .075 * math.copysign(min(1, abs(math.cos(a)) * 1.25), math.cos(a)), y + .075 * math.copysign(min(1, abs(math.sin(a)) * 1.25), math.sin(a))) for a in (j * math.tau / 24 for j in range(25))]
        tube(p, [Vector((c.at(q), h, c.side(q, h) + .0012)) for q, h in ring], .0035, SEAL, 4)
        foot = Vector((c.at(.98), c.belt(.98) - .01, -(c.flank(.98, c.belt(.98)) - .1)))
        lathe(p, foot, (-.25, 1, 0), [(.016, 0), (.012, .02), (.0035, .025), (.0025, .4), (.0018, .86), (.004, .862), (.004, .87)], CHROME, 6)
        lathe(p, (-c.long / 2 + .22, .235, -.46), (-1, .02, 0), [(.024, 0), (.024, .24), (.019, .24), (.019, .1)], BLACK, 12)


def ribbed(p, x, way, y0, y1, z0, z1, deep, ribs, mat, turn='z'):
    """A moulded lens. Its ribs run up, or across with turn y."""
    n = max(2, ribs * (4 if ribs > 2 else 2))
    rows = []
    for i in range(n + 1):
        t = i / n
        out = deep * (1 - (2 * t - 1) ** 8) + .0035 * (1 - math.cos(t * ribs * math.tau)) / 2
        a = (y0, y1) if turn == 'z' else (z0, z1)
        s = (z0 + (z1 - z0) * t) if turn == 'z' else (y0 + (y1 - y0) * t)
        ring = []
        for v, d in ((a[0], 0), (a[0] + .006, out), (a[1] - .006, out), (a[1], 0)):
            ring.append(Vector((x + way * d, v, s)) if turn == 'z' else Vector((x + way * d, s, v)))
        rows.append(ring)
    p.rings(rows, mat)


def bumper(p, c, way, fine):
    """A bright bar with a rubber face that wraps round to the wheels. way 1 is the nose."""
    lift = .12 * (1 if way > 0 else .8) if c.shape == 'tall' else 0
    y = (.352 if way > 0 else .392) + lift
    far = lambda u: u if way > 0 else c.long - u
    # It ends before the arch.
    room = min(.47, (c.axles[0] if way > 0 else c.long - c.axles[1]) - c.wheel - ARCH - .03)
    near = [(room, 0), (room * .64, .004), (room * .34, .012), (room * .15, .03), (.0, .055), (-.045, .10), (-.068, .20), (-.076, .36), (-.079, .6)]
    line_ = []
    for u, tuck in near:
        w = c.wide(far(max(u, 0))) + .028
        line_.append((way * (c.long / 2 - u), w - (w * tuck if u > 0 else (c.wide(far(0)) + .028) * tuck)))
    right = [Vector((x, y, z)) for x, z in line_]
    pts = right + [Vector((q.x, q.y, -q.z)) for q in right[::-1]]
    pts = [q for i, q in enumerate(pts) if i == 0 or (q - pts[i - 1]).length > 1e-4]
    sides = []
    for i in range(len(pts)):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        o = Vector((t.z, 0, -t.x))
        sides.append(o if o.dot(Vector((way, 0, 0))) > -.2 and o.dot(pts[i] - Vector((0, y, 0))) > 0 else -o)
    bar = [(-.05, -.058), (.002, -.062), (.012, -.05), (.014, -.02), (.014, .022), (.012, .05), (.002, .06), (-.05, .056)]
    p.sweep(pts, sides, bar if fine else bar[1:7:2], CHROME)
    p.sweep(pts, sides, [(.008, -.021), (.024, -.017), (.024, .017), (.008, .021)], BLACK)
    # The apron under it.
    p.sweep(pts[2:-2], sides[2:-2], [(-.09, -.165), (-.024, -.165), (-.008, -.05), (-.09, -.05)], BLACK)
    if fine:
        for s in (-1, 1):
            x = way * (c.long / 2 + .098)
            p.box((min(x, x - way * .05), y - .085, s * .33 - .032), (max(x, x - way * .05), y + .085, s * .33 + .032), BLACK, .012)


def nose(p, c, fine):
    soft = 1 if fine else 0
    x, lift = c.long / 2, .12 if c.shape == 'tall' else 0
    p.box((x - .04, .405 + lift, -.672), (x + .008, .598 + lift, .672), BLACK, .006 * soft)
    p.box((x - .04, .594 + lift, -.668), (x + .02, .611 + lift, .668), CHROME, .004 * soft)
    # The grille: thin bars over a dark hole.
    bars = 7 if fine == 2 else 5 if fine else 4
    for i in range(bars):
        y = .424 + lift + .158 * i / (bars - 1)
        p.box((x, y - .0042, -.315), (x + .021, y + .0042, .315), CHROME if c.shape != 'hatch' else BLACK, .0015 if fine == 2 else 0)
    if fine == 2:
        for i in range(-3, 4):
            p.box((x, .42 + lift, i * .098 - .002), (x + .014, .588 + lift, i * .098 + .002), BLACK, 0)
        for y0, y1 in ((.412, .42), (.584, .592)):
            p.box((x, y0 + lift, -.322), (x + .025, y1 + lift, .322), CHROME, .002)
    for s in (-1, 1):
        z = s * .477
        if c.shape == 'hatch':
            p.box((x - .01, .425, z - .132), (x + .018, .583, z + .132), CHROME, .006 * soft)
            ribbed(p, x + .012, 1, .436, .572, z - .12, z + .12, .02, 9 if fine == 2 else 4, LENS)
        else:
            for o in (-.0735, .0735):
                q = (x + .002, .504 + lift, z + o)
                lathe(p, q, (1, 0, 0), [(.0715, 0), (.0715, .022), (.066, .028), (.0605, .02)], CHROME, 24 if fine == 2 else 16 if fine else 10)
                lathe(p, q, (1, 0, 0), [(.061, .016), (.058, .026), (.044, .034), (.022, .039), (0, .0405)], LENS, 24 if fine == 2 else 16 if fine else 10)
        # The corner lamp follows the wing round.
        ys = (.443 + lift, .565 + lift)
        us = [0, .004, .02, .05, .09]
        rows = [[Vector((x - u + (.022 if u == 0 else .012 if u < .01 else .004), y, s * (c.wide(u) - (.075 if u == 0 else .02 if u < .01 else -.006)))) for y in ys] for u in us]
        back = [[Vector((q.x - .03, q.y, q.z - s * .012)) for q in r] for r in rows]
        p.rings([[r[0], r[1], b[1], b[0]] for r, b in zip(rows, back)], AMBER)


def rear(p, c, fine):
    soft = 1 if fine else 0
    x, lift = -c.long / 2, .12 * .8 if c.shape == 'tall' else 0
    # The plate's recess and its lamp. The toy hangs the printed plate in it.
    p.box((x - .024, .541 + lift, -.18), (x + .01, .733 + lift, .18), BLACK, .006 * soft)
    p.box((x - .05, .747 + lift, -.105), (x + .01, .782 + lift, .105), CHROME, .01 * soft)
    if fine:
        p.box((x - .053, .752 + lift, -.06), (x - .044, .757 + lift, .06), LENS, 0)
        for s in (-1, 1) if fine == 2 else ():
            nut(p, (x - .031, .636 + lift, s * .162), (-1, 0, 0), .006, .005, CHROME)
        # The lid's gap runs down beside the lamps and across over the bumper.
        run = [(.86, .285), (.80, .275), (.60, .275), (.492, .27), (.478, .25)]
        y = lambda v: min(v + lift, c.belt(c.long) + .02)
        for s in (-1, 1):
            tube(p, [Vector((x - .001, y(v), s * w)) for v, w in run[1:]] + [Vector((x - .001, .478 + lift, 0))], .0042, SEAL, 4)
        lathe(p, (x - .002, .80 + lift - .012, .0), (-1, 0, 0), [(.013, 0), (.013, .005), (.009, .007)], CHROME, 12)
    for s in (-1, 1):
        z = s * .477
        p.box((x - .02, .565 + lift, z - .167), (x + .01, .764 + lift, z + .167), SEAL, .006 * soft)
        inner, outer = z - s * .153, z + s * .153
        cuts = [inner, inner + s * .058, inner + s * .232, outer]
        for a, b, mat in zip(cuts, cuts[1:], (LENS, TAIL, AMBER)):
            ribbed(p, x - .016, -1, .58 + lift, .75 + lift, min(a, b) + .002, max(a, b) - .002, .022, (2 if mat != TAIL else 5) if fine == 2 else (1 if mat != TAIL else 3) if fine else 1, mat)


def dish(p, c, axis, profile, mat, k):
    """A turned sheet with no lid."""
    o = Vector(axis)
    p.rings([[Vector(c) + o * s + Vector((math.cos(q), math.sin(q), 0)) * max(r, .0004) for q in (j * math.tau / k for j in range(k))] for r, s in profile], mat, caps=False)


def wheels(p, c, fine):
    r, k = c.wheel, (40, 22, 12)[2 - fine]
    for a in c.axles:
        for way in (-1, 1):
            o, out = Vector((c.at(a), r, way * (c.half - .125))), Vector((0, 0, way))
            tread = [(r * .985, -.076), (r, -.066), (r, -.036), (r - .008, -.033), (r - .008, -.027), (r, -.024), (r, .024), (r - .008, .027), (r - .008, .033), (r, .036), (r, .066), (r * .985, .076)] if fine == 2 else [(r, -.07), (r, .07)]
            lathe(p, o, out, [(r * .62, -.08), (r * .8, -.094), *tread, (r * .93, .09), (r * .86, .0955), (r * .845, .0925), (r * .76, .095), (r * .69, .087), (r * .655, .072), (r * .6, .05)], TYRE, k)
            rim_ = [(r * .672, .076), (r * .68, .088), (r * .655, .092), (r * .63, .082), (r * .60, .062)]
            if c.shape == 'hatch':
                # Five thick spokes over a dark drum.
                dish(p, o, out, [*rim_, (r * .585, .02)], RIM, k)
                dish(p, o, out, [(r * .59, .021), (0, .021)], BLACK, k)
                for i in range(5):
                    q = i * math.tau / 5 + a
                    d = Vector((math.cos(q), math.sin(q), 0))
                    t = Vector((-d.y, d.x, 0))
                    p.rings([[o + d * s + t * w * e + out * h for e, h in ((-1, .03), (-1, z - .008), (-.7, z), (.7, z), (1, z - .008), (1, .03))] for s, w, z in ((r * .1, .05, .082), (r * .3, .036, .076), (r * .5, .036, .07), (r * .61, .05, .072))], RIM)
                lathe(p, o, out, [(r * .2, .06), (r * .19, .084), (r * .12, .088), (r * .115, .097), (r * .09, .101), (0, .102)], RIM, k // 2)
                bolts, ring = 5, r * .155
            else:
                full = c.shape == 'sedan'
                dish(p, o, out, [*rim_, (r * .56, .05), (r * .44, .056 if not full else .082), (r * .34, .074 if not full else .092), (r * .24, .078 if not full else .094), (r * .2, .07 if not full else .09), (r * .17, .088 if not full else .096), (r * .12, .1), (0, .102)], RIM if not full else CHROME, k)
                holes = (12 if full else 8) if fine else 0
                for i in range(holes):
                    q = (i + .5) * math.tau / holes
                    d, t = Vector((math.cos(q), math.sin(q), 0)), Vector((-math.sin(q), math.cos(q), 0))
                    w, h = (r * .035, r * .1) if full else (r * .085, r * .05)
                    z = .072 if full else .058
                    p.rings([[o + d * (r * .5 + h * e * math.sin(b)) + t * w * e * math.cos(b) + out * z2 for b in (j * math.tau / 10 for j in range(10))] for e, z2 in ((1, z - .02), (1, z), (.9, z + .001))], BLACK)
                bolts, ring = 5, r * .2
            if fine == 2:
                for i in range(bolts):
                    q = i * math.tau / bolts + .3
                    nut(p, o + Vector((math.cos(q) * ring, math.sin(q) * ring, 0)) + out * .076, out, .0105, .02, CHROME)
                q = 1.9 + a
                lathe(p, o + Vector((math.cos(q), math.sin(q), 0)) * r * .57 + out * .062, out + Vector((math.cos(q), math.sin(q), 0)) * .5, [(.004, 0), (.004, .03), (.005, .031), (.005, .038)], BLACK, 6)


def wipers(p, c):
    """Up off the glass, so they do not freeze to it."""
    u = c.r0 + .12
    for z in (-.42, .12):
        foot = Vector((c.at(u), c.belt(u) + .01, z))
        d = Vector((math.sin(.35), math.cos(.35), 0))
        n = Vector((d.y, -d.x, 0))
        lathe(p, foot, UP, [(.018, -.01), (.018, .012), (.012, .02)], BLACK, 10)
        p.bar([foot, foot + d * .2, foot + d * .54 + n * .02], Vector((0, 0, 1)), .014, .007, BLACK)
        mid = foot + d * .53 + n * .034
        # The bridge, its two yokes and the blade.
        p.bar([mid - d * .15, mid + n * -.012, mid + d * .15], Vector((0, 0, 1)), .008, .006, BLACK)
        p.bar([mid - d * .26 + n * .016, mid + n * .01, mid + d * .26 + n * .016], Vector((0, 0, 1)), .006, .012, SEAL)


# --- The snow ----------------------------------------------------------------
def blanket(p, c, deep, seed, fine):
    a0, a1, L = .07, c.long - .07, c.long
    top = lambda u: max(c.belt(u), c.roof(u) if c.r0 < u < c.r1 else 0)
    soft = lambda f, u, by: sum(f(min(a1, max(a0, u + k / 3 * by))) for k in range(-3, 4)) / 7

    def cover(u):
        k = smooth(.1, .34, c.tall(min(c.r1, max(c.r0, u))))
        return (c.flank(u, c.belt(u)) - .03) * (1 - k) + (c.brow(u) + .035) * k

    def spot(t):
        u = a0 + (a1 - a0) * (t - math.sin(t * math.tau) * .07)
        end = (1 - abs(t * 2 - 1) ** 7) ** .5
        base = top(u)
        lift = max(soft(top, u, .3) - base, 0)
        thick = (deep * (.8 + .45 * grain(u * .9, seed, seed + 3)) + lift) * end
        w = soft(cover, u, .12) * (.965 + .05 * grain(u * 2.6, seed * 3, seed + 4))
        return u, end, base, thick, w

    nu, nv = (150, 56) if fine == 2 else (90, 34) if fine else (60, 24)
    kept = [spot(i / nu) for i in range(nu + 1)]

    def shape(s, t):
        u, end, base, thick, w = kept[round(s * nu)]
        q = -math.sin((1 - t * 2) * math.pi / 2)
        dome = max(0, 1 - abs(q) ** 4.5) ** .55
        # The edge breaks off in bites. More has slid off the side to the road.
        side = -1 if q < 0 else 1
        bite = max(0, wob(u * 1.9, side * 3 + seed, 1) + .35 * wob(u * 6, side * 5, seed) - .14) * (.2 if side > 0 else .13)
        bumps = (grain(u * 3.1, q * 2.2, seed + 5) - .5) * .045 + (grain(u * 7, q * 5, seed + 6) - .5) * .014
        return u, base - .03 - .05 * (1 - dome), w * (1 - bite * abs(q) ** 3) * q, (thick + .035 + bumps * end) * dome

    def over(s, t):
        u, y, z, _ = shape(s, t)
        return Vector((c.at(u), y, z))

    lump(p, over, nu, nv, lambda s, t: shape(s, t)[3], -.01)
    # The ledges under the side glass.
    for way in (-1, 1):
        for a, b in c.panes:
            high = .03 + .029 * grain(a, way, seed)
            lump(p, lambda s, t: Vector((c.at(a + (b - a) * s), c.belt(a + (b - a) * s) - .004, way * (c.flank(a + (b - a) * s, c.belt(a + (b - a) * s)) - .044 + .047 * (2 * t - 1)))), 26 if fine else 14, 6,
                 lambda s, t: high * (1 + .5 * wob(s * 4, a, way + seed)) * rim(s, t, .1, .5))
        u = c.panes[0][0] + .02
        m = Vector((c.at(u), c.belt(u) + .135, way * (c.flank(u, c.belt(u)) + .085)))
        lump(p, lambda s, t: m + Vector((.062 * (2 * s - 1), -.012, .094 * (2 * t - 1))), 12, 14, lambda s, t: .088 * rim(s, t, .5, .5))
    if not fine:
        return
    lift = .12 if c.shape == 'tall' else 0
    for way, y, x in ((1, .352 + lift + .056, c.long / 2 + .035), (-1, .392 + lift * .8 + .056, -c.long / 2 - .035)):
        for s0, s1 in ((-.72, -.17), (.14, .7)):
            lump(p, lambda s, t: Vector((x + .037 * (2 * t - 1) - way * .10 * max(0, abs(s0 + (s1 - s0) * s) - .5) ** 1.2, y, s0 + (s1 - s0) * s)), 34, 7,
                 lambda s, t: (.055 + .03 * wob(s * 3, way, seed)) * rim(s, t, .1, .5))
    for s in (-1, 1):
        lump(p, lambda a, t: Vector((-c.long / 2 - .008 + .03 * (2 * t - 1), .76 + lift * .8, s * .477 + .165 * (2 * a - 1))), 20, 6, lambda a, t: .042 * rim(a, t, .14, .5))


def snowed(name, jobs, voxel, faces):
    p = Local()
    for frame, c, deep, seed, fine in jobs:
        p.frame = frame
        blanket(p, c, deep, seed, fine)
    o = p.object(name, 180)
    print('raw', name, finish_snow(o, voxel, faces))
    return o


# --- All of them -------------------------------------------------------------
def build():
    metal, jobs, done = {}, [], {}
    for part in ('car', 'cars'):
        metal[part] = Local()
    for x, z, turn, shape, paint, deep, seed, fine, up in CARS:
        c = Car(shape)
        c.paint = paint
        p = metal['car' if fine == 2 else 'cars']
        p.frame = Matrix.Translation((x, ROAD, z)) @ Matrix.Rotation(turn, 4, 'Y')
        body(p, c, paint, fine)
        cabin(p, c, paint, fine)
        trim(p, c, fine)
        bumper(p, c, 1, fine)
        bumper(p, c, -1, fine)
        nose(p, c, fine)
        rear(p, c, fine)
        wheels(p, c, fine)
        if up:
            wipers(p, c)
        count = sum(len(f) - 2 for f in p.f)
        print('car', shape, fine, count - done.get(id(p), 0), 'tris')
        done[id(p)] = count
        jobs.append((p.frame.copy(), c, deep, seed, fine))
    out = [metal['cars'].object('cars', 48), snowed('carssnow', jobs[1:3], .013, 7000), snowed('farsnow', jobs[3:], .018, 7000),
           metal['car'].object('car', 36), snowed('carsnow', jobs[:1], .0085, 14000)]
    for o in out:
        o.data.calc_loop_triangles()
        print(o.name, len(o.data.vertices), 'verts', len(o.data.loop_triangles), 'tris')
    return out
