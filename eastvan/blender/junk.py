# Things that people leave in a lane: a mattress, old tyres, a tarp on a heap.
# Each part draws on a kit.Spot: u is left, v is the front, z is up, in metres.
# The list comes from docs/research/east-van-alleys/what-stands-in-a-lane.md.
import math
from mathutils import Vector
from kit import beam, loft, pipe, sheet


def mattress(a, r, long=1.9, tall=0.96, lean=0.30):
    """A single mattress on its long side. It leans back on a wall, and its top sags."""
    n, thick, front = 32, 0.19, 12
    # One slice: up the front, over the top, down the back.
    cut = [(1.0, k / front) for k in range(front + 1)] + [(0.86, 1.035), (0.14, 1.035)] + [(0.0, k) for k in (1.0, 0.66, 0.33, 0.0)] + [(0.14, -0.03), (0.86, -0.03)]

    def at(s, t, h):
        u, end = (s - 0.5) * long, min(s, 1 - s) * long
        # The corners are round.
        h = h if end > 0.06 else 0.5 + (h - 0.5) * (0.955 + 0.045 * end / 0.06)
        z = tall * h * (1 - 0.10 * math.sin(math.pi * s) ** 2 * max(0, h)) + 0.03
        # A tired mattress folds a little at the hip.
        v = 0.10 * math.sin(math.pi * min(1, max(0, h))) * (0.6 + 0.4 * math.sin(math.pi * s)) - lean * z / tall
        # Buttons pull the front in, so it stands in soft squares.
        puff = 0.032 * (abs(math.sin(math.pi * s * 8) * math.sin(math.pi * h * 3)) ** 0.5) if t == 1.0 else 0
        return Vector((u, v + t * thick + puff, z))
    rings = [[at(i / n, *c) for c in cut] for i in range(n + 1)]
    m = len(cut)
    for i in range(n):
        for j in range(m):
            k = (j + 1) % m
            sheet(a, [rings[i][j], rings[i + 1][j], rings[i + 1][k], rings[i][k]], 'mattress' if j < front else 'mattress side')
    # Blue ticking runs down the front.
    for i in range(1, 16):
        p = [[at(i / 16 + e, 1.0, j / front) + Vector((0, 0.003, 0)) for e in (-0.0036, 0.0036)] for j in range(front + 1)]
        for q, s in zip(p, p[1:]):
            sheet(a, [q[0], q[1], s[1], s[0]], 'ticking')
    # Rain left ragged marks. Each is a skin just over the front.
    for x, y, wide in ((0.27, 0.40, 0.23), (0.40, 0.22, 0.13), (0.74, 0.62, 0.15)):
        lay = lambda q, t: at(x + math.cos(t) * q * wide / long, 1.0, y + math.sin(t) * q * wide / tall * 0.8) + Vector((0, 0.006, 0.001))
        edge = [r.uniform(0.75, 1.15) for _ in range(18)]
        for k in range(18):
            t, u, e = 2 * math.pi * k / 18, 2 * math.pi * (k + 1) / 18, edge[(k + 1) % 18]
            sheet(a, [lay(0, 0), lay(edge[k] * 0.5, t), lay(e * 0.5, u)], 'mattress stain')
            sheet(a, [lay(edge[k] * 0.5, t), lay(edge[k], t), lay(e, u), lay(e * 0.5, u)], 'mattress stain')
    for ring in (rings[0][::-1], rings[-1]):
        mid = sum(ring, Vector()) / m
        for p, q in zip(ring, ring[1:] + ring[:1]):
            sheet(a, [mid, p, q], 'mattress side')
    # A cord runs round the edge of the front.
    edge = [at(i / n, 1.0, 1.0) for i in range(0, n + 1, 2)] + [at(1, 1.0, k / 4) for k in (3, 2, 1, 0)] + [at(i / n, 1.0, 0.0) for i in range(n - 2, -1, -2)] + [at(0, 1.0, k / 4) for k in (1, 2, 3, 4)]
    pipe(a, edge, 0.011, 'mattress cord', 5)


