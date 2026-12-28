# The side mirrors: a shell with a line over its front, a black lip, glass, and a painted foot on the mirror corner.
import numpy as np
M_TONES = {'paint': (.03, .25, .19), 'dark': (.03, .03, .035), 'chrome': (.8, .82, .85)}
MIR = dict(neck=.7700, nt=.9525, nb=.9110,
    rise=[(.770, .9525), (.7785, .9590), (.7870, .9765), (.7965, 1.005)],
    inner=[(.7965, 1.005), (.8025, 1.0225), (.8092, 1.0382), (.8205, 1.0477)],
    top=[(.8205, 1.0477), (.838, 1.0514), (.870, 1.0510), (.910, 1.0460), (.944, 1.0345), (.967, 1.0195)],
    outup=[(.967, 1.0195), (.975, 1.0118), (.9805, 1.003)],
    outlow=[(.9805, 1.003), (.9858, .980), (.9848, .952), (.974, .931)],
    bottom=[(.974, .931), (.959, .9215), (.940, .9160), (.900, .9130), (.850, .9110), (.800, .9105), (.770, .9110)],
    crease=[(.7965, 1.005), (.830, 1.0065), (.880, 1.0065), (.930, 1.0055), (.960, 1.0045), (.9805, 1.003)])
class Curve:
    """A smooth line through points in the plane of y and z, read by its length."""
    def __init__(self, P):
        P = [Vector((*p, 0)) for p in P]; Q = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; self.L = []
        for a, b, c, d in zip(Q, Q[1:], Q[2:], Q[3:]):
            t0 = 0; t1 = (b - a).length ** .5; t2 = t1 + (c - b).length ** .5; t3 = t2 + (d - c).length ** .5
            for i in range(24):
                t = t1 + (t2 - t1) * i / 24; e = lambda p, q, u, v: p * ((v - t) / (v - u)) + q * ((t - u) / (v - u)); A, B, C = e(a, b, t0, t1), e(b, c, t1, t2), e(c, d, t2, t3); self.L.append(e(e(A, B, t0, t2), e(B, C, t1, t3), t1, t2))
        self.L.append(P[-1]); self.s = [0]; [self.s.append(self.s[-1] + (q - p).length) for p, q in zip(self.L, self.L[1:])]
    def at(self, t):
        s = max(0, min(1, t)) * self.s[-1]; i = next((i for i in range(1, len(self.s)) if self.s[i] >= s), len(self.s) - 1); d = self.s[i] - self.s[i - 1]; return self.L[i - 1].lerp(self.L[i], (s - self.s[i - 1]) / d if d else 0)
    def row(self, T): return [self.at(t) for t in T]
    def part(self, a, b):
        """The piece between two of its points. The pieces of one line join without a corner."""
        c = Curve.__new__(Curve); c.L = self.L[a * 24:b * 24 + 1]; c.s = [q - self.s[a * 24] for q in self.s[a * 24:b * 24 + 1]]; return c
mends = lambda n, k=.75: [(1 - k) * i / n + k * (1 - math.cos(math.pi * i / n)) / 2 for i in range(n + 1)]
mlast = lambda n, k=.7: [(1 - k) * i / n + k * math.sin(math.pi / 2 * i / n) for i in range(n + 1)]
def pillow(O):
    """A dome over the outline: zero at the edge, highest in the middle. It gives a smooth round surface."""
    h = .001; z0, y0 = .768, .905; nz, ny = 234, 152; Z, Y = np.meshgrid(z0 + h * np.arange(nz), y0 + h * np.arange(ny)); inside = np.zeros(Z.shape, bool)
    for (a, b), (c, d) in zip(O, O[1:] + O[:1]):
        if b != d: inside ^= ((b > Y) != (d > Y)) & (Z < (c - a) * (Y - b) / (d - b) + a)
    # The neck runs on past its end, so the dome has no slope there.
    f = np.zeros(Z.shape); col = np.argmax(inside.any(0)); 
    for i in range(5000):
        g = (np.roll(f, 1, 0) + np.roll(f, -1, 0) + np.roll(f, 1, 1) + np.roll(f, -1, 1)) / 4 + h * h / 2; g[~inside] = 0; g[:, :col + 2] = g[:, col + 2:col + 3]; f = f + (g - f) * (1 if i % 2 else .9)
    f[:, :col + 2] = f[:, col + 2:col + 3]
    def read(z, y):
        a, b = (z - z0) / h, (y - y0) / h; i, j = int(max(0, min(nz - 2, a))), int(max(0, min(ny - 2, b))); u, v = a - i, b - j; return max(0, (f[j, i] * (1 - u) + f[j, i + 1] * u) * (1 - v) + (f[j + 1, i] * (1 - u) + f[j + 1, i + 1] * u) * v)
    ref = np.maximum.accumulate(f.max(0)); return read, lambda z: ref[int(max(0, min(nz - 1, round((z - z0) / h))))]
