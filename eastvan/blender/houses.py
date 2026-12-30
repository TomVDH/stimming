# East Van houses in full detail for the lots near the eye.
# Each draws on a Lot: u runs along the alley, v toward the alley, z up, in metres.
# The alley sees the back and one side, so the decks, stairs and porches stand there.
# Each house takes its own chance r. size makes roof tabs larger, for a house far off.
# A Lot's low says how far the ground lies under it: footings, posts and stairs reach down that far.
import math
import random
from mathutils import Vector
import kit
from kit import beam, pipe, sheet


class Wall:
    """One wall: its left end seen from outside, its way along, its way out, its length."""

    def __init__(self, a, at, along, out, long):
        self.a, self.at, self.e, self.n, self.long = a, Vector((*at, 0)), Vector((*along, 0)), Vector((*out, 0)), long

    def p(self, t, o, y):
        return self.at + self.e * t + self.n * o + Vector((0, 0, y))

    def panel(self, t0, t1, y0, y1, mat, o=0.0):
        sheet(self.a, [self.p(t0, o, y0), self.p(t1, o, y0), self.p(t1, o, y1), self.p(t0, o, y1)], mat)

    def bar(self, t0, y0, t1, y1, wide, deep, mat, o=0.0):
        """A flat trim board on the wall, from one point to another."""
        p, q = self.p(t0, o + deep / 2, y0), self.p(t1, o + deep / 2, y1)
        flat = abs(y1 - y0) < abs(t1 - t0)
        beam(self.a, p, q, deep if flat else wide, wide if flat else deep, mat, up=(0, 0, 1) if flat else tuple(self.n), ends=False)


def walls(a, w, l, z0, z1, mats, cx=0.0, cv=0.0):
    """Four walls round a box. mats is one material, or bands from low to high: (top, material). Gives back, side, far side and street."""
    x, y = w / 2, l / 2
    z0 -= a.low if z0 < 0 else 0
    out = [Wall(a, (cx + x, cv + y), (-1, 0), (0, 1), w), Wall(a, (cx - x, cv + y), (0, -1), (-1, 0), l), Wall(a, (cx + x, cv - y), (0, 1), (1, 0), l), Wall(a, (cx - x, cv - y), (1, 0), (0, -1), w)]
    bands = [(z1, mats)] if isinstance(mats, str) else mats
    for g in out:
        low = z0
        for top, mat in bands:
            g.panel(0, g.long, low, top, mat)
            low = top
    return out


def corners(g, z0, z1, wide=0.13, mat='trim', ends=(0, 1)):
    for e in ends:
        t = wide / 2 if e == 0 else g.long - wide / 2
        g.bar(t, z0, t, z1, wide, 0.028, mat)


# Who is at home in the evening. Its own chance moves nothing else.
HOME = random.Random(77)


def window(g, r, t, y, w, h, style='hung', trim='trim', case=0.1, lit=0.1):
    """A window on a wall: glass or a blind, a casing with a head and a sill, and the sash of its age."""
    x0, x1, y0, y1 = t - w / 2, t + w / 2, y - h / 2, y + h / 2
    on, shade = r.random() < lit, r.random()
    g.panel(x0, x1, y0, y1, 'lit glass' if on else 'evening glass' if HOME.random() < 0.34 else 'glass', 0.012)
    if not on and shade < 0.6:
        # A blind or a curtain, part of the way down.
        low = y1 - h * r.choice((0.25, 0.45, 0.6, 1.0))
        g.panel(x0, x1, low, y1, r.choice(('blind', 'blind', 'curtain')), 0.015)
    black = trim == 'black frame'
    d = 0.05
    if case:
        for x in (x0 - case / 2, x1 + case / 2):
            g.bar(x, y0 - 0.02, x, y1 + 0.02, case, d, trim)
        g.bar(x0 - case - 0.03, y1 + case / 2 + 0.02, x1 + case + 0.03, y1 + case / 2 + 0.02, case * 1.25, d + 0.015, trim)
        g.bar(x0 - case - 0.05, y0 - 0.045, x1 + case + 0.05, y0 - 0.045, 0.07, d + 0.05, trim)
    s, f = (0.05 if not black else 0.045), 0.034
    if not case or black:
        for x in (x0 + s / 2, x1 - s / 2):
            g.bar(x, y0, x, y1, s, f, trim)
        for k in (y0 + s / 2, y1 - s / 2):
            g.bar(x0, k, x1, k, s, f, trim)
    cut = {'hung': [(0, 0.52)], 'slider': [(1, 0.5)], 'picture': [(1, 0.24), (1, 0.76)], 'six': [(1, 0.34), (1, 0.67), (0, 0.5)], 'cottage': [(0, 0.66), (1, 0.34), (1, 0.67)], 'plain': []}[style]
    for way, k in cut:
        if way == 0:
            g.bar(x0, y0 + h * k, x1, y0 + h * k, 0.05, f, trim)
        elif style == 'cottage':
            # Small panes over one large sheet of glass.
            g.bar(x0 + w * k, y0 + h * 0.66, x0 + w * k, y1, 0.024, 0.026, trim)
        else:
            g.bar(x0 + w * k, y0, x0 + w * k, y1, 0.05 if style != 'six' else 0.026, f, trim)


