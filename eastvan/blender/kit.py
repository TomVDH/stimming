# Full-detail parts for the alley's garages: real boards, shingles, rafters and hinges.
# build.py imports it. stage.py shows one garage alone.
# A part draws on a Lot: u runs along the alley, v toward the alley, z up, in metres.
# Each part takes its own chance r, so a garage looks the same in each build.
import math
from mathutils import Vector


def sheet(a, pts, mat, uv=None):
    """One face. Its corners run left round the outside. uv is its map in metres."""
    a.quad([tuple(p) for p in pts], mat, uv)


def beam(a, p, q, wide, tall, mat, up=(0, 0, 1), ends=True):
    """A straight timber from p to q. wide lies across, tall lies along up."""
    p, q = Vector(p), Vector(q)
    d = (q - p).normalized()
    s = d.cross(Vector(up)).normalized()
    t = s.cross(d) * tall / 2
    s = s * wide / 2
    r = [[c - s - t, c + s - t, c + s + t, c - s + t] for c in (p, q)]
    for i in range(4):
        j = (i + 1) % 4
        sheet(a, [r[0][j], r[0][i], r[1][i], r[1][j]], mat)
    if ends:
        sheet(a, r[0], mat)
        sheet(a, r[1][::-1], mat)


def pipe(a, pts, radius, mat, n=8):
    """A round pipe through points, with mitred bends."""
    pts = [Vector(p) for p in pts]
    way = [(q - p).normalized() for p, q in zip(pts, pts[1:])]
    side = way[0].orthogonal().normalized()
    last = None
    for i, p in enumerate(pts):
        d = (way[max(0, i - 1)] + way[min(i, len(way) - 1)]).normalized()
        side = (side - d * side.dot(d)).normalized()
        up, wide = d.cross(side), 1.0
        if 0 < i < len(pts) - 1:
            wide = 1 / max(0.5, d.dot(way[i]))
        ring = [p + (side * math.cos(k) + up * math.sin(k)) * radius * wide for k in (2 * math.pi * j / n for j in range(n))]
        if last:
            for j in range(n):
                k = (j + 1) % n
                sheet(a, [last[j], last[k], ring[k], ring[j]], mat)
        else:
            sheet(a, ring[::-1], mat)
        last = ring
    sheet(a, last, mat)


def pick(r, mats):
    """One of (material, weight)."""
    k = r.random() * sum(w for _, w in mats)
    for m, w in mats:
        k -= w
        if k <= 0:
            return m
    return mats[-1][0]


def siding(a, r, at, along, out, long, z0, top, paint, wood, holes=(), pitch=0.118, dirt='lap dirt'):
    """Lapped boards on one wall. at is the wall's left end, seen from outside.
    top gives the free part of a row at a height: (from, to), or None. holes are (t0, t1, z0, z1)."""
    at, e, n, z = Vector((*at, 0)), Vector((*along, 0)), Vector((*out, 0)), z0
    row = 0
    while True:
        lo, hi = top(z), top(z + pitch)
        if lo is None or lo[1] - lo[0] < 0.08:
            break
        hi = hi or ((lo[0] + lo[1]) / 2 - 0.01, (lo[0] + lo[1]) / 2 + 0.01)
        cuts = sorted((h for h in holes if h[2] < z + pitch * 0.6 and h[3] > z + pitch * 0.4), key=lambda h: h[0])
        runs, t = [], lo[0]
        for h in cuts:
            runs.append((t, h[0]))
            t = h[1]
        runs.append((t, lo[1]))
        for t0, t1 in runs:
            t = t0
            while t1 - t > 0.02:
                w = r.uniform(1.1, 3.4)
                w = t1 - t if t1 - t < w + 0.5 else w
                # Damp climbs from the ground, so the paint leaves the low boards first.
                bare = r.random() < 0.015 + 0.30 * max(0, 1 - row / 4)
                mat = pick(r, wood if bare else paint)
                d0, d1, o = r.gauss(0, 0.0022), r.gauss(0, 0.0022), 0.017 + r.uniform(-0.002, 0.003)
                if r.random() < 0.03:
                    # A loose end drops and springs out.
                    d1 -= r.uniform(0.008, 0.02)
                    o += 0.006
                q0, q1 = t + 0.0015, t + w - 0.0015
                u0, u1 = max(q0, hi[0]) if t == lo[0] else q0, min(q1, hi[1]) if t + w >= lo[1] - 1e-6 else q1
                b0, b1 = at + e * q0 + n * o + Vector((0, 0, z + d0)), at + e * q1 + n * o + Vector((0, 0, z + d1))
                c0, c1 = at + e * u0 + n * 0.005 + Vector((0, 0, z + pitch + 0.012 + d0)), at + e * max(u0, u1) + n * 0.005 + Vector((0, 0, z + pitch + 0.012 + d1))
                sheet(a, [b0, b1, c1, c0], mat)
                sheet(a, [b0 - n * 0.016, b1 - n * 0.016, b1, b0], mat)
                if row:
                    # Dirt sits under the lap, so each board keeps its line from far off.
                    g0, g1 = at + e * q0 + n * 0.0085 + Vector((0, 0, z + d0)), at + e * q1 + n * 0.0085 + Vector((0, 0, z + d1))
                    down = Vector((0, 0, -0.013))
                    sheet(a, [g0 + down, g1 + down, g1, g0], dirt)
                for p, c, k in ((b0, c0, -1), (b1, c1, 1)):
                    f = [p, c, p - n * 0.014]
                    sheet(a, f if k < 0 else f[::-1], mat)
                t += w
        z += pitch
        row += 1


class Roof:
    """A gable roof with a tired ridge. The ridge runs along v."""

    def __init__(self, w, l, eave, pitch, over, ends, sag=0.045):
        self.half, self.long, self.sag = w / 2 + over, l / 2 + ends, sag
        self.slope = math.tan(math.radians(pitch))
        self.low = eave - over * self.slope
        self.run = self.half / math.cos(math.radians(pitch))

    def at(self, k, s, v, lift=0.0):
        """A point on side k, s metres up from the eave, raised off the deck."""
        f = s / self.run
        bend = 1 - (v / self.long) ** 2
        # The ridge sinks in the middle; the rafters sink between their ends.
        z = self.low + f * self.half * self.slope - self.sag * f * bend - 0.018 * math.sin(math.pi * min(1, f)) * bend
        c = math.cos(math.atan(self.slope))
        return Vector((k * (self.half * (1 - f) + lift * c * self.slope), v, z + lift * c))

    def side(self, k):
        return Side(lambda s, v, lift=0.0: self.at(k, s, v, lift), self.run, lambda s: (-self.long, self.long), k < 0)


class Hip:
    """Four slopes of one pitch. The ridge runs along v, or ends in a point."""

    def __init__(self, w, l, eave, pitch, over):
        self.half, self.long = w / 2 + over, l / 2 + over
        self.slope = math.tan(math.radians(pitch))
        self.low, self.cos = eave - over * self.slope, math.cos(math.radians(pitch))
        self.run = self.half / self.cos

    def at(self, k, s, v, lift=0.0):
        """A point on the long side k."""
        h = s * self.cos
        return Vector((k * (self.half - h + lift * self.cos * self.slope), v, self.low + h * self.slope + lift * self.cos))

    def end(self, e, s, u, lift=0.0):
        """A point on the short side e, to the alley or away from it."""
        h = s * self.cos
        return Vector((u, e * (self.long - h + lift * self.cos * self.slope), self.low + h * self.slope + lift * self.cos))

    def side(self, k):
        return Side(lambda s, v, lift=0.0: self.at(k, s, v, lift), self.run, lambda s: (-self.long + s * self.cos, self.long - s * self.cos), k < 0)

    def short(self, e):
        return Side(lambda s, u, lift=0.0: self.end(e, s, u, lift), self.run, lambda s: (-self.half + s * self.cos, self.half - s * self.cos), e > 0)


class Side:
    """One slope: a point for s up the slope and v along it, its length, and its two ends at a height."""

    def __init__(self, at, run, span, flip):
        self.at, self.run, self.span, self.flip = at, run, span, flip


# A row of shingles and a tab in metres, as roof.py bakes them.
ROW, TAB = 0.1425, 0.305


def shingles(a, r, g, tones, deck, new=None, expo=0.142, tab=0.305, holes=(), edge=True):
    """Three-tab shingles on one Side: a skin that bends with the roof. The page draws the tabs from the baked tile.
    new is a patch of late repairs: (s0, s1, v0, v1)."""
    # The map starts on a row at the eave, and on a tab of its own.
    off = TAB * r.randrange(8)

    def lay(c, mat, lift, up=True):
        q, uv = [g.at(s, v, lift) for s, v in c], [(v + off, s) for s, v in c]
        flip = up == g.flip
        sheet(a, q[::-1] if flip else q, mat, uv[::-1] if flip else uv)
    # The roof bends in short steps, so it never shows a crease.
    n = 20 if edge else 8
    for i in range(n):
        for s0, s1 in ((g.run * j / 3, g.run * (j + 1) / 3) for j in range(3)):
            c = [(s, lo + (hi - lo) * j / n) for s, (lo, hi), j in ((s0, g.span(s0), i), (s0, g.span(s0), i + 1), (s1, g.span(s1), i + 1), (s1, g.span(s1), i))]
            lay(c, tones[0], 0.011)
            lay(c, 'raw wood', -0.02, False)
        lo, hi = g.span(0)
        v0, v1 = lo + (hi - lo) * i / n, lo + (hi - lo) * (i + 1) / n
        # The first row hangs over the edge and shows its thickness.
        q = [g.at(-0.012, v0, 0.0), g.at(-0.012, v1, 0.0), g.at(0, v1, 0.011), g.at(0, v0, 0.011)]
        sheet(a, q[::-1] if g.flip else q, tones[0], [(0.02, 0.0), (0.06, 0.0), (0.06, 0.02), (0.02, 0.02)][::-1 if g.flip else 1])
    if new:
        s0, s1 = (round(k / ROW) * ROW for k in new[:2])
        # Its ends step tab by tab, as a roofer leaves them.
        for i in range(max(1, round((s1 - s0) / ROW))):
            at, shift = s0 + i * ROW, (i % 2) * TAB / 2 + TAB * r.choice((0, 0, 1))
            v0, v1 = (round((k + off) / TAB) * TAB - off for k in new[2:])
            for k in range(4):
                p, q = v0 + shift + (v1 - v0) * k / 4, v0 + shift + (v1 - v0) * (k + 1) / 4
                lay([(at, p), (at, q), (min(at + ROW, g.run), q), (min(at + ROW, g.run), p)], 'shingle new', 0.0145)


def caps(a, r, p, q, out0, out1, tones, wide=0.13, step=0.2):
    """Bent caps along a hip or a ridge from p up to q. out0 and out1 run down the two slopes; out1 lies left of the way up."""
    p, q = Vector(p), Vector(q)
    long, d = (q - p).length, (q - p).normalized()
    x = -0.02
    while x < long:
        c0, c1, mat = p + d * x, p + d * min(x + step + 0.03, long), tones[int(r.random() * len(tones))]
        up = Vector((0, 0, 0.022 + r.uniform(0, 0.004)))
        less = Vector((0, 0, up.z - 0.009))
        for o, k in ((Vector(out0), 1), (Vector(out1), -1)):
            f, m = [c0 + up + o * wide, c1 + less + o * wide, c1 + less, c0 + up], [(0.03, 0.015), (0.03, 0.125), (0.16, 0.125), (0.16, 0.015)]
            m = [(u + TAB * (round(x / step) % 8), w + ROW * 2) for u, w in m]
            sheet(a, f if k > 0 else f[::-1], mat, m if k > 0 else m[::-1])
            f = [c0 + o * wide, c1 + o * wide, c1 + less + o * wide, c0 + up + o * wide]
            sheet(a, f if k > 0 else f[::-1], mat)
        x += step


