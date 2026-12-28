"""The curved stair, its landing, the rain pipe and the snow on them, in Blender.
Run by build.py. Sizes are the toy's own (src/measures.ts): x right, y up, z to the street.
"""
import math
import random

import bpy
import bmesh
from mathutils import Matrix, Vector, noise

F = 3.6                       # HOUSE.floor2
H = 7.2                       # HOUSE.h
SX, SZ, RUN, RAD, HALF, N = -8.0, .84, 1.1, 1.25, .48, 18   # STAIR
TOP = F - .02
RISE = TOP / (N + 1)
TOTAL = RUN + RAD * math.pi / 2
X0, X1, D = -9.45, SX, SZ + HALF + .025                     # the landing
UP = Vector((0, 1, 0))
rng = random.Random(77)


def world(p):
    """The toy's axes to Blender's."""
    return (p[0], -p[2], p[1])


def plan(t, side=0.0):
    d = t * TOTAL
    if d < RUN:
        return SX + d, SZ + side
    a = (d - RUN) / RAD
    return SX + RUN + (RAD - side) * math.sin(a), SZ + RAD - (RAD - side) * math.cos(a)


def at(t, side=0.0, dy=0.0):
    """A place over the nosing line. dy is in metres above it."""
    x, z = plan(t, side)
    return Vector((x, TOP - RISE * N * t + dy, z))


def across(t):
    """The level direction from the outer string to the inner one."""
    a, b = plan(t, 0), plan(t, .1)
    return Vector((b[0] - a[0], 0, b[1] - a[1])).normalized()


class Part:
    """Gathers faces for one object. Each face keeps a material number."""

    def __init__(self):
        self.v, self.f, self.m = [], [], []

    def add(self, verts, faces, mat):
        n = len(self.v)
        self.v += [Vector(p) for p in verts]
        self.f += [tuple(n + i for i in f) for f in faces]
        self.m += [mat] * len(faces)

    def rings(self, rings, mat, closed=False, caps=True):
        k, n = len(rings[0]), len(rings)
        verts = [p for r in rings for p in r]
        faces = []
        for i in range(n if closed else n - 1):
            a, b = i * k, (i + 1) % n * k
            for j in range(k):
                q = (j + 1) % k
                faces.append((a + j, a + q, b + q, b + j))
        if caps and not closed:
            faces.append(tuple(range(k))[::-1])
            faces.append(tuple((n - 1) * k + j for j in range(k)))
        self.add(verts, faces, mat)

    def sweep(self, pts, sides, profile, mat, closed=False):
        """profile: points as metres to the side and metres up."""
        self.rings([[p + s * a + UP * b for a, b in profile] for p, s in zip(pts, sides)], mat, closed)

    def bar(self, pts, normal, w, t, mat, closed=False):
        """A flat bar along pts. w lies along normal, t across it."""
        out, n = [], len(pts)
        for i, p in enumerate(pts):
            a = pts[(i - 1) % n] if closed or i else p
            b = pts[(i + 1) % n] if closed or i < n - 1 else p
            c = (b - a).normalized().cross(normal).normalized()
            out.append([p + normal * (w / 2 * i2) + c * (t / 2 * j2) for i2, j2 in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        self.rings(out, mat, closed)

    def box(self, lo, hi, mat, bevel=.004):
        self.block(Matrix.Translation((Vector(lo) + Vector(hi)) / 2), Vector(hi) - Vector(lo), mat, bevel)

    def block(self, m, size, mat, bevel=.004):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
        if bevel:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * .3), segments=1, affect='EDGES')
        bm.verts.index_update()
        self.add([m @ v.co for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], mat)
        bm.free()

    def turned(self, foot, profile, mat, k=10):
        """A turned piece: radius and height, from the foot up."""
        self.rings([[Vector(foot) + Vector((r * math.cos(a), y, r * math.sin(a))) for a in (j * math.tau / k for j in range(k))][::-1]
                    for r, y in profile], mat)

    def upright(self, foot, high, size, facing, mat, twist=0.0):
        """A square bar. twist: turns in its middle part."""
        a = math.atan2(facing.z, facing.x)
        stops = [0, .03, .1]
        if twist:
            stops += [.22 + .42 * i / 12 for i in range(13)]
        stops += [high - .1, high - .03, high]
        out, r = [], size / math.sqrt(2)
        for y in sorted(set(round(min(s, high), 4) for s in stops)):
            turn = a + twist * math.tau * min(1, max(0, (y - .22) / .42))
            out.append([Vector(foot) + Vector((r * math.cos(q), y, r * math.sin(q))) for q in (turn + math.pi / 4 - j * math.pi / 2 for j in range(4))])
        self.rings(out, mat)

    def ball(self, c, r, mat, sy=1.0, k=12, rows=8):
        self.turned(Vector(c) - UP * r * sy, [(max(.0005, r * math.sin(math.pi * i / rows)), r * sy * (1 - math.cos(math.pi * i / rows))) for i in range(rows + 1)], mat, k)

    def object(self, name, sharp=34):
        me = bpy.data.meshes.new(name)
        me.from_pydata([world(p) for p in self.v], [], self.f)
        me.polygons.foreach_set('material_index', self.m)
        o = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(o)
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(sharp))
        return o