mstep_ = lambda t: max(0, min(1, t)) ** 2 * (3 - 2 * max(0, min(1, t)))
DEEP = [(.770, .048), (.785, .060), (.805, .074), (.830, .080), (.870, .082), (.920, .081), (.960, .080), (1.0, .080)]
mdeep = lambda z: next((a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]) for a, b in zip(DEEP, DEEP[1:]) if z <= b[0]), DEEP[-1][1]) if z > .77 else DEEP[0][1]
mflat = lambda z: .482 - .34 * (z - .80)
mback = lambda z: mflat(z) + .012 * mstep_((.812 - z) / .042)
_dome = {}
def sidemirrors(K):
    m = MIR; C = {'crease': Curve(m['crease'])}; way = ('rise', 'inner', 'top', 'outup', 'outlow', 'bottom'); all_ = Curve([p for k in way for p in m[k][:-1]] + [m['bottom'][-1]]); at_ = 0
    for k in way: C[k] = all_.part(at_, at_ + len(m[k]) - 1); at_ += len(m[k]) - 1
    O = [p for k in ('rise', 'inner', 'top', 'outup', 'outlow', 'bottom') for p in C[k].L[:-1]] + [C['bottom'].L[-1]]; O = [(p.x, p.y) for p in O]
    if 'd' not in _dome: _dome['d'] = pillow([(.76, .9525)] + O + [(.76, .911)])
    read, ref = _dome['d']; s = Shell(); lines = []
    fade = lambda z: mstep_((.985 - z) / .10) * .75 + .25 * mstep_((.99 - z) / .02)
    def front(p, above=0):
        """above 1: the part over the line lies a little deeper, most at the line itself."""
        z, y = p.x, p.y; k = min(1, read(z, y) / ref(z)); r = k ** .35; x = mback(z) + mdeep(z) * r
        if above: x -= .0028 * fade(z) * min(1, r * 1.4) * math.exp(-max(0, y - cr(z)) / .030)
        return X((x, y, z))
    cr = lambda z: min(C['crease'].L, key=lambda q: abs(q.x - z)).y
    edge = lambda p, d=0: X((mback(p.x) - d, p.y, p.x))
    # Lines of the grids. The two parts of the front share the line between them.
    nl, nr, nn, ni, nu = 5 * K, K, 3 * K, 2 * K, 2 * K; T = mends(nl); rise = C['rise'].row([i / nr for i in range(nr + 1)]); crease = C['crease'].row(T); inner = C['inner'].row([i / ni for i in range(ni + 1)]); top = C['top'].row(T); up = C['outup'].row([i / nu for i in range(nu + 1)]); low = C['outlow'].row([i / nn for i in range(nn + 1)])
    long = C['bottom'].s[-1]; one = min(range(len(C['bottom'].L)), key=lambda i: abs(C['bottom'].L[i].x - .803)); t1 = C['bottom'].s[one] / long; bottom = C['bottom'].row([t1 * t for t in T] + [t1 + (1 - t1) * i / nr for i in range(1, nr + 1)])
    inner[0] = crease[0] = rise[-1]; crease[-1] = low[0] = up[-1]; top[0] = inner[-1]; up[0] = top[-1]; bottom[0] = low[-1]
    mid, half = (m['nt'] + m['nb']) / 2, (m['nt'] - m['nb']) / 2; neck = [Vector((m['neck'], mid + half * math.cos(math.pi * i / nn), 0)) for i in range(nn + 1)]
    def coons(b, r, t, l, U, V):
        G = {}
        for i, u in enumerate(U):
            for j, v in enumerate(V): G[i, j] = b[i] if j == 0 else t[i] if j == len(V) - 1 else l[j] if i == 0 else r[j] if i == len(U) - 1 else (1 - v) * b[i] + v * t[i] + (1 - u) * l[j] + u * r[j] - ((1 - u) * (1 - v) * b[0] + u * (1 - v) * b[-1] + (1 - u) * v * t[0] + u * v * t[-1])
        return G
    def sheet(G, n, k, at, rim):
        for i in range(n):
            for j in range(k): c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; s.face([edge(G[q]) if rim(*q) else at(G[q]) for q in c], [(0, 0)] * 4, 'paint')
    # Under the line: the side to the neck, the front of the neck, the foot of the shell and the outer end.
    a = [i / (nl + nr) for i in range(nl + nr + 1)]; G = coons(bottom[::-1], low[::-1], rise + crease[1:], neck[::-1], a, mlast(nn, 0)); sheet(G, nl + nr, nn, front, lambda i, j: j == 0 or i == nl + nr or (j == nn and i <= nr))
    H = coons(crease, up[::-1], top, inner, [i / nl for i in range(nl + 1)], [i / ni for i in range(ni + 1)]); sheet(H, nl, ni, lambda p: front(p, 1), lambda i, j: j == ni or i in (0, nl))
    # The small step at the line.
    for i in range(nl):
        q = [crease[i], crease[i + 1]]; r = [i == 0, i + 1 == nl]; lo = [edge(p) if e else front(p) for p, e in zip(q, r)]; hi = [edge(p) if e else front(p, 1) for p, e in zip(q, r)]; s.face([lo[0], lo[1], hi[1], hi[0]], [(0, 0)] * 4, 'paint')
    # The back: one ring from the edge to the opening, then the lip and the glass.
    rim = rise[:-1] + inner[:-1] + top[:-1] + up[:-1] + low[:-1] + bottom[:-1]; nb = K; heel = [Vector((m['neck'], m['nb'] + (m['nt'] - m['nb']) * i / nb, 0)) for i in range(nb)]; loop0 = rim + heel; N = len(loop0)
    def inset(l, d):
        out = []
        for i, p in enumerate(l): t = (l[(i + 1) % len(l)] - l[i - 1]).normalized(); out.append(p + Vector((t.y, -t.x, 0)) * d)
        return out
    hole = inset(loop0, .0065); a1, a2, a3 = (Vector((*q, 0)) for q in ((.8045, .966), (.8075, 1.002), (.8265, 1.0385))); via = Vector((.8135, 1.0245, 0)); b1, b2 = Vector((.8115, .9205, 0)), Vector((.832, .9176, 0))
    for i in range(nr): hole[i] = a1.lerp(a2, i / nr)
    for i in range(ni + 1): t = i / ni; hole[nr + i] = a2.lerp(via, t).lerp(via.lerp(a3, t), t)
    k0 = N - nb - len(bottom) + 1; near = [i for i in range(k0, k0 + len(bottom) - 1) if hole[i].x < .836]
    for c, i in enumerate(near): hole[i] = b2.lerp(b1, (c + .5) / (len(near) + .5))
    for i in range(nb): t = i / nb; hole[N - nb + i] = b1.lerp(Vector((.8045, .925, 0)), t).lerp(Vector((.8045, .925, 0)).lerp(a1, t), t)
    for _ in range(3 * K): hole = [(hole[i - 1] + hole[i] * 2 + hole[(i + 1) % N]) / 4 for i in range(N)]
    loops = [([edge(p) for p in loop0], 'paint')]; ring = (.0, .10, .28, .64, 1) if K == 4 else (0, .14, .5, 1) if K == 2 else (0, .2, 1)
    for t in ring[1:]: loops.append(([X((mback(p.x) * (1 - t) + mflat(q.x) * t - .0016 * mstep_(t / .2), p.y + (q.y - p.y) * t, p.x + (q.x - p.x) * t)) for p, q in zip(loop0, hole)], 'paint'))
    h1, h2 = inset(hole, .0016), inset(hole, .0032); loops += [([X((mflat(p.x) - .0006, p.y, p.x)) for p in h1], 'dark'), ([X((mflat(p.x) + .0065, p.y, p.x)) for p in h2], 'dark')]
    c = sum(h2, Vector()) / N; R = [.0035 / .07 + 0, .35, .7] if K > 1 else [.05]; pane = lambda p, r: X((mflat(p.x) + .0060 - .0022 * (1 - r * r), p.y, p.x))
    for r in (.96, .8, .5) if K > 1 else (.94,): loops.append(([pane(c.lerp(p, r), r) for p in h2], 'chrome'))
    for (a, _), (b, mat) in zip(loops, loops[1:]):
        for i in range(N): j = (i + 1) % N; s.face([a[i], a[j], b[j], b[i]], [(0, 0)] * 4, mat)
    e = loops[-1][0]; st = nr + ni + nl + nu + nn // 3; e = e[st % N:] + e[:st % N]
    for i in range((N - 1) // 2): q = [e[i], e[i + 1], e[N - 2 - i], e[N - 1 - i]]; s.face(q, [(0, 0)] * 4, 'chrome')
    # The end of the neck is shut. The foot starts one thin black joint further in.
    U = [edge(neck[0])] + [front(p) for p in neck[1:-1]] + [edge(neck[-1])] + [edge(p) for p in heel[1:]]; M = len(U)
    def lid(P, mat):
        P = P[M // 2:] + P[:M // 2] if False else P; f = P[:nn + 1]; g = [P[0]] + P[nn + 1:][::-1] + [P[nn]]; w = [g[0].lerp(g[-1], 0)] 
        for i in range(nn): a, b = i * nb // nn, (i + 1) * nb // nn; s.face([f[i], f[i + 1], g[b], g[a]] if a != b else [f[i], f[i + 1], g[a]], [(0, 0)] * 4, mat)
    lid(U, 'dark'); mu = sum(U, Vector()) / M
    slide = lambda P, z, k: [Vector((mu.x + (p.x - mu.x) * k, z, mu.z + (p.z - mu.z) * k)) for p in P]
    def tube(R_, mat):
        for a, b in zip(R_, R_[1:]):
            for i in range(M): j = (i + 1) % M; s.face([a[i], a[j], b[j], b[i]], [(0, 0)] * 4, mat)
        lid(R_[0], mat); lid(R_[-1], mat)
    tube([slide(U, -.7712, .95), slide(U, -.7655, .95)], 'dark')
    # The foot spreads over the mirror corner. Its front runs to a long low tip.
    over = Curve([(.5080, .9610), (.532, .9625), (.558, .9510), (.590, .9330), (.630, .9150), (.668, .9048)]); under = Curve([(.668, .9048), (.655, .9030), (.610, .9050), (.560, .9065), (.5165, .9085)]); h = nn // 2 + 1 if K > 1 else 1
    base = [over.at((i / h) ** 1.15) for i in range(h)] + [under.at(1 - (1 - i / (nn - h)) ** 1.15) for i in range(nn - h + 1)] + [Vector((.5165, .9085, 0)).lerp(Vector((.5080, .9610, 0)), i / nb) for i in range(1, nb)]
    z1 = -.7688; rings = [slide(U, z1, .97), slide(U, z1 + .0006, 1)]; steps = {4: 7, 2: 4, 1: 2}[K]
    lift = [-z1 - .0006 + side_hit(p.x, p.z).y for p in U]
    for q in range(1, steps + 1):
        t = q / steps; a = t ** 1.5; r = []
        for p, b, l in zip(U, base, lift): x, y = p.x + (b.x - p.x) * a, p.z + (b.y - p.z) * a; r.append(Vector((x, side_hit(x, y).y - l * (1 - t) - .0016 * t, y)))
        rings.append(r)
    rings.append([p + Vector((0, .003, 0)) for p in rings[-1]]); tube(rings, 'paint')
    # A flat black cover lies under the inner end of the shell.
    if K > 1:
        n = 4 * K; P = [Vector((.824 + .009 * math.sin(math.pi * i / n), .5125 - .0125 * math.cos(math.pi * i / n), 0)) for i in range(n + 1)] ; P = P + [Vector((.7725, .525, 0)), Vector((.7725, .500, 0))]; Q = len(P); lo, hi = [X((p.y, .9086, p.x)) for p in P], [X((p.y, .9165, p.x)) for p in P]
        for i in range(Q): j = (i + 1) % Q; s.face([lo[i], lo[j], hi[j], hi[i]], [(0, 0)] * 4, 'dark')
        for l in (lo, hi):
            r = l[-1:] + l[:-1]; 
            for i in range((Q - 1) // 2): s.face([r[i], r[i + 1], r[Q - 2 - i], r[Q - 1 - i]], [(0, 0)] * 4, 'dark')
    o = s.done('side mirror', M_TONES, 34)
    if K == 4:
        un = lambda p: (p.x, p.z, -p.y); lines = [('#ff0', [un(edge(p)) for p in rim + [rim[-1].lerp(heel[0], 1)]]), ('#f0f', [un(front(p)) if 0 < i < nl else un(edge(p)) for i, p in enumerate(crease)]), ('#0ff', [un(p) for p in loops[len(ring) - 1][0]] + [un(loops[len(ring) - 1][0][0])]), ('#f80', [un(p) for p in U] + [un(U[0])]), ('#0f0', [un(p) for p in rings[-2]] + [un(rings[-2][0])])]
        for i in range(0, nl + 1, 2): lines.append(('#fff9', [un(edge(G[i + nr, j]) if j == 0 or i == nl else front(G[i + nr, j])) for j in range(nn + 1)] + [un(edge(H[i, j]) if j == ni or i in (0, nl) else front(H[i, j], 1)) for j in range(ni + 1)]))
        json.dump(lines, open(BOX + '/../mr/lines.json', 'w'))
    return [o]
