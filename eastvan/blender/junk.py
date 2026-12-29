# Things that people leave in a lane: a mattress, old tyres, a tarp on a load, a torn tent.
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



# Block letters for a road-name board: strokes on a grid, 4 wide and 6 high.
LETTERS = {
    'A': (((0, 0), (0, 4), (2, 6), (4, 4), (4, 0)), ((0, 2.4), (4, 2.4))), 'D': (((0, 0), (0, 6), (2.6, 6), (4, 4.6), (4, 1.4), (2.6, 0), (0, 0)),),
    'I': (((2, 0), (2, 6)),), 'L': (((0, 6), (0, 0), (4, 0)),), 'M': (((0, 0), (0, 6), (2, 2.6), (4, 6), (4, 0)),),
    'O': (((1.3, 0), (0, 1.3), (0, 4.7), (1.3, 6), (2.7, 6), (4, 4.7), (4, 1.3), (2.7, 0), (1.3, 0)),),
    'R': (((0, 0), (0, 6), (2.8, 6), (4, 4.9), (4, 3.9), (2.8, 2.8), (0, 2.8)), ((2.2, 2.8), (4, 0))),
    'S': (((4, 5), (3, 6), (1, 6), (0, 5), (0, 4), (1, 3.1), (3, 2.9), (4, 2), (4, 1), (3, 0), (1, 0), (0, 1)),), 'W': (((0, 6), (0.9, 0), (2, 3.6), (3.1, 0), (4, 6)),),
}


def name_board(a, r, at, along, up, words, long=1.85, tall=0.30):
    """A long road-name board. at is its middle, along runs with the words, up runs up its face."""
    at, along, up = Vector(at), Vector(along).normalized(), Vector(up).normalized()
    out = along.cross(up)
    put = lambda x, y, lift: at + along * x + up * y + out * lift
    beam(a, put(-long / 2, 0, 0), put(long / 2, 0, 0), 0.012, tall, 'sign green', up=up)
    h, w, e = long / 2 - 0.022, tall / 2 - 0.022, 0.009
    # A pale line runs round the edge.
    for p, q in (((-h, -w), (h, -w)), ((-h, w), (h, w)), ((-h, -w), (-h, w)), ((h, -w), (h, w))):
        beam(a, put(*p, e), put(*q, e), 0.008, 0.003, 'stamp', up=out)
    size = tall * 0.50 / 6
    step = min(size * 5.9, (long - 0.16) / len(words))
    k, x = min(size, step / 5.4), -step * len(words) / 2
    for c in words:
        for line in LETTERS.get(c, ()):
            p = [put(x + u * k + step * 0.08, (v - 3) * size, e) for u, v in line]
            for q, s in zip(p, p[1:]):
                beam(a, q, s, size * 1.05, 0.003, 'stamp', up=out, ends=False)
        x += step


def rag(a, r, at, cols, short, far, rows=6):
    """Torn cloth that hangs from a pole. at(s, t) is its skin: s runs along the pole, t down from it."""
    reach, last = [], r.uniform(short, far)
    for _ in range(cols):
        last = min(far, max(short, last + r.uniform(-0.45, 0.45) * (far - short)))
        reach.append(last if r.random() > 0.12 else short * 0.5)
    for i, end in enumerate(reach):
        tip, tear, bias = r.uniform(0.05, 0.35), r.uniform(0.35, 0.65), r.uniform(-0.3, 0.3)
        edge = []
        for j in range(rows + 1):
            t = j / rows
            # A tongue keeps its full width down to the tear.
            thin = 1 if t < tear else 1 - (1 - tip) * (t - tear) / (1 - tear)
            mid = (i + 0.5 + bias * (1 - thin)) / cols
            edge.append([at(mid + k * thin * 0.5 / cols, t * end) for k in (-1, 1)])
        mat = 'tent stained' if r.random() < 0.22 else 'tent white'
        for p, q in zip(edge, edge[1:]):
            sheet(a, [p[0], p[1], q[1], q[0]], mat)