def door(g, t, y, mat, trim='trim', glass=True, w=0.88, h=2.05):
    """A house door on its sill, with a pane in the top half."""
    x0, x1 = t - w / 2, t + w / 2
    g.panel(x0, x1, y, y + h, mat, 0.02)
    if glass:
        g.panel(x0 + 0.17, x1 - 0.17, y + h * 0.52, y + h * 0.9, 'glass', 0.028)
    for k in ((0.16, 0.44),):
        g.panel(x0 + 0.15, x1 - 0.15, y + h * k[0] - 0.12, y + h * k[1], mat, 0.032)
    for x in (x0 - 0.05, x1 + 0.05):
        g.bar(x, y, x, y + h, 0.1, 0.05, trim)
    g.bar(x0 - 0.13, y + h + 0.06, x1 + 0.13, y + h + 0.06, 0.12, 0.06, trim)


def patio(g, r, t, y, w, trim='trim', h=2.05):
    """A sliding glass door."""
    x0, x1 = t - w / 2, t + w / 2
    g.panel(x0, x1, y, y + h, 'lit glass' if r.random() < 0.25 else 'evening glass' if HOME.random() < 0.5 else 'glass', 0.012)
    if r.random() < 0.5:
        g.panel(x0 + w * 0.5, x1, y, y + h, 'blind', 0.015)
    for x in (x0, t, x1):
        g.bar(x, y, x, y + h, 0.07, 0.045, trim)
    for k in (y + 0.04, y + h):
        g.bar(x0 - 0.035, k, x1 + 0.035, k, 0.07, 0.05, trim)


def rail(a, p, q, kind, step=0.13, tall=0.98):
    """A railing from p to q: wood pickets, white iron, or glass between posts."""
    p, q = Vector(p), Vector(q)
    long, up = (Vector((q.x, q.y, 0)) - Vector((p.x, p.y, 0))).length, Vector((0, 0, 1))
    wood, mat = kind == 'wood', {'wood': 'deck', 'iron': 'white iron', 'glass': 'black frame'}[kind]
    n = max(1, round(long / 1.7))
    for i in range(n + 1):
        c = p.lerp(q, i / n)
        beam(a, c, c + up * (tall + 0.04), 0.09 if wood else 0.05, 0.09 if wood else 0.05, mat, up=(1, 0, 0))
    beam(a, p + up * tall, q + up * tall, 0.12 if wood else 0.05, 0.04, mat, ends=False)
    if kind == 'glass':
        for i in range(n):
            c, d = p.lerp(q, (i + 0.04) / n), p.lerp(q, (i + 0.96) / n)
            for f in ([c, d], [d, c]):
                sheet(a, [f[0] + up * 0.08, f[1] + up * 0.08, f[1] + up * (tall - 0.05), f[0] + up * (tall - 0.05)], 'rail glass')
        return
    beam(a, p + up * 0.1, q + up * 0.1, 0.045, 0.045, mat, ends=False)
    m = max(2, round(long / step))
    for i in range(1, m):
        c = p.lerp(q, i / m)
        beam(a, c + up * 0.1, c + up * tall, 0.035 if wood else 0.018, 0.035 if wood else 0.018, mat, up=(1, 0, 0), ends=False)


def deck(a, u0, u1, v0, v1, z, foot, kind, step=0.13, open_=None, joists=True):
    """A deck on posts, with a rail on its free sides. open_ leaves a gap for a stair at u0 (-1) or u1 (1)."""
    wood, foot = 'deck' if kind != 'glass' else 'cedar', foot - a.low
    n = max(4, round((v1 - v0) / 0.28))
    for i in range(n):
        # Wide boards with a dark line between.
        c0, c1 = v0 + (v1 - v0) * i / n, v0 + (v1 - v0) * (i + 1) / n - 0.012
        sheet(a, [(u0, c0, z), (u1, c0, z), (u1, c1, z), (u0, c1, z)], wood)
    sheet(a, [(u0, v1, z - 0.03), (u1, v1, z - 0.03), (u1, v0, z - 0.03), (u0, v0, z - 0.03)], 'raw wood dark')
    beam(a, (u0, v1, z - 0.13), (u1, v1, z - 0.13), 0.045, 0.25, wood)
    for u in (u0, u1):
        beam(a, (u, v0, z - 0.13), (u, v1, z - 0.13), 0.045, 0.25, wood)
    m = max(1, round((u1 - u0) / 2.6))
    for i in range(m + 1):
        u = u0 + 0.1 + (u1 - u0 - 0.2) * i / m
        beam(a, (u, v1 - 0.25, foot), (u, v1 - 0.25, z - 0.2), 0.13, 0.13, wood if kind != 'iron' else 'white iron', up=(1, 0, 0))
        if i < m and z - foot > 1.8 and kind == 'wood':
            beam(a, (u, v1 - 0.25, z - 0.95), (u + 0.7, v1 - 0.25, z - 0.26), 0.07, 0.07, wood)
    gap = 1.0
    rail(a, (u0 + 0.05 + (gap if open_ == -2 else 0), v1 - 0.05, z), (u1 - 0.05 - (gap if open_ == 2 else 0), v1 - 0.05, z), kind, step)
    for k, u in ((-1, u0 + 0.05), (1, u1 - 0.05)):
        rail(a, (u, v0 + 0.05, z), (u, v1 - 0.05 - (gap if open_ == k else 0), z), kind, step)


