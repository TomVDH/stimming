"""The shop front in Blender: bulkheads, windows, canopy, door, steps, newspaper box and their snow.
Run by build.py. Sizes are the toy's own (src/measures.ts, src/scene/shop.ts). The glass, the prints,
the neon and the crates stay in the toy.
"""
import math
import random

import bpy
import bmesh
from mathutils import Matrix, Vector

from model import UP, Part, finish_snow, lump, rim, wob

FRONT, CUT = 6.6, 1.9
END, BEND, NOSE = FRONT - .21, 1.16, .29
HALFW = CUT * math.sqrt(.5)
rng = random.Random(251)

# name, colour, roughness, wear, metal, snow
KINDS = [
    ('green', (.017, .060, .034), .36, .55, 0, 0),
    ('frame', (.150, .150, .143), .36, .12, .62, 0),
    ('housing', (.020, .022, .026), .42, .25, 0, 0),
    ('zinc', (.160, .168, .174), .44, .30, .45, 0),
    ('stone', (.175, .166, .144), .60, .40, 0, 0),
    ('concrete', (.215, .190, .160), .78, .55, 0, 0),
    ('red', (.560, .052, .038), .34, .35, 0, 0),
    ('rubber', (.012, .012, .014), .70, .10, 0, 0),
    ('snow', (.775, .810, .848), 1, 0, 0, 1),
    ('soffit', (.249, .238, .209), .62, .35, 0, 0),
]
GREEN, FRAME, HOUSING, ZINC, STONE, CONCRETE, RED, RUBBER, SNOW, SOFFIT = range(10)
SIDE = Matrix.Rotation(math.pi / 2, 4, 'Y')
DOOR = Matrix.Translation((-CUT / 2, 0, -CUT / 2)) @ Matrix.Rotation(math.pi / 4, 4, 'Y')


class Local(Part):
    """A part that builds in the frame of one wall: x along it, z out of it."""

    def __init__(self):
        super().__init__()
        self.frame = Matrix.Identity(4)

    def add(self, verts, faces, mat):
        super().add([self.frame @ Vector(p) for p in verts], faces, mat)

    def border(self, x0, x1, y0, y1, steps, mat):
        """A frame round an opening. steps: metres in from the edge, and metres out."""
        self.rings([[Vector((x0 + d, y0 + d, z)), Vector((x1 - d, y0 + d, z)), Vector((x1 - d, y1 - d, z)), Vector((x0 + d, y1 - d, z))] for d, z in steps], mat, caps=False)

    def bead(self, x0, x1, profile, mat, n=None):
        """A moulding along x. profile: metres out and metres up."""
        n = n or 1
        self.rings([[Vector((x0 + (x1 - x0) * i / n, y, z)) for z, y in profile] for i in range(n + 1)], mat)


ALU = [(0, .02), (0, .046), (.004, .05), (.021, .05), (.0245, .046), (.0255, .031), (.04, .031), (.0435, .027), (.0435, -.006)]


def bolt(p, at, out, r=.007, mat=ZINC):
    o = Vector(out)
    a = o.orthogonal().normalized()
    b = o.cross(a)
    c = Vector(at)
    p.rings([[c + o * z + (a * math.cos(q) + b * math.sin(q)) * s for q in (j * math.tau / 6 for j in range(6))] for s, z in ((r, 0), (r * .92, r * .45), (r * .3, r * .7))], mat)


def boards(p, x0, x1, y0, y1, z):
    """Beaded boards. Each joint has a groove and a round bead."""
    n = max(1, round((x1 - x0) / .098))
    w = (x1 - x0) / n
    cols = []
    for i in range(n):
        x = x0 + i * w
        d = .0022 * wob(i * 3.1, x0, 1)
        cols += [(x, z - .009), (x + .005, z + d), (x + w - .021, z + d), (x + w - .018, z - .006), (x + w - .0145, z + .001 + d), (x + w - .009, z + .003 + d), (x + w - .004, z + .001 + d)]
    cols.append((x1, z - .009))
    rows = [y0 + (y1 - y0) * k / 3 for k in range(4)]
    verts = [Vector((x, y, q)) for y in rows for x, q in cols]
    k = len(cols)
    p.add(verts, [(r * k + i, r * k + i + 1, (r + 1) * k + i + 1, (r + 1) * k + i) for r in range(3) for i in range(k - 1)], GREEN)


