"""The street objects in Blender: lamps, trees, hydrant, parking signs, crates and bin bags, with their snow.
Run by build.py. Places and sizes are the toy's own (src/measures.ts, src/scene/things.ts). The lamp bowls
and the printed faces stay in the toy.
"""
import math
import random

import bpy
from mathutils import Matrix, Vector
from mathutils.geometry import tessellate_polygon

from model import UP, Part, finish_snow, lump, ridge, rim, wob
from shop import SIDE, Local, split, tube

# name, colour, roughness, wear, metal, snow
KINDS = [
    ('steel', (.135, .143, .150), .46, .30, .35, 0),
    ('iron', (.014, .015, .018), .50, .20, 0, 0),
    ('bark', (.046, .036, .029), .92, .95, 0, 0),
    ('hydrant', (.400, .018, .012), .36, .45, 0, 0),
    ('flag', (.900, .190, .016), .55, .15, 0, 0),
    ('plastic', (.017, .018, .022), .38, 0, 0, 0),
    ('red', (.400, .034, .024), .46, .22, 0, 0),
    ('blue', (.022, .112, .330), .46, .22, 0, 0),
    ('amber', (.034, .011, .003), .12, 0, 0, 0),
    ('zinc', (.200, .208, .214), .38, .15, .5, 0),
    ('snow', (.775, .810, .848), 1, 0, 0, 1),
]
STEEL, IRON, BARK, HYDRANT, FLAG, PLASTIC, RED, BLUE, AMBER, ZINC, SNOW = range(11)
FRONT_FRAME = Matrix.Identity(4)


def lathe(p, c, axis, profile, mat, k=16, turn=0.0):
    """A turned piece on any axis. profile: radius and metres along the axis."""
    o = Vector(axis).normalized()
    a = o.orthogonal().normalized()
    b, c = o.cross(a), Vector(c)
    p.rings([[c + o * s + (a * math.cos(q) + b * math.sin(q)) * max(r, .0004) for q in (turn + j * math.tau / k for j in range(k))] for r, s in profile], mat)


def nut(p, c, axis, r, h, mat, k=6):
    lathe(p, c, axis, [(r, 0), (r, h * .75), (r * .84, h)], mat, k)


def smooth(points, n):
    """A Catmull-Rom line through the points."""
    q = [Vector(v) for v in points]
    q = [q[0] * 2 - q[1], *q, q[-1] * 2 - q[-2]]
    out = []
    for i in range(n + 1):
        t = min(len(q) - 3 - 1e-6, (len(q) - 3) * i / n)
        k = int(t)
        t -= k
        a, b, c, d = q[k:k + 4]
        out.append(.5 * (b * 2 + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t * t + (b * 3 - a - c * 3 + d) * t ** 3))
    return out


def pipe(p, pts, radius, mat, k=10, bump=None):
    """A round limb. radius(t) runs from 0 to 1 along it. The rings turn with the line, so it does not twist."""
    n, rings = len(pts), []
    t = (pts[1] - pts[0]).normalized()
    a = t.orthogonal().normalized()
    for i, c in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        a = (a - t * a.dot(t)).normalized()
        b, r = t.cross(a), radius(i / (n - 1))
        rings.append([c + (a * math.cos(q) + b * math.sin(q)) * r * (bump(c, q) if bump else 1) for q in (j * math.tau / k for j in range(k))])
    p.rings(rings, mat)


# --- The lamps ---------------------------------------------------------------
TOP, ARM, LINE = 7.19, 2.78, 2.72