def stairs(a, p, way, z, foot, wide=0.95, kind='wood', step=0.13):
    """Open steps from p, down along way. p is the middle of the top edge."""
    p, d, foot = Vector((*p, 0)), Vector((*way, 0)).normalized(), foot - a.low
    s = Vector((-d.y, d.x, 0))
    n = max(3, round((z - foot) / 0.185))
    run, mat = 0.265, 'deck' if kind != 'iron' else 'old concrete'
    for i in range(n):
        c = p + d * run * (i + 0.5) + Vector((0, 0, z - (i + 1) * (z - foot) / (n + 0.0) + 0.02))
        beam(a, c - s * wide / 2, c + s * wide / 2, 0.29, 0.045, mat)
    end = p + d * run * n
    for k in (-1, 1):
        q0, q1 = p + s * k * wide / 2, end + s * k * wide / 2
        beam(a, q0 + Vector((0, 0, z - 0.14)), q1 + Vector((0, 0, foot - 0.02)), 0.045, 0.26, mat if kind != 'iron' else 'white iron')
        t0, t1 = q0 + Vector((0, 0, z + 0.94)), q1 + Vector((0, 0, foot + 0.94))
        m = 'deck' if kind == 'wood' else 'white iron' if kind == 'iron' else 'black frame'
        beam(a, t0, t1, 0.06, 0.045, m)
        for i in range(0, n + 1, 1 if step < 0.2 else 2):
            c = q0.lerp(q1, i / n)
            y = z + (foot - z) * i / n
            post = i % 6 == 0 or i == n
            beam(a, c + Vector((0, 0, y)), c + Vector((0, 0, y + 0.93)), 0.08 if post else 0.03, 0.08 if post else 0.03, m, up=(1, 0, 0), ends=False)


def bracket(a, p, out, size=0.55, mat='trim'):
    """A knee brace under a wide eave: a post on the wall, an arm, and a slope between."""
    p, o = Vector(p), Vector(out)
    down = Vector((0, 0, -size))
    beam(a, p, p + o * size, 0.09, 0.09, mat)
    beam(a, p + down, p, 0.09, 0.09, mat, up=tuple(o))
    beam(a, p + down * 0.88, p + o * size * 0.85, 0.075, 0.075, mat)


def laundry(a, r, p, q):
    """A line of washing from the deck to a pole."""
    p, q = Vector(p), Vector(q)
    long, d = (q - p).length, (q - p).normalized()
    for y in (0.0, 0.12):
        beam(a, p + Vector((0, 0, y)), q + Vector((0, 0, y)), 0.008, 0.008, 'galv', ends=False)
    beam(a, Vector((q.x, q.y, q.z - 3.4)), q + Vector((0, 0, 0.25)), 0.1, 0.1, 'raw wood', up=(1, 0, 0))
    t = 0.5
    while t < long - 0.8:
        w, h, mat = r.uniform(0.35, 1.1), r.uniform(0.5, 1.05), r.choice(('cloth white', 'cloth white', 'cloth blue', 'cloth red', 'cloth grey'))
        n, side = 4, Vector((-d.y, d.x, 0))
        for i in range(n):
            f0, f1 = i / n, (i + 1) / n
            c0, c1 = p + d * (t + w * f0), p + d * (t + w * f1)
            b0, b1 = side * 0.07 * math.sin(f0 * 7 + t), side * 0.07 * math.sin(f1 * 7 + t)
            low = Vector((0, 0, -h))
            f = [c0 + low + b0, c1 + low + b1, c1, c0]
            sheet(a, f, mat)
        t += w + r.uniform(0.06, 0.5)


def barbecue(a, u, v, z):
    """A covered grill on a cart."""
    kit.loft(a, [kit.soft(0.36, 0.24, 0.05, z + 0.55, 1, v), kit.soft(0.40, 0.27, 0.08, z + 0.85, 1, v), kit.soft(0.38, 0.24, 0.1, z + 1.02, 1, v), kit.soft(0.28, 0.12, 0.08, z + 1.1, 1, v)] if u == 0 else [[q + Vector((u, 0, 0)) for q in ring] for ring in (kit.soft(0.36, 0.24, 0.05, z + 0.55, 1, v), kit.soft(0.40, 0.27, 0.08, z + 0.85, 1, v), kit.soft(0.38, 0.24, 0.1, z + 1.02, 1, v), kit.soft(0.28, 0.12, 0.08, z + 1.1, 1, v))], 'cart black', foot=True)
    for k in (-1, 1):
        beam(a, (u + k * 0.3, v, z), (u + k * 0.3, v, z + 0.56), 0.4, 0.05, 'galv', up=(1, 0, 0))


def planters(a, r, u0, u1, v, z):
    """Pots along a rail, each with a rough green head."""
    u = u0 + 0.3
    while u < u1 - 0.2:
        w = r.uniform(0.11, 0.18)
        kit.loft(a, [[q + Vector((u, 0, 0)) for q in kit.soft(w * k, w * k, 0.03, z + y, 1, v)] for k, y in ((0.75, 0), (1, 0.26))], r.choice(('clay', 'clay', 'cart grey')))
        for _ in range(9):
            t, k = r.uniform(0, 6.28), r.uniform(0.1, 0.24)
            c = Vector((u, v, z + 0.27))
            tip = c + Vector((math.cos(t) * k, math.sin(t) * k, r.uniform(0.1, 0.42)))
            s = Vector((-math.sin(t), math.cos(t), 0)) * 0.05
            sheet(a, [c - s * 0.3, tip - s, tip + Vector((0, 0, 0.07)), tip + s], 'pot green')
        u += r.uniform(0.5, 1.3)


def downpipe(g, t, y1, y0, mat='galv'):
    pipe(g.a, [g.p(t, 0.07, y1), g.p(t, 0.07, y0 + 0.2), g.p(t, 0.2, y0 + 0.08)], 0.04, mat, 6)


def dish(a, g, t, y):
    """A dish on a short arm."""
    c = g.p(t, 0.05, y)
    o = c + g.n * 0.3 + Vector((0, 0, 0.18))
    pipe(a, [c, c + g.n * 0.22, o], 0.018, 'galv', 6)
    d = (g.n + g.e * 0.5 + Vector((0, 0, 0.55))).normalized()
    pipe(a, [o, o + d * 0.02], 0.32, 'galv', 14)


