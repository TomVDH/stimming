# Full-detail parts for the alley's garages: real boards, shingles, rafters and hinges.
# build.py imports it. stage.py shows one garage alone.
# A part draws on a Lot: u runs along the alley, v toward the alley, z up, in metres.
# Each part takes its own chance r, so a garage looks the same in each build.
import math
from mathutils import Vector


def sheet(a, pts, mat):
    """One face. Its corners run left round the outside."""
    a.quad([tuple(p) for p in pts], mat)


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


def shingles(a, r, f, k, tones, deck, new=None, expo=0.142, tab=0.305):
    """Three-tab shingles on side k, one piece for each tab. new is a patch of late repairs: (s0, s1, v0, v1)."""
    # The deck bends in short steps, so it never cuts through the tabs.
    n = 20
    for i in range(n):
        v0, v1 = (-f.long + 2 * f.long * j / n for j in (i, i + 1))
        for s0, s1 in ((f.run * j / 3, f.run * (j + 1) / 3) for j in range(3)):
            q = [f.at(k, s0, v0, -0.004), f.at(k, s0, v1, -0.004), f.at(k, s1, v1, -0.004), f.at(k, s1, v0, -0.004)]
            sheet(a, q if k > 0 else q[::-1], deck)
            q = [f.at(k, s0, v0, -0.02), f.at(k, s0, v1, -0.02), f.at(k, s1, v1, -0.02), f.at(k, s1, v0, -0.02)]
            sheet(a, q[::-1] if k > 0 else q, 'raw wood')
    rows = int(f.run / expo) + 1
    for i in range(rows):
        s, v = i * expo - 0.012, -f.long - (tab / 2 if i % 2 else 0) + r.uniform(-0.01, 0.01)
        # Each bundle has its own shade, so whole runs differ.
        shade = r.random()
        while v < f.long:
            v0, v1 = max(v + 0.003, -f.long - 0.012), min(v + tab - 0.003, f.long + 0.012)
            if r.random() < 0.15:
                shade = r.random()
            v += tab
            if v1 - v0 < 0.03 or r.random() < 0.002:
                continue
            late = new and new[0] < s < new[1] and new[2] < v0 < new[3]
            mat = 'shingle new' if late else tones[min(len(tones) - 1, int((shade * 0.65 + r.random() * 0.35) * len(tones)))]
            up = 0.011 + r.uniform(0, 0.003) + (r.uniform(0.008, 0.02) if r.random() < 0.035 and not late else 0)
            d = r.uniform(-0.004, 0.004)
            t = min(s + expo + 0.025, f.run)
            b0, b1, c1, c0 = f.at(k, s + d, v0, up), f.at(k, s - d, v1, up), f.at(k, t, v1, 0.006), f.at(k, t, v0, 0.006)
            g0, g1 = f.at(k, s + d, v0, 0.001), f.at(k, s - d, v1, 0.001)
            sheet(a, [b0, b1, c1, c0] if k > 0 else [c0, c1, b1, b0], mat)
            sheet(a, [g0, g1, b1, b0] if k > 0 else [b0, b1, g1, g0], mat)


def ridge(a, r, f, tones):
    """Bent caps along the ridge, each over the next."""
    v = -f.long - 0.01
    while v < f.long:
        w, up, mat = 0.2, 0.022 + r.uniform(0, 0.004), tones[int(r.random() * len(tones))]
        v1 = min(v + w + 0.03, f.long + 0.012)
        for k in (-1, 1):
            q = [f.at(k, f.run - 0.13, v, up), f.at(k, f.run - 0.13, v1, up - 0.009), f.at(k, f.run, v1, up - 0.009), f.at(k, f.run, v, up)]
            sheet(a, q if k > 0 else q[::-1], mat)
            q = [f.at(k, f.run - 0.13, v, 0.004), f.at(k, f.run - 0.13, v1, 0.004), q[1], q[0]]
            sheet(a, q if k > 0 else q[::-1], mat)
        v += w


def moss(a, r, f, k, count, mat='moss'):
    """Low cushions of moss. They sit on the lower edges of the tabs, most of them low on the roof."""
    for _ in range(count):
        s = round(f.run * r.random() ** 2.2 / 0.142) * 0.142 + r.uniform(-0.01, 0.03)
        v = (r.random() * 2 - 1) * f.long
        if math.sin(v * 2.1 + s * 3) + math.sin(v * 0.9 - 1) < r.uniform(-0.9, 1.3) or s < 0:
            continue
        w, h, n = r.uniform(0.02, 0.085), r.uniform(0.006, 0.017), 6
        ring = [(s + math.sin(2 * math.pi * j / n) * w * 0.5 * r.uniform(0.7, 1.2), v + math.cos(2 * math.pi * j / n) * w * r.uniform(0.8, 1.5)) for j in range(n)]
        top = f.at(k, s, v, 0.012 + h)
        for j in range(n):
            p, q = ring[j], ring[(j + 1) % n]
            t = [f.at(k, p[0], p[1], 0.008), f.at(k, q[0], q[1], 0.008), top]
            sheet(a, t if k > 0 else t[::-1], mat)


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


def window(a, r, k, wall, v, z, w, h, trim, cols=3, rows=2, board=True):
    """A deep-set side window on wall k: casing, a sloped sill, a drip cap, thin bars, and one pane gone to plywood."""
    def at(t, out, y):
        return Vector((k * (wall + out), v + t, y))
    # The dark core stands 25 mm in, so the glass sits just outside it.
    back = -0.02
    q = [at(-w / 2, back, z - h / 2), at(w / 2, back, z - h / 2), at(w / 2, back, z + h / 2), at(-w / 2, back, z + h / 2)]
    sheet(a, q if k > 0 else q[::-1], 'glass')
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