def bulkhead(p, x0, x1, low=0):
    boards(p, x0, x1, low + .13, .575, .006)
    p.bead(x0, x1, [(-.03, low), (.024, low), (.024, low + .115), (.018, low + .13), (.004, low + .138), (-.03, low + .138)], GREEN)
    p.bead(x0, x1, [(-.03, .552), (.006, .552), (.018, .562), (.02, .59), (.03, .604), (.03, .622), (-.03, .622)], GREEN)


def post(p, x0, x1):
    """A painted end post with a sunk panel."""
    p.box((x0, 0, -.25), (x1, 2.76, .018), GREEN, .006)
    p.box((x0 - .004, 0, -.02), (x1 + .004, .2, .034), GREEN, .008)
    p.border(x0 + .048, x1 - .048, .27, 2.6, [(0, .018), (0, .03), (.006, .034), (.016, .034), (.024, .026), (.03, .014), (.034, .0185)], GREEN)
    p.bead(x0 - .003, x1 + .003, [(.018, 2.64), (.032, 2.65), (.036, 2.68), (.05, 2.7), (.05, 2.735), (.018, 2.74)], GREEN)


def window(p, x0, x1):
    a, b = x0 + .3, x1 - .3
    mid = (a + b) / 2
    post(p, x0, a)
    post(p, b, x1)
    bulkhead(p, a, b)
    # The sill falls to a drip edge.
    p.bead(a - .03, b + .03, [(-.03, .612), (.122, .600), (.122, .586), (.134, .586), (.134, .628), (.128, .634), (-.03, .650)], ZINC)
    for lo, hi in ((a, mid), (mid, b)):
        p.border(lo, hi, .65, 2.75, ALU, FRAME)
        for x in (lo + .012, hi - .012):
            for y in (.78, 1.7, 2.62):
                bolt(p, (x, y, .05), (0, 0, 1), .0045)
    p.box((a, 2.735, -.12), (b, 2.78, .03), GREEN)
    # The back of the frame, as the room sees it.
    for x in (a + .02, mid, b - .02):
        p.box((x - .03, .65, -.12), (x + .03, 2.75, -.025), FRAME)


def pilaster(p, x):
    """A fluted pier with a stepped foot and head."""
    w, d, back = .118, .112, -.18
    plan = [(-w, back), (-w, d - .012), (-w + .01, d)]
    for i in range(5):
        c, r = -.084 + .042 * i, .0145
        plan += [(c - r - .002, d)] + [(c - r * math.cos(a), d - r * .8 * math.sin(a)) for a in (j * math.pi / 5 for j in range(6))] + [(c + r + .002, d)]
    plan += [(w - .01, d), (w, d - .012), (w, back)]
    p.rings([[Vector((x + a, y, b)) for a, b in plan][::-1] for y in [.55 + (2.5 - .55) * k / 12 for k in range(13)]], STONE, caps=False)

    def tier(y0, y1, g0, g1):
        p.rings([[Vector((x + s * (w + g), y, z)) for s, z in ((-1, back - .01), (-1, d + g), (1, d + g), (1, back - .01))][::-1] for g, y in ((g0, y0), (g1, y1))], STONE)

    for y0, y1, g0, g1 in ((0, .40, .034, .034), (.40, .43, .034, .022), (.43, .50, .02, .02), (.50, .55, .02, .004),
                           (2.48, 2.51, .004, .014), (2.51, 2.53, .014, .014), (2.53, 2.58, .008, .008), (2.58, 2.63, .012, .034), (2.63, 2.745, .036, .036)):
        tier(y0, y1, g0, g1)


def road(d):
    """The canopy's line round the corner, at d metres out from the walls."""
    k = BEND - (d - NOSE) * (math.sqrt(2) - 1)
    return [Vector((-END, 0, d)), Vector((-k, 0, d)), Vector((d, 0, -k)), Vector((d, 0, -END))]