def hip_top(a, r, w, l, eave, pitch, over, tones, size, dormer=None, rich=True):
    """A hip roof over a house, and what stands on it."""
    f = kit.Hip(w, l, eave + 0.1, pitch, over)
    hole = []
    if dormer:
        hole = [(f.run * 0.34, f.run * 0.30 + 1.28 / math.sin(math.atan(f.slope)) - 0.1, dormer[0] - dormer[1] / 2 + 0.1, dormer[0] + dormer[1] / 2 - 0.1)]
    kit.hip_cover(a, r, f, w / 2, l / 2, tones, size, int(120 / size), 2.2 * size, hole)
    kit.gutter(a, r, f, -1, 'trim', 0.0, w / 2)
    if dormer:
        kit.dormer_room(a, r, f, *dormer, tones, size)
    if rich:
        room = f.long - f.half
        kit.turtle(a, f, -1, f.run - 0.75, r.uniform(-0.6, 0.6) * room)
        kit.stack(a, r, f, -1, f.run * 0.6, r.choice((-1, 1)) * room * 0.8)
    return f


# ---------- the houses ----------
def sleeping_porch(a, r, look, size):
    """A raised two-storey house with a glazed sleeping porch over the kitchen."""
    w, l, floor, belt, eave = 7.7, 10.6, 1.25, 4.35, 7.35
    pitch, y = 39, l / 2
    rise = w / 2 * math.tan(math.radians(pitch))
    back, side, _, street = walls(a, w, l, -1.5, eave,
                                  [(floor, 'river stone'), (belt, look['wall']), (eave, look['upper'])])
    for g in (back, street):
        sheet(a, [g.p(0, 0, eave), g.p(w, 0, eave), g.p(w / 2, 0, eave + rise)], look['upper'])
        g.bar(0, eave, w, eave, 0.19, 0.08, 'trim')
        for sign in (-1, 1):
            t = w / 2 + sign * 0.49
            window(g, r, t, eave + 1.02, 0.73, 1.16, 'hung', case=0.08)
            bracket(a, g.p(w / 2 + sign * 2.18, 0, eave + rise * 0.39), g.n)
        bracket(a, g.p(w / 2, 0, eave + rise - 0.23), g.n)
    for g in (side, back):
        corners(g, floor, eave)
        for h in (floor, belt):
            g.bar(0, h, g.long, h, 0.2, 0.06, 'trim')
    for t in (1.4, 4.1, 8.6):
        window(side, r, t, belt + 1.48, 1.02, 1.58, 'hung')
        window(side, r, t, floor + 1.65, 1.4, 1.3, 'cottage')
    # A shallow shed roof and a continuous bank of tall sashes face the lane.
    x, deep = 2.78, 1.92
    front, left, right, _ = walls(a, x * 2, deep, -1.4, 6.94,
                                  [(floor, 'old concrete'), (belt, look['wall']), (6.94, look['upper'])],
                                  0, y + deep / 2)
    for g, count in ((front, 5), (left, 2), (right, 2)):
        corners(g, floor, 6.94)
        for h in (belt, 5.02, 6.77):
            g.bar(0, h, g.long, h, 0.15, 0.075, 'trim')
        bay = (g.long - 0.33) / count
        for i in range(count):
            window(g, r, 0.165 + (i + 0.5) * bay, 5.89, bay - 0.13, 1.54, 'cottage', case=0.054, lit=0.22)
    edge = y + deep + 0.33
    kit.lean_to(a, r, -x - 0.26, x + 0.26, (edge, 6.92), (y, 7.36), look['tones'], size)
    beam(a, (-x - 0.26, edge, 6.87), (x + 0.26, edge, 6.87), 0.065, 0.17, 'trim')
    door(front, 1.05, floor, look['door'])
    window(front, r, 3.72, floor + 1.64, 2.22, 1.23, 'picture')
    deck(a, -x, x, y + deep, y + deep + 1.5, floor, -0.6, 'wood', open_=2)
    stairs(a, (x - 0.54, y + deep + 1.5), (0, 1), floor, -0.25)
    kit.house_roof(a, r, w, l, eave, pitch, 0.55, look['tones'], size, True, (-0.7, 2.4))
    kit.chimney(a, r, 1.2, -2.8, eave + 1.78, rise - 1.06)
    downpipe(side, 0.24, eave - 0.12, -a.low)