IRON, WOOD, TIN = 0, 1, 2


def scroll(kind, turns=1.0, n=26):
    """A C or an S scroll in the unit square, by its curvature."""
    pts, x, y, a = [(0.0, 0.0)], 0.0, 0.0, 0.0
    for i in range(n):
        u = -1 + 2 * (i + .5) / n
        k = .7 + 5.2 * abs(u) ** 2.4
        a += (k if kind == 'C' or u > 0 else -k) * turns * 2 / n * 1.75
        x += math.cos(a); y += math.sin(a)
        pts.append((x, y))
    # Turn the scroll upright, end over end.
    dx, dy = pts[-1][0] - pts[0][0], pts[-1][1] - pts[0][1]
    r = math.pi / 2 - math.atan2(dy, dx)
    pts = [(x * math.cos(r) - y * math.sin(r), x * math.sin(r) + y * math.cos(r)) for x, y in pts]
    lo = [min(p[i] for p in pts) for i in (0, 1)]
    hi = [max(p[i] for p in pts) for i in (0, 1)]
    s = 1 / (hi[1] - lo[1])
    return [((p[0] - (lo[0] + hi[0]) / 2) * s, (p[1] - lo[1]) * s) for p in pts]


C, S = scroll('C'), scroll('S')
OVAL = [(.027 * math.cos(a), .017 * math.sin(a)) for a in (j * math.tau / 10 for j in range(10))]
CHANNEL = [(0, .03), (.048, .03), (.048, .02), (.011, .018), (.011, -.208), (.048, -.21), (.048, -.22), (0, -.22)]


def rail_line(side, lift, a=0.0, b=1.0, n=48):
    ts = [a + (b - a) * i / n for i in range(n + 1)]
    return [at(t, side, lift) for t in ts], [across(t) for t in ts]


def stair(p):
    for side in (-HALF, HALF):
        way = -1 if side < 0 else 1
        pts, lat = rail_line(side, 0, -.012, 1.022, 54)
        p.sweep(pts, [s * way for s in lat], CHANNEL, IRON)
        for lift, prof in ((.94, OVAL), (.775, [(-.016, -.005), (.016, -.005), (.016, .005), (-.016, .005)]), (.105, [(-.016, -.005), (.016, -.005), (.016, .005), (-.016, .005)])):
            pts, lat = rail_line(side, lift)
            p.sweep(pts, lat, prof, IRON)
        bars = N * 2
        for i in range(bars + 1):
            t = i / bars
            s = across(t)
            if i % 12 == 0:
                foot = at(t, side, -.2)
                big = i == bars
                p.upright(foot, 1.17, .05 if big else .04, s, IRON)
                p.turned(foot + UP * 1.135, [(.03, 0), (.044, .012), (.044, .024), (.026, .036), (.022, .052)], IRON, 12)
                p.ball(foot + UP * 1.228, .05, IRON)
                if big:
                    p.block(Matrix.Translation(foot + UP * .012), (.15, .024, .15), IRON)
            elif i % 12 in (5, 6, 7):
                # A panel of two scrolls stands in for three bars.
                if i % 12 != 6:
                    continue
                tan = (at(t + .01, side) - at(t - .01, side)).normalized()
                for flip in (-1, 1):
                    curve = [at(t, side, .15 + v * .58) + tan * (flip * (.012 + (u + .27) * .27)) for u, v in C]
                    p.bar(curve, s, .012, .006, IRON)
                p.upright(at(t, side, .105), .67, .011, s, IRON)
                p.ball(at(t, side, .44), .02, IRON, 1.5, 8, 6)
            else:
                p.upright(at(t, side, .02), .755, .013, s, IRON, 2.0 if i % 2 else 0)
                if i % 2 == 0:
                    p.ball(at(t, side, .42), .021, IRON, 1.7, 8, 6)
        # Rings between the two top rails.
        for i in range(N):
            t = (i + .5) / N
            tan = (at(t + .01, side) - at(t - .01, side)).normalized()
            up = UP - tan * tan.dot(UP)
            up.normalize()
            mid = at(t, side, .855)
            p.bar([mid + tan * (.064 * math.cos(a)) + up * (.064 * math.sin(a)) for a in (j * math.tau / 18 for j in range(18))], across(t), .012, .006, IRON, True)
    for i in range(N):
        # Two worn planks to a tread, on an angle iron.
        y = -.004 * rng.random()
        for a, b in ((-.05, .5), (.53, 1.13)):
            plank(p, i, a, b, y - .002 * rng.random())
        for e in (-1, 1):
            c = at((i + .54) / N, e * (HALF - .03), 0)
            c.y = TOP - (i + 1) * RISE - .064
            tan = Vector((-across((i + .54) / N).z, 0, across((i + .54) / N).x))
            m = Matrix((Vector((*tan, 0)), (0, 1, 0, 0), Vector((*across((i + .54) / N), 0)), (0, 0, 0, 1))).transposed()
            m.translation = c
            p.block(m, (.19, .035, .045), IRON, .003)