def barn_lamp(a, u, v, z, mat):
    """A shade on a bent arm, over the door. It gives no light."""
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


def plank_garage(a, r, wide, deep, h, pitch, paint, wood, door, tones, trim='trim', new=None, low=(0.0, 0.0), ground=lambda u: 0.0, foot=0.36):
    """The whole old garage. low is how far the ground lies under the floor at the two side walls, -u then +u.
    ground gives the height of the apron at the doors: old doors are cut to the slope."""
    x, y, over, ends = wide / 2, deep / 2, 0.34, 0.36
    f = Roof(wide, deep, h, pitch, over, ends)
    rise = f.slope * x
    # A dark core stops light, and closes the back.
    a.box((0, 0, h / 2), (wide - 0.05, deep - 0.05, h), 'felt')
    for e in (-1, 1):
        sheet(a, [(e * (x - 0.03), e * (y - 0.03), h), (-e * (x - 0.03), e * (y - 0.03), h), (0, e * (y - 0.03), h + rise - 0.05)], 'felt')
    # The footing: old concrete, a little proud, and deeper where the ground falls.
    a.box((0, 0, foot / 2 - 0.5), (wide + 0.05, deep + 0.05, foot + 1.0), 'old concrete')
    gap, tall = wide - 0.86, 2.2
    side = lambda z: (0.0, deep) if z < h - 0.13 else None

    def end(z):
        """The free width of the gable wall at a height."""
        # The boards stop under the deck, where the ridge sinks too.
        if z < h - 0.13:
            return 0.0, wide
        c = (z - h + 0.13) / f.slope
        return (c, wide - c) if c < x - 0.05 else None
    glass = (-0.55, 0.98, 0.72, 1.62)
    v, gw, gh, gz = glass
    siding(a, r, (-x, y), (0, -1), (-1, 0), deep, foot, side, paint, wood, [(y - v - gw / 2 - 0.05, y - v + gw / 2 + 0.05, gz - gh / 2 - 0.05, gz + gh / 2 + 0.06)])
    siding(a, r, (x, -y), (0, 1), (1, 0), deep, foot, side, paint, wood)
    siding(a, r, (x, y), (-1, 0), (0, 1), wide, foot, end, paint, wood, [(x - gap / 2 - 0.05, x + gap / 2 + 0.05, -1, tall + 0.14)])
    siding(a, r, (-x, -y), (1, 0), (0, -1), wide, foot, end, paint, wood)
    for i in (-1, 1):
        for j in (-1, 1):
            # Two corner boards that meet at the edge.
            beam(a, (i * (x + 0.012), j * (y - 0.035), foot - 0.02), (i * (x + 0.012), j * (y - 0.035), h - 0.03), 0.095, 0.03, trim, up=(1, 0, 0))
            beam(a, (i * (x - 0.03), j * (y + 0.012), foot - 0.02), (i * (x - 0.03), j * (y + 0.012), h - 0.03), 0.095, 0.03, trim, up=(0, 1, 0))
    window(a, r, -1, x, v, gz, gw, gh, trim)
    # The doorway: a dark recess, its frame, and two leaves. One stands a hand open.
    q = [(gap / 2, y + 0.03, ground(gap / 2) - 0.1), (-gap / 2, y + 0.03, ground(-gap / 2) - 0.1), (-gap / 2, y + 0.03, tall), (gap / 2, y + 0.03, tall)]
    sheet(a, q, 'felt')
    for i in (-1, 1):
        beam(a, (i * (gap / 2 + 0.06), y + 0.034, ground(i * gap / 2) - 0.08), (i * (gap / 2 + 0.06), y + 0.034, tall + 0.02), 0.12, 0.062, trim, up=(0, 1, 0))
    beam(a, (-gap / 2 - 0.15, y + 0.034, tall + 0.08), (gap / 2 + 0.15, y + 0.034, tall + 0.08), 0.058, 0.13, trim)
    beam(a, (-gap / 2 - 0.18, y + 0.055, tall + 0.155), (gap / 2 + 0.18, y + 0.055, tall + 0.155), 0.1, 0.02, trim, up=(0, 0.2, 1))
    plank_leaf(a, r, 0.006, gap / 2 - 0.006, lambda u: ground(u) + 0.03, tall - 0.01, y + 0.05, 0.0, 1, door, 'iron', True)
    plank_leaf(a, r, -gap / 2 + 0.006, -0.006, lambda u: ground(u) + 0.025, tall - 0.012, y + 0.05, math.radians(2.6), -1, door, 'iron')
    rolled(a, r, 0.12, gap / 2 - 0.25, 0.85, 1.7, y + 0.0545, 'cover paint')
    louvre(a, r, y + 0.018, h + rise * 0.36, 0.46, 0.34, trim)
    barn_lamp(a, 0, y + 0.03, tall + 0.32, 'iron')
    eaves(a, r, f, x, trim, 'raw wood')
    for k in (-1, 1):
        shingles(a, r, f, k, tones, 'felt', new if k < 0 else None)
        moss(a, r, f, k, 420)
    ridge(a, r, f, tones)
    gutter(a, r, f, -1, 'galv', -low[0], x)
    gutter(a, r, f, 1, 'galv', -low[1], x)
    meter(a, -1, x, -y + 1.05, 1.5, h - 0.1)