def tyre(a, r, at, way, wide=0.19, size=0.31):
    """One old tyre round the point at. way is the line of its axle."""
    at, way = Vector(at), Vector(way).normalized()
    side = way.orthogonal().normalized()
    up, n, w = way.cross(side), 26, wide / 2
    cut = ((0.60, -0.62), (0.64, -0.92), (0.80, -1.0), (0.94, -0.86), (1.0, -0.55), (1.0, 0.55), (0.94, 0.86), (0.80, 1.0), (0.64, 0.92), (0.60, 0.62), (0.70, 0.45), (0.86, 0.0), (0.70, -0.45))
    rings = []
    for i in range(n):
        t = 2 * math.pi * i / n
        d = side * math.cos(t) + up * math.sin(t)
        rings.append([at + d * size * k + way * w * h for k, h in cut])
    for i in range(n):
        p, q = rings[i], rings[(i + 1) % n]
        for j in range(len(cut)):
            k = (j + 1) % len(cut)
            sheet(a, [p[j], q[j], q[k], p[k]], 'felt' if j >= 9 and j < 12 else 'old tyre')
        # Tread blocks stand on every other step.
        if i % 2 == 0:
            for e in (-0.36, 0.36):
                b = rings[i][4].lerp(rings[(i + 1) % n][4], 0.5) - at
                b = (b - way * b.dot(way)).normalized()
                beam(a, at + b * size * 1.004 + way * w * (e - 0.24), at + b * size * 1.004 + way * w * (e + 0.24), size * 0.17, 0.016, 'old tyre', up=b)


def stone(a, r, at, size, mat='river stone'):
    """One round river stone."""
    at, n = Vector(at), 7
    wide, deep, flat, turn = size * r.uniform(0.85, 1.15), size * r.uniform(0.7, 1.0), size * r.uniform(0.55, 0.8), r.uniform(0, 3.14)
    rings = []
    for h, k in ((-0.8, 0.55), (-0.15, 1.0), (0.4, 0.88), (0.85, 0.45)):
        ring = []
        for j in range(n):
            t = 2 * math.pi * j / n
            x, y = math.cos(t) * wide * k * r.uniform(0.93, 1.07), math.sin(t) * deep * k * r.uniform(0.93, 1.07)
            ring.append(at + Vector((x * math.cos(turn) - y * math.sin(turn), x * math.sin(turn) + y * math.cos(turn), h * flat)))
        rings.append(ring)
    loft(a, rings, mat)


def drain_pipe(a, r):
    """A concrete pipe on its side, with cobbles that hold it."""
    long, out, inn, n = 0.92, 0.235, 0.185, 22
    ring = lambda u, k: [Vector((u, math.cos(2 * math.pi * j / n) * k, out + math.sin(2 * math.pi * j / n) * k)) for j in range(n)]
    # The collar at one end is wider.
    outer = [ring(-long / 2, out + 0.035), ring(-long / 2 + 0.13, out + 0.035), ring(-long / 2 + 0.17, out), ring(long / 2, out)]
    loft(a, outer, 'concrete', cap=False)
    loft(a, [ring(-long / 2, inn + 0.02), ring(-long / 2 + 0.1, inn), ring(long / 2, inn)], 'old concrete', cap=False)
    for u, p, q in ((-long / 2, out + 0.035, inn + 0.02), (long / 2, out, inn)):
        p, q = ring(u, p), ring(u, q)
        for j in range(n):
            k = (j + 1) % n
            sheet(a, [p[j], p[k], q[k], q[j]], 'concrete')
    for i in range(13):
        k = r.choice((-1, 1, 1))
        size = r.uniform(0.055, 0.10)
        stone(a, r, (r.uniform(-0.52, 0.52), k * (0.24 + r.uniform(0.0, 0.16)), size * 0.45), size)