def plank(p, i, a, b, drop):
    y, h, wide = TOP - (i + 1) * RISE + drop, .042, HALF - .012
    nose = [(0, -.008), (.008, 0), (1, 0), (2, -.008), (2, -h + .006), (1, -h), (.008, -h), (0, -h + .006)]
    out = []
    for k in range(7):
        side = -wide + 2 * wide * k / 6
        lo, hi = plan((i + a) / N, side), plan((i + b) / N, side)
        run = Vector((hi[0] - lo[0], 0, hi[1] - lo[1]))
        one = run.normalized()
        ring = []
        for u, v in nose:
            q = Vector((lo[0], y + v, lo[1]))
            q += run - one * .009 if u == 1 else run if u == 2 else one * u
            ring.append(q)
        out.append(ring)
    p.rings(out, WOOD)


def landing(p):
    # The frame, the boards and the front string.
    for z in (.04, D - .04):
        p.box((X0, F - .2, z - .03), (X1, F - .062, z + .03), IRON)
    for x in (X0 + .03, X1 - .03):
        p.box((x - .03, F - .2, .01), (x + .03, F - .062, D - .01), IRON)
    n = 11
    for i in range(n):
        z = .012 + (D + .02) * i / n
        d = .004 * rng.random()
        p.box((X0 - .02, F - .062, z), (X1 + .005, F - .02 - d, z + (D + .02) / n - .009), WOOD, .006)
    for x in (X0 + .13, X1 - .13):
        side = Vector((1, 0, 0))
        p.box((x - .035, F - 1.02, 0), (x + .035, F - .12, .014), IRON)
        for y in (F - .95, F - .3):
            p.ball((x, y, .018), .014, IRON, 1, 8, 5)
        p.bar([Vector((x, F - 1 + .78 * math.sin(a), .03 + (D - .16) * (1 - math.cos(a)))) for a in (j * math.pi / 2 / 14 for j in range(15))], side, .04, .012, IRON)
        p.bar([Vector((x, F - .62 + v * .4, .23 + u * .4)) for u, v in S], side, .03, .008, IRON)
    front, left = Vector((0, 0, 1)), Vector((1, 0, 0))

    def rail(a, b, facing):
        a, b = Vector(a), Vector(b)
        run = (b - a)
        length, tan = run.length, run.normalized()
        for y, w, t in ((.95, .054, .03), (.79, .032, .01), (.1, .032, .01)):
            pts = [a + run * (i / 8) + UP * y for i in range(9)]
            p.bar(pts, facing, w, t, IRON)
        k = max(1, round(length / .115))
        for i in range(k):
            foot = a + run * ((i + .5) / k) + UP * .1
            p.upright(foot, .7, .013, facing, IRON, 2.0 if i % 2 else 0)
            if i % 2 == 0:
                p.ball(foot + UP * .34, .021, IRON, 1.7, 8, 6)
        k = max(1, round(length / .16))
        for i in range(k):
            mid = a + run * ((i + .5) / k) + UP * .868
            p.bar([mid + tan * (.066 * math.cos(q)) + UP * (.066 * math.sin(q)) for q in (j * math.tau / 18 for j in range(18))], facing, .012, .006, IRON, True)

    rail((X0 + .02, F, D - .02), (X1 - .02, F, D - .02), front)
    rail((X0 + .02, F, .02), (X0 + .02, F, D - .04), left)
    rail((X1, F, .02), (X1, F, SZ - HALF - .03), left)
    foot = Vector((X0 + .02, F - .06, D - .02))
    p.upright(foot, 1.08, .045, front, IRON)
    p.turned(foot + UP * 1.05, [(.03, 0), (.044, .012), (.044, .024), (.026, .036), (.022, .052)], IRON, 12)
    p.ball(foot + UP * 1.143, .05, IRON)