def box(a, r, look, size):
    """The Vancouver Box, 1912: two tall floors under a wide hip roof, brackets, a dormer, a deck off the kitchen."""
    w, l, foot, belt, eave = 8.2, 10.4, 1.3, 4.35, 7.1
    near = size < 2
    walls(a, w - 0.06, l - 0.06, -2.0, foot, 'old concrete')
    back, side, far, street = walls(a, w, l, foot, eave, [(belt, look['wall']), (eave, look['upper'])])
    for g in (back, side):
        corners(g, foot, eave)
        for y, wide in ((foot, 0.24), (belt, 0.26), (eave - 0.40, 0.26)):
            g.bar(0, y, g.long, y, wide, 0.045, 'trim')
        n = round(g.long / 1.25)
        for i in range(n + 1):
            # Pairs of brackets carry the eave.
            for d in (-0.11, 0.11) if near else (0,):
                t = min(max(0.2 + (g.long - 0.4) * i / n + d, 0.08), g.long - 0.08)
                beam(a, g.p(t, 0.02, eave - 0.13), g.p(t, 0.6, eave - 0.55), 0.07, 0.13, 'trim')
    for t in (1.7, 4.1, 6.5):
        window(back, r, t, belt + 1.36, 0.95, 1.4, 'hung')
    for t, y, wide, tall, kind in ((2.0, belt + 1.42, 0.95, 1.5, 'hung'), (5.0, belt + 1.55, 0.6, 1.0, 'plain'), (8.2, belt + 1.42, 0.95, 1.5, 'hung'), (2.4, foot + 1.75, 1.5, 1.3, 'cottage'), (5.4, foot + 1.6, 0.8, 1.45, 'hung'), (8.4, foot + 1.6, 0.8, 1.45, 'hung')):
        window(side, r, t, y, wide, tall, kind)
    z = foot + 0.05
    door(back, 2.5, z, look['door'])
    window(back, r, 5.6, z + 1.6, 1.5, 1.05, 'slider')
    window(back, r, 6.6, 0.55, 0.9, 0.5, 'slider')
    y = l / 2
    deck(a, -w / 2 + 0.5, w / 2 - 0.4, y, y + 2.5, z, -0.6, 'wood', 0.13 if near else 0.3, open_=1)
    stairs(a, (w / 2 - 0.4, y + 2.0), (1, 0), z, -0.35, step=0.13 if near else 0.3)
    planters(a, r, -w / 2 + 0.6, 0.5, y + 2.2, z)
    f = hip_top(a, r, w, l, eave, 36, 0.72, look['tones'], size, (r.uniform(-0.6, 0.6), 2.5), near)
    kit.chimney(a, r, w * 0.18 * look.get('stack', 1), -l * 0.27, eave + f.half * f.slope * 0.55, f.half * f.slope * 0.6 + 0.9)
    downpipe(side, side.long - 0.25, eave - 0.2, 0)


def gabled(a, r, look, size):
    """The workers' house, 1908: narrow, a steep gable with fish-scale shingles, a bay, and a porch that someone closed in."""
    w, l, foot, belt, eave, pitch = 6.9, 11.6, 1.1, 4.0, 5.9, 47
    near, rise = size < 2, math.tan(math.radians(47)) * 6.9 / 2
    walls(a, w - 0.06, l - 0.06, -2.0, foot, 'old concrete')
    back, side, far, street = walls(a, w, l, foot, eave, look['wall'])
    for g in (back, street):
        sheet(a, [g.p(0, 0, eave), g.p(w, 0, eave), g.p(w / 2, 0, eave + rise)], look['upper'])
        g.bar(0, eave, w, eave, 0.24, 0.05, 'trim')
        # A sunburst of battens fills the peak.
        c = eave + rise * 0.63
        half = (eave + rise - c) / math.tan(math.radians(47))
        g.bar(w / 2 - half, c, w / 2 + half, c, 0.12, 0.05, 'trim')
        for k in (-0.5, -0.25, 0, 0.25, 0.5):
            g.bar(w / 2 + k * half * 1.3, c, w / 2 + k * half * 0.45, c + (eave + rise - c) * (0.86 - abs(k) * 0.75), 0.05, 0.045, 'trim')
    for g in (back, side):
        corners(g, foot, eave)
        g.bar(0, foot, g.long, foot, 0.22, 0.045, 'trim')
    window(back, r, w / 2, eave + rise * 0.30, 1.5, 1.35, 'slider' if r.random() < 0.4 else 'hung')
    for t in (1.7, 5.2):
        window(back, r, t, belt + 0.75, 0.85, 1.35, 'hung')
    for t in (2.2, 9.6):
        window(side, r, t, belt + 0.7, 0.8, 1.35, 'hung')
        window(side, r, t + 0.3, foot + 1.45, 0.8, 1.4, 'hung')
    # The bay stands out from the side, on three faces, under a small roof.
    d, t0, t1, top = 0.62, 4.4, 7.4, foot + 2.75
    pts = [(t0, 0), (t0 + d, d), (t1 - d, d), (t1, 0)]
    for (p, o), (q, n) in zip(pts, pts[1:]):
        v0, v1 = side.p(p, o, 0), side.p(q, n, 0)
        long, e = (v1 - v0).length, (v1 - v0).normalized()
        face = Wall(a, (v0.x, v0.y), (e.x, e.y), tuple((Vector((0, 0, 1)).cross(e) * -1)[:2]), long)
        face.panel(0, long, foot - 0.25, top, look['wall'])
        window(face, r, long / 2, foot + 1.5, long - 0.38, 1.5, 'hung', case=0.08)
        face.bar(0, foot - 0.2, long, foot - 0.2, 0.2, 0.04, 'trim')
        face.bar(0, top - 0.1, long, top - 0.1, 0.22, 0.07, 'trim')
    peak = [side.p(t0 + 0.7, 0.01, top + 0.62), side.p(t1 - 0.7, 0.01, top + 0.62)]
    rim = [side.p(t0 - 0.16, 0, top), side.p(t0 + d - 0.12, d + 0.16, top), side.p(t1 - d + 0.12, d + 0.16, top), side.p(t1 + 0.16, 0, top)]
    for q in ([rim[0], rim[1], peak[0]], [rim[1], rim[2], peak[1], peak[0]], [rim[2], rim[3], peak[1]]):
        sheet(a, q, look['tones'][0])
    # The porch: a lean-to with a row of windows, then steps.
    y, deep, u0, u1 = l / 2, 2.2, -w / 2 + 0.05, w / 2 - 1.5
    pb, ps, pf, _ = walls(a, u1 - u0, deep, -1.6, foot + 2.35, [(foot + 0.95, look['wall']), (foot + 2.35, 'trim')], (u0 + u1) / 2, y + deep / 2)
    n = 4
    for i in range(n):
        window(pb, r, (i + 0.5) * pb.long / n, foot + 1.55, pb.long / n - 0.26, 1.05, 'hung', case=0.05)
    window(ps, r, deep / 2, foot + 1.55, 1.3, 1.05, 'slider', case=0.05)
    high, low = (y, foot + 3.35), (y + deep + 0.3, foot + 2.42)
    kit.lean_to(a, r, u0 - 0.2, u1 + 0.2, low, high, look['tones'], size)
    beam(a, (u0 - 0.2, low[0], low[1] - 0.05), (u1 + 0.2, low[0], low[1] - 0.05), 0.03, 0.14, 'trim')
    door(back, 0.75, foot + 0.05, look['door'])
    deck(a, u1, w / 2, y, y + deep, foot + 0.02, -0.6, 'wood', 0.13 if near else 0.3, open_=2)
    stairs(a, (w / 2 - 0.5, y + deep), (0, 1), foot + 0.02, -0.35, step=0.13 if near else 0.3)
    f = kit.house_roof(a, r, w, l, eave, pitch, 0.5, look['tones'], size, near, None, False, r.random() < 0.4)
    kit.chimney(a, r, w * 0.16, -l * 0.12, eave + rise * 0.5, rise * 0.5 + 1.3, 0.5)