def ridge(a, r, f, tones, step=0.2):
    """Bent caps along the ridge, each over the next."""
    v = -f.long - 0.01
    while v < f.long:
        w, up, mat = step, 0.022 + r.uniform(0, 0.004), tones[int(r.random() * len(tones))]
        v1 = min(v + w + 0.03, f.long + 0.012)
        for k in (-1, 1):
            q, m = [f.at(k, f.run - 0.13, v, up), f.at(k, f.run - 0.13, v1, up - 0.009), f.at(k, f.run, v1, up - 0.009), f.at(k, f.run, v, up)], [(0.03, 0.015), (0.03, 0.125), (0.16, 0.125), (0.16, 0.015)]
            m = [(u + TAB * (round(v / step) % 8), w_ + ROW * 2) for u, w_ in m]
            sheet(a, q if k > 0 else q[::-1], mat, m if k > 0 else m[::-1])
            q = [f.at(k, f.run - 0.13, v, 0.004), f.at(k, f.run - 0.13, v1, 0.004), q[1], q[0]]
            sheet(a, q if k > 0 else q[::-1], mat)
        v += w


def moss(a, r, g, count, mat='moss', size=1.0):
    """A few thick cushions of moss near the eye. The page paints the rest between the tabs."""
    wide = g.span(0)[1]
    for _ in range(count // 6 if size < 2 else 0):
        s = round(g.run * r.random() ** 2.2 / 0.142) * 0.142 + r.uniform(-0.01, 0.03)
        v = (r.random() * 2 - 1) * wide
        if math.sin(v * 2.1 + s * 3) + math.sin(v * 0.9 - 1) < r.uniform(-0.9, 1.3) or s < 0 or abs(v) > g.span(s)[1]:
            continue
        w, h, n = r.uniform(0.02, 0.085) * size, r.uniform(0.006, 0.017), 6 if size < 2 else 5
        ring = [(s + math.sin(2 * math.pi * j / n) * w * 0.5 * r.uniform(0.7, 1.2), v + math.cos(2 * math.pi * j / n) * w * r.uniform(0.8, 1.5)) for j in range(n)]
        top = g.at(s, v, 0.012 + h)
        for j in range(n):
            p, q = ring[j], ring[(j + 1) % n]
            t = [g.at(p[0], p[1], 0.008), g.at(q[0], q[1], 0.008), top]
            sheet(a, t[::-1] if g.flip else t, mat)


def eaves(a, r, f, wall, trim, wood):
    """Rafter tails, a gutter board on each side, and barge boards with a purlin end at each gable."""
    for k in (-1, 1):
        n = round(2 * f.long / 0.6)
        for i in range(n + 1):
            v = -f.long + 0.05 + (2 * f.long - 0.1) * i / n
            beam(a, f.at(k, 0.02, v, -0.066), f.at(k, (f.half - wall + 0.12) / math.cos(math.atan(f.slope)), v, -0.066), 0.045, 0.09, wood)
        for i in range(4):
            v0, v1 = (-f.long + 2 * f.long * j / 4 for j in (i, i + 1))
            beam(a, f.at(k, 0, v0, -0.055) + Vector((k * 0.012, 0, 0)), f.at(k, 0, v1, -0.055) + Vector((k * 0.012, 0, 0)), 0.022, 0.12, trim)
    for e in (-1, 1):
        for k in (-1, 1):
            m = 3
            for i in range(m):
                s0, s1 = f.run * i / m, f.run * (i + 1) / m
                beam(a, f.at(k, s0, e * (f.long - 0.012), -0.092), f.at(k, s1, e * (f.long - 0.012), -0.092), 0.024, 0.15, trim)
            beam(a, f.at(k, f.run * 0.46, e * (f.long - 0.05), -0.12), f.at(k, f.run * 0.46, e * (f.long - 0.42), -0.12), 0.07, 0.11, wood)
        beam(a, f.at(1, f.run, e * (f.long - 0.05), -0.13), f.at(1, f.run, e * (f.long - 0.42), -0.13), 0.07, 0.13, wood)


def gutter(a, r, f, k, mat, foot, wall):
    """A half-round gutter that falls to the front, its straps, and the pipe down the corner."""
    n, ra, line = 6, 0.055, []
    for i in range(7):
        v = -f.long + 2 * f.long * i / 6
        c = f.at(k, 0, v, 0) + Vector((k * 0.082, 0, -0.035 - 0.03 * i / 6 + r.uniform(-0.004, 0.004)))
        line.append((c, [c + Vector((k * math.cos(t) * ra, 0, -math.sin(t) * ra)) for t in (math.pi * j / n for j in range(n + 1))]))
    for (_, p), (_, q) in zip(line, line[1:]):
        for j in range(n):
            for out in (1, -1):
                g = [p[j], q[j], q[j + 1], p[j + 1]] if out * k < 0 else [p[j + 1], q[j + 1], q[j], p[j]]
                if out < 0:
                    # The inside sits a little higher, so both sides show.
                    g = [x + Vector((0, 0, 0.003)) for x in g]
                sheet(a, g, mat)
    for i in range(1, 6):
        c = line[i][0]
        beam(a, c + Vector((-k * 0.07, 0, 0.012)), c + Vector((k * 0.06, 0, 0.006)), 0.02, 0.004, mat)
    end = line[-1][0] + Vector((0, -0.12, -0.05))
    x, v = k * (wall + 0.06), f.long - 0.62
    pipe(a, [end, end + Vector((0, 0, -0.07)), (x, v + 0.03, end.z - 0.30), (x, v, end.z - 0.42), (x, v, foot + 0.17), (x + k * 0.13, v, foot + 0.06)], 0.034, mat)
    for z in (end.z - 0.6, (end.z + foot) / 2, foot + 0.35):
        beam(a, (x - k * 0.055, v, z), (x + k * 0.037, v, z), 0.085, 0.025, mat)


def plank_leaf(a, r, u0, u1, ground, z1, v, turn, hinge, paint, iron, lock=False):
    """One swinging door leaf: upright boards, two ledges with a brace, long hinges. hinge is -1 or 1."""
    pin = Vector((u0 if hinge < 0 else u1, v, 0))
    z0 = max(ground(u0), ground(u1))
    drop = r.uniform(0.004, 0.012)

    def at(u, out, z):
        # The free edge sinks a little and swings out by turn.
        d = u - pin.x
        c, s = math.cos(turn), math.sin(turn)
        return Vector((pin.x + d * c, pin.y + abs(d) * s + out * c, z - abs(d) * drop))
    n = max(5, round((u1 - u0) / 0.14))
    for i in range(n):
        p, q = u0 + (u1 - u0) * i / n + 0.002, u0 + (u1 - u0) * (i + 1) / n - 0.002
        lo, hi, o, mat = ground((p + q) / 2) + r.uniform(0, 0.02) + (r.uniform(0.02, 0.07) if r.random() < 0.15 else 0), z1 - r.uniform(0, 0.004), r.uniform(-0.002, 0.003), pick(r, paint)
        # Three pieces: a face with two bevels, so a groove shows between the boards.
        b = 0.009
        for (x0, d0), (x1, d1) in (((p, -0.008), (p + b, 0)), ((p + b, 0), (q - b, 0)), ((q - b, 0), (q, -0.008))):
            sheet(a, [at(x1, o + d1, lo), at(x0, o + d0, lo), at(x0, o + d0, hi), at(x1, o + d1, hi)], mat)
        sheet(a, [at(p, o - 0.02, lo), at(p, o, lo), at(q, o, lo), at(q, o - 0.02, lo)], mat)
    mat = paint[0][0]
    for z in (z0 + 0.32, z1 - 0.3):
        beam(a, at(u0 + 0.03, 0.013, z), at(u1 - 0.03, 0.013, z), 0.024, 0.13, mat)
    lo, hi = (u0 + 0.06, u1 - 0.06) if hinge < 0 else (u1 - 0.06, u0 + 0.06)
    beam(a, at(lo, 0.013, z0 + 0.40), at(hi, 0.013, z1 - 0.38), 0.024, 0.12, mat)
    for z in (z0 + 0.32, z1 - 0.3):
        x0, x1 = pin.x + hinge * 0.03, pin.x - hinge * min(0.62, (u1 - u0) * 0.6)
        beam(a, at(x0, 0.029, z), at(x1, 0.029, z), 0.007, 0.045, iron)
        pipe(a, [at(pin.x + hinge * 0.012, 0.034, z - 0.045), at(pin.x + hinge * 0.012, 0.034, z + 0.045)], 0.011, iron, 6)
        for j in range(4):
            c = at(x0 + (x1 - x0) * (0.15 + 0.25 * j), 0.033, z)
            beam(a, c, c + Vector((0, 0.006, 0)), 0.016, 0.016, iron)
    if lock:
        x, z = (u1 if hinge < 0 else u0), (z0 + z1) / 2
        beam(a, at(x + hinge * 0.16, 0.006, z), at(x - hinge * 0.05, 0.006, z), 0.008, 0.04, iron)
        c = at(x + hinge * 0.02, 0.028, z - 0.045)
        beam(a, c + Vector((0, 0, -0.026)), c + Vector((0, 0, 0.022)), 0.048, 0.022, 'brass', up=(0, 1, 0))
        pipe(a, [c + Vector((-0.015, 0, 0.02)), c + Vector((-0.015, 0, 0.045)), c + Vector((0, 0, 0.056)), c + Vector((0.015, 0, 0.045)), c + Vector((0.015, 0, 0.02))], 0.004, 'galv', 5)
        pipe(a, [at(x + hinge * 0.2, 0.0, z + 0.12), at(x + hinge * 0.2, 0.05, z + 0.13), at(x + hinge * 0.2, 0.05, z + 0.29), at(x + hinge * 0.2, 0.0, z + 0.30)], 0.008, iron, 6)


def rolled(a, r, u0, u1, z0, z1, v, mat):
    """Paint from a wide roller, over old marks: strokes side by side with uneven ends."""
    u = u0
    while u < u1:
        w = min(r.uniform(0.17, 0.23), u1 - u + 0.02)
        lo, hi, n = z0 + r.uniform(-0.10, 0.10), z1 + r.uniform(-0.12, 0.12), 5
        for i in range(n):
            # A dry roller leaves a rough edge at each end.
            p, q = u + w * i / n, u + w * (i + 1) / n
            a0, a1 = lo + r.uniform(0, 0.035), hi - r.uniform(0, 0.05)
            sheet(a, [(q, v, a0), (p, v, a0), (p, v, a1), (q, v, a1)], mat)
        u += w - 0.012


def window(a, r, k, wall, v, z, w, h, trim, cols=3, rows=2, board=True, lit=False):
    """A deep-set side window on wall k: casing, a sloped sill, a drip cap, thin bars, and one pane gone to plywood."""
    def at(t, out, y):
        return Vector((k * (wall + out), v + t, y))
    # The dark core stands 25 mm in, so the glass sits just outside it.
    back = -0.02
    q = [at(-w / 2, back, z - h / 2), at(w / 2, back, z - h / 2), at(w / 2, back, z + h / 2), at(-w / 2, back, z + h / 2)]
    sheet(a, q if k > 0 else q[::-1], 'evening glass' if lit else 'glass')
    # The four sides of the hole.
    c = [(-w / 2, z - h / 2), (w / 2, z - h / 2), (w / 2, z + h / 2), (-w / 2, z + h / 2)]
    for i in range(4):
        (t0, y0), (t1, y1) = c[i], c[(i + 1) % 4]
        q = [at(t0, 0.055, y0), at(t1, 0.055, y1), at(t1, back, y1), at(t0, back, y0)]
        sheet(a, q if k > 0 else q[::-1], trim)
    for t in (-1, 1):
        beam(a, at(t * (w / 2 + 0.045), 0.03, z - h / 2 - 0.02), at(t * (w / 2 + 0.045), 0.03, z + h / 2 + 0.09), 0.09, 0.05, trim, up=(1, 0, 0))
    beam(a, at(-w / 2 - 0.11, 0.032, z + h / 2 + 0.05), at(w / 2 + 0.11, 0.032, z + h / 2 + 0.05), 0.055, 0.1, trim)
    beam(a, at(-w / 2 - 0.13, 0.05, z + h / 2 + 0.115), at(w / 2 + 0.13, 0.05, z + h / 2 + 0.115), 0.1, 0.018, trim, up=(k * 0.25, 0, 1))
    beam(a, at(-w / 2 - 0.12, 0.03, z - h / 2 - 0.03), at(w / 2 + 0.12, 0.03, z - h / 2 - 0.03), 0.13, 0.04, trim, up=(k * 0.2, 0, 1))
    # The sash, then its bars.
    f = back + 0.018
    for t in (-w / 2 + 0.025, w / 2 - 0.025):
        beam(a, at(t, f, z - h / 2), at(t, f, z + h / 2), 0.05, 0.034, trim, up=(1, 0, 0))
    for y in (z - h / 2 + 0.03, z + h / 2 - 0.025):
        beam(a, at(-w / 2 + 0.05, f, y), at(w / 2 - 0.05, f, y), 0.034, 0.055, trim)
    for i in range(1, cols):
        t = -w / 2 + 0.05 + (w - 0.1) * i / cols
        beam(a, at(t, f, z - h / 2 + 0.05), at(t, f, z + h / 2 - 0.05), 0.022, 0.024, trim, up=(1, 0, 0))
    for i in range(1, rows):
        y = z - h / 2 + 0.05 + (h - 0.1) * i / rows
        beam(a, at(-w / 2 + 0.05, f, y), at(w / 2 - 0.05, f, y), 0.024, 0.022, trim)
    if board:
        i, j = r.randrange(cols), r.randrange(rows)
        pw, ph = (w - 0.1) / cols, (h - 0.1) / rows
        t, y = -w / 2 + 0.05 + pw * (i + 0.5), z - h / 2 + 0.05 + ph * (j + 0.5)
        q = [at(t + x * pw / 2, back + 0.006, y + g * ph / 2) for x, g in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        sheet(a, q if k > 0 else q[::-1], 'raw wood')


def louvre(a, r, v, z, w, h, trim):
    """A vent in the gable: a frame with slats that lean out."""
    q = [(w / 2, v + 0.004, z - h / 2), (-w / 2, v + 0.004, z - h / 2), (-w / 2, v + 0.004, z + h / 2), (w / 2, v + 0.004, z + h / 2)]
    sheet(a, q, 'felt')
    for t in (-1, 1):
        beam(a, (t * w / 2, v + 0.022, z - h / 2 - 0.03), (t * w / 2, v + 0.022, z + h / 2 + 0.03), 0.045, 0.04, trim, up=(0, 1, 0))
        beam(a, (-w / 2, v + 0.022, z + t * h / 2), (w / 2, v + 0.022, z + t * h / 2), 0.04, 0.045, trim)
    n = max(3, round(h / 0.06))
    for i in range(n):
        y = z - h / 2 + h * (i + 0.5) / n
        beam(a, (-w / 2, v + 0.018, y), (w / 2, v + 0.018, y), 0.045, 0.008, trim, up=(0, 0.7, 1))


# The world place of each bulb over a garage door.
LAMPS = []


def barn_lamp(a, u, v, z, mat):
    """A shade on a bent arm, over the door, with a bulb in it. LAMPS keeps its place for the page's light."""
    beam(a, (u, v, z), (u, v + 0.03, z), 0.1, 0.1, mat)
    pipe(a, [(u, v + 0.02, z), (u, v + 0.12, z + 0.07), (u, v + 0.26, z + 0.09), (u, v + 0.35, z + 0.03), (u, v + 0.36, z - 0.03)], 0.011, mat, 6)
    n, c = 14, Vector((u, v + 0.36, z - 0.03))
    rings = [(0.028, 0.0), (0.045, -0.035), (0.15, -0.10), (0.155, -0.115)]
    for (r0, z0), (r1, z1) in zip(rings, rings[1:]):
        for j in range(n):
            p, q = (2 * math.pi * x / n for x in (j, j + 1))
            f = [c + Vector((math.cos(p) * r1, math.sin(p) * r1, z1)), c + Vector((math.cos(q) * r1, math.sin(q) * r1, z1)), c + Vector((math.cos(q) * r0, math.sin(q) * r0, z0)), c + Vector((math.cos(p) * r0, math.sin(p) * r0, z0))]
            sheet(a, f, mat)
            sheet(a, [x + Vector((0, 0, -0.003)) for x in f[::-1]], 'trim')
    ring = lambda k, h: [c + Vector((math.cos(2 * math.pi * j / 10) * k, math.sin(2 * math.pi * j / 10) * k, h)) for j in range(10)]
    loft(a, [ring(0.012, -0.135), ring(0.036, -0.115), ring(0.040, -0.09), ring(0.022, -0.05)], 'lamp', foot=True)
    LAMPS.append(a.p(*(c + Vector((0, 0, -0.15)))))


def meter(a, k, wall, v, z, eave):
    """An old power meter on wall k, and its pipe up through the eave."""
    def at(t, out, y):
        return Vector((k * (wall + out), v + t, y))
    beam(a, at(0, 0.075, z - 0.17), at(0, 0.075, z + 0.17), 0.2, 0.11, 'galv', up=(1, 0, 0))
    pipe(a, [at(0, 0.12, z + 0.03), at(0, 0.165, z + 0.03)], 0.075, 'pvc', 14)
    pipe(a, [at(0, 0.165, z + 0.03), at(0, 0.215, z + 0.03)], 0.062, 'glass', 14)
    pipe(a, [at(0, 0.075, z + 0.17), at(0, 0.075, eave - 0.02)], 0.02, 'galv')
    pipe(a, [at(0.05, 0.075, z - 0.17), at(0.05, 0.075, z - 0.5), at(0.05, 0.0, z - 0.6)], 0.014, 'galv', 6)
    for y in (z + 0.4, z + 0.75):
        if y < eave - 0.1:
            beam(a, at(-0.045, 0.05, y), at(0.045, 0.05, y), 0.1, 0.02, 'galv')


def panel_door(a, r, u0, u1, ground, z1, v, mats, lights=False, dents=True):
    """A roll-up door: four sections of raised panels, a rubber foot, a handle. lights puts glass in the top section."""
    low = max(ground(u0), ground(u1)) + 0.02
    cols, tall = max(3, round((u1 - u0) / 0.62)), (z1 - low) / 4
    # A concrete sill fills the gap where the ground falls away.
    q = [(u1, v + 0.03, ground(u1) - 0.1), (u0, v + 0.03, ground(u0) - 0.1), (u0, v + 0.03, low), (u1, v + 0.03, low)]
    sheet(a, q, 'old concrete')
    sheet(a, [(u1, v - 0.02, low), (u0, v - 0.02, low), (u0, v - 0.02, z1), (u1, v - 0.02, z1)], 'felt')
    beam(a, (u0, v, low + 0.012), (u1, v, low + 0.012), 0.03, 0.024, 'felt')
    for i in range(4):
        z, mat, o = low + 0.02 + i * tall, pick(r, mats), r.uniform(-0.003, 0.003)
        top = z + tall - 0.012
        sheet(a, [(u1, v + o, z), (u0, v + o, z), (u0, v + o, top), (u1, v + o, top)], mat)
        # The lip of each section catches light over a dark joint.
        sheet(a, [(u1, v + o, top), (u0, v + o, top), (u0, v - 0.015, top + 0.006), (u1, v - 0.015, top + 0.006)], mat)
        w = (u1 - u0) / cols
        for j in range(cols):
            c, x, y = u0 + w * (j + 0.5), w / 2 - 0.055, tall / 2 - 0.075
            m = (z + top) / 2
            glass = lights and i == 3
            b, d = 0.022, 0.011
            p = [(c + x, m - y), (c - x, m - y), (c - x, m + y), (c + x, m + y)]
            s = [(c + x - b, m - y + b), (c - x + b, m - y + b), (c - x + b, m + y - b), (c + x - b, m + y - b)]
            e = v + o + 0.0012
            for k in range(4):
                n = (k + 1) % 4
                # A dark line holds the edge of each panel, as dirt does.
                sheet(a, [(p[k][0], e, p[k][1]), (p[n][0], e, p[n][1]), (s[n][0], e + d, s[n][1]), (s[k][0], e + d, s[k][1])], 'panel dirt' if k == 0 and not glass else mat)
            sheet(a, [(s[k][0], e + (0.002 if glass else d), s[k][1]) for k in range(4)], 'glass' if glass else mat)
    c, z = (u0 + u1) / 2 + r.uniform(-0.1, 0.1), low + tall * 1.12
    pipe(a, [(c - 0.07, v, z), (c - 0.07, v + 0.045, z), (c + 0.07, v + 0.045, z), (c + 0.07, v, z)], 0.009, 'iron', 6)


def cedar_door(a, u0, u1, ground, z1, v):
    """Horizontal cedar boards with a strip of four dark lights under the head."""
    low = max(ground(u0), ground(u1)) + 0.025
    sheet(a, [(u1, v, ground(u1) - 0.1), (u0, v, ground(u0) - 0.1),
              (u0, v, low), (u1, v, low)], 'old concrete')
    for i in range(12):
        z = low + (z1 - low) * (i + 0.5) / 12
        h = (z1 - low) / 12 - 0.009
        if i == 10:
            beam(a, (u0, v, z), (u1, v, z), 0.025, h, 'black frame')
            step = (u1 - u0 - 0.32) / 4
            for j in range(4):
                c = u0 + 0.16 + step * (j + 0.5)
                beam(a, (c - step * 0.46, v + 0.014, z), (c + step * 0.46, v + 0.014, z),
                     0.008, h - 0.035, 'evening glass')
        else:
            # One horizontal course per slat, with a bevel along its head.
            w, t = u1 - u0, i * 0.18
            for (z0, d0, t0), (z2, d2, t2) in (((z - h / 2, 0.014, t), (z + h / 2 - 0.009, 0.014, t + 0.168)),
                                                ((z + h / 2 - 0.009, 0.014, t + 0.168), (z + h / 2, 0, t + 0.178))):
                sheet(a, [(u1, v + d0, z0), (u0, v + d0, z0), (u0, v + d2, z2), (u1, v + d2, z2)],
                      'cedar door', [(0, t0), (w, t0), (w, t2), (0, t2)])
    beam(a, (u0, v, low), (u1, v, low), 0.046, 0.045, 'felt')


def hood(a, x, v, z, span):
    """A folded sheet hood over the side window, on two timber knees."""
    p, q = v - span / 2, v + span / 2
    for t in (p + 0.13, q - 0.13):
        beam(a, (-x, t, z - 0.36), (-x - 0.46, t, z - 0.18), 0.055, 0.065, 'raw wood')
        beam(a, (-x, t, z - 0.04), (-x - 0.55, t, z - 0.19), 0.065, 0.08, 'trim')
    sheet(a, [(-x, p, z), (-x, q, z), (-x - 0.58, q, z - 0.16), (-x - 0.58, p, z - 0.16)], 'galv')
    for i in range(6):
        t = p + i * span / 5
        beam(a, (-x, t, z + 0.008), (-x - 0.58, t, z - 0.152), 0.014, 0.024, 'galv')
    beam(a, (-x - 0.58, p, z - 0.19), (-x - 0.58, q, z - 0.19), 0.024, 0.07, 'galv')


def sheet_door(a, r, u0, u1, ground, z1, v):
    """Two sheets of plywood on rough studs, where a door will come."""
    for p, q in ((u0, (u0 + u1) / 2), ((u0 + u1) / 2 + 0.006, u1)):
        sheet(a, [(q, v, ground(q) + 0.03), (p, v, ground(p) + 0.03), (p, v, z1), (q, v, z1)], 'plywood')
    for z in (0.75, 1.55):
        beam(a, (u0 - 0.05, v + 0.02, z), (u1 + 0.05, v + 0.02, z), 0.04, 0.09, 'new wood')


def frame(a, u0, u1, ground, tall, v, trim):
    """Jambs, a head board and a drip cap round one door, over a dark recess."""
    sheet(a, [(u1, v - 0.004, ground(u1) - 0.1), (u0, v - 0.004, ground(u0) - 0.1), (u0, v - 0.004, tall), (u1, v - 0.004, tall)], 'felt')
    for i, u in ((-1, u0), (1, u1)):
        beam(a, (u + i * 0.06, v, ground(u) - 0.08), (u + i * 0.06, v, tall + 0.02), 0.12, 0.062, trim, up=(0, 1, 0))
    beam(a, (u0 - 0.15, v, tall + 0.08), (u1 + 0.15, v, tall + 0.08), 0.058, 0.13, trim)
    beam(a, (u0 - 0.18, v + 0.021, tall + 0.155), (u1 + 0.18, v + 0.021, tall + 0.155), 0.1, 0.02, trim, up=(0, 0.2, 1))


def shakes(a, r, at, along, out, z0, top, mats, holes=(), pitch=0.19):
    """Cedar shakes on one wall, each its own piece, with uneven feet."""
    at, e, n, z = Vector((*at, 0)), Vector((*along, 0)), Vector((*out, 0)), z0
    while True:
        lo = top(z)
        if lo is None or lo[1] - lo[0] < 0.15:
            break
        hi = top(z + pitch) or ((lo[0] + lo[1]) / 2, (lo[0] + lo[1]) / 2)
        t = lo[0]
        while lo[1] - t > 0.03:
            w = min(r.uniform(0.09, 0.24), lo[1] - t)
            q0, q1, d = t + 0.002, t + w - 0.002, r.uniform(-0.009, 0.006)
            t += w
            if any(h[0] < (q0 + q1) / 2 < h[1] and h[2] < z + pitch / 2 < h[3] for h in holes):
                continue
            o, u0, u1 = 0.018 + r.uniform(-0.003, 0.004), min(max(q0, hi[0]), hi[1]), max(min(q1, hi[1]), hi[0])
            b0, b1 = at + e * q0 + n * o + Vector((0, 0, z + d)), at + e * q1 + n * o + Vector((0, 0, z + d))
            c = [at + e * u + n * 0.006 + Vector((0, 0, z + pitch + 0.01)) for u in ((u1, u0) if u1 - u0 > 0.004 else (u0,))]
            sheet(a, [b0, b1, *c], pick(r, mats))
            k = n * 0.0105 + Vector((0, 0, 0))
            if z > z0:
                g0, g1 = at + e * q0 + k, at + e * q1 + k
                sheet(a, [g0 + Vector((0, 0, z + d - 0.016)), g1 + Vector((0, 0, z + d - 0.016)), g1 + Vector((0, 0, z + d)), g0 + Vector((0, 0, z + d))], 'lap dirt')
        z += pitch


def stucco(a, r, at, along, out, long, z0, h, mat, holes=()):
    """Marks on a stucco wall: thin cracks from the corners, and a band of splashed dirt at the foot. The wall is the core."""
    at, e, n = Vector((*at, 0)), Vector((*along, 0)), Vector((*out, 0))
    p = lambda t, z, o=0.003: at + e * t + n * o + Vector((0, 0, z))
    m = max(6, int(long / 0.16))
    tops = [z0 + 0.09 + 0.07 * math.sin(i * 0.7) + r.uniform(0, 0.05) for i in range(m + 1)]
    for i in range(m):
        t0, t1 = long * i / m, long * (i + 1) / m
        if not any(h_[0] < (t0 + t1) / 2 < h_[1] and h_[2] < z0 for h_ in holes):
            sheet(a, [p(t0, z0 - 0.02, 0.0015), p(t1, z0 - 0.02, 0.0015), p(t1, tops[i + 1], 0.0015), p(t0, tops[i], 0.0015)], 'splash')
    for h_ in [*holes, (r.uniform(0.2, 0.8) * long, 0, 0, z0 + 0.2)]:
        if h_[3] > h - 0.1:
            continue
        t, z, way = h_[0], h_[3], r.uniform(1.0, 2.2)
        for _ in range(r.randrange(7, 15)):
            way += r.gauss(0, 0.35)
            t1, z1 = t + math.cos(way) * 0.11, z + abs(math.sin(way)) * 0.11
            if not 0.02 < t1 < long - 0.02 or z1 > h - 0.04:
                break
            d = Vector((z1 - z, t - t1)).normalized() * 0.0028
            sheet(a, [p(t + d.x, z + d.y), p(t1 + d.x, z1 + d.y), p(t1 - d.x, z1 - d.y), p(t - d.x, z - d.y)][::-1 if (e.cross(Vector((0, 0, 1))).dot(n)) < 0 else 1], mat)
            t, z = t1, z1


def wrapped(a, r, at, along, out, long, z0, h, holes=()):
    """House wrap on a wall that waits for its boards: long white sheets, red tape, staples of slack."""
    at, e, n = Vector((*at, 0)), Vector((*along, 0)), Vector((*out, 0))
    p = lambda t, z, o: at + e * t + n * o + Vector((0, 0, z))
    m = 9
    for z0_, z1_ in ((z0, z0 + 1.3), (z0 + 1.26, h)):
        g = [(long * i / m, 0.006 + r.uniform(0, 0.012), 0.006 + r.uniform(0, 0.012)) for i in range(m + 1)]
        for (t0, a0, b0), (t1, a1, b1) in zip(g, g[1:]):
            sheet(a, [p(t0, z0_, a0), p(t1, z0_, a1), p(t1, z1_, b1), p(t0, z1_, b0)], 'house wrap')
    tape = [(0, z0 + 1.25, long, z0 + 1.31)]
    tape += [(long * k, z0, long * k + 0.06, h) for k in (0.33, 0.71)]
    for t0, t1, y0, y1 in holes:
        tape += [(t0 - 0.05, y0, t0 + 0.02, y1), (t1 - 0.02, y0, t1 + 0.05, y1), (t0 - 0.12, y1 - 0.02, t1 + 0.12, y1 + 0.05)]
    for t0, y0, t1, y1 in tape:
        d = r.uniform(-0.012, 0.012)
        y0 = max(y0, z0)
        sheet(a, [p(t0, y0, 0.021), p(t1, y0 + d, 0.021), p(t1, y1 + d, 0.021), p(t0, y1, 0.021)], 'red tape')


def flat_roof(a, r, x, y, h, over, rolls, trim):
    """A low roof that falls away from the alley: rolled felt in strips, a metal edge, rafter tails, a stove pipe."""
    ax, ay = x + over, y + over
    z = lambda v: h + 0.17 + 0.05 * v / ay
    n = max(5, round(2 * ay / 0.92))
    for i in range(n):
        v0, v1, mat = -ay + 2 * ay * i / n, -ay + 2 * ay * (i + 1) / n, pick(r, rolls)
        m = 8
        lift = [r.uniform(0, 0.006) for _ in range(m + 1)]
        for j in range(m):
            u0, u1 = -ax + 2 * ax * j / m, -ax + 2 * ax * (j + 1) / m
            # Each strip laps the next toward the alley, so its edge shows.
            sheet(a, [(u0, v0 - 0.05, z(v0) + 0.013 + lift[j]), (u1, v0 - 0.05, z(v0) + 0.013 + lift[j + 1]), (u1, v1, z(v1) + 0.002), (u0, v1, z(v1) + 0.002)], mat)
            sheet(a, [(u0, v0 - 0.05, z(v0)), (u1, v0 - 0.05, z(v0)), (u1, v0 - 0.05, z(v0) + 0.013 + lift[j + 1]), (u0, v0 - 0.05, z(v0) + 0.013 + lift[j])], 'felt')
        if r.random() < 0.7:
            # Black mastic on a seam that leaked.
            c, w, k = r.uniform(-ax + 0.4, ax - 0.4), r.uniform(0.15, 0.6), 7
            for j in range(k):
                u0, u1 = c - w + 2 * w * j / k, c - w + 2 * w * (j + 1) / k
                sheet(a, [(u0, v0 - 0.1 - r.uniform(0, 0.04), z(v0) + 0.022), (u1, v0 - 0.1 - r.uniform(0, 0.04), z(v0) + 0.022), (u1, v0 + 0.03 + r.uniform(0, 0.05), z(v0) + 0.024), (u0, v0 + 0.03 + r.uniform(0, 0.05), z(v0) + 0.024)], 'cover paint')
    sheet(a, [(-ax, ay, z(ay) - 0.03), (ax, ay, z(ay) - 0.03), (ax, -ay, z(-ay) - 0.03), (-ax, -ay, z(-ay) - 0.03)], 'raw wood')
    edge = [((-ax, ay), (ax, ay)), ((-ax, -ay), (ax, -ay)), ((-ax, -ay), (-ax, ay)), ((ax, -ay), (ax, ay))]
    for p, q in edge:
        beam(a, (*p, z(p[1]) - 0.075), (*q, z(q[1]) - 0.075), 0.03, 0.17, trim)
        beam(a, (*p, z(p[1]) + 0.012), (*q, z(q[1]) + 0.012), 0.07, 0.022, 'galv')
    for i in range(round(2 * x / 0.6) + 1):
        u = -x + 2 * x * i / round(2 * x / 0.6)
        beam(a, (u, y - 0.05, z(y) - 0.09), (u, ay - 0.02, z(ay) - 0.09), 0.045, 0.11, 'raw wood')
    c = (-x * 0.45, -y * 0.35)
    pipe(a, [(*c, h), (*c, h + 0.85)], 0.055, 'galv', 12)
    pipe(a, [(*c, h + 0.87), (*c, h + 0.9)], 0.1, 'galv', 12)
    pipe(a, [(*c, h + 0.15), (*c, h + 0.24)], 0.085, 'cover paint', 12)


def garage(a, r, wide, deep, h, look, ground, low, foot=0.36):
    """One old garage. low is how far the ground lies under the floor at the two side walls, -u then +u.
    ground gives the height of the apron at the doors. look names its parts; see LOOK."""
    k = {**LOOK, **look}
    x, y, trim, size = wide / 2, deep / 2, k['trim'], k['size']
    f = Hip(wide, deep, h, k['pitch'], 0.34) if k['top'] == 'hip' else Roof(wide, deep, h, k['pitch'], 0.34, 0.36) if k['top'] == 'gable' else None
    skin, wall = k['skin'], k['wall']
    core = wall if skin == 'stucco' else 'felt'
    # The core stops light and closes the back. On a stucco garage it is the wall.
    c = 0.0 if skin == 'stucco' else 0.025
    a.box((0, 0, h / 2), (wide - 2 * c, deep - 2 * c, h), core)
    rise = f.slope * x if k['top'] == 'gable' else 0
    if rise:
        for e in (-1, 1):
            sheet(a, [(e * (x - c), e * (y - c), h), (-e * (x - c), e * (y - c), h), (0, e * (y - c), h + rise - 0.05)], 'plywood' if skin == 'wrap' else core)
    # The footing: old concrete, a little proud, and deeper where the ground falls.
    a.box((0, 0, foot / 2 - 0.5), (wide + 0.05, deep + 0.05, foot + 1.0), 'old concrete')

    # The doors share the front, with a post between two.
    n, tall = len(k['doors']), k['tall']
    gap = (wide - 0.86 - 0.42 * (n - 1)) / n
    doors = [(-wide / 2 + 0.43 + i * (gap + 0.42), -wide / 2 + 0.43 + i * (gap + 0.42) + gap) for i in range(n)]
    side = lambda z: (0.0, deep) if z < h - (0.13 if f else -0.02) else None

    def end(z):
        """The free width of the front wall at a height."""
        # The boards stop under the deck, where the ridge sinks too.
        if z < h - (0.13 if f else -0.02):
            return 0.0, wide
        if not rise:
            return None
        c = (z - h + 0.13) / f.slope
        return (c, wide - c) if c < x - 0.05 else None
    hole = []
    if k['glass']:
        v, gw, gh, gz = k['glass']
        hole = [(y - v - gw / 2 - 0.05, y - v + gw / 2 + 0.05, gz - gh / 2 - 0.05, gz + gh / 2 + 0.06)]
    ways = [(x - q - 0.05, x - p + 0.05, -1, tall + 0.14) for p, q in doors]
    walls = [((-x, y), (0, -1), (-1, 0), deep, side, hole), ((x, -y), (0, 1), (1, 0), deep, side, []), ((x, y), (-1, 0), (0, 1), wide, end, ways), ((-x, -y), (1, 0), (0, -1), wide, end, [])]
    for i, (at, along, out, long, top, holes) in enumerate(walls):
        # The eye sees one side and the front. The other two stay plain, unless all is asked.
        if i % 2 and not k['all']:
            continue
        if skin == 'lap':
            siding(a, r, at, along, out, long, foot, top, wall, k['bare'], holes, pitch=0.118 * size)
        elif skin == 'shake':
            shakes(a, r, at, along, out, foot, top, wall, holes, pitch=0.19 * size)
        elif skin == 'wrap':
            wrapped(a, r, at, along, out, long, foot, h - 0.02, holes)
        else:
            stucco(a, r, at, along, out, long, foot, h, 'crack', holes)
    if skin in ('lap', 'shake'):
        for i in (-1, 1):
            for j in (-1, 1):
                # Two corner boards that meet at the edge.
                beam(a, (i * (x + 0.012), j * (y - 0.035), foot - 0.02), (i * (x + 0.012), j * (y - 0.035), h - 0.03), 0.095, 0.03, trim, up=(1, 0, 0))
                beam(a, (i * (x - 0.03), j * (y + 0.012), foot - 0.02), (i * (x - 0.03), j * (y + 0.012), h - 0.03), 0.095, 0.03, trim, up=(0, 1, 0))
    if k['glass']:
        window(a, r, -1, x, v, gz, gw, gh, trim, board=k['board'], lit=k['lit'])
        if k.get('hood'):
            hood(a, x, v, gz + gh / 2 + 0.21, gw + 0.55)
    for (u0, u1), kind in zip(doors, k['doors']):
        frame(a, u0, u1, ground, tall, y + 0.034, 'new wood' if kind == 'sheet' else trim)
        if kind == 'plank':
            m = (u0 + u1) / 2
            plank_leaf(a, r, m + 0.006, u1 - 0.006, lambda u: ground(u) + 0.03, tall - 0.01, y + 0.05, 0.0, 1, k['door'], 'iron', True)
            plank_leaf(a, r, u0 + 0.006, m - 0.006, lambda u: ground(u) + 0.025, tall - 0.012, y + 0.05, math.radians(k['ajar']), -1, k['door'], 'iron')
            if k['painted']:
                rolled(a, r, m + 0.12, u1 - 0.25, 0.85, 1.7, y + 0.0545, 'cover paint')
        elif kind == 'panel':
            panel_door(a, r, u0 + 0.004, u1 - 0.004, ground, tall, y + 0.046, k['door'], k['lights'])
        elif kind == 'cedar':
            cedar_door(a, u0 + 0.006, u1 - 0.006, ground, tall, y + 0.055)
        else:
            sheet_door(a, r, u0 + 0.004, u1 - 0.004, ground, tall, y + 0.05)
    if rise and k['vent']:
        louvre(a, r, y + 0.018, h + rise * 0.36, *((0.46, 0.34) if wide < 4.6 else (0.7, 0.46)), trim)
    if k['lamp']:
        barn_lamp(a, 0, y + 0.03, min(tall + 0.32, h - 0.12 if not rise else 9), 'iron')
    if not f:
        flat_roof(a, r, x, y, h, 0.3, k['tones'], trim)
    else:
        lay = dict(expo=0.142 * size, tab=0.305 * size)
        if rise:
            eaves(a, r, f, x, trim, 'raw wood')
            for e in (-1, 1):
                g = f.side(e)
                shingles(a, r, g, k['tones'], 'felt', k['new'] if e < 0 else None, **lay)
                moss(a, r, g, k['moss'])
            ridge(a, r, f, k['tones'])
        else:
            hip_cover(a, r, f, x, y, k['tones'], size, k['moss'], trim=trim)
        for e, l in zip((-1, 1), low):
            if e < 0 or k['all']:
                gutter(a, r, f, e, k['pipe'], -l, x)
    if k['meter']:
        meter(a, -1, x, -y + 1.05, 1.5, h - 0.1)


def hip_cover(a, r, f, x, y, tones, size=1.0, tufts=0, big=1.0, holes=(), trim='trim'):
    """Eaves, tabs, moss and caps on a Hip. x and y are half the width and the length of the walls."""
    hip_eaves(a, f, x, y, trim, 'raw wood')
    for i, g in enumerate((f.side(-1), f.side(1), f.short(1), f.short(-1))):
        shingles(a, r, g, tones, 'felt', None, expo=0.142 * size, tab=0.305 * size, holes=() if i else holes, edge=size < 2)
        moss(a, r, g, tufts, size=big)
    peak = [Vector((0, e * (f.long - f.half), f.low + f.half * f.slope)) for e in (-1, 1)]
    down = lambda u, v: Vector((u * f.cos, v * f.cos, -f.slope * f.cos))
    step = 0.2 * max(1, size)
    for i in (-1, 1):
        for e in (-1, 1):
            p = Vector((i * f.half, e * f.long, f.low))
            # Square to the hip, down each of its two slopes.
            d = (peak[(e + 1) // 2] - p).normalized()
            o = [(w - d * w.dot(d)).normalized() for w in (down(i, 0), down(0, e))]
            caps(a, r, p, peak[(e + 1) // 2], *(o if i * e < 0 else o[::-1]), tones, step=step)
    caps(a, r, peak[0], peak[1], down(1, 0), down(-1, 0), tones, step=step)


def hip_eaves(a, f, x, y, trim, wood):
    """Rafter tails and a gutter board on all four sides."""
    reach = (f.half - x + 0.1) / f.cos
    for k in (-1, 1):
        for put, long in ((lambda s, t, l: f.at(k, s, t, l), f.long), (lambda s, t, l: f.end(k, s, t, l), f.half)):
            n = round(2 * long / 0.6)
            for i in range(1, n):
                t = -long + 2 * long * i / n
                beam(a, put(0.02, t, -0.066), put(reach, t, -0.066), 0.045, 0.09, wood)
            beam(a, put(0, -long, -0.055), put(0, long, -0.055), 0.022, 0.12, trim)


# The parts of a garage, and what each one is when a look does not say.
LOOK = dict(
    skin='lap',        # lap, shake, stucco or wrap
    wall=None,         # weighted paints for lap and shake, one material for stucco
    bare=[('raw wood', 3), ('raw wood dark', 1), ('old white 3', 1.5)],
    top='gable', pitch=27, tones=None, new=None, moss=420, pipe='galv',
    doors=('plank',),  # plank, panel, cedar or sheet, from -u to +u
    door=None, tall=2.2, lights=False, painted=False, ajar=0.0,
    glass=(-0.55, 0.98, 0.72, 1.62), board=False,
    vent=True, lamp=False, lit=False, meter=False, trim='trim',
    size=1.0,          # larger boards and tabs for a garage far off
    all=False,         # also the two walls that the eye never sees
)


# ---------- houses ----------
def house_roof(a, r, w, l, eave, pitch, over, tones, size=1.5, rich=True, dormer=None, light=False, new=False):
    """The roof of a house, and what stands on it. size makes the tabs larger, for a roof far off. Gives the Roof.
    dormer is (v, wide): where a room looks out on the -u side."""
    f = Roof(w, l, eave + 0.1, pitch, over, over, sag=r.uniform(0.05, 0.11))
    x, look = w / 2, dict(expo=0.142 * size, tab=0.305 * size, edge=size < 2)
    hole, patch = [], None
    if dormer:
        # The tabs run on where the dormer's low eaves meet the slope.
        s0 = f.run * 0.34
        s1 = f.run * 0.30 + 1.28 / math.sin(math.atan(f.slope)) - 0.1
        hole = [(s0, s1, dormer[0] - dormer[1] / 2 + 0.1, dormer[0] + dormer[1] / 2 - 0.1)]
    if new:
        s, v = f.run * r.uniform(0.15, 0.6), f.long * r.uniform(-0.7, 0.3)
        patch = (s, s + r.uniform(0.7, 1.4), v, v + r.uniform(1.2, 2.6))
    for k in (-1, 1):
        g = f.side(k)
        shingles(a, r, g, tones, 'felt', patch if k < 0 else None, holes=hole if k < 0 else (), **look)
        moss(a, r, g, int(150 / size), size=2.2 * size)
    ridge(a, r, f, tones, 0.2 * size)
    eaves(a, r, f, x, 'trim', 'raw wood')
    gutter(a, r, f, -1, 'galv' if r.random() < 0.5 else 'trim', 0.0, x)
    if dormer:
        dormer_room(a, r, f, *dormer, tones, size)
    if rich:
        for _ in range(r.choice((2, 3))):
            turtle(a, f, r.choice((-1, -1, 1)), f.run - r.uniform(0.5, 0.8), r.uniform(-0.75, 0.75) * f.long)
        for _ in range(r.choice((1, 2))):
            stack(a, r, f, r.choice((-1, -1, 1)), f.run * r.uniform(0.35, 0.8), r.uniform(-0.7, 0.7) * f.long)
    if light:
        skylight(a, f, -1, f.run * 0.55, f.long * r.uniform(-0.6, -0.2))
    return f


def lean_to(a, r, u0, u1, low, high, tones, size):
    """Shingles on a porch roof that falls to the alley. low and high are (v, z) of its two edges."""
    run = math.hypot(high[0] - low[0], high[1] - low[1])
    c, k = (low[0] - high[0]) / run, (high[1] - low[1]) / run
    g = Side(lambda s, u, lift=0.0: Vector((u, low[0] - s * c + lift * k, low[1] + s * k + lift * c + 0.02)), run, lambda s: (u0, u1), True)
    shingles(a, r, g, tones, 'felt', expo=0.142 * size, tab=0.305 * size, edge=size < 2)


def turtle(a, f, k, s, v):
    """A low hooded vent near the ridge."""
    w, long, h = 0.17, 0.30, 0.13
    c = [f.at(k, s - long / 2, v - w), f.at(k, s - long / 2, v + w), f.at(k, s + long / 2, v + w), f.at(k, s + long / 2, v - w)]
    t = [f.at(k, s - long / 2 - 0.05, v - w - 0.03, h), f.at(k, s - long / 2 - 0.05, v + w + 0.03, h), f.at(k, s + long / 2, v + w + 0.03, 0.05), f.at(k, s + long / 2, v - w - 0.03, 0.05)]
    lay = lambda q, mat: sheet(a, q if k > 0 else q[::-1], mat)
    lay(t, 'vent metal')
    lay([c[0], c[1], t[1], t[0]], 'felt')
    lay([c[1], c[2], t[2], t[1]], 'vent metal')
    lay([c[3], c[0], t[0], t[3]], 'vent metal')


def stack(a, r, f, k, s, v):
    """A drain pipe through the roof in a lead boot, or a furnace flue with a cap."""
    p, up = f.at(k, s, v), Vector((0, 0, 1))
    if r.random() < 0.6:
        h = r.uniform(0.3, 0.5)
        pipe(a, [p, p + up * h], 0.05, 'felt', 8)
        pipe(a, [p, p + up * 0.14], 0.075, 'galv', 8)
    else:
        h = r.uniform(0.7, 1.1)
        pipe(a, [p, p + up * h], 0.085, 'galv', 10)
        pipe(a, [p, p + up * 0.12], 0.14, 'galv', 10)
        pipe(a, [p + up * (h + 0.05), p + up * (h + 0.13)], 0.14, 'galv', 10)


def skylight(a, f, k, s, v):
    """A flat window in the roof, in a metal frame."""
    w, l, h = 0.36, 0.62, 0.11
    lay = lambda q, mat: sheet(a, q if k > 0 else q[::-1], mat)
    ring = lambda e, lift: [f.at(k, s - l - e, v - w - e, lift), f.at(k, s - l - e, v + w + e, lift), f.at(k, s + l + e, v + w + e, lift), f.at(k, s + l + e, v - w - e, lift)]
    o, t, g = ring(0.07, 0), ring(0.05, h), ring(-0.02, h + 0.004)
    lay(t, 'vent metal')
    lay(g, 'glass')
    for i in range(4):
        j = (i + 1) % 4
        lay([o[i], o[j], t[j], t[i]], 'vent metal')


def dormer_room(a, r, f, v, wide, tones, size):
    """A gabled dormer on the -u side: its front wall and window, two cheeks, and a small roof that runs into the big one."""
    s0 = f.run * 0.30
    foot = f.at(-1, s0, v)
    x, z0, tall, slope, over = -foot.x, foot.z, 1.28, f.slope * 0.9, 0.24
    half, top = wide / 2, z0 + tall
    peak = top + half * slope
    # Where the big roof reaches a height, as a distance from the ridge.
    cosine = math.cos(math.atan(f.slope))
    level = lambda z: f.half - (z - f.low) / f.slope + 0.03
    mat = r.choice(('shake grey', 'wall Cream', 'wall Slate', 'shake Heritage blue'))
    P = lambda u, t, z: Vector((-u, v + t, z))
    sheet(a, [P(x, half, z0 - 0.3), P(x, -half, z0 - 0.3), P(x, -half, top), P(x, 0, peak), P(x, half, top)], mat)
    for e in (-1, 1):
        q = [P(x, e * half, z0 - 0.3), P(x, e * half, top), P(level(top), e * half, top), P(level(z0 - 0.3), e * half, z0 - 0.3)]
        sheet(a, q if e < 0 else q[::-1], mat)
        beam(a, P(x + 0.012, e * (half - 0.05), z0 - 0.05), P(x + 0.012, e * (half - 0.05), top), 0.1, 0.03, 'trim', up=(1, 0, 0))
        # One slope: t runs from the front back into the big roof.
        run, c = (half + over) * math.hypot(1, slope), 1 / math.hypot(1, slope)
        low = top - over * slope + 0.06

        def at(s, t, lift=0.0, e=e):
            return P(x + over - t, e * (half + over - s * c + lift * c * slope), low + s * c * slope + lift * c)
        g = Side(at, run, lambda s: (0.0, x + over - level(low + s * c * slope)), e < 0)
        shingles(a, r, g, tones, 'felt', expo=0.142 * size, tab=0.305 * size, edge=size < 2)
        beam(a, at(0, 0.012, -0.07), at(run, 0.012, -0.07), 0.024, 0.13, 'trim')
        beam(a, at(0, 0, -0.04), at(0, x + over - level(low), -0.04), 0.02, 0.09, 'trim')
    a_, b_ = P(x + over, 0, low + (half + over) * slope + 0.03), P(level(peak + 0.06), 0, low + (half + over) * slope + 0.03)
    down = lambda e: Vector((0, e * c, -slope * c))
    caps(a, r, a_, b_, down(1), down(-1), tones, step=0.2 * size)
    window(a, r, -1, x, v, z0 + 0.62, min(1.3, wide * 0.52), 0.92, 'trim', cols=2, rows=2, board=False)


def chimney(a, r, u, v, z, h, wide=0.58):
    """A brick stack: a metal skirt at the roof, two steps out at the top, a cracked cap, a clay pot or two."""
    lean = Vector((r.uniform(-0.012, 0.012), r.uniform(-0.012, 0.012), 0))
    c = Vector((u, v, z))
    ring = lambda w, y: [c + lean * y + Vector((x * w / 2, t * w / 2, y)) for x, t in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    rings = [ring(wide, 0), ring(wide, h - 0.36), ring(wide + 0.07, h - 0.35), ring(wide + 0.07, h - 0.22), ring(wide + 0.14, h - 0.21), ring(wide + 0.14, h - 0.06), ring(wide + 0.02, h - 0.05)]
    loft(a, rings, 'brick', cap=False)
    loft(a, [ring(wide + 0.05, h - 0.06), ring(wide + 0.03, h + 0.01), ring(wide * 0.62, h + 0.05)], 'old concrete')
    n = r.choice((1, 1, 2))
    for i in range(n):
        p = c + Vector((0, (i - (n - 1) / 2) * 0.24, h + 0.03))
        for (r0, z0), (r1, z1) in (((0.11, 0), (0.09, 0.26)), ((0.115, 0.26), (0.115, 0.32))):
            m = 9
            for j in range(m):
                s, t = 2 * math.pi * j / m, 2 * math.pi * (j + 1) / m
                sheet(a, [p + Vector((math.cos(s) * r0, math.sin(s) * r0, z0)), p + Vector((math.cos(t) * r0, math.sin(t) * r0, z0)), p + Vector((math.cos(t) * r1, math.sin(t) * r1, z1)), p + Vector((math.cos(s) * r1, math.sin(s) * r1, z1))], 'clay')
        sheet(a, [p + Vector((math.cos(2 * math.pi * j / 9) * 0.114, math.sin(2 * math.pi * j / 9) * 0.114, 0.318)) for j in range(9)], 'felt')


# ---------- fences ----------
class Line:
    """The line of a fence: t runs along the alley, o out toward it, z up from the ground at t. Each bay leans its own way."""

    def __init__(self, b, side, x, y, ground, leans, bay):
        self.b, self.s, self.x, self.y, self.ground, self.leans, self.bay = b, side, x, y, ground, leans, bay

    def lean(self, t):
        k = min(max(t / self.bay, 0), len(self.leans) - 1.001)
        i = int(k)
        return self.leans[i] + (self.leans[i + 1] - self.leans[i]) * (k - i)

    def p(self, t, o, z):
        return (self.x - self.s * (o + self.lean(t) * z), self.y + t, self.ground(self.y + t) + z)

    def quad(self, pts, mat, uv=None):
        q = [self.p(*k) for k in pts]
        self.b.face(q if self.s > 0 else q[::-1], mat, uv if not uv or self.s > 0 else uv[::-1])


def picket(a, r, t, w, lo, hi, mat, o=0.0, tilt=0.0, ears=True, broken=False, thick=0.019):
    """One upright board. ears cuts its top corners; broken leaves a splintered end."""
    x = lambda f, z: t + w * f + tilt * (z - lo)
    if broken:
        top = [(1, hi - r.uniform(0, 0.12)), (0.72, hi - r.uniform(0.02, 0.16)), (0.5, hi), (0.22, hi - r.uniform(0.04, 0.2)), (0, hi - r.uniform(0, 0.1))]
    elif ears:
        top = [(1, hi - 0.032), (0.76, hi), (0.24, hi), (0, hi - 0.032)]
    else:
        top = [(1, hi), (0, hi)]
    # Seen from the alley, t runs to the left.
    ring = [Vector((x(1, lo), o, lo)), Vector((x(0, lo), o, lo))] + [Vector((x(f, z), o, z)) for f, z in top[::-1]]
    sheet(a, ring, mat)
    back = [p - Vector((0, thick, 0)) for p in ring]
    sheet(a, back[::-1], mat)
    n = len(ring)
    for i in range(1, n):
        j = (i + 1) % n
        sheet(a, [ring[j], ring[i], back[i], back[j]], mat)


def post(a, t, z, mat, o=-0.07, size=0.092, cap=None):
    beam(a, (t, o, -0.25), (t, o, z), size, size, mat, up=(1, 0, 0))
    if cap:
        h, e = size / 2 + 0.016, [(1, 1), (-1, 1), (-1, -1), (1, -1)]
        low = [Vector((t + i * h, o + j * h, z)) for i, j in e]
        rim = [p + Vector((0, 0, 0.018)) for p in low]
        for i in range(4):
            j = (i + 1) % 4
            sheet(a, [low[i], low[j], rim[j], rim[i]], cap)
            sheet(a, [rim[i], rim[j], Vector((t, o, z + 0.06))], cap)


def planks_old(a, r, t0, t1, tall, front_rails=False):
    """Grey boards of many years: gaps, slipped and broken ones, a few late repairs, rails that sag."""
    mats, t = [('weathered 0', 5), ('weathered 1', 4), ('weathered 2', 3), ('weathered 3', 1.5)], t0
    late = t0 + (t1 - t0) * r.uniform(0.1, 0.8) if r.random() < 0.5 else None
    while t < t1 - 0.05:
        w = min(r.uniform(0.125, 0.15), t1 - t)
        k, gap = r.random(), r.uniform(0.003, 0.013)
        fresh = late and late < t < late + 0.45
        if k > 0.025:
            hi = tall + r.uniform(-0.022, 0.022)
            drop, tilt = (r.uniform(0.03, 0.09), r.uniform(-0.05, 0.05)) if k < 0.07 else (0, r.gauss(0, 0.005))
            broken = 0.07 < k < 0.10
            picket(a, r, t, w - gap, 0.05 - drop + r.uniform(0, 0.03), (hi * r.uniform(0.62, 0.85) if broken else hi) - drop, 'new cedar' if fresh else pick(r, mats), r.uniform(-0.004, 0.004), tilt, True, broken)
        t += w
    o = 0.024 if front_rails else -0.042
    for z in ((0.28, tall - 0.2) if tall < 1.3 else (0.28, tall * 0.55, tall - 0.22)):
        m = 4
        for i in range(m):
            f0, f1 = i / m, (i + 1) / m
            s0, s1 = (-0.018 * math.sin(math.pi * f) for f in (f0, f1))
            beam(a, (t0 + (t1 - t0) * f0, o, z + s0), (t0 + (t1 - t0) * f1, o, z + s1), 0.038, 0.088, 'weathered 3', ends=i in (0, m - 1))


def cedar_lattice(a, r, t0, t1, tall):
    """A newer cedar panel: tight boards in a frame, a strip of lattice on top, posts with caps."""
    mats, deep = [('new cedar', 4), ('cedar 1', 3), ('cedar 2', 2)], 0.36 if tall > 1.3 else 0.24
    low, t = tall - deep, t0 + 0.05
    n = max(3, round((t1 - t0 - 0.1) / 0.14))
    w = (t1 - t0 - 0.1) / n
    for i in range(n):
        picket(a, r, t + i * w + 0.001, w - 0.003, 0.07, low, pick(r, mats), 0.0, 0.0, False)
    for z in (0.10, low, tall):
        beam(a, (t0 + 0.03, 0.004, z), (t1 - 0.03, 0.004, z), 0.05, 0.07 if z < tall else 0.045, 'new cedar')
    # Two layers of strips cross; each strip is cut by the frame.
    span, h = t1 - t0 - 0.08, deep - 0.05
    for way, o in ((1, 0.004), (-1, -0.006)):
        s = -h
        while s < span:
            p, q = (s, 0.0), (s + h, h)
            if p[0] < 0:
                p = (0.0, -s)
            if q[0] > span:
                q = (span, span - s)
            if q[0] - p[0] > 0.02:
                f = [(x if way > 0 else span - x, z) for x, z in (p, q)]
                c, d = (Vector((t0 + 0.04 + x, o, low + 0.03 + z)) for x, z in f)
                beam(a, c, d, 0.007, 0.03, 'cedar 1', ends=False)
            s += 0.105


def slats(a, r, t0, t1, tall):
    """Dark boards that lie level, with a thin gap between: a new fence for a new house."""
    z, n = 0.08, round((tall - 0.08) / 0.155)
    for i in range(n):
        beam(a, (t0 + 0.01, 0.0, z + 0.07), (t1 - 0.01, 0.0, z + 0.07), 0.022, 0.138, f'dark stain {r.randrange(2)}')
        z += 0.155


def chain_link(a, r, t0, t1, tall):
    """Galvanised mesh on pipes, slack in the middle."""
    for t in (t0, t1):
        pipe(a, [(t, 0, -0.2), (t, 0, tall + 0.04)], 0.03, 'galv', 8)
        pipe(a, [(t, 0, tall + 0.04), (t, 0, tall + 0.07)], 0.036, 'galv', 8)
    pipe(a, [(t0, 0, tall), (t1, 0, tall)], 0.021, 'galv', 6)
    span, h, step = t1 - t0, tall - 0.06, 0.085
    for way in (1, -1):
        s = -h
        while s < span:
            p, q = (max(s, 0.0), max(-s, 0.0)), (min(s + h, span), min(h, span - s))
            if q[0] - p[0] > 0.02:
                c, d = (Vector((t0 + (x if way > 0 else span - x), 0.004 * way, 0.04 + z)) for x, z in (p, q))
                beam(a, c, d, 0.004, 0.005, 'galv', ends=False)
            s += step


def block_wall(a, r, t0, t1, tall):
    """Pierced concrete blocks with a flower in each, on two solid courses, under a cap."""
    size, base = 0.29, 0.2
    n = max(1, round((t1 - t0) / size))
    size = (t1 - t0) / n
    rows = max(2, round((min(tall, 1.35) - base) / size))
    beam(a, (t0, -0.05, base / 2 - 0.12), (t1, -0.05, base / 2 - 0.12), 0.11, base + 0.24, 'pale block')
    for i in range(n):
        for j in range(rows):
            c, z, mat = t0 + (i + 0.5) * size, base + (j + 0.5) * size, f"pale block{r.choice(('', '', ' 1'))}"
            e, m = size / 2 - 0.004, 5
            P = lambda x, y, o: Vector((c - x, o, z + y))
            for q in range(4):
                g = lambda x, y: ((x, y), (-y, x), (-x, -y), (y, -x))[q]
                # The rim of the block, then an arc from corner to corner that makes the petals.
                f = [P(*g(-e, -e), 0), P(*g(e, -e), 0), P(*g(e - 0.026, -e + 0.026), 0), P(*g(-e + 0.026, -e + 0.026), 0)]
                sheet(a, f, mat)
                sheet(a, [f[3], f[2], f[2] - Vector((0, 0.09, 0)), f[3] - Vector((0, 0.09, 0))], mat)
                last = None
                for k in range(m + 1):
                    u = math.radians(45 + 90 * k / m)
                    ring = [g(math.cos(u) * rad, -e * 1.0 - 0.0 + math.sin(u) * rad - e * 0.32) for rad in (e * 1.02, e * 1.02 + 0.026)]
                    if last:
                        s = [P(*last[0], -0.004), P(*ring[0], -0.004), P(*ring[1], -0.004), P(*last[1], -0.004)]
                        sheet(a, s, mat)
                        sheet(a, [s[0], s[0] - Vector((0, 0.08, 0)), s[1] - Vector((0, 0.08, 0)), s[1]], mat)
                    last = ring
    top = base + rows * size
    beam(a, (t0 - 0.02, -0.05, top + 0.025), (t1 + 0.02, -0.05, top + 0.025), 0.17, 0.05, 'pale block 1')
    for t in (t0, t1):
        beam(a, (t, -0.05, -0.2), (t, -0.05, top + 0.12), 0.2, 0.2, 'pale block 1', up=(1, 0, 0))


def reeds(a, r, t0, t1, tall):
    """Thin canes wired to two rails, gone ragged on top."""
    t = t0
    while t < t1:
        w = r.uniform(0.010, 0.017)
        if r.random() > 0.04:
            hi, tilt = tall + r.gauss(0, 0.035) - (r.uniform(0.1, 0.5) if r.random() < 0.05 else 0), r.gauss(0, 0.012)
            o = r.uniform(-0.006, 0.006)
            sheet(a, [(t + w, o, 0.02), (t, o, 0.02), (t + tilt, o, hi), (t + w + tilt, o, hi)], f'reed {r.randrange(3)}')
        t += w - r.uniform(0, 0.002)
    for z in (0.3, tall * 0.62, tall - 0.14):
        beam(a, (t0, 0.012, z), (t1, 0.012, z), 0.004, 0.012, 'iron', ends=False)
        beam(a, (t0, -0.04, z), (t1, -0.04, z), 0.04, 0.06, 'weathered 3')


def gate(a, r, t0, t1, tall, mats, bars):
    """A garden gate that hangs a little low, with a ledge and brace, two strap hinges and a latch."""
    n, sag = max(4, round((t1 - t0) / 0.14)), r.uniform(0.012, 0.03)
    w = (t1 - t0 - 0.03) / n
    for i in range(n):
        picket(a, r, t0 + 0.015 + i * w, w - 0.004, 0.07 - sag * i / n, tall - sag * i / n + 0.03 * math.sin(math.pi * (i + 0.5) / n), pick(r, mats), 0.004, 0.0, False)
    for z in (0.3, tall - 0.28):
        beam(a, (t0 + 0.03, 0.02, z), (t1 - 0.03, 0.02, z - sag), 0.03, 0.09, bars)
    beam(a, (t0 + 0.08, 0.02, 0.36), (t1 - 0.08, 0.02, tall - 0.36), 0.028, 0.085, bars)
    for z in (0.3, tall - 0.28):
        beam(a, (t0 - 0.05, 0.04, z), (t0 + 0.34, 0.04, z), 0.006, 0.04, 'iron')
    beam(a, (t1 - 0.13, 0.03, tall * 0.62), (t1 + 0.05, 0.03, tall * 0.62), 0.014, 0.03, 'iron')
    pipe(a, [(t1 - 0.1, 0.02, tall * 0.62 + 0.05), (t1 - 0.1, 0.07, tall * 0.62 + 0.06), (t1 - 0.1, 0.07, tall * 0.62 + 0.17), (t1 - 0.1, 0.02, tall * 0.62 + 0.18)], 0.007, 'iron', 6)


def fence(b, r, side, x, y0, y1, ground, tall, kinds, way_in=False):
    """A run of fence in bays, one kind after another. way_in puts a gate in the first bay that has room."""
    long = y1 - y0
    n = max(1, round(long / 2.35))
    bay = long / n
    old = [k in ('old', 'reed') for k in kinds]
    a = Line(b, side, x, y0, ground, [r.gauss(0, 0.045) if old[min(i, n - 1) % len(kinds)] else r.gauss(0, 0.006) for i in range(n + 1)], bay)
    for i in range(n):
        kind, t0, t1 = kinds[i % len(kinds)], i * bay, (i + 1) * bay
        if way_in and bay > 1.25 and kind in ('old', 'lattice', 'slat'):
            wide, way_in = 0.92, False
            mats = [('weathered 0', 2), ('weathered 1', 2)] if kind == 'old' else [('new cedar', 2), ('cedar 1', 1)] if kind == 'lattice' else [('dark stain 0', 1), ('dark stain 1', 1)]
            gate(a, r, t0 + 0.09, t0 + 0.09 + wide, tall, mats, mats[1][0])
            t0 += wide + 0.18
            post(a, t0 - 0.045, tall + 0.05, mats[0][0])
        {'old': lambda: planks_old(a, r, t0, t1, tall, side > 0 and x > 6 and i % 2 == 1), 'lattice': lambda: cedar_lattice(a, r, t0, t1, tall), 'slat': lambda: slats(a, r, t0, t1, tall),
         'link': lambda: chain_link(a, r, t0, t1, min(tall, 1.45)), 'block': lambda: block_wall(a, r, t0, t1, tall), 'reed': lambda: reeds(a, r, t0, t1, tall)}[kind]()
    for i in range(n + 1):
        near = {kinds[min(max(k, 0), n - 1) % len(kinds)] for k in (i - 1, i)}
        t = min(max(i * bay, 0.045), long - 0.045)
        if near <= {'block', 'link'}:
            continue
        if 'lattice' in near:
            post(a, t, tall + 0.05, 'new cedar', o=-0.03, cap='cedar 2')
        elif 'slat' in near:
            post(a, t, tall + 0.03, 'dark stain 0', o=-0.06)
        else:
            post(a, t, tall + r.uniform(-0.12, 0.10), 'weathered 3', size=r.uniform(0.085, 0.1))


# ---------- things that stand in the lane ----------
class Spot:
    """A place for one thing: v is its front, u its left seen from the front, z up. It leans with the slope of the ground."""

    def __init__(self, b, x, y, z, way, slope=0.0):
        self.b, self.s, self.at = b, 1, Vector((x, y, z))
        self.f, self.l = Vector((math.cos(way), math.sin(way), 0)), Vector((math.sin(way), -math.cos(way), 0))
        # Up stands square to the ground, which falls along y.
        self.up = Vector((0, -slope, 1)).normalized()
        self.slope = slope

    def p(self, u, v, z):
        q = self.at + self.l * u + self.f * v
        q.z += (q.y - self.at.y) * self.slope
        return tuple(q + self.up * z)

    def quad(self, pts, mat, uv=None):
        self.b.face([self.p(*k) for k in pts], mat, uv)


def soft(hw, hd, rad, z, n=3, v=0.0):
    """A ring round a box with soft corners, at height z. It runs left round, seen from above."""
    out = []
    for i, (x, y) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for j in range(n + 1):
            t = math.pi / 2 * (i + j / n)
            out.append(Vector((x * (hw - rad) + math.cos(t) * rad, v + y * (hd - rad) + math.sin(t) * rad, z)))
    return out


def loft(a, rings, mat, cap=True, foot=False):
    """Skin over rings, from low to high."""
    n = len(rings[0])
    for p, q in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            sheet(a, [p[i], p[j], q[j], q[i]], mat)
    if cap:
        sheet(a, rings[-1], mat)
    if foot:
        sheet(a, rings[0][::-1], mat)


def cart(a, r, body, lid, big=1.0, open_=0.0, bag=None):
    """A city bin on two wheels. big 1 is the 240 litre size. open_ lifts the lid, in radians. bag is a full sack under it."""
    w, d, h = 0.285 * big ** 0.6, 0.345 * big ** 0.6, 0.98 * big ** 0.45
    # The foot steps in at the back, where the wheels sit.
    rings = [soft(w * 0.76, d * 0.72, 0.05, 0.025, v=0.03), soft(w * 0.80, d * 0.76, 0.055, 0.06, v=0.03), soft(w * 0.84, d * 0.82, 0.055, h * 0.30, v=0.02), soft(w * 0.93, d * 0.93, 0.055, h * 0.80),
             soft(w * 0.945, d * 0.95, 0.055, h * 0.865), soft(w * 1.0, d * 1.0, 0.06, h * 0.875), soft(w * 1.0, d * 1.0, 0.06, h * 0.945)]
    loft(a, rings, body, cap=False, foot=True)
    # A dark mouth, for a lid that stands open.
    sheet(a, soft(w * 0.97, d * 0.97, 0.05, h * 0.93), 'felt')
    front = lambda z: d * (0.82 + 0.11 * (z / h - 0.30) / 0.5) + 0.02 * (1 - z / h)
    side = lambda z: w * (0.84 + 0.09 * (z / h - 0.30) / 0.5)
    # Ribs down each side, and a raised panel in front.
    for k in (-1, 1):
        for v in (-0.42, 0.0, 0.42):
            beam(a, (k * (side(h * 0.33) + 0.004), v * d, h * 0.33), (k * (side(h * 0.78) + 0.004), v * d, h * 0.78), 0.035, 0.014, body, up=(k, 0, 0))
    lo, hi = h * 0.38, h * 0.62
    q = [(w * 0.5, front(lo) + 0.009, lo), (-w * 0.5, front(lo) + 0.009, lo), (-w * 0.5, front(hi) + 0.009, hi), (w * 0.5, front(hi) + 0.009, hi)]
    sheet(a, q, body)
    for p, s in zip(q, q[1:] + q[:1]):
        o = Vector((0, -0.012, 0))
        sheet(a, [Vector(p) + o, Vector(s) + o, s, p][::-1], body)
    # The bar that the truck grabs, across a dark pocket.
    z = h * 0.70
    sheet(a, [(w * 0.62, front(z) + 0.004, z - 0.045), (-w * 0.62, front(z) + 0.004, z - 0.045), (-w * 0.62, front(z) + 0.006, z + 0.045), (w * 0.62, front(z) + 0.006, z + 0.045)], 'felt')
    pipe(a, [(w * 0.62, front(z) + 0.018, z), (-w * 0.62, front(z) + 0.018, z)], 0.013, 'galv' if r.random() < 0.6 else body, 8)
    if r.random() < 0.75:
        # A pale stamp, worn to a patch.
        z, c = h * 0.55, w * r.uniform(-0.15, 0.15)
        q = [(c + 0.055, front(z - 0.03) + 0.0105, z - 0.03), (c - 0.055, front(z - 0.03) + 0.0105, z - 0.03), (c - 0.055, front(z + 0.03) + 0.0105, z + 0.03), (c + 0.055, front(z + 0.03) + 0.0105, z + 0.03)]
        sheet(a, q, 'stamp')
    # Wheels, hubs and the axle.
    back, wr = -d * 0.80, 0.115
    pipe(a, [(-w * 0.95, back, wr), (w * 0.95, back, wr)], 0.012, 'galv', 6)
    for k in (-1, 1):
        x = k * w * 0.88
        pipe(a, [(x - 0.024, back, wr), (x + 0.024, back, wr)], wr, 'tyre', 18)
        pipe(a, [(x - 0.028, back, wr), (x + 0.028, back, wr)], wr * 0.62, body, 12)
        pipe(a, [(x - 0.034, back, wr), (x + 0.034, back, wr)], wr * 0.2, 'galv', 8)
    # The handle stands out behind the lid's hinge.
    y = -d - 0.055
    pipe(a, [(-w * 0.78, -d * 0.97, h * 0.91), (-w * 0.78, y, h * 0.945), (w * 0.78, y, h * 0.945), (w * 0.78, -d * 0.97, h * 0.91)], 0.014, body, 8)
    # The lid: a lip that hangs over the rim, then a low dome with two steps.
    pin, warp = Vector((0, -d * 0.99, h * 0.955)), r.uniform(-0.006, 0.006)

    def swing(p):
        c, s = math.cos(open_), math.sin(open_)
        q = p - pin
        return Vector((p.x, pin.y + q.y * c - q.z * s, pin.z + q.y * s + q.z * c + warp * p.x / w))
    e = 0.016
    dome = [soft(w + e, d + e, 0.065, h * 0.925), soft(w + e + 0.004, d + e + 0.004, 0.068, h * 0.965), soft(w * 0.95, d * 0.95, 0.06, h * 0.985), soft(w * 0.86, d * 0.84, 0.06, h * 1.0), soft(w * 0.80, d * 0.78, 0.055, h * 1.028)]
    # The dome falls to the front, so rain runs off.
    for ring in dome[2:]:
        for p in ring:
            p.z -= 0.022 * (p.y / d + 1) / 2
    dome = [[swing(p) for p in ring] for ring in dome]
    loft(a, dome, lid)
    if open_:
        sheet(a, [swing(p) for p in soft(w * 0.97, d * 0.97, 0.06, h * 0.955)][::-1], lid)
    for k in (-0.62, 0.62):
        pipe(a, [(k * w - 0.05, pin.y - 0.02, pin.z + 0.004), (k * w + 0.05, pin.y - 0.02, pin.z + 0.004)], 0.02, lid, 8)
    # The tab that a hand lifts.
    beam(a, swing(Vector((-0.07, d + e + 0.012, h * 0.95))), swing(Vector((0.07, d + e + 0.012, h * 0.95))), 0.03, 0.014, lid)
    if bag:
        sack(a, r, (0, d * 0.25, h * 0.86), w * 0.86, 0.2, bag, knot=False)


def sack(a, r, at, wide, tall, mat, knot=True):
    """A full plastic bag: creased, slumped, tied at the top."""
    at, n, m = Vector(at), 12, 6
    crease = [r.uniform(0.86, 1.1) for _ in range(n)]
    rings = []
    for i in range(m + 1):
        f = i / m
        k = (0.78 + 0.5 * math.sin(math.pi * min(1, f * 1.15)) ** 0.8) * (1 - 0.72 * max(0, f - 0.55) / 0.45) * wide * 0.8
        rings.append([at + Vector((math.cos(2 * math.pi * j / n) * k * (1 + (crease[j] - 1) * (0.6 + f)) + r.uniform(-0.008, 0.008), math.sin(2 * math.pi * j / n) * k * (1 + (crease[(j + 3) % n] - 1) * (0.6 + f)) + r.uniform(-0.008, 0.008), tall * f + r.uniform(-0.01, 0.01))) for j in range(n)])
    loft(a, rings, mat)
    if knot:
        top = at + Vector((0, 0, tall))
        for j in range(5):
            t = 2 * math.pi * j / 5 + r.random()
            p, q = Vector((math.cos(t), math.sin(t), 0)) * 0.05, Vector((math.cos(t + 0.7), math.sin(t + 0.7), 0)) * 0.05
            sheet(a, [top + Vector((0, 0, -0.01)), top + p + Vector((0, 0, 0.05)), top + q + Vector((0, 0, 0.055))], mat)


def blue_box(a, r):
    """An open recycling box with a rolled rim, full of bottles, tins and jugs."""
    w, d, h = 0.26, 0.19, 0.33
    out = [soft(w * 0.86, d * 0.84, 0.03, 0.0, 2), soft(w * 0.95, d * 0.94, 0.035, h * 0.86, 2), soft(w * 1.03, d * 1.05, 0.04, h * 0.87, 2), soft(w * 1.03, d * 1.05, 0.04, h, 2)]
    loft(a, out, 'box plastic', cap=False, foot=True)
    # The inside turns to the middle.
    n, deep = len(out[0]), [soft(w * 0.97, d * 0.97, 0.035, h, 2), soft(w * 0.90, d * 0.88, 0.03, h * 0.4, 2)]
    for i in range(n):
        j = (i + 1) % n
        sheet(a, [deep[0][j], deep[0][i], deep[1][i], deep[1][j]], 'box plastic')
        sheet(a, [out[3][i], out[3][j], deep[0][j], deep[0][i]], 'box plastic')
    sheet(a, deep[1], 'felt')
    for i in range(11):
        u, v, t = r.uniform(-0.17, 0.17), r.uniform(-0.1, 0.1), r.uniform(0, 6.28)
        lean, mat = Vector((math.cos(t) * 0.09, math.sin(t) * 0.07, 0.2)), r.choice(('bottle green', 'bottle brown', 'tin', 'milk jug', 'bottle green'))
        p = Vector((u * 0.8, v * 0.8, h * 0.42))
        if mat in ('tin', 'milk jug'):
            pipe(a, [p, p + lean * 0.6], 0.036 if mat == 'tin' else 0.05, mat, 9)
        else:
            pipe(a, [p, p + lean * 0.75, p + lean * 0.95, p + lean * 1.3], 0.034, mat, 9)


def paper_bag(a, r, full=1.0):
    """A yellow city bag for paper: a square foot, soft creased sides, an open mouth, two strap handles, and paper in it."""
    w, d, h, n = 0.185, 0.125, 0.44, 2
    # Two more points on each side let the plastic slump.
    m = 4 * (n + 3)
    fold = [r.uniform(-1, 1) for _ in range(m)]
    lean = Vector((r.uniform(-0.05, 0.05), r.uniform(-0.03, 0.04), 0))
    rings = []
    for i, z in enumerate((0.0, 0.05, 0.15, 0.26, 0.36, h)):
        f = z / h
        bulge = 1 + 0.16 * math.sin(math.pi * min(1, f * 1.1)) * full
        bare = soft(w * bulge, d * bulge, 0.035, z, n)
        ring = []
        for j, p in enumerate(bare):
            ring.append(p)
            if j % (n + 1) == n:
                ring += [p.lerp(bare[(j + 1) % len(bare)], k) for k in (0.36, 0.68)]
        for j, p in enumerate(ring):
            # Creases deepen toward the mouth, and the rim droops between the handles.
            o = Vector((p.x, p.y, 0)).normalized() * (fold[j] * 0.015 * (0.35 + f) * min(1, f * 6) + r.uniform(-0.004, 0.004))
            ring[j] = p + o + lean * f * f + Vector((0, 0, -0.035 * f ** 4 * (1 + fold[(j * 5) % m]) / 2))
        rings.append(ring)
    loft(a, rings, 'bag yellow', cap=False, foot=True)
    # The inside of the mouth.
    mid = lean + Vector((0, 0, h))
    deep = [mid + (p - mid) * 0.93 + Vector((0, 0, -0.10)) for p in rings[-1]]
    for i in range(m):
        j = (i + 1) % m
        sheet(a, [rings[-1][j], rings[-1][i], deep[i], deep[j]], 'bag yellow')
    sheet(a, deep, 'newsprint 1')
    # Papers stand on edge, and a box flattened for the bag sticks out.
    v = -d * 0.72
    while v < d * 0.7:
        thick, tall, mat = r.uniform(0.008, 0.03), r.uniform(0.02, 0.15) * full, r.choice(('newsprint 0', 'newsprint 1', 'newsprint 0', 'cardboard'))
        half, tip = w * r.uniform(0.6, 0.92), r.uniform(-0.07, 0.07)
        z = h - 0.11
        beam(a, lean + Vector((-half, v, z + (tall + 0.05) / 2 - tip * half)), lean + Vector((half, v, z + (tall + 0.05) / 2 + tip * half)), thick, tall + 0.05, mat)
        v += thick + r.uniform(0.004, 0.02)
    for k in (-1, 1):
        # Each strap stands or falls out.
        out, y = r.uniform(-0.02, 0.07), k * d * 0.98
        p = [Vector((-0.075, y, h - 0.09)), Vector((-0.07, y + k * out * 0.5, h + 0.03)), Vector((-0.04, y + k * out, h + 0.075)), Vector((0.04, y + k * out, h + 0.075)), Vector((0.07, y + k * out * 0.5, h + 0.03)), Vector((0.075, y, h - 0.09))]
        p = [q + lean + Vector((0, k * 0.012, 0)) for q in p]
        for q, s in zip(p, p[1:]):
            o = (s - q).cross(Vector((0, 1, 0))).normalized() * 0.013
            sheet(a, [q - o, s - o, s + o, q + o], 'bag strap')
            sheet(a, [q + o, s + o, s - o, q - o], 'bag strap')