def along(d, n=(44, 16, 44)):
    q, out = road(d), []
    for i, k in enumerate(n):
        out += [q[i].lerp(q[i + 1], j / k) for j in range(k)]
    return out + [q[3]]


def canopy(p):
    def course(profile, mat):
        lines = [along(d) for d, _ in profile]
        p.rings([[lines[j][i] + UP * y for j, (_, y) in enumerate(profile)] for i in range(len(lines[0]))], mat)

    course([(-.1, 2.74), (.284, 2.74), (.29, 2.746), (.29, 2.792), (-.1, 2.792)], SOFFIT)
    course([(-.1, 2.792), (.288, 2.792), (.288, 3.482), (-.1, 3.482)], HOUSING)
    # The retainers clip the acrylic. The top one carries a folded flashing.
    course([(.286, 2.788), (.312, 2.788), (.315, 2.792), (.315, 2.822), (.312, 2.826), (.2975, 2.828), (.286, 2.828)], FRAME)
    course([(.286, 3.478), (.2975, 3.478), (.312, 3.48), (.315, 3.484), (.315, 3.512), (.334, 3.514), (.334, 3.536), (.31, 3.541), (-.1, 3.588), (-.1, 3.482), (.286, 3.482)], FRAME)
    # A cover strip at each turn and at the two ends.
    q = road(.297)
    for i, c in enumerate(q):
        a, b = q[max(0, i - 1)], q[min(3, i + 1)]
        t = (b - a).normalized()
        o = Vector((-t.z, 0, t.x))
        for y0, y1 in ((2.8, 3.505),):
            p.rings([[c + UP * y + t * u + o * v for u, v in ((-.024, -.02), (-.024, .012), (-.014, .024), (.014, .024), (.024, .012), (.024, -.02))] for y in (y0, (y0 + y1) / 2, y1)], FRAME)
        for y in (2.85, 3.15, 3.46):
            bolt(p, c + UP * y + o * .024, o, .006)
    # Clips under the lower retainer, and the soffit's joints.
    line = along(.316)
    for i in range(3, len(line) - 2, 5):
        t = (line[i + 1] - line[i - 1]).normalized()
        o = Vector((-t.z, 0, t.x))
        m = Matrix((Vector((*t, 0)), (0, 1, 0, 0), Vector((*o, 0)), (0, 0, 0, 1))).transposed()
        m.translation = line[i] + UP * 2.806
        p.block(m, (.03, .02, .008), ZINC, .002)
        # Off the soffit's own points: a point under a strip bakes black and stains the board.
        a, b = (along(d)[i].lerp(along(d)[i + 1], .3) for d in (.02, .28))
        m = m.copy()
        m.translation = (a + b) / 2 + UP * 2.739
        p.block(m, (.022, .006, (b - a).length), SOFFIT, .002)