def lamp(p, s, x, fine, seed):
    """Montreal's swan neck: a flared cast base, a tapered shaft, a long arm and a pressed head."""
    z, join, hz = LINE, TOP - 1.84, LINE + ARM
    k = 22 if fine else 12
    foot = [(.215, -.2), (.215, .045), (.205, .062), (.178, .075), (.168, .12), (.154, .3), (.146, .47), (.158, .49), (.158, .535), (.146, .553), (.124, .575)]
    shaft = [(.118 - .056 * i / 16, .6 + (join - .6) * i / 16) for i in range(17)]
    lathe(p, (x, 0, z), UP, foot + shaft, STEEL, k)
    # The sleeve where the arm goes in, with two set screws.
    lathe(p, (x, join - .16, z), UP, [(.064, 0), (.074, .006), (.074, .05), (.068, .056), (.068, .15), (.076, .156), (.076, .2), (.05, .215)], STEEL, k)
    if fine:
        for y in (-.02, -.09):
            nut(p, (x, join + y, z + .066), (0, 0, 1), .011, .014, ZINC)
        # The hand hole: a raised frame, a door and its bolt.
        p.box((x - .058, .72, z + .085), (x + .058, 1.08, z + .121), STEEL, .01)
        p.box((x - .044, .738, z + .1), (x + .044, 1.062, z + .127), STEEL, .006)
        nut(p, (x, .78, z + .126), (0, 0, 1), .01, .01, ZINC, 5)
        for a in range(4):
            q = math.pi / 4 + a * math.pi / 2
            nut(p, (x + .186 * math.cos(q), .06, z + .186 * math.sin(q)), UP, .02, .03, ZINC)
        # Two steel bands hold a pole number.
        for y in (2.55, 2.71):
            lathe(p, (x, y, z), UP, [(.0, 0), (.1025, 0), (.1025, .016), (0, .016)], ZINC, k)
        p.box((x - .045, 2.5, z + .096), (x + .045, 2.78, z + .102), ZINC, .003)
    line = smooth([(x, join, z), (x, join + .55, z + .08), (x, TOP - .67, z + .47), (x, TOP - .16, z + 1.15), (x, TOP + .055, hz - .96), (x, TOP + .075, hz - .3)], 34 if fine else 18)
    pipe(p, line, lambda t: .049 - .011 * t, STEEL, 12 if fine else 7)
    # The head is a long drop: narrow at the arm, round at the end.
    mix = lambda table, u: next(b + (d - b) * (u - a) / (c - a) for (a, b), (c, d) in zip(table, table[1:]) if u <= c + 1e-9)
    wide = [(0, .045), (.14, .075), (.3, .135), (.5, .15), (.62, .098), (.66, .02)]
    high = [(0, .05), (.2, .09), (.42, .104), (.6, .066), (.66, .015)]
    n, m = (22, 24) if fine else (11, 12)
    place = lambda u: hz - .5 + u * 1.16
    p.rings([[Vector((x + math.cos(a) * mix(wide, u) * 1.18, TOP + .03 + (math.sin(a) * mix(high, u) if math.sin(a) > 0 else math.sin(a) * .026), place(u))) for a in (j * math.tau / m for j in range(m))]
             for u in (.66 * i / n for i in range(n + 1))], STEEL)
    # The rim under the glass, the seam, the latch and the photocell.
    oval = lambda r, y, e: [Vector((x + r * math.cos(a), TOP + y, hz + r * e * math.sin(a))) for a in (j * math.tau / (28 if fine else 14) for j in range(28 if fine else 14))]
    p.rings([oval(r, y, 1.38) for r, y in ((.15, .04), (.168, .034), (.17, .012), (.162, -.004), (.15, -.004))], STEEL)
    p.rings([oval(r, y, 1.34) for r, y in ((.15, -.002), (.15, -.014), (.143, -.02))], IRON)
    if fine:
        p.box((x - .026, TOP - .012, hz + .2), (x + .026, TOP + .034, hz + .232), ZINC, .005)
        lathe(p, (x, TOP + .11, hz - .22), UP, [(.036, 0), (.036, .028), (.03, .034), (.03, .072), (.02, .084)], IRON, 12)
    ridge(s, line[len(line) // 3:], [Vector((1, 0, 0))] * len(line[len(line) // 3:]), .034, .062, seed, .16, .1)

    def over(u, v):
        t = .06 + .58 * v
        a = math.pi * (.14 + .72 * u)
        return Vector((x + math.cos(a) * mix(wide, t) * 1.12, TOP + .026 + math.sin(a) * mix(high, t), place(t)))

    return over


# --- The trees ---------------------------------------------------------------
def tree(p, s, x, z, seed, tall=7.5, fine=1.0):
    """A bare street maple. Each limb wanders, reaches for the light and forks into its twigs."""
    r = random.Random(seed * 7919)
    # radius at the foot, radius at the tip, points, sides, children
    levels = [(.15, .112, 11, 16, 4), (.074, .032, 9, 9, 6), (.031, .013, 7, 6, 5), (.0125, .0062, 5, 4, 3), (.0062, .0028, 3, 3, 0)]

    def bark(c, q):
        return 1 + .075 * wob(3.2 * math.cos(q), 3.2 * math.sin(q), c.y * 1.6 + seed) + .05 * wob(8 * math.cos(q), 8 * math.sin(q), c.y * 3)

    def grow(at, way, long, level):
        r0, r1, n, k, kids = levels[level]
        n = max(3, round(n * (fine if level < 3 else 1)))
        pts, d = [Vector(at)], Vector(way).normalized()
        for i in range(n):
            # Limbs turn up to the light. Fine twigs hang a little.
            pull = (.02, .10, .09, .06, -.02)[level]
            kink = (.05, .17, .22, .26, .24)[level]
            d = (d + UP * pull + Vector((r.uniform(-1, 1), r.uniform(-.6, .6), r.uniform(-1, 1))) * kink).normalized()
            pts.append(pts[-1] + d * (long / n))
        radius = (lambda t: (r0 + (r1 - r0) * t) * (1 + .75 * math.exp(-t * long / .16))) if not level else lambda t: r0 + (r1 - r0) * t ** .8
        pipe(p, pts, radius, 0, max(3, round(k * (fine if level < 2 else 1))), bark if level < 2 else None)
        point = lambda t: pts[min(n - 1, int(t * n))].lerp(pts[min(n - 1, int(t * n)) + 1], t * n - min(n - 1, int(t * n)))
        if 0 < level < 4:
            flakes(pts, radius, level)
        if level == 4:
            return
        turn = r.uniform(0, 6.3)
        kids = max(2, round(kids * (fine if level > 1 else 1)))
        for i in range(kids):
            t = (.74 + .26 * (i + 1) / kids) if not level else .26 + .74 * (i + 1) / kids
            along = (point(min(1, t)) - point(max(0, t - .12))).normalized()
            a = turn + i * 2.4 + r.uniform(-.35, .35)
            side = along.orthogonal().normalized()
            out = (side * math.cos(a) + along.cross(side) * math.sin(a)).normalized()
            last = i == kids - 1
            lean = r.uniform(.05, .2) if last and level else r.uniform(.34, .62) if not level else r.uniform(.55, .95)
            size = (r.uniform(.98, 1.2), r.uniform(.42, .62), r.uniform(.4, .6), r.uniform(.45, .7))[level]
            # The lower limbs of a fork reach farther than the upper ones.
            grow(point(t), along * math.cos(lean) + out * math.sin(lean), long * size * (1.18 - .36 * t if level else 1), level + 1)

    def flakes(pts, radius, level):
        """Snow along the top of a limb. It has gaps, and none lies on a steep one."""
        run, n = [], len(pts)
        for i, c in enumerate(pts + [None]):
            ok = False
            if c is not None:
                t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
                ok = abs(t.y) < .82 and wob(c.x * 1.7, c.y * 1.7, c.z * 1.7 + seed) > (-.22, -.22, -.12, .02)[level]
            if ok:
                run.append((c, t, radius(i / (n - 1))))
                continue
            if len(run) > 1:
                rings = []
                for j, (c, t, w) in enumerate(run):
                    end = .45 if j in (0, len(run) - 1) else 1
                    flat = t.cross(UP).normalized()
                    up = flat.cross(t).normalized()
                    wide, high = w * (.9 + .15 * end), (w * .55 + .013) * end
                    rings.append([c + flat * (wide * math.cos(q)) + up * (w * .62 + high * math.sin(q) if math.sin(q) >= 0 else w * .5) for q in (0, math.pi * .3, math.pi * .7, math.pi, math.pi * 1.5)])
                s.rings(rings, 0)
            run = []

    grow((x, -.15, z), (r.uniform(-.04, .04), 1, r.uniform(-.04, .04)), tall * .37, 0)


# --- The hydrant -------------------------------------------------------------
def hydrant(p, x=-7.6, z=2.75):
    lathe(p, (x, 0, z), UP, [(.155, -.15), (.155, .06), (.158, .066), (.158, .088), (.155, .092), (.155, .098), (.158, .102), (.158, .124), (.152, .13), (.124, .136), (.112, .156), (.108, .2),
                             (.106, .54), (.114, .565), (.13, .574), (.15, .578), (.152, .582), (.152, .598), (.149, .601), (.149, .606), (.152, .609), (.152, .625), (.148, .63),
                             (.13, .636), (.126, .66), (.114, .695), (.09, .725), (.06, .745), (.044, .752), (.044, .768), (.036, .772)], HYDRANT, 30)
    lathe(p, (x, .772, z), UP, [(.03, 0), (.0285, .044), (.022, .052)], HYDRANT, 5)
    for i in range(8):
        a = (i + .5) * math.pi / 4
        for y in (.624, .124):
            nut(p, (x + .136 * math.sin(a), y, z + .136 * math.cos(a)), UP, .0135, .017, IRON)
        # Low ribs run up the bonnet.
        q = i * math.pi / 4
        d = Vector((math.sin(q), 0, math.cos(q)))
        p.bar([Vector((x, y, z)) + d * w for w, y in ((.125, .645), (.113, .692), (.088, .725), (.058, .747))], d.cross(UP), .012, .012, HYDRANT)
    for way, y, r in (((-1, 0, 0), .46, .054), ((1, 0, 0), .46, .054), ((0, 0, 1), .42, .074)):
        way = Vector(way)
        c = Vector((x, y, z))
        lathe(p, c, way, [(r * 1.12, .09), (r * 1.12, .112), (r, .118), (r, .142), (r * 1.2, .145), (r * 1.2, .158), (r * 1.13, .161), (r * 1.13, .196), (r * 1.02, .206), (r * .5, .209)], HYDRANT, 20)
        # Grip lugs on the cap, and its five-sided nut.
        for i in range(6):
            a = i * math.pi / 3
            f = way.orthogonal().normalized()
            q = f * math.cos(a) + way.cross(f) * math.sin(a)
            p.bar([c + way * s + q * r * 1.14 for s in (.164, .193)], q, .012, .012, HYDRANT)
        nut(p, c + way * .206, way, .024 if r < .06 else .03, .032, HYDRANT, 5)
        # The chain hangs in links from the cap to the barrel.
        side = way.cross(UP)
        a, b = c + way * .19 - UP * r * 1.1, c + way * .104 - UP * (r + .13) + side * .07
        sag = [a.lerp(b, t) - UP * .055 * math.sin(math.pi * t) for t in (i / 9 for i in range(10))]
        for i, (u, v) in enumerate(zip(sag, sag[1:])):
            t = (v - u).normalized()
            f = (side if i % 2 else way) - t * (side if i % 2 else way).dot(t)
            f.normalize()
            m, h = (u + v) / 2, (v - u).length * .66
            tube(p, [m + t * (h * math.cos(q)) + f * (.0075 * math.sin(q)) for q in (j * math.tau / 8 for j in range(9))], .0024, IRON, 4)
    # A spring foot lets the marker bend when the plough hits it.
    foot = Vector((x - .128, .634, z - .05))
    tube(p, [foot + Vector((.013 * math.cos(a), .1 * a / 38, .013 * math.sin(a))) for a in (j * 38 / 70 for j in range(71))], .0032, ZINC, 4)
    rod = [foot + Vector((.02 * (y / 1.1) ** 2, y, 0)) for y in (i * 1.1 / 10 for i in range(11))]
    tube(p, rod, .0072, FLAG, 7)
    top = rod[-1]
    wave = lambda u: .016 * math.sin(u * 5.2) * u
    p.rings([[top + Vector((.17 * u, dy, wave(u) + dz)) for dy, dz in ((-.012 - .006 * u, -.0016), (-.012 - .006 * u, .0016), (-.15 + .012 * u, .0016), (-.15 + .012 * u, -.0016))] for u in (i / 8 for i in range(9))], FLAG)


# --- The parking signs -------------------------------------------------------
def sign(p, x, z, turn):
    keep, p.frame = p.frame, p.frame @ Matrix.Translation((x, 0, z)) @ Matrix.Rotation(turn, 4, 'Y')
    # A rolled channel with a punched web.
    u = [(-.03, -.004), (-.017, -.004), (-.012, -.03), (.012, -.03), (.017, -.004), (.03, -.004), (.03, -.008), (.0195, -.008), (.0145, -.034), (-.0145, -.034), (-.0195, -.008), (-.03, -.008)]
    p.rings([[Vector((a, y, b)) for a, b in u] for y in [-.15 + 2.93 * i / 14 for i in range(15)]], STEEL)
    for i in range(44):
        lathe(p, (0, .34 + .055 * i, -.0302), (0, 0, 1), [(.0052, 0), (.0052, .0006)], IRON, 6)

    def plate(c, w, h, r, z0, z1, mat, tilt=0.0):
        out = []
        for sx, sy, q in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
            out += [((w / 2 - r) * sx + r * math.cos(a), (h / 2 - r) * sy + r * math.sin(a)) for a in ((q + j / 4) * math.pi / 2 for j in range(5))]
        ct, st = math.cos(tilt), math.sin(tilt)
        p.rings([[Vector((c[0] + a * ct - b * st, c[1] + a * st + b * ct, zz)) for a, b in out] for zz in (z0, z1)], mat)

    plate((0, 2.475), .3, .45, .02, 0, .0062, ZINC)
    for y in (2.31, 2.64):
        nut(p, (0, y, .008), (0, 0, 1), .0085, .006, ZINC)
        nut(p, (0, y, -.034), (0, 0, -1), .0085, .008, ZINC)
    plate((.015, 1.92), .468, .258, .006, .004, .0115, FLAG, -.055)
    # Wire ties hold the paper sign.
    for y in (1.835, 2.005):
        tube(p, [Vector((.034 * math.cos(a), y + .004 * math.sin(3 * a), -.012 + .03 * math.sin(a))) for a in (j * math.tau / 14 for j in range(15))], .0022, IRON, 4)
    p.frame = keep


# --- The crates --------------------------------------------------------------
STACK = [(0, 0), (0, 1), (0, 2), (1, 0), (1, 1)]


def crate_frame(a, b):
    return SIDE @ Matrix.Translation((2.54 + (a - .5) * .44, b * .32, .3)) @ Matrix.Rotation(.045 * math.sin(13 * a + 5 * b), 4, 'Y')


def panel_shape():
    """One moulded side as triangles: a sheet with a grip and three rows of slots."""
    def slot(x, y, w, r, k=4):
        return [(x + w + r * math.cos(a), y + r * math.sin(a)) for a in (-math.pi / 2 + math.pi * q / k for q in range(k + 1))] + [(x - w + r * math.cos(a), y + r * math.sin(a)) for a in (math.pi / 2 + math.pi * q / k for q in range(k + 1))]

    outer = [(-.2, .01), (-.067, .01), (.067, .01), (.2, .01), (.2, .11), (.2, .21), (.2, .31), (.067, .31), (-.067, .31), (-.2, .31), (-.2, .21), (-.2, .11)]
    loops = [outer, slot(0, .255, .055, .021)] + [slot(x, y, .018, .0135, 3) for y in (.074, .133, .192) for x in (-.132, -.044, .044, .132)]
    return loops, tessellate_polygon([[Vector((*q, 0)) for q in loop] for loop in loops])


def crates(p):
    keep = p.frame
    loops, tris = panel_shape()
    flat = [q for loop in loops for q in loop]
    n = len(flat)
    for a, b in STACK:
        mat, home = BLUE if b == 1 else RED, crate_frame(a, b)
        for j in range(4):
            p.frame = home @ Matrix.Rotation(j * math.pi / 2, 4, 'Y')
            walls, at = [], 0
            for loop in loops:
                k = len(loop)
                walls += [(at + i, at + (i + 1) % k, n + at + (i + 1) % k, n + at + i) for i in range(k)]
                at += k
            p.add([Vector((x, y, z)) for z in (.187, .2) for x, y in flat], [tuple(t) for t in tris] + [tuple(n + i for i in t[::-1]) for t in tris] + walls, mat)
            if j == 2 or (b < 2 and j == (1 if not a else 3)):
                continue
            box = lambda x0, x1, y0, y1, d, e: p.box((x0, y0, .198), (x1, y1, .2 + d), mat, e)
            # A rolled lip on top, a foot below, and ribs between the slots.
            box(-.211, .211, .292, .32, .012, .005)
            box(-.211, .211, 0, .022, .01, .004)
            for c in (-.182, -.088, .088, .182):
                box(c - .005, c + .005, .02, .294, .007, .002)
            for y in (.036, .216):
                box(-.206, .206, y, y + .007, .006, .002)
        p.frame = home
        p.box((-.19, .004, -.19), (.19, .016, .19), mat, 0)
        if a + b == 2:
            shape = [(.034, .012), (.04, .02), (.04, .311), (.037, .33), (.022, .352), (.0165, .373), (.014, .43), (.0185, .432), (.0185, .446), (.011, .447), (.0105, .43)]
            for i in (-1, 0, 1):
                for j in (-1, 0, 1):
                    if i == j or (a and j < 0):
                        continue
                    lean = Vector((-.045 * (i - j), 1, .02 * i))
                    lathe(p, (i * .115, .016 * math.sin(i + 4 * j), j * .115), lean, shape, AMBER, 12)
    p.frame = keep


# --- The bin bags ------------------------------------------------------------
BAGS = [(2.75, -4.39, .315, .84, -.085), (2.64, -3.84, .28, .66, .05)]


def bag_skin(x, z, r, h, lean):
    width = [(0, .70), (.05, .86), (.14, .97), (.30, 1.03), (.46, 1), (.62, .93), (.74, .80), (.84, .58), (.92, .30), (.97, .14), (1, .1)]

    def at(t, a):
        w = next(b + (d - b) * (t - q) / (c - q) for (q, b), (c, d) in zip(width, width[1:]) if t <= c + 1e-9)
        ca, sa = math.cos(a), math.sin(a)
        bulge = .10 * wob(1.3 * ca, 1.3 * sa, t * 1.9 + x * 3) + .05 * wob(2.8 * ca, 2.8 * sa, t * 4 + z)
        # Film creases in sharp folds. The knot pulls them tight.
        fold = abs(wob(3.4 * ca + .8 * t, 3.4 * sa, t * 2.2 + z * 5)) + .5 * abs(wob(7.5 * ca, 7.5 * sa, t * 5 + x))
        pleat = abs(math.sin(9 * a + 2.2 * math.sin(3 * a + t * 5) + z * 9))
        k = max(0, (t - .45) / .55)
        rad = r * w * (1 + bulge - .13 * (.22 - min(.22, fold)) / .22 - .26 * k ** 2 * (1 - pleat) ** 1.6)
        # It sags where it stands.
        rad *= 1 + .05 * math.exp(-t / .08)
        return Vector((x + lean * t ** 2.4 + rad * sa, h * t - .012 * math.exp(-t / .05), z + rad * ca))

    return at


def bags(p):
    for x, z, r, h, lean in BAGS:
        at, n, k = bag_skin(x, z, r, h, lean), 34, 84
        rows = [1 - (1 - i / n) ** 1.12 for i in range(n + 1)]
        p.rings([[at(t, j * math.tau / k) for j in range(k)] for t in rows], 0)
        # The tie, then a ruffled tail that falls over.
        c = Vector((x + lean, h, z))
        lathe(p, c - UP * .012, UP, [(r * .1, 0), (r * .125, .006), (r * .125, .02), (r * .1, .027)], 0, 14)
        tail = []
        for i in range(9):
            t = i / 8
            q = c + Vector((lean * .6 * t * t + .03 * t * t, .014 + .115 * t - .055 * t * t, .035 * t * t))
            tail.append([q + Vector((1, 0, 0)) * (math.sin(a) * w) + Vector((0, .35 * t, 1)).normalized() * (math.cos(a) * w * .8) for a in (j * math.tau / 40 for j in range(40))
                         for w in [r * (.09 + .24 * t ** 1.2) * (1 + .32 * t * math.sin(6 * a + z * 7) + .14 * t * math.sin(13 * a))]])
        p.rings(tail, 0, caps=False)
        p.rings([[v + (Vector((c.x, v.y, c.z)) - v) * .05 for v in ring] for ring in tail][::-1], 0, caps=False)


# --- Snow --------------------------------------------------------------------
def snow(heads):
    """The banks that need one skin."""
    p = Local()
    for frame, over, seed in heads:
        p.frame = frame
        lump(p, over, 26, 34, lambda u, v, q=seed: (.05 + .018 * wob(u * 2, v * 3, q)) * rim(u, v, .3, .2), -.012)
    p.frame = FRONT_FRAME
    x, z = -7.6, 2.75
    # The bonnet's cap leans down the wind. A little lies on each nozzle and flange.
    p.rings([[Vector((x + .012, .682, z - .008)) + Vector((.142 * math.sin(a) * math.cos(b) * (1 + .1 * wob(b, a, 1)), .128 * math.cos(a) * (1 + .22 * wob(1.4 * math.cos(b) * math.sin(a), 1.4 * math.sin(b) * math.sin(a), 6)) if a < 1.5 else -.03, .142 * math.sin(a) * math.sin(b))) for b in (-j * math.tau / 24 for j in range(24))]
             for a in (.02, .3, .6, .9, 1.2, 1.45, 1.6)], 0)
    for dx, dz, y in ((-.165, 0, .514), (.165, 0, .514), (0, .165, .496)):
        w, d = (.036, .045) if dz == 0 else (.055, .036)
        lump(p, lambda u, v: Vector((x + dx + w * (2 * u - 1), y - .012, z + dz + d * (2 * v - 1))), 12, 12, lambda u, v: .042 * rim(u, v, .4, .4))
    for sx, sz, turn, frame in ((-9.3, 3.2, .7, FRONT_FRAME), (15.2, 3.2, -.7, SIDE)):
        p.frame = frame @ Matrix.Translation((sx, 0, sz)) @ Matrix.Rotation(turn, 4, 'Y')
        lump(p, lambda u, v: Vector((.152 * (2 * u - 1), 2.698, -.012 + .03 * (2 * v - 1))), 34, 9, lambda u, v: (.044 + .016 * wob(u * 3, sx, 1)) * rim(u, v, .12, .45))
        lump(p, lambda u, v: Vector((.015 + .228 * (2 * u - 1), 2.047 - .0125 * (2 * u - 1), .006 + .02 * (2 * v - 1))), 40, 7, lambda u, v: (.024 + .012 * wob(u * 4, sx, 6)) * rim(u, v, .12, .45))
    for a, b, deep in ((0, 2, .06), (1, 1, .042)):
        p.frame = crate_frame(a, b)
        lump(p, lambda u, v: Vector((.212 * (2 * u - 1), .3, .212 * (2 * v - 1))), 34, 34, lambda u, v: (.02 + deep * (1 + .4 * wob(u * 3, v * 3, a + 4))) * rim(u, v, .2, .2))
    o = p.object('thingsnow', 180)
    print('raw things snow', finish_snow(o, .008, 15000))
    return o


def bag_snow():
    """A collar on the shoulders. It runs down between the folds and thins out to nothing."""
    p = Local()
    for x, z, r, h, lean in BAGS:
        at = bag_skin(x, z, r, h, lean)

        def over(u, v, at=at, z=z):
            a = -math.pi - .1 + (math.tau + .2) * u
            foot = .735 + .10 * wob(1.6 * math.cos(a), 1.6 * math.sin(a), z) + .05 * wob(5 * math.cos(a), 5 * math.sin(a), z)
            return at(foot + (.955 - foot) * v, a) - UP * .01

        def high(u, v, z=z):
            a = math.tau * u
            # The wind packs one side.
            side = .62 + .38 * math.cos(a - 1.2)
            return .058 * side * min(1, v * 1.5) ** .75 * (1 + .35 * wob(3 * math.cos(a), 3 * math.sin(a), v * 3 + z)) * min(1, (1 - v) / .1 + .4)

        lump(p, over, 110, 16, high)
    o = p.object('bagsnow', 180)
    print('raw bag snow', finish_snow(o, .007, 5000))
    return o


# --- All of it ---------------------------------------------------------------
def build():
    gear, wood, limbs, heads = Local(), Local(), Local(), []
    for frame, x, fine, seed in ((FRONT_FRAME, -11.6, True, 4), (FRONT_FRAME, -25, False, 9), (SIDE, 8.2, True, 14), (SIDE, 23, False, 21)):
        gear.frame = limbs.frame = frame
        heads.append((frame, lamp(gear, limbs, x, fine, seed), seed))
    for frame, x, seed, fine in ((FRONT_FRAME, -15.4, 3, 1), (FRONT_FRAME, -21.6, 8, .66), (SIDE, 13, 5, 1), (SIDE, 19.2, 2, .66)):
        wood.frame = limbs.frame = frame
        tree(wood, limbs, x, 2.5, seed, 7.5, fine)
    gear.frame = FRONT_FRAME
    hydrant(gear)
    sign(gear, -9.3, 3.2, .7)
    gear.frame = SIDE
    sign(gear, 15.2, 3.2, -.7)
    crates(gear)
    metal = gear.object('gear', 34)
    split(metal, .42)
    metal.data.set_sharp_from_angle(angle=math.radians(34))
    film = Local()
    bags(film)
    out = [metal, wood.object('trees', 180), limbs.object('limbsnow', 180), snow(heads), film.object('bags', 60), bag_snow()]
    for o in out:
        o.data.calc_loop_triangles()
        print(o.name, len(o.data.vertices), 'verts', len(o.data.loop_triangles), 'tris')
    return out