def pipe(p):
    x, z = -7.38, .082
    p.turned((x, .2, z), [(.045, 0), (.045, H - .92 - .2)], TIN, 14)
    # Bell joints, straps and a flared head.
    for y in (.32, 2.18, 4.04, 5.9):
        p.turned((x, y, z), [(.046, 0), (.057, .012), (.057, .075), (.052, .09), (.046, .095)], TIN, 14)
    for y in (1.2, 3.1, 5):
        p.box((x - .085, y, 0), (x + .085, y + .035, .012), TIN)
        p.turned((x, y, z), [(.046, 0), (.051, .002), (.051, .033), (.046, .035)], TIN, 14)
        for e in (-1, 1):
            p.ball((x + e * .07, y + .017, .014), .009, TIN, 1, 6, 4)
    head = [(.05, .05, H - .98), (.1, .08, H - .9), (.112, .088, H - .74), (.124, .1, H - .72), (.124, .1, H - .68)]
    p.rings([[Vector((x + a * i, y, .1 + b * j)) for i, j in ((-1, -1), (-1, 1), (1, 1), (1, -1))] for a, b, y in head], TIN)
    p.bar([Vector((x, .24 - .1 * math.sin(a), z + .12 * (1 - math.cos(a)))) for a in (j * math.pi / 2 / 6 for j in range(7))], Vector((1, 0, 0)), .084, .084, TIN)


# --- Snow -------------------------------------------------------------------

def wob(*p):
    return noise.noise(Vector(p))


def lump(p, over, nu, nv, high, foot=-.006):
    """A closed bank of snow. over(u, v) gives its base; high(u, v) its depth. u and v run 0 to 1."""
    top, low = [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            b = over(i / nu, j / nv)
            low.append(b + UP * foot)
            top.append(b + UP * max(foot + .001, high(i / nu, j / nv)))
    k, n = nu + 1, len(top)
    faces = []
    for j in range(nv):
        for i in range(nu):
            a = j * k + i
            faces += [(a, a + 1, a + k + 1, a + k), (n + a, n + a + k, n + a + k + 1, n + a + 1)]
    edge = [i for i in range(k)] + [j * k + nu for j in range(1, nv + 1)] + [nv * k + i for i in range(nu - 1, -1, -1)] + [j * k for j in range(nv - 1, 0, -1)]
    for a, b in zip(edge, edge[1:] + edge[:1]):
        faces.append((b, a, n + a, n + b))
    p.add(top + low, faces, 0)


def rim(u, v, a=.16, b=.24):
    """A round shoulder at each edge of a bank."""
    e = min(1, min(u, 1 - u) / a)
    f = min(1, min(v, 1 - v) / b)
    return math.sqrt(max(0, 1 - (1 - e) ** 2.6)) * math.sqrt(max(0, 1 - (1 - f) ** 2.2))


def snow_treads(p):
    for i in range(N):
        seed = i * 3.7
        # Boots go up on alternate sides. The snow keeps their prints.
        boot = .33 if i % 2 else .66
        deep = .075 + .03 * wob(seed, 2, 5) + (.012 if i < 5 else 0)

        def base(u, v, i=i, seed=seed):
            side = -(HALF - .035) + 2 * (HALF - .035) * u
            over = -.03 + 1.2 * v + .05 * wob(u * 3, seed, 1) * (1 if v > .8 else 0)
            x, z = plan((i + over) / N, side)
            return Vector((x, TOP - (i + 1) * RISE, z))

        def high(u, v, seed=seed, boot=boot, deep=deep):
            h = deep * (1 + .32 * wob(u * 2.6, v * 1.4, seed) + .13 * wob(u * 9, v * 5, seed + 4))
            # It lies deeper beside the strings than on the walked line.
            h *= .62 + .55 * abs(2 * u - 1) ** 1.5
            d = math.hypot((u - boot) / .105, (v - .56) / .62)
            sole = max(0, min(1, (1.12 - d) / .3))
            h = h * (1 - sole) + .016 * sole
            h += .016 * math.exp(-((d - 1.28) / .16) ** 2)
            return h * rim(u, v)

        lump(p, base, 40, 14, high)
        # A little of it lies on the back of the tread below, under the gap.
        for _ in range(3):
            u = rng.uniform(.1, .9)
            q = base(u, rng.uniform(.0, .3))
            clod(p, q + UP * .008, rng.uniform(.012, .028))


def clod(p, c, r):
    m = Matrix.Rotation(rng.uniform(0, 6), 4, 'Y')
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r)
    for v in bm.verts:
        v.co = Vector((v.co.x, v.co.y * .72, v.co.z)) * (1 + .35 * wob(*(v.co * 40 + Vector(c) * 9)))
    bm.verts.index_update()
    p.add([Vector(c) + m @ v.co for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], 0)
    bm.free()