def door(p):
    for s in (-1, 1):
        x0, x1 = sorted((s * .6, s * (HALFW - .02)))
        p.box((min(s * .55, s * HALFW), 0, -.2), (max(s * .55, s * HALFW), .62, -.012), GREEN)
        bulkhead(p, x0, x1)
        p.bead(x0, x1, [(-.03, .618), (.044, .612), (.048, .62), (.048, .642), (-.03, .652)], ZINC)
        p.border(x0 - .02 * (s > 0), x1 + .02 * (s < 0), .65, 2.6, ALU, FRAME)
        # The jamb between the side light and the door.
        a, b = sorted((s * .505, s * .6))
        p.box((a, .3, -.12), (b, 2.6, .034), FRAME, .005)
        p.box((s * .552 - .012, .3, .03), (s * .552 + .012, 2.58, .046), FRAME, .004)
        pilaster(p, s * 1.24)
    # The header under the number, and its two mouldings.
    p.box((-1.14, 2.545, -.12), (1.14, 2.745, .046), HOUSING, .004)
    # The canopy's soffit follows the walls: this closes the corner between it and the header.
    p.box((-1.3, 2.743, -.2), (1.3, 2.79, .4), SOFFIT, 0)
    for y in (2.548, 2.735):
        p.bead(-1.12, 1.12, [(.04, y - .012), (.058, y - .009), (.062, y), (.058, y + .008), (.04, y + .01)], STONE)
    # The leaf: two stiles, a kick rail, a push rail and a top rail.
    p.border(-.5, .5, .325, 2.545, [(0, -.03), (0, .036), (.004, .04), (.05, .04), (.054, .036), (.0545, .024), (.057, .021), (.064, .021), (.0645, -.006)], FRAME)
    p.box((-.45, .37, -.03), (.45, .575, .03), FRAME, .004)
    p.box((-.42, .39, .028), (.42, .56, .034), ZINC, .003)
    for x in (-.4, 0, .4):
        for y in (.405, .545):
            bolt(p, (x, y, .034), (0, 0, 1), .005)
    p.box((-.45, 1.15, -.02), (.45, 1.208, .044), FRAME, .006)
    p.box((-.45, 2.46, -.03), (.45, 2.5, .034), FRAME, .004)
    # The pull: a black plate, two stand-offs and a bent grip.
    p.box((.392, 1.0, .036), (.462, 1.54, .046), RUBBER, .006)
    grip = [Vector((.427, 1.07 + .4 * t, .046 + .07 * min(1, math.sin(math.pi * t) * 2.4) ** .6)) for t in (j / 18 for j in range(19))]
    tube(p, grip, .0125, FRAME)
    # The closer: its body, its arm and its shoe.
    p.box((-.44, 2.452, .036), (-.16, 2.522, .092), HOUSING, .012)
    p.bar([Vector((-.3, 2.53, .066)), Vector((-.12, 2.545, .15)), Vector((.05, 2.556, .066))], UP, .008, .02, ZINC)
    for y in (.55, 1.45, 2.35):
        p.turned((-.503, y - .05, .046), [(.004, 0), (.0095, .004), (.0095, .096), (.004, .1)], ZINC, 8)
    p.box((-.5, .296, -.06), (.5, .326, .06), ZINC, .006)


def tube(p, pts, r, mat, k=8):
    rings = []
    for i, c in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        a = Vector((1, 0, 0)) if abs(t.x) < .9 else UP
        a = (a - t * a.dot(t)).normalized()
        b = t.cross(a)
        rings.append([c + (a * math.cos(q) + b * math.sin(q)) * r for q in (j * math.tau / k for j in range(k))])
    p.rings(rings, mat)


def steps(p):
    """Poured steps with worn, chipped edges and steel nosings."""
    for hw, y0, y1, z0, z1, seed in ((.95, 0, .3, -.3, .45, 1), (1.15, 0, .15, -.3, .8, 2)):
        nx = 46
        prof = [(z1, y0), (z1, y1 - .026), (z1 - .003, y1 - .016), (z1 - .016, y1 - .003), (z1 - .03, y1), (z1 - .15, y1), (z1 - .32, y1), (z0, y1)]
        out = []
        for i in range(nx + 1):
            x = -hw + 2 * hw * i / nx
            chip = max(0, wob(x * 5.2, seed, 0) - .24) * .055 + max(0, wob(x * 17, seed, 4) - .3) * .02
            out.append([Vector((x + .002 * wob(x * 9, y, seed), y - (chip * .7 if j in (3, 4) else 0) + .0025 * wob(x * 3, z * 5, seed), z - (chip if j in (1, 2, 3) else 0))) for j, (z, y) in enumerate(prof)])
        p.rings(out, CONCRETE)
        # The nosing stops short of the ends. One end has lifted.
        p.bead(-.82, .82, [(z1 - .03, y1 + .0015), (z1 - .03, y1 + .006), (z1 + .003, y1 + .006), (z1 + .007, y1 + .002), (z1 + .007, y1 - .024), (z1 + .002, y1 - .024)], ZINC, 14)
        for i in range(7):
            bolt(p, (-.75 + .25 * i, y1 - .012, z1 + .007), (0, 0, 1), .0045)
    # The mat: rubber bars on two wires.
    p.box((-.53, .3, .03), (.53, .309, .395), RUBBER, .004)
    for i in range(27):
        x = -.507 + .039 * i
        p.box((x - .009, .306, .038), (x + .009, .321, .387), RUBBER, .003)