def carport(a, r, ground, wide=3.1, long=4.8):
    """What is left of a tent carport: a bent steel frame and rags. v runs out to the lane, u across, down the slope.

    ground(u, v) is the height of the lawn there."""
    w, eave, top, hoops = wide / 2, 1.92, 2.52, []
    for i in range(4):
        v = -long / 2 + long * i / 3
        # The frame leans down the slope, more at the lane end.
        lean, drop = 0.10 + 0.07 * i, (0, 0.02, 0.10, 0.42)[i]
        j = lambda: Vector((r.uniform(-0.025, 0.025), r.uniform(-0.03, 0.03), r.uniform(-0.02, 0.02)))
        feet = [Vector((k * w, v, ground(k * w, v))) for k in (-1, 1)]
        e0, e1 = Vector((-w + lean, v, eave)) + j(), Vector((w + lean, v, eave - drop * 0.4)) + j()
        ridge = Vector((lean, v + drop * 0.35, top - drop)) + j()
        hoops.append([feet[0], e0, (e0 + ridge) / 2, ridge, (ridge + e1) / 2, e1, feet[1]])
    # A car once hit the last hoop: one leg has a knee, and one rafter hangs low.
    bent = hoops[3]
    bent[4] += Vector((0.02, 0.10, -0.16))
    knee = (bent[5] + bent[6]) / 2 + Vector((-0.24, 0.16, 0.05))
    steel = 'steel'
    for i, p in enumerate(hoops):
        pipe(a, p[:6] + ([knee] if i == 3 else []) + [p[6]], 0.021, steel, 7)
        for k in (0, 6):
            # A square foot plate, and rust where the leg meets the grass.
            beam(a, p[k] + Vector((-0.07, 0, 0.008)), p[k] + Vector((0.07, 0, 0.008)), 0.14, 0.008, 'iron')
            pipe(a, [p[k], p[k] + (p[1 if k == 0 else 5] - p[k]) * 0.07], 0.0225, 'iron', 7)
        for k in (1, 3, 5):
            # The joints are sleeves.
            for q in (p[k - 1], p[k + 1]):
                if i == 3 and k == 5 and q is p[6]:
                    q = knee
                pipe(a, [p[k], p[k] + (q - p[k]).normalized() * 0.13], 0.027, steel, 7)
    for k in (1, 2, 3, 4, 5):
        for i in range(3):
            p, q = hoops[i][k], hoops[i + 1][k]
            if (k, i) == (2, 1):
                continue
            if (k, i) == (4, 2):
                # This rail came loose at one end and hangs, just over a car's roof.
                q = Vector((q.x + 0.06, q.y - 0.12, 1.62))
            pipe(a, [p, q], 0.017, steel, 6)
    # Rags. Each starts on a rail, runs down the slope, then falls free.
    fold = [r.uniform(0, 6.28) for _ in range(3)]

    def skin(i, k, way, s0, s1):
        """The cloth of one bay from rail k, toward rail k + way."""
        def at(s, t):
            s = s0 + (s1 - s0) * s
            p, q = hoops[i][k].lerp(hoops[i + 1][k], s), hoops[i][k + way].lerp(hoops[i + 1][k + way], s)
            d = (q - p).normalized()
            flat = min(t, 0.45)
            x = p + d * flat + Vector((0, 0, 0.024 - 0.10 * flat))
            # Past the rail the cloth hangs, and the wind moves its foot.
            x += (Vector((d.x * 0.16, 0, -1)) * (t - flat)) if t > flat else Vector()
            blow = 0.02 + 0.10 * t
            return x + Vector((math.sin(s * 19 + t * 5 + fold[0]) * blow * 0.6, math.sin(s * 11 + t * 7 + fold[1]) * blow * 0.5, math.sin(s * 27 + fold[2]) * 0.012))
        return at
    rag(a, r, skin(2, 3, -1, 0.08, 0.97), 13, 0.25, 1.15)
    rag(a, r, skin(2, 3, 1, 0.02, 0.70), 9, 0.2, 0.9)
    rag(a, r, skin(1, 3, -1, 0.45, 1.0), 6, 0.12, 0.6)
    rag(a, r, skin(1, 5, 1, 0.1, 0.9), 10, 0.10, 0.75)
    rag(a, r, skin(2, 1, -1, 0.35, 0.95), 7, 0.08, 0.42)
    rag(a, r, skin(0, 1, -1, 0.1, 0.6), 6, 0.08, 0.5)
    # Someone tied the cloth down. The cord still holds a brick.
    p, u = hoops[3][1], -w - 0.35
    q = Vector((u, long / 2 + 0.25, ground(u, long / 2 + 0.25) + 0.06))
    pipe(a, [p, p.lerp(q, 0.5) + Vector((0, 0, -0.10)), q], 0.005, 'bag strap', 4)
    beam(a, q + Vector((-0.10, 0.02, 0)), q + Vector((0.10, -0.03, 0)), 0.09, 0.06, 'clay')
    # The board leans on the lower legs, one end on the ground.
    u = w - 0.13
    ends = [Vector((u, long / 2 - 0.02, ground(u, long / 2) + 0.18)), Vector((u, long / 2 - 1.86, ground(u, long / 2 - 1.86) + 0.36))]
    name_board(a, r, (ends[0] + ends[1]) / 2, ends[1] - ends[0], (0.20, 0, 1), 'OLD SAWMILL RD')
    beam(a, (u + 0.05, long / 2 - 1.75, ground(u, long / 2 - 1.75) + 0.09), (u - 0.16, long / 2 - 1.60, ground(u, long / 2 - 1.6) + 0.09), 0.14, 0.18, 'old concrete')