def ridge(p, pts, sides, wide, high, seed, keep=.42, lean=0.0):
    """Snow along a rail. It breaks off in places, with round ends."""
    n, length = len(pts), [0.0]
    for a, b in zip(pts, pts[1:]):
        length.append(length[-1] + (b - a).length)
    amount = []
    for s in length:
        g = .5 + .5 * wob(s * 1.35, seed, 0) + .24 * wob(s * 6, seed, 3)
        amount.append(max(0, min(1, (g - keep) / .17)))
    amount[0] = amount[-1] = 0
    run = []
    for i in range(n + 1):
        if i < n and amount[i] > 0:
            run.append(i)
            continue
        if len(run) > 2:
            rings = []
            for j in run:
                k = math.sqrt(amount[j]) * (1 + .22 * wob(length[j] * 9, seed, 7))
                w, h = wide * (.55 + .45 * k), high * k
                c = pts[j] + sides[j] * lean * h
                rings.append([c + sides[j] * (w * math.cos(q)) + UP * (h * max(-.16, math.sin(q)) - .003) for q in (m * math.tau / 12 for m in range(12))])
            p.rings(rings, 0)
        run = []


def snow_rails(p):
    for side in (-HALF, HALF):
        way = -1 if side < 0 else 1
        # A hand clears the lower part of the inner rail.
        end = 1 if side < 0 else .52
        pts, lat = rail_line(side, .957, .01, end, 240)
        ridge(p, pts, lat, .029, .046, 3 + side, .31, .25)
        pts, lat = rail_line(side, .78, .01, .99, 240)
        ridge(p, pts, lat, .015, .013, 9 + side, .5)
        pts, lat = rail_line(side, .03, .0, 1, 240)
        ridge(p, [q + s * way * .026 for q, s in zip(pts, lat)], lat, .024, .022, 15 + side, .36)
    for a, b, facing, seed in (((X0 + .0, F + .965, D - .02), (X1 - .04, F + .965, D - .02), Vector((0, 0, 1)), 31), ((X0 + .02, F + .965, .02), (X0 + .02, F + .965, D - .07), Vector((1, 0, 0)), 37)):
        a, b = Vector(a), Vector(b)
        pts = [a.lerp(b, i / 110) for i in range(111)]
        ridge(p, pts, [facing] * 111, .03, .055, seed, .2, .2)


def snow_landing(p):
    x0, x1, z1 = X0 + .0, X1 + .02, D + .035

    def base(u, v):
        return Vector((x0 + (x1 - x0) * u, F - .02, .004 + (z1 - .004) * v))

    def high(u, v):
        x, z = x0 + (x1 - x0) * u, z1 * v
        h = .115 + .03 * wob(x * 2.2, z * 2.2, 3) + .012 * wob(x * 8, z * 8, 1)
        # The wind packs it against the wall and into the far corner.
        h += .12 * math.exp(-z / .2) + .07 * math.exp(-(x - x0) / .26)
        # The way from the door to the stair is trodden.
        q = max(0, min(1, (x + 8.7) / .75))
        d = abs(z - (.16 + .68 * q)) if x > -9.05 else 1
        walked = max(0, min(1, (.42 - d) / .24)) * max(0, min(1, (x + 9.12) / .26))
        h = h * (1 - walked) + (.03 + .016 * wob(x * 9, z * 9, 8)) * walked
        e = min(1, min(u * (x1 - x0), (1 - u) * (x1 - x0)) / .06)
        f = min(1, (1 - v) * z1 / .07)
        return h * math.sqrt(1 - (1 - e) ** 2) * math.sqrt(1 - (1 - f) ** 2)

    lump(p, base, 90, 84, high)