def news(p):
    """The newspaper box: a rounded steel case on a post, with a coin head."""
    x, z, w, d = -6.14, .36, .315, .27
    f = z + d
    p.box((x - .2, 0, z - .19), (x + .2, .035, z + .19), HOUSING, .006)
    p.box((x - .11, .03, z - .1), (x + .11, .49, z + .1), RED, .012)
    p.block(Matrix.Translation((x, .83, z)), (w * 2, .7, d * 2), RED, .034)
    for s in (-1, 1):
        # Pressed ribs stiffen the sides.
        for y in (.62, .82, 1.02):
            p.box((x + s * w - .006, y - .012, z - .19), (x + s * w + .006, y + .012, z + .19), RED, .005)
    # The door, its hinge and its window seal.
    p.box((x - .285, .515, f - .01), (x + .285, 1.028, f + .012), RED, .008)
    p.border(x - .262, x + .262, .53, 1.01, [(0, .012 + f), (0, .024 + f), (.004, .028 + f), (.016, .028 + f), (.02, .024 + f), (.0205, .013 + f)], ZINC)
    p.box((x - .242, .55, f + .008), (x + .242, .99, f + .0145), HOUSING, .002)
    tube(p, [Vector((x - .28, .507, f + .008)), Vector((x + .28, .507, f + .008))], .008, ZINC, 6)
    tube(p, [Vector((x - .17 + .26 * t, 1.066, f + .002 + .055 * min(1, math.sin(math.pi * t) * 2.6))) for t in (j / 14 for j in range(15))], .0095, ZINC)
    # The coin head.
    p.box((x + .122, 1.03, f - .02), (x + .268, 1.166, f + .03), ZINC, .012)
    p.box((x + .165, 1.128, f + .029), (x + .225, 1.135, f + .0315), HOUSING, .0006)
    bolt(p, (x + .195, 1.075, f + .03), (0, 0, 1), .017, HOUSING)


def hard():
    p = Local()
    window(p, -FRONT, -CUT)
    news(p)
    p.frame = SIDE
    window(p, CUT, FRONT)
    p.frame = DOOR
    door(p)
    steps(p)
    p.frame = Matrix.Identity(4)
    canopy(p)
    o = p.object('shop', 32)
    split(o, .19)
    o.data.set_sharp_from_angle(angle=math.radians(32))
    return o