def craftsman(a, r, look, size):
    """The craftsman bungalow, 1924: low and wide, deep eaves on knee braces, a shed dormer, a stone chimney outside."""
    w, l, foot, eave, pitch, over = 8.4, 11.4, 1.2, 4.1, 30, 0.85
    near, rise = size < 2, math.tan(math.radians(30)) * 8.4 / 2
    walls(a, w + 0.1, l + 0.1, -2.0, foot, 'river stone')
    back, side, far, street = walls(a, w, l, foot, eave, [(foot + 1.0, look['upper']), (eave, look['wall'])])
    for g in (back, side):
        g.bar(0, foot, g.long, foot, 0.2, 0.06, 'trim')
        g.bar(0, foot + 1.0, g.long, foot + 1.0, 0.12, 0.05, 'trim')
        corners(g, foot, eave, 0.15)
    for g in (back, street):
        sheet(a, [g.p(0, 0, eave), g.p(w, 0, eave), g.p(w / 2, 0, eave + rise)], look['upper'])
        g.bar(0, eave, w, eave, 0.22, 0.05, 'trim')
        for t, y in ((0.35, eave - 0.02), (w * 0.27, eave + rise * 0.5), (w / 2, eave + rise * 0.93), (w * 0.73, eave + rise * 0.5), (w - 0.35, eave - 0.02)):
            bracket(a, g.p(t, 0.03, y), g.n, 0.6)
    window(back, r, w / 2, eave + rise * 0.38, 2.1, 0.95, 'picture')
    window(back, r, 1.7, foot + 1.75, 1.3, 1.2, 'cottage')
    door(back, 4.0, foot + 0.05, look['door'])
    window(back, r, 6.4, foot + 1.85, 1.6, 1.0, 'cottage')
    for t, wide in ((1.6, 1.4), (4.3, 0.7), (9.6, 1.4)):
        window(side, r, t, foot + 1.9, wide, 1.15, 'cottage' if wide > 1 else 'plain')
    y = l / 2
    z = foot + 0.02
    deck(a, -w / 2 + 0.2, w / 2 - 0.6, y, y + 2.8, z, -0.7, 'wood', 0.13 if near else 0.3, open_=-1)
    stairs(a, (-w / 2 + 0.2, y + 2.3), (-1, 0), z, -0.35, step=0.13 if near else 0.3)
    barbecue(a, w * 0.22, y + 0.6, z)
    if look.get('washing'):
        laundry(a, r, (w / 2 - 0.9, y + 2.7, z + 1.9), (w / 2 - 2.2, y + 7.4, z + 2.3))
    f = kit.house_roof(a, r, w, l, eave, pitch, over, look['tones'], size, near, None, False, r.random() < 0.4)
    # The dormer: one low roof that starts at the ridge, over a band of windows.
    x, half, tall = w * 0.29, 2.3, 1.05
    v = -l * 0.03
    foot_z = f.low + (f.half - x) * f.slope
    top = foot_z + tall
    face = Wall(a, (-x, v + half), (0, -1), (-1, 0), 2 * half)
    face.panel(0, 2 * half, foot_z - 0.2, top, look['upper'])
    for t in (0.85, 2.3, 3.75):
        window(face, r, t, foot_z + 0.55, 1.15, 0.72, 'slider', case=0.07)
    hit = f.half - (top + 0.35 - f.low) / f.slope
    slope = 0.35 / max(0.3, x - hit)
    for e in (-1, 1):
        q = [(-x, v + e * half, foot_z - 0.1), (-x, v + e * half, top), (-max(0.05, hit), v + e * half, top + 0.35)]
        sheet(a, q if e < 0 else q[::-1], look['upper'])
    run = (x + 0.45 - max(0.05, hit)) * math.hypot(1, slope)
    c = 1 / math.hypot(1, slope)
    g = kit.Side(lambda s, t, lift=0.0: Vector((-(x + 0.45) + s * c - lift * c * slope, t, top - 0.45 * slope + 0.06 + s * c * slope + lift * c)), run, lambda s: (v - half - 0.3, v + half + 0.3), True)
    kit.shingles(a, r, g, look['tones'], 'felt', expo=0.142 * size, tab=0.305 * size, edge=near)
    beam(a, g.at(0, v - half - 0.3, -0.06), g.at(0, v + half + 0.3, -0.06), 0.025, 0.14, 'trim')
    # The chimney climbs the side wall and leans in at the shoulder.
    t = 6.9
    p = [side.p(t, 0.27, 0), ]
    ring = lambda wide, deep, y: [side.p(t + s * wide / 2, o, y) for s, o in ((-1, 0), (-1, deep), (1, deep), (1, 0))][::-1]
    kit.loft(a, [ring(1.5, 0.55, -1.5), ring(1.5, 0.55, foot + 1.5), ring(0.9, 0.5, foot + 2.2), ring(0.9, 0.5, eave + 1.0)], 'river stone', cap=False)
    kit.chimney(a, r, -(w / 2 + 0.24), side.p(t, 0, 0).y, eave + 0.95, rise * 0.75 + 0.6, 0.62)