def snow_caps(p):
    tops = [(at(t, side, 1.078), .05) for side in (-HALF, HALF) for t in (0, 1 / 3, 2 / 3, 1)]
    tops.append((Vector((X0 + .02, F + 1.133, D - .02)), .05))
    for k, (c, r) in enumerate(tops):
        # The cap leans down the wind.
        c = c + Vector((.008 + .004 * wob(k, 1, 1), .012, -.006))
        p.rings([[c + Vector((r * 1.06 * math.sin(a) * math.cos(b) * (1 + .1 * wob(k, b, a)), r * 1.5 * math.cos(a) if a < 1.57 else -.012, r * 1.06 * math.sin(a) * math.sin(b)))
                  for b in (-j * math.tau / 14 for j in range(14))] for a in (.03, .4, .8, 1.2, 1.55, 1.62)], 0)
    x = -7.38
    lump(p, lambda u, v: Vector((x - .115 + .23 * u, H - .683, .008 + .185 * v)), 16, 12, lambda u, v: .085 * rim(u, v, .3, .3) * (1 + .3 * wob(u * 3, v * 3, 4)))
    for y in (1.2, 3.1, 5):
        lump(p, lambda u, v: Vector((x - .08 + .16 * u, y + .034, .002 + .1 * v)), 14, 8, lambda u, v: .03 * rim(u, v, .3, .4))


def crumbs(p):
    """Thin snow in the foot of each ring. It is too fine for the remesh."""
    def drop(c, tan, w):
        p.rings([[Vector(c) + tan * (w * math.sin(a)) + Vector((0, .009 * math.cos(a) * math.cos(b), 0)) + tan.cross(UP) * (.0075 * math.sin(b) * math.cos(a)) for b in (j * math.tau / 6 for j in range(6))] for a in (-1.5, -.8, 0, .8, 1.5)], 0)
    for side in (-HALF, HALF):
        for i in range(N):
            if rng.random() < .24:
                continue
            t = (i + .5) / N
            tan = (at(t + .01, side) - at(t - .01, side)).normalized()
            up = (UP - tan * tan.dot(UP)).normalized()
            q = rng.uniform(-.25, .05)
            drop(at(t, side, .855) - up * .056 * math.cos(.68 + q) - tan * (-.056 * math.sin(.68 + q)), (tan * .85 + Vector((tan.x, 0, tan.z)) * .4).normalized(), rng.uniform(.018, .032))


def finish_snow(o, voxel, target):
    """One skin: join the banks, soften them, roughen them, then thin them."""
    bpy.context.view_layer.objects.active = o
    r = o.modifiers.new('r', 'REMESH')
    r.mode, r.voxel_size, r.use_smooth_shade = 'VOXEL', voxel, True
    s = o.modifiers.new('s', 'SMOOTH')
    s.factor, s.iterations = .5, 5
    tex = bpy.data.textures.new('grain', 'CLOUDS')
    tex.noise_scale, tex.noise_depth = .045, 3
    d = o.modifiers.new('d', 'DISPLACE')
    d.texture, d.texture_coords, d.strength, d.mid_level = tex, 'LOCAL', .009, .5
    dg = bpy.context.evaluated_depsgraph_get()
    faces = len(o.evaluated_get(dg).data.polygons) * 2
    q = o.modifiers.new('q', 'DECIMATE')
    q.ratio, q.use_collapse_triangulate = min(1, target / faces), True
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear()
    o.data = me
    me.shade_smooth()
    return faces


def build(snow_faces=30000):
    hard = Part()
    stair(hard); landing(hard); pipe(hard)
    iron = hard.object('hard')
    s = Part()
    snow_treads(s); snow_rails(s); snow_landing(s); snow_caps(s)
    snow = s.object('snow', 180)
    raw = finish_snow(snow, .0062, snow_faces)
    c = Part()
    crumbs(c)
    fine = c.object('crumbs', 180)
    print('raw snow faces', raw)
    return iron, snow, fine