def split(o, most):
    """Light sits on the corners: no edge may be longer than this."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    # Quads stay quads: a long strip then splits across, not along.
    for _ in range(6):
        long = [e for e in bm.edges if e.calc_length() > most]
        if not long:
            break
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.to_mesh(o.data)
    bm.free()


# --- Snow -------------------------------------------------------------------

def snow():
    p = Local()
    for frame, x0, x1 in ((Matrix.Identity(4), -FRONT, -CUT), (SIDE, CUT, FRONT)):
        p.frame = frame
        a, b = x0 + .3, x1 - .3
        mid = (a + b) / 2
        for lo, hi, seed in ((a, mid, 3 + x0), (mid, b, 8 + x0)):
            lo, hi = lo + .026, hi - .026

            def high(u, v, lo=lo, hi=hi, seed=seed):
                x = lo + (hi - lo) * u
                # It drifts up the glass and into the corners.
                h = .045 + .02 * wob(x * 1.7, seed, 0) + .006 * wob(x * 8, v * 3, seed)
                h += .05 * math.exp(-v * 3.2) * (.7 + .8 * wob(x * 1.1, seed, 5))
                h += .055 * (math.exp(-(x - lo) / .11) + math.exp(-(hi - x) / .11)) * math.exp(-v * 1.6)
                f = min(1, (1 - v) / .3)
                return h * math.sqrt(max(0, 1 - (1 - f) ** 2.2)) * min(1, min(u, 1 - u) * (hi - lo) / .02 + .3)

            def over(u, v, lo=lo, hi=hi, seed=seed):
                x = lo + (hi - lo) * u
                return Vector((x, .645 - .017 * v, .026 + (.106 + .02 * wob(x * 4, seed, 2)) * v))

            lump(p, over, 88, 12, high)
    # The canopy: a bank against the wall with a lip that hangs over the edge.
    p.frame = Matrix.Identity(4)
    inner, outer = along(.0, (110, 44, 110)), along(.334, (110, 44, 110))
    n = len(inner) - 1
    run = [0.0]
    for q, r in zip(outer, outer[1:]):
        run.append(run[-1] + (r - q).length)

    def at(u):
        k = min(n - 1, int(u * n))
        t = u * n - k
        return inner[k].lerp(inner[k + 1], t), outer[k].lerp(outer[k + 1], t), run[k] + (run[k + 1] - run[k]) * t

    def slid(s):
        """0 where the snow has slid off the slope, else 1."""
        g = wob(s * .52, 4.2, 1) + .22 * wob(s * 3.1, 7, 2)
        return max(0, min(1, (g + .30) / .10))

    def top(u, v):
        q, r, s = at(u)
        hang = slid(s) * (.052 + .034 * wob(s * 1.9, 2, 6) + .016 * wob(s * 7, 2, 9))
        c = q.lerp(r, v) + (r - q).normalized() * (hang * v ** 6)
        return c + UP * (3.586 - .048 * v - hang * .55 * v ** 9)

    def deep(u, v):
        _, _, s = at(u)
        h = .115 + .035 * wob(s * .9, v, 3) + .014 * wob(s * 5, v * 3, 3) + .05 * math.exp(-v * 4)
        e = min(1, min(u, 1 - u) * run[-1] / .1)
        f = min(1, (1 - v) / .34)
        h *= math.sqrt(max(0, 1 - (1 - e) ** 2.2)) * (.12 + .88 * math.sqrt(max(0, 1 - (1 - f) ** 2.4)))
        k = slid(s)
        # A slide leaves a thin crust at the back.
        return h * k + (.028 * math.exp(-v * 5) + .004) * (1 - k)

    lump(p, top, 440, 18, deep, -.004)
    p.frame = DOOR
    for s in (-1, 1):
        for y, z, x0, x1, d in ((.3, .26, .62, .95, .2), (.15, .6, .7, 1.15, .22)):
            k = 5 * s + y

            def over(u, v, s=s, y=y, z=z, x0=x0, x1=x1, d=d):
                return Vector((s * (x0 + (x1 - x0) * u), y, z - d * .5 + (d + .1) * v))

            def high(u, v, k=k):
                return (.02 + .085 * u ** .8 + .03 * wob(u * 2.4, v * 2.4, k)) * (1 - (1 - min(1, u / .45)) ** 2) * rim(u, v, .3, .42)

            lump(p, over, 26, 18, high) if s > 0 else lump(p, lambda u, v, o=over: o(1 - u, v), 26, 18, lambda u, v, h=high: h(1 - u, v))
        # A thin roll on the side light's sill.
        lump(p, lambda u, v, s=s: Vector((s * .95 + (-.29 + .58 * u), .646 - .005 * v, .024 + .026 * v)), 34, 6, lambda u, v, s=s: (.02 + .014 * wob(u * 6, s, 1)) * rim(u, v, .1, .5))
    p.frame = Matrix.Identity(4)
    x, z = -6.14, .36
    lump(p, lambda u, v: Vector((x - .32 + .64 * u, 1.172, z - .275 + .55 * v)), 40, 36,
         lambda u, v: (.135 + .03 * wob(u * 2, v * 2, 5) + .035 * (1 - v)) * rim(u, v, .3, .3))
    lump(p, lambda u, v: Vector((x + .124 + .142 * u, 1.164, z + .25 + .048 * v)), 14, 8, lambda u, v: .03 * rim(u, v, .3, .4))
    o = p.object('shopsnow', 180)
    print('raw shop snow', finish_snow(o, .0075, 25000))
    return o