def special(a, r, look, size):
    """The Vancouver Special, 1971: a long low box, brick below and stucco above, a full deck in white iron, sliding doors."""
    w, l, mid, eave, pitch, over = 8.6, 15.0, 2.75, 5.45, 14, 0.8
    near, rise = size < 2, math.tan(math.radians(14)) * 8.6 / 2
    back, side, far, street = walls(a, w, l, -1.6, eave, [(mid, look['wall']), (eave, look['upper'])])
    for g in (back, street):
        sheet(a, [g.p(0, 0, eave), g.p(w, 0, eave), g.p(w / 2, 0, eave + rise)], look['upper'])
    for g in (back, side):
        g.bar(0, mid, g.long, mid, 0.22, 0.05, 'trim')
    # Brick veneer turns the corner a little way, as the builder's plan shows.
    side.panel(0, 2.2, -1.0, mid - 0.1, 'brick', 0.05)
    side.bar(2.2, -1.0, 2.2, mid - 0.1, 0.05, 0.06, 'trim')
    patio(back, r, 2.3, mid + 0.12, 2.3, 'white iron')
    window(back, r, 6.2, mid + 1.5, 1.9, 1.15, 'slider', 'white iron', 0)
    door(back, 6.9, 0.05, look['door'], glass=False)
    window(back, r, 2.4, 1.35, 1.8, 0.95, 'slider', 'white iron', 0)
    for i, t in enumerate((1.6, 4.2, 6.6, 9.4, 12.6)):
        window(side, r, t, mid + 1.55, (1.7, 0.7, 1.4, 1.7, 1.4)[i], (1.1, 0.6, 1.0, 1.1, 1.0)[i], 'slider', 'white iron', 0)
        if i in (2, 3):
            window(side, r, t, 1.5, 1.5, 0.8, 'slider', 'white iron', 0)
    y, z = l / 2, mid + 0.08
    deck(a, -w / 2, w / 2, y, y + 2.9, z, -0.6, 'iron', 0.13 if near else 0.3, open_=-1)
    stairs(a, (-w / 2 - 0.0, y + 2.4), (-1, 0), z, -0.35, kind='iron', step=0.13 if near else 0.3)
    planters(a, r, -w / 2 + 1.3, w / 2 - 0.3, y + 2.6, z)
    barbecue(a, w * 0.36, y + 0.6, z)
    if look.get('washing'):
        laundry(a, r, (w / 2 - 0.4, y + 2.8, z + 1.9), (w / 2 - 1.4, y + 7.6, z + 0.9))
    f = kit.house_roof(a, r, w, l, eave, pitch, over, look['tones'], size, near, None, near, r.random() < 0.5)
    kit.chimney(a, r, w * 0.24, -l * 0.08, eave + rise * 0.4, rise * 0.6 + 0.9, 0.7)
    dish(a, back, 7.9, eave - 0.25)
    downpipe(side, 0.25, eave - 0.2, 0)


def postwar(a, r, look, size):
    """The small stucco house, 1948: one floor on a basement, a hip roof, two colours of stucco, a back stoop with an awning."""
    w, l, foot, eave = 8.8, 9.8, 1.5, 4.3
    near = size < 2
    back, side, far, street = walls(a, w, l, -2.0, eave, [(foot + 0.55, look['wall']), (eave, look['upper'])])
    for g in (back, side):
        # The two colours meet in a shallow wave with a raised edge.
        n = 14 if near else 6
        for i in range(n):
            y0, y1 = (foot + 0.55 + 0.05 * math.sin(k / n * math.pi * 6) for k in (i, i + 1))
            g.bar(g.long * i / n, y0, g.long * (i + 1) / n, y1, 0.05, 0.03, look['upper'])
    window(back, r, 1.8, foot + 1.75, 1.7, 1.15, 'picture', case=0.07)
    door(back, 4.7, foot + 0.05, look['door'])
    window(back, r, 6.9, foot + 1.85, 1.1, 0.95, 'slider', case=0.07)
    # A window goes round the corner, as was the fashion.
    window(side, r, 0.75, foot + 1.75, 1.3, 1.15, 'slider', case=0.07)
    for t, wide in ((3.4, 0.6), (5.6, 1.3), (8.4, 1.3)):
        window(side, r, t, foot + 1.75, wide, 1.0 if wide > 1 else 0.7, 'slider' if wide > 1 else 'plain', case=0.07)
        window(side, r, t, 0.55, 1.0, 0.45, 'slider', case=0.05)
    y, z = l / 2, foot + 0.02
    u = w / 2 - 4.7
    deck(a, u - 0.9, u + 0.9, y, y + 1.5, z, -0.6, 'wood', 0.13 if near else 0.3, open_=1)
    stairs(a, (u + 0.9, y + 1.0), (1, 0), z, -0.35, step=0.13 if near else 0.3)
    # Striped metal awnings over the door and the big window.
    for t, wide, top in ((4.7, 1.9, foot + 2.75), (1.8, 2.3, foot + 2.62)):
        n = 9
        for i in range(n):
            t0, t1 = t - wide / 2 + wide * i / n, t - wide / 2 + wide * (i + 1) / n
            sheet(a, [back.p(t0, 0.95, top - 0.42), back.p(t1, 0.95, top - 0.42), back.p(t1, 0.02, top), back.p(t0, 0.02, top)], 'awning green' if i % 2 else 'white iron')
        back.a and beam(a, back.p(t - wide / 2, 0.95, top - 0.45), back.p(t + wide / 2, 0.95, top - 0.45), 0.02, 0.09, 'white iron')
    if look.get('washing'):
        laundry(a, r, (u - 0.8, y + 1.4, z + 1.9), (u - 2.6, y + 7.2, z + 1.6))
    f = hip_top(a, r, w, l, eave, 30, 0.5, look['tones'], size, None, near)
    kit.chimney(a, r, -w * 0.16, l * 0.06, eave + f.half * f.slope * 0.55, f.half * f.slope * 0.55 + 0.7, 0.55)