def stone_pot(a, r):
    """A black plastic pot, full of stones."""
    n = 16
    ring = lambda z, k: [Vector((math.cos(2 * math.pi * j / n) * k, math.sin(2 * math.pi * j / n) * k, z)) for j in range(n)]
    loft(a, [ring(0, 0.125), ring(0.25, 0.165), ring(0.25, 0.180), ring(0.295, 0.183), ring(0.295, 0.165), ring(0.22, 0.158)], 'bag black')
    for i in range(12):
        t, k = 2.4 * i, 0.125 * math.sqrt(i / 12)
        stone(a, r, (math.cos(t) * k, math.sin(t) * k, 0.255 + 0.055 * (1 - k / 0.13)), r.uniform(0.038, 0.058))


def round_mirror(a, r, z):
    """A round traffic mirror on a fence post. It looks up the lane."""
    pipe(a, [(0, -0.10, z - 1.0), (0, -0.10, z + 0.02)], 0.024, 'galv', 8)
    pipe(a, [(0, -0.10, z - 0.03), (0, -0.02, z)], 0.016, 'galv', 6)
    n, size, tip = 28, 0.31, 0.16
    # The glass is a shallow dome that tips down.
    at = lambda k, v, j: Vector((math.cos(2 * math.pi * j / n) * k, v - math.sin(2 * math.pi * j / n) * k * tip, z + math.sin(2 * math.pi * j / n) * k))
    loft(a, [[at(size * k, 0.02 + 0.075 * (1 - k * k), j) for j in range(n)] for k in (0.97, 0.8, 0.6, 0.4, 0.2)], 'mirror')
    loft(a, [[at(size * k, v, j) for j in range(n)] for k, v in ((0.3, -0.035), (0.9, -0.02), (1.05, 0.0), (1.07, 0.03), (1.0, 0.045), (0.96, 0.022))], 'mirror rim', cap=False, foot=True)


def cloth(a, at, nu, nv, mat, odd=None):
    """A skin over at(s, t), for s and t from 0 to 1. odd names some faces."""
    p = [[Vector(at(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
    for i in range(nu):
        for j in range(nv):
            sheet(a, [p[i][j], p[i + 1][j], p[i + 1][j + 1], p[i][j + 1]], odd(i, j) if odd else mat)


def tarp_load(a, r, long=1.5, deep=1.42, tall=0.74):
    """A load under a blue tarp, for the bed of a pickup. Lumber sticks out at the left end."""
    lumps = [(r.uniform(0.2, 0.8), r.uniform(0.3, 0.7), r.uniform(0.16, 0.26), r.uniform(0.6, 1.0)) for _ in range(6)]
    fold = [r.uniform(0, 6.28) for _ in range(4)]

    def at(s, t):
        x, y = 2 * s - 1, 2 * t - 1
        edge = max(abs(x), abs(y))
        body = max(k * math.exp(-((s - p) ** 2 + (t - q) ** 2) / (2 * w * w)) for p, q, w, k in lumps)
        # The skirt falls steeply, and it folds.
        fall = 1 - max(0, (edge - 0.55) / 0.45) ** 2.6
        crease = 0.022 * math.sin(s * 23 + fold[0]) * math.sin(t * 9 + fold[1]) + 0.012 * math.sin(s * 41 + t * 17 + fold[2])
        out = 1 + 0.06 * math.sin(s * 31 + t * 27 + fold[3]) * max(0, edge - 0.6)
        return (x * long / 2 * out, y * deep / 2 * out, max(0.02, tall * (0.62 + 0.38 * body) * fall + crease))
    cloth(a, at, 24, 20, 'tarp blue', lambda i, j: 'tarp pale' if (i * 7 + j * 3) % 17 == 0 or i in (0, 23) else 'tarp blue')
    for s in (0.3, 0.68):
        pipe(a, [Vector(at(s, k / 14)) + Vector((0, 0, 0.012)) for k in range(15)], 0.008, 'bag strap', 5)
    for k in range(4):
        z, v = tall * 0.46 + 0.05 * k, r.uniform(-0.4, 0.4)
        beam(a, (0, v, z), (long / 2 + r.uniform(0.2, 0.75), v + r.uniform(-0.1, 0.1), z + r.uniform(-0.03, 0.06)), 0.14, 0.04, r.choice(('raw wood', 'raw wood dark', 'new wood')))