def modern(a, r, look, size):
    """The new duplex, 2019: two flat boxes, dark boards that stand upright, a cedar band, large black windows, a roof deck."""
    w, l, foot, eave = 8.6, 12.4, 0.35, 6.35
    near = size < 2
    walls(a, w - 0.1, l - 0.1, -2.0, foot, 'old concrete')
    back, side, far, street = walls(a, w, l, foot, eave, look['wall'])
    # A pale box stands forward on the upper floor.
    y, out = l / 2, 0.7
    b2, s2, f2, _ = walls(a, 4.9, out + 0.4, 3.15, eave + 0.18, look['upper'], w / 2 - 2.45, y + out / 2 - 0.2 + 0.2)
    sheet(a, [(w / 2 - 4.9, y + out + 0.2, 3.15), (w / 2, y + out + 0.2, 3.15), (w / 2, y, 3.15), (w / 2 - 4.9, y, 3.15)], 'cedar')
    window(b2, r, 2.45, 4.75, 3.4, 1.75, 'picture', 'black frame', 0)
    side.panel(0.0, 3.0, foot, 3.0, 'cedar', 0.007)
    for t, k, wide, tall in ((1.5, 1.75, 1.6, 1.7), (5.2, 1.9, 0.6, 1.9), (9.4, 1.9, 2.0, 1.2), (1.6, 4.8, 1.5, 1.7), (4.6, 5.3, 2.2, 0.6), (8.2, 4.8, 0.7, 1.9), (10.7, 4.8, 1.5, 1.4)):
        window(side, r, t, k, wide, tall, 'plain' if wide < 1 else 'slider', 'black frame', 0, 0.16)
    patio(back, r, 5.9, foot + 0.05, 3.4, 'black frame', 2.4)
    door(back, 1.6, foot + 0.05, look['door'], 'black frame')
    window(back, r, 6.9, 4.8, 1.6, 1.6, 'slider', 'black frame', 0)
    for g in (back, side):
        g.bar(0, 3.05, g.long, 3.05, 0.1, 0.03, 'black frame')
    # The flat roof: a metal edge, gravel felt, a stair head, a rail of glass and tilted panels.
    x, top = w / 2, eave + 0.3
    sheet(a, [(-x, -l / 2, eave), (x, -l / 2, eave), (x, l / 2, eave), (-x, l / 2, eave)], 'roll 1')
    for p, q in (((-x, l / 2), (x, l / 2)), ((-x, -l / 2), (-x, l / 2)), ((x, -l / 2), (x, l / 2)), ((-x, -l / 2), (x, -l / 2))):
        beam(a, (*p, eave + 0.12), (*q, eave + 0.12), 0.18, 0.4, look['wall'])
        beam(a, (*p, top + 0.03), (*q, top + 0.03), 0.26, 0.05, 'black frame')
    hb, hs, _, _ = walls(a, 2.4, 3.2, eave, eave + 2.35, look['wall'], x - 1.9, -1.2)
    kit.loft(a, [[Vector((x - 1.9 + s * 1.4, -1.2 + t * 1.8, eave + 2.35 + k)) for s, t in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for k in (0, 0.16)], 'black frame', foot=True)
    window(hs, r, 1.6, eave + 1.35, 1.6, 0.8, 'plain', 'black frame', 0)
    rail(a, (-x + 0.4, l / 2 - 0.4, eave + 0.1), (x - 0.4, l / 2 - 0.4, eave + 0.1), 'glass', tall=1.1)
    rail(a, (-x + 0.4, 0.6, eave + 0.1), (-x + 0.4, l / 2 - 0.4, eave + 0.1), 'glass', tall=1.1)
    for i in range(3):
        v = -l / 2 + 1.0 + i * 1.35
        for j in range(4):
            u = -x + 1.0 + j * 1.06
            q = [(u, v + 0.95, eave + 0.18), (u, v, eave + 0.55), (u + 1.0, v, eave + 0.55), (u + 1.0, v + 0.95, eave + 0.18)]
            sheet(a, q[::-1], 'solar')
            sheet(a, [(p[0], p[1], p[2] - 0.035) for p in q], 'galv')
            for p, s in zip(q, q[1:] + q[:1]):
                beam(a, p, s, 0.03, 0.035, 'galv', ends=False)
    planters(a, r, -x + 0.8, x - 3.4, l / 2 - 0.75, eave + 0.02)
    deck(a, -x + 0.4, 1.2, l / 2, l / 2 + 2.2, foot + 0.02, -0.7, 'glass', open_=1)


KINDS = dict(porch=sleeping_porch, box=box, gabled=gabled, craftsman=craftsman, special=special, postwar=postwar, modern=modern)
