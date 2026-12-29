# The cabin, measured on the photos. Soft parts are cages of quads with a live subdivision, so a hand can still edit them.
# x runs forward, y up, z to the car's right. The driver sits on the left.
C_CREAM, C_SEAM, C_DASH, C_DOOR, C_TAN, C_ROLL, C_PLUM, C_RUG, C_BELT, C_DIAL, C_RED, C_LCD, C_LOW = (str(v) for v in (0xb8af92, 0xa0977b, 0xb3ae99, 0x918b79, 0x9f9170, 0x858071, 0x2b2a2a, 0x4b4338, 0x5a564e, 0x1a1b1d, 0xc2461c, 0x23342c, 0x857c6c))
_rgb = lambda s: tuple((int(s) >> k & 255) / 255 for k in (16, 8, 0)); CAB_TONES = {**{c: tuple(v ** 2.2 for v in _rgb(c)) for c in (C_CREAM, C_SEAM, C_DASH, C_DOOR, C_TAN, C_ROLL, C_PLUM, C_RUG, C_BELT, C_DIAL, C_RED, C_LCD, C_LOW)}, 'face': (.02, .02, .022), 'dark': (.05, .05, .055), 'bright': (.8, .82, .85), 'chrome': (.8, .82, .85)}
# The lens of the third brake light.
C_STOP = str(0x7c0c10); CAB_TONES[C_STOP] = (.2, .004, .005)
# The lining of the roof has its own number, one under the dash's. The visors lie on it and share it.
CAB_TONES['hide'] = CAB_TONES[C_CREAM]
C_LINING = str(0xb3ae98); CAB_TONES[C_LINING] = CAB_TONES[C_DASH]
C_SLAT = str(0x5a5c60); CAB_TONES[C_SLAT] = (.10, .105, .115)
soft = lambda t: max(0, min(1, t)) ** 2 * (3 - 2 * max(0, min(1, t))); hill = lambda t: math.cos(math.pi / 2 * max(-1, min(1, t))) ** 2
# The sheet of faces, face.jpg: each part's place in pixels, and its size in metres.
FACE_AT = {'dials': ((0, 0, 1024, 460), (.256, .115)), 'radio': ((0, 470, 640, 190), (.180, .0535)), 'heater': ((0, 680, 1024, 166), (.228, .037)), 'clock': ((340, 860, 185, 160), (.054, .047))}
SPOT = {'white': (50, 920), 'orange': (160, 920), 'black': (270, 920), 'grey': (610, 920)}
def cabin(K):
    # Only the finest level has the small parts: buttons, knobs, slats and seams. The big shapes stay smooth one level down.
    out = []
    class Part:
        def __init__(self, name, level, whole=True, sharp=180): self.s, self.name, self.level, self.whole, self.sharp = Shell(), name, level, whole, sharp
        def f(self, q, m, tone=1, uv=None): self.s.face([X(p) for p in q], [uv(p) for p in q] if uv else [(0, 0)] * len(q), m, tone)
        def loft(self, S, m, caps=True, tone=1, uv=None):
            """Closed sections in a row. m: one coat, or a function of the row and the column."""
            n = len(S[0]); c = m if callable(m) else lambda i, j: m
            for i, (a, b) in enumerate(zip(S, S[1:])):
                for j in range(n): k = (j + 1) % n; self.f([a[j], a[k], b[k], b[j]], c(i, j), tone, uv)
            if caps:
                for i, q in ((0, S[0]), (len(S) - 2, S[-1])):
                    for j in range(n // 2 - 1): self.f([q[j], q[j + 1], q[n - 2 - j], q[n - 1 - j]], c(i if i == 0 else len(S) - 1, 0), tone, uv)
        def done(self):
            o = self.s.done(self.name, CAB_TONES, self.sharp)
            if self.whole: o['whole'] = 1
            if self.level: m = o.modifiers.new('smooth', 'SUBSURF'); m.levels = m.render_levels = self.level; m.uv_smooth = 'NONE'
            out.append(o)
    def box(part, mid, half, m, axes=((1, 0, 0), (0, 1, 0), (0, 0, 1)), round_=.25, tone=1, n=2):
        """A box with soft long edges. The third axis is its run."""
        A, B, C = (Vector(a) for a in axes); M_ = Vector(mid); e = round_
        ring = [(-1, -1 + e), (-1, 1 - e), (-1 + e, 1), (1 - e, 1), (1, 1 - e), (1, -1 + e), (1 - e, -1), (-1 + e, -1)] if round_ and K > 1 else [(-1, -1), (-1, 1), (1, 1), (1, -1)]
        part.loft([[tuple(M_ + A * (a * half[0] * k) + B * (b * half[1] * k) + C * (half[2] * t)) for a, b in ring] for t, k in (((-1, .94), (-.96, 1), (.96, 1), (1, .94)) if K == 4 else ((-1, 1), (1, 1)))], m, tone=tone)
    def rod(part, path, r, m, n=None, tone=1):
        n = n or {4: 10, 2: 6, 1: 4}[K]; P = [Vector(p) for p in path]; S = []
        for i, p in enumerate(P):
            t = (P[min(len(P) - 1, i + 1)] - P[max(0, i - 1)]).normalized(); a = t.cross(Vector((0, 0, 1)) if abs(t.z) < .9 else Vector((0, 1, 0))).normalized(); b = t.cross(a); q = r[i] if isinstance(r, (list, tuple)) else r
            S.append([tuple(p + a * (q * math.cos(2 * math.pi * j / n)) + b * (q * math.sin(2 * math.pi * j / n))) for j in range(n)])
        part.loft(S, m, tone=tone)
    # Leather: each face brings its place on a 0.2 m tile of grain, and each corner its shade.
    TILE = .20; TURN = {1: (.25, .13, .41), 2: (-.3, .57, .19), 3: (.2, .31, .77), 9: (0, .71, .33)}
    def skin(part, S, shade=None, panel=None, mid=0, caps=True):
        """Closed sections in a row, as leather. shade and panel take the row and the column."""
        n = len(S[0]); A = []; V = [0]; T = {}
        for q in S:
            l = [0]
            for j in range(n): l.append(l[-1] + math.dist(q[j], q[(j + 1) % n]))
            A.append([v - l[mid] for v in l])
        for a, b in zip(S, S[1:]): V.append(V[-1] + math.dist(a[mid], b[mid]))
        def uv(pid, u, v, s_):
            a, du, dv = TURN.get(pid, (0, .17 * pid + .05, .29 * pid + .6)); c, d = math.cos(a), math.sin(a); t = ((u * c - v * d) / TILE + du, (u * d + v * c) / TILE + dv); T[t] = s_; return t
        tone = lambda u, v: T[(u, v)]; sh = shade or (lambda i, j: 1); pn = panel or (lambda i, j: 9)
        for i in range(len(S) - 1):
            for j in range(n):
                k = (j + 1) % n; pid = pn(i, j)
                part.s.face([X(q) for q in (S[i][j], S[i][k], S[i + 1][k], S[i + 1][j])], [uv(pid, A[i][j], V[i], sh(i, j)), uv(pid, A[i][j + 1], V[i], sh(i, k)), uv(pid, A[i + 1][j + 1], V[i + 1], sh(i + 1, k)), uv(pid, A[i + 1][j], V[i + 1], sh(i + 1, j))], 'hide', tone)
        for i in (0, len(S) - 1) if caps else ():
            q = S[i]
            for j in range(n // 2 - 1):
                a, b, c, d = j, j + 1, n - 2 - j, n - 1 - j
                part.s.face([X(q[v]) for v in (a, b, c, d)], [uv(3, A[i][a], V[i], .8), uv(3, A[i][b], V[i], .8), uv(3, A[i][b], V[i] + math.dist(q[b], q[c]), .8), uv(3, A[i][a], V[i] + math.dist(q[a], q[d]), .8)], 'hide', tone)
    cols = [-1, -.93, -.80, -.68, -.618, -.60, -.582, -.50, -.26, 0, .26, .50, .582, .60, .618, .68, .80, .93, 1] if K > 1 else [-1, -.8, -.45, 0, .45, .8, 1]; lev = {4: 1, 2: 0, 1: 0}[K]
    def cut(L, ts, d=.009):
        """Adds rows for the seams across a cushion. The last number of a row is its depth in a seam."""
        L = [tuple(r) + (0,) for r in L]
        for t in ts if K > 1 else ():
            i = next(i for i in range(len(L) - 1) if L[i][0] <= t < L[i + 1][0]); a, b = L[i], L[i + 1]
            L[i + 1:i + 1] = [tuple(v + (w - v) * (s_ - a[0]) / (b[0] - a[0]) for v, w in zip(a[:-1], b[:-1])) + (g,) for s_, g in ((t - d, .35), (t, 1), (t + d, .35))]
        return L
    def pad(part, rows, mid, C=None, seam=.60, span=None, edge=(.30, 7), pillow=None, ao=None):
        """A cushion. Each row: its place along the cushion, its middle, its forward way, half width, front depth, back depth, side bolster, pillow, and depth in a seam."""
        C = C or cols; nc = len(C); S = []; G = []; fine = bool(K > 1 and seam)
        for t, (x, y), (nx, ny), w, front, rear, side, puff, g in rows:
            q = lambda c, d: (x + nx * d, y + ny * d, mid + c * w); e = lambda c: max(edge[0], (1 - abs(c) ** edge[1]) ** .5); ins = bool(fine and span and span[0] - 1e-6 <= t <= span[1] + 1e-6)
            def lift(c):
                a = abs(c); d = front * e(c) + side * math.exp(-((a - .80) / .17) ** 2) + puff * (pillow(c) if pillow else hill(c / .62))
                # The leather sinks towards a seam, and the seam itself is a fine cut.
                if ins: d -= .004 * math.exp(-((a - seam) / .045) ** 2) + (.006 if abs(a - seam) < .005 else 0)
                if fine and a < seam + .005: d -= .009 * g
                return d
            S.append([q(c, lift(c)) for c in C] + [q(c, -rear * e(c)) for c in C[::-1]]); G.append((g, ins, ao(x, y) if ao else 1))
        def shade(i, j):
            if j >= nc: return .8
            g, ins, s_ = G[i]; a = abs(C[j]); return s_ * (.5 if fine and ((ins and abs(a - seam) < .005) or (g == 1 and a < seam + .005)) else 1)
        def panel(i, j):
            # Each sewn panel has its own piece of the tile.
            if j >= nc - 1: return 3
            c = (C[j] + C[j + 1]) / 2
            if not fine or abs(c) > seam: return 1 if c < 0 else 2
            return 4 + sum(1 for r in G[:i + 1] if r[0] == 1)
        skin(part, S, shade, panel, nc // 2)
    # A front seat leans back 23 degrees. Its shoulder stands at 0.93 m.
    lean = lambda y: -.085 + (.56 - y) * .42; way = (.922, .387); take = lambda l: l if K > 1 else l[::2] + ([l[-1]] if len(l) % 2 == 0 else [])
    p = Part('front seat', lev, False)
    # The back's middle panel ends under the shoulders, with one seam across it.
    L = [(.435, .200, .030, .030, 0, 0), (.455, .222, .058, .052, .012, .004), (.52, .236, .070, .062, .040, .008), (.60, .245, .072, .064, .048, .010), (.69, .248, .068, .062, .046, .010), (.78, .244, .062, .058, .036, .010), (.85, .232, .056, .054, .020, .010), (.90, .212, .048, .048, .008, .008), (.930, .182, .034, .036, 0, .004), (.944, .140, .014, .016, 0, 0)]
    pad(p, take([(y, (lean(y), y), way, w, f, b, s_, q, g) for y, w, f, b, s_, q, g in cut(L, (.645, .875))]), .345, span=(.45, .875), ao=lambda x, y: .6 + .4 * soft((y - .47) / .13))
    # The cushion's middle panel ends behind the front roll, with one seam across it.
    L = [(-.150, .455, .205, .020, .040, 0, 0), (-.125, .452, .228, .050, .055, .010, .004), (-.04, .452, .240, .064, .060, .030, .008), (.08, .456, .246, .070, .060, .036, .010), (.20, .464, .246, .074, .060, .030, .012), (.29, .468, .240, .074, .060, .014, .012), (.345, .462, .226, .056, .052, 0, .008), (.368, .452, .200, .024, .030, 0, 0)]
    up = (.10, .995); pad(p, take([(x, (x, y), up, w, f, b, s_, q, g) for x, y, w, f, b, s_, q, g in cut(L, (.14, .31))]), .345, span=(-.2, .31), ao=lambda x, y: .6 + .4 * soft((x + .12) / .13)); p.done()
    # The headrest is a ring: wide at its foot, with an oval hole.
    p = Part('headrest', lev, False); m_ = {4: 20, 2: 20, 1: 10}[K]; hx, hy = -.294, 1.066
    def lap(f, d):
        l = []
        for i in range(m_):
            a = 2 * math.pi * (i + .5) / m_; c, s_ = math.cos(a), math.sin(a); c, s_ = math.copysign(abs(c) ** .54, c), math.copysign(abs(s_) ** .56, s_); u, v = (.133 - .030 * s_) * c, .121 * s_; h, k = .047 * math.cos(a), .006 + .027 * math.sin(a); u, v = h + (u - h) * f, k + (v - k) * f; l.append((hx + way[0] * d - .40 * v * way[0], hy + v * .93 + way[1] * d, .345 + u))
        return l
    L_ = [lap(*q) for q in (((1, 0), (.95, .032), (.70, .050), (.26, .050), (.05, .036), (0, .010), (0, -.014), (.06, -.036), (.35, -.046), (.80, -.042), (.97, -.022)) if K > 1 else ((1, 0), (.6, .05), (0, 0), (.6, -.044)))]; skin(p, L_ + [L_[0]], caps=False)
    for dz in (.055, -.055): rod(p, [(lean(.90) + .005, .90, .345 + dz), (hx + .035, .972, .345 + dz)], .0055, 'bright')
    p.done()
    # Under the seat: a plinth and two rails. A shell covers the hinge.
    p = Part('seat base', 0, False, 40); box(p, (.09, .375, .345), (.19, .035, .185), C_PLUM); box(p, (.11, .322, .185), (.19, .012, .016), 'dark', ((1, 0, 0), (0, 1, 0), (0, 0, 1))); box(p, (.11, .322, .505), (.19, .012, .016), 'dark'); box(p, (-.085, .455, .600), (.075, .045, .010), C_DOOR); p.done()
    # The rear bench: one cushion, one back, two low headrests.
    p = Part('rear bench', lev); far = (-9, 9); puffy = lambda c: hill((abs(c) - .515) / .42)
    B_ = [-1, -.97, -.90, -.70, -.57, -.533, -.515, -.497, -.46, -.30, -.10, 0, .10, .30, .46, .497, .515, .533, .57, .70, .90, .97, 1] if K > 1 else [-1, -.9, -.5, 0, .5, .9, 1]
    pad(p, take([(x, (x, y), up, w, f, b, 0, q, 0) for x, y, w, f, b, q in ((-1.02, .46, .60, .02, .03, 0), (-.99, .46, .625, .055, .05, .008), (-.86, .46, .645, .066, .05, .016), (-.70, .47, .655, .076, .05, .018), (-.60, .475, .655, .078, .05, .014), (-.545, .47, .645, .058, .045, .006), (-.525, .46, .62, .024, .03, 0))]), 0, B_, .515, far, (.35, 16), puffy, lambda x, y: .6 + .4 * soft((x + 1.0) / .12))
    rl = lambda y: -.985 - (y - .52) * .42; pad(p, take([(y, (rl(y), y), way, w, f, b, 0, q, 0) for y, w, f, b, q in ((.47, .58, .02, .03, 0), (.50, .60, .058, .05, .010), (.62, .60, .070, .05, .022), (.76, .60, .066, .05, .024), (.86, .595, .056, .045, .016), (.925, .58, .040, .036, .006), (.948, .56, .014, .018, 0))]), 0, B_, .515, far, (.35, 16), puffy, lambda x, y: .6 + .4 * soft((y - .50) / .12)); p.done()
    p = Part('rear headrests', lev, False); pad(p, take([(y, (rl(y) - .01, y), way, w, f, b, 0, q, 0) for y, w, f, b, q in ((.945, .085, .012, .016, 0), (.958, .108, .036, .036, .004), (1.00, .118, .046, .042, .006), (1.045, .112, .042, .040, .006), (1.075, .092, .026, .026, .002), (1.084, .070, .010, .010, 0))]), .335, seam=0); p.done()
    # Flat parts: a ring of places (a across, b up) on a leaning face. P gives a place in the car, d is its height over the face.
    def rr(w, h, r, n=None):
        """A rectangle with round corners. Its first and last places mirror each other."""
        n = n or {4: 5, 2: 3, 1: 1}[K]; r = min(r, w, h); return [(sx * (w - r) + r * math.cos(t), sy * (h - r) + r * math.sin(t)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for t in (math.radians(a0 + 90 * i / n) for i in range(n + 1))]
    even_ring = lambda R: R + [(-a, b) for a, b in R[::-1]]
    def bend(H, m=None):
        """One half of an outline as a smooth curve through its places. Both ends meet their mirror images level."""
        m = m or {4: 3, 2: 2, 1: 1}[K]; G = [(-H[0][0], H[0][1])] + list(H) + [(-H[-1][0], H[-1][1])]; out = []
        for i in range(1, len(G) - 2):
            a, b, c, d = G[i - 1], G[i], G[i + 1], G[i + 2]
            for k in range(m): t = k / m; out.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
        return out + [H[-1]]
    def shrink(R, d):
        m = len(R); L = []
        for i in range(m):
            (a0, b0), (a1, b1) = R[i - 1], R[(i + 1) % m]; t = (a1 - a0, b1 - b0); l = math.hypot(*t) or 1; L.append((R[i][0] - t[1] / l * d, R[i][1] + t[0] / l * d))
        return L
    def plate(part, R, P, d0, d1, m, bev=.0012, uv=None, tone=1, wall=None):
        rows = [(0, d0), (0, d1 - bev), (bev * .35, d1 - bev * .3), (bev, d1)] if K == 4 else [(0, d0), (0, d1)]; part.loft([[P(a, b, d) for a, b in shrink(R, k)] for k, d in rows], (lambda i, j: wall if i == 0 else m) if wall else m, tone=tone, uv=uv)
    lean_face = lambda x, y, n, r, z=0: lambda a, b, d: tuple(Vector((x, y, z)) + Vector(r) * b + Vector((0, 0, a)) + Vector(n) * d)
    def sheet_uv(name, P):
        """The picture lies flat on the face P. Its middle is the place (0, 0)."""
        (px, py, pw, ph), (w, h) = FACE_AT[name]; o = Vector(P(0, 0, 0)); ea, eb = Vector(P(1, 0, 0)) - o, Vector(P(0, 1, 0)) - o
        return lambda p: (lambda q: ((px + pw * (.5 + q.dot(ea) / w)) / 1024, 1 - (py + ph * (.5 - q.dot(eb) / h)) / 1024))(Vector(p) - o)
    spot = lambda c: lambda p: (SPOT[c][0] / 1024, 1 - SPOT[c][1] / 1024)
    def key(part, name, P, x, y, w, h, d0, d1, r=.0015, bev=.0008):
        """A raised button. Its place and its size are pixels of its sheet."""
        (px, py, pw, ph), (W_, H_) = FACE_AT[name]; a, b = ((x - px) / pw - .5) * W_, (.5 - (y - py) / ph) * H_; plate(part, [(a + u, b + v) for u, v in rr(w / pw * W_ / 2, h / ph * H_ / 2, r)], P, d0, d1, 'face', bev, sheet_uv(name, P))
    nd = {4: 28, 2: 16, 1: 10}[K]
    def knob(part, P, a, b, r, d0, d1, m, uv=None, tone=1, n=None): n = n or nd; plate(part, [(a + r * math.cos(2 * math.pi * (j + .5) / n), b + r * math.sin(2 * math.pi * (j + .5) / n)) for j in range(n)], P, d0, d1, m, min(.0015, r * .3), uv, tone)
    def vent(part, P, a, b, w, h, r=.004, n=4, d=0):
        plate(part, [(a + u, b + v) for u, v in rr(w, h, r)], P, d - .004, d, 'dark', .0006)
        if K == 4:
            for i in range(n): v = b - h * .80 + 1.6 * h * i / (n - 1); q = [(a - w * .95, v), (a + w * .95, v)]; part.loft([[P(x_, y_ + e, f + d) for e, f in ((-.0012, .0004), (.0004, .0052), (.0020, .0060), (.0012, .0010))] for x_, y_ in q], C_SLAT)
            plate(part, [(a + u, b + v) for u, v in rr(.010, .0035, .002, 2)], P, d + .004, d + .0095, C_SLAT, .001)
    # The dash: a low, flat top with a hood over the dials. Under the hood a pocket holds the dials.
    p = Part('dash', lev); HOOD = .055; hood = lambda z: soft((.190 - abs(z + .345)) / .050); pocket = lambda z: soft((.150 - abs(z + .345)) / .008); xf = lambda z: .872 - .155 * (abs(z) / .69) ** 2.2
    Zs = [-.695, -.685, -.65, -.60, -.555, -.535, -.515, -.495, -.487, -.475, -.44, -.345, -.25, -.215, -.203, -.195, -.175, -.155, -.135, -.09, 0, .15, .30, .45, .60, .66, .685, .695] if K > 1 else [-.695, -.60, -.535, -.495, -.487, -.345, -.203, -.195, -.155, 0, .4, .695]
    def slice_(z):
        k, F, e = hood(z), xf(z), .97 if abs(z) > .69 else 1
        flat = [(F, .872), (F - .004, .888), (F - .07, .893), (.690, .895), (.620, .897), (.560, .897), (.532, .890), (.521, .874), (.519, .850), (.518, .830), (.518, .812), (.518, .800), (.518, .790), (.518, .775), (.520, .700), (.533, .620), (.600, .560), (F - .03, .560), (F, .700), (F, .790)]
        deep = [(F, .872), (F - .004, .888), (F - .07, .893 + .25 * HOOD), (.690, .895 + .8 * HOOD), (.620, .897 + HOOD), (.555, .897 + HOOD), (.528, .890 + HOOD), (.517, .925), (.524, .9185), (.560, .930), (.640, .936), (.640, .790), (.575, .792), (.522, .789), (.520, .700), (.533, .620), (.600, .560), (F - .03, .560), (F, .700), (F, .790)]
        # The hood swells up gently. The pocket under it has steep walls.
        # Beside the pocket its edge on the dash face runs the full height of the opening.
        q = pocket(z); rim = list(flat); rim[8:12] = [(.5185, .912), (.518, .875), (.518, .835), (.518, .800)]; mix = lambda u, v, w: (u[0] + (v[0] - u[0]) * w, u[1] + (v[1] - u[1]) * w)
        l = [mix(mix(flat[j], rim[j], k), deep[j], q) if 8 <= j <= 13 else mix(flat[j], deep[j], k) for j in range(len(flat))]
        return [(.72 + (x - .72) * e, .74 + (y - .74) * e, z) for x, y in l]
    # The pocket for the dials is dark inside.
    p.loft([slice_(z) for z in Zs], lambda i, j: C_PLUM if 8 <= j <= 11 and max(pocket(Zs[i]), pocket(Zs[min(i + 1, len(Zs) - 1)])) > 0 else C_DASH); p.done()
    # The small parts of the dash lie on its smooth surface.
    sc = bpy.context.scene; sc.collection.objects.link(out[-1]); bpy.context.view_layer.update(); me = out[-1].evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); DASH = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [q.vertices[:] for q in me.polygons]); sc.collection.objects.unlink(out[-1])
    on = lambda y, z: DASH.ray_cast(X((.2, y, z)), Vector((1, 0, 0)))[0].x
    def on_dash(y, z, dy=.02):
        """A face that touches the dash at y, z and leans with it."""
        x0, x1 = on(y - dy, z), on(y + dy, z); r = Vector((x1 - x0, 2 * dy, 0)).normalized(); return lean_face((x0 + x1) / 2, y, (-r.y, r.x, 0), r, z)
    # The dials: one sheet in the pocket, with a needle for the speed (number 5) and one for the engine (number 6).
    DW, DH = FACE_AT['dials'][1]; p = Part('dials', 0, True, 40); PD = lean_face(.603, .868, (-.95, .31, 0), (.31, .95, 0), -.345); plate(p, rr(DW / 2, DH / 2, .048, {4: 8, 2: 4, 1: 2}[K]), PD, -.012, 0, 'face', .001, sheet_uv('dials', PD))
    def needle(px, py, deg, long, tone, back=.009):
        a, b = (px - 512) / 1024 * DW, (230 - py) / 460 * DH; t = math.radians(deg); u, v = (math.sin(t), math.cos(t)), (math.cos(t), -math.sin(t)); q = lambda s_, w, d: PD(a + u[0] * s_ + v[0] * w, b + u[1] * s_ + v[1] * w, d); p.loft([[q(s_, -w, .003), q(s_, -w, .0042), q(s_, w, .0042), q(s_, w, .003)] for s_, w in ((-back, .0013), (long, .0005))], 'face', tone=tone, uv=spot('white'))
        if K == 4: knob(p, PD, a, b, .0056, .0005, .0060, 'dark', n=16)
    needle(512, 238, -135, .0305, 5); needle(188, 254, -135, .024, 6)
    if K == 4: needle(808, 254, -62, .0125, 0, .003); needle(876, 254, 97, .0125, 0, .003)
    p.done()
    # The middle panel leans back. A pale frame holds the black part with the vents, the clock and the heater. The radio sits under it.
    nn = Vector((-.941, .339, 0)); rs_ = Vector((.339, .941, 0)); PS = lean_face(.500, .868, nn, rs_); up_ = lambda y: (y - .868) / rs_.y
    p = Part('stack', 0, True, 40); frame_ = even_ring(bend([(a, up_(y)) for a, y in (((.020, .655), (.060, .657), (.092, .664), (.116, .680), (.132, .706), (.1405, .742), (.146, .790), (.1495, .840), (.1500, .868), (.1480, .884), (.1410, .896), (.1270, .9025), (.080, .9048), (.020, .9050)) if K > 1 else ((.050, .656), (.125, .692), (.150, .850), (.127, .903)))]))
    wide_ = lambda k, c=(0, up_(.79)): [(c[0] + (a - c[0]) * k, c[1] + (b - c[1]) * k) for a, b in frame_]
    rows = [(1.05, -.085), (1.02, -.012), (1.0, .0012), (.992, .0040), (.978, .0040)] if K > 1 else [(1.05, -.085), (1, .004)]; p.loft([[PS(a, b, d) for a, b in wide_(k)] for k, d in rows], C_DASH)
    black = even_ring(bend([(a, up_(y)) for a, y in (((.020, .7770), (.085, .7780), (.1160, .7800), (.1300, .7880), (.1375, .802), (.1415, .845), (.1415, .874), (.1360, .8885), (.1230, .8950), (.080, .8975), (.020, .8977)) if K > 1 else ((.060, .779), (.132, .792), (.137, .870), (.115, .893)))])); plate(p, black, PS, -.004, .0048, C_PLUM, .0016)
    at_ = lambda y, z=0: (lambda P: lambda a, b, d: P(a + z, b + up_(y), d))(PS)
    for z in (-.0885, .0885): vent(p, at_(.8665), z, 0, .0445, .0232, .010, 5, .0072)
    PC, PH, PR = at_(.8665), at_(.8145), at_(.7365)
    plate(p, rr(.027, .0235, .002), PC, .004, .0074, 'face', .0008, sheet_uv('clock', PC)); plate(p, rr(.114, .0185, .003), PH, .004, .0068, 'face', .0006, sheet_uv('heater', PH)); plate(p, rr(.090, .02675, .002), PR, -.004, .0085, 'face', .001, sheet_uv('radio', PR))
    if K == 4:
        key(p, 'clock', PC, 432.5, 983, 149, 52, .007, .0102, .003, .001)
        for mm in (-96.6, -74.5, -51.5, -28.2, -4.4, 33, 69.5, 97): key(p, 'heater', PH, 512 + mm * 1024 / 228, 727, 94, 58, .006, .0102, .0058, .0012)
        for z in (-.049, .0446): plate(p, [(z + a, b) for a, b in rr(.0032, .0085, .002, 2)], lambda a, b, d: PH(a, b - .0065, d), .006, .0165, C_PLUM, .0014)
        for i in range(6): key(p, 'radio', PR, 154 + 62 * i, 625, 56, 38, .008, .0104)
        for x_, y_, w_, h_ in ((534, 538, 56, 28), (596, 538, 56, 28), (534, 572, 56, 28), (596, 572, 56, 28), (534, 625, 56, 38), (596, 625, 56, 38), (600, 497, 48, 26), (169, 541, 86, 26), (169, 575, 86, 26)): key(p, 'radio', PR, x_, y_, w_, h_, .008, .0100)
        for x_, y_, r_, d_ in ((66, 542, .0088, .0190), (44, 620, .0042, .0130), (88, 620, .0042, .0130)): knob(p, PR, (x_ / 640 - .5) * .180, (.5 - (y_ - 470) / 190) * .0535, r_, .008, d_, C_PLUM)
    # Under the panel: a pocket and the round socket, on a face that leans the other way.
    PP = lean_face(.4475, .617, (-.936, -.352, 0), (-.352, .936, 0)); pk = even_ring([(.020, -.0480), (.090, -.0470), (.1100, -.0420), (.1210, -.0290), (.1270, .000), (.1290, .040), (.020, .046)] if K > 1 else [(.06, -.048), (.121, -.03), (.129, .042)]); plate(p, pk, PP, -.060, .004, C_DASH, .003)
    plate(p, [(a - .027, b) for a, b in rr(.074, .0265, .006)], PP, .002, .0052, 'dark', .0008); 
    if K == 4: plate(p, [(a - .027, b - .021) for a, b in rr(.066, .0030, .002, 2)], PP, .004, .0095, C_PLUM, .001); plate(p, [(a + .080, b) for a, b in rr(.024, .0265, .006)], PP, .002, .0050, C_PLUM, .0008); knob(p, PP, .082, 0, .0125, .004, .0085, 'dark'); knob(p, PP, .082, 0, .0085, .008, .0100, 'bright', n=16)
    p.done()
    # The vents at both ends, the switches beside the wheel, and the lines of the glove box.
    p = Part('dash parts', 0, True, 40)
    for z, w in ((.540, .052), (-.588, .041)):
        PV = on_dash(.849, z); plate(p, rr(w, .0275, .008), PV, -.012, .0045, C_DASH, .0018); vent(p, PV, .004 if z > 0 else 0, 0, w - .012, .0185, .003, 4, .0062)
    if K == 4:
        PV = on_dash(.7955, -.586)
        for a in (-.027, .020): plate(p, [(a + u, v) for u, v in rr(.0185, .0125, .003)], PV, -.006, .0030, C_ROLL, .001); plate(p, [(a + u, v) for u, v in rr(.0155, .0095, .002)], PV, .002, .0048, C_PLUM, .001)
        # The glove box: one fine gap runs up its near side, along its top and down its far side.
        gap_ = [(.630, .1722), (.665, .1727), (.705, .1737), (.7440, .1755), (.7600, .1775), (.7690, .1830), (.7735, .1930)] + [(.7735, .2075 + .0225 * i) for i in range(19)] + [(.7735, .6310), (.7690, .6410), (.7600, .6465), (.7440, .6485), (.705, .6503), (.665, .6513), (.630, .6518)]
        rod(p, [(on(y, z) + .0003, y, z) for y, z in gap_], .0011, 'dark', 6)
        PG = on_dash(.702, .405); plate(p, rr(.043, .0215, .006), PG, -.006, .0016, C_ROLL, .0008); plate(p, [(a, b + .006) for a, b in rr(.038, .0125, .004)], PG, .000, .0024, C_PLUM, .0006); plate(p, [(a, b - .0095) for a, b in rr(.039, .0085, .004)], PG, .000, .0085, C_DASH, .003)
    p.done()
    # The tunnel: an open shelf under the panel between two posts, then the frame of the gear lever, a tray, and the armrest box.
    p = Part('shelf', 0, True, 40); box(p, (.545, .512, 0), (.045, .070, .086), C_PLUM); box(p, (.476, .4625, 0), (.040, .0035, .080), 'dark')
    # Two cheeks join the panel to the tunnel. The open shelf lies between them.
    for z in (1, -1): p.loft([[(x, y, z * w) for x, y in ((.386, .452), (.386, .468), (.428, .520), (.466, .584), (.486, .602), (.566, .602), (.566, .530), (.566, .452))] for w in (.083, .0855, .0975, .0995)], C_DOOR)
    p.done()
    p = Part('console', lev); q = lambda x, y, w, e=.013: [(x, .30, -w - .008), (x, .38, -w - .004), (x, y - e, -w), (x, y - .002, -w + e), (x, y, -w * .45), (x, y, w * .45), (x, y - .002, w - e), (x, y - e, w), (x, .38, w + .004), (x, .30, w + .008)]
    CR = take([(.560, .452, .086), (.500, .454, .088), (.420, .460, .090), (.340, .462, .090), (.200, .460, .088), (.105, .455, .085), (.050, .446, .082), (-.060, .446, .080), (-.120, .452, .078), (-.140, .500, .076), (-.160, .515, .076), (-.300, .518, .076), (-.360, .510, .074), (-.372, .470, .072)]); p.loft([q(*r) for r in CR], lambda i, j: C_CREAM if CR[min(i, len(CR) - 1)][0] < -.12 and 2 <= j <= 6 else C_DOOR); p.done()
    p = Part('lever frame', 0, True, 40); PF = lambda a, b, d: (.222 + a, .4600 + d, b); plate(p, rr(.078, .066, .022), PF, -.012, .0055, C_DOOR, .0030); plate(p, rr(.060, .050, .016), PF, .000, .0068, 'dark', .0008); 
    if K == 4: plate(p, [(a - .185, b - .030) for a, b in rr(.060, .034, .010)], lambda a, b, d: PF(a, b, d - .012), -.004, .0030, 'dark', .001)
    p.done()
    # The handbrake is up, as on the photo.
    p = Part('handbrake', 0, True, 40); box(p, (-.055, .452, .038), (.075, .006, .018), 'dark'); rod(p, [(-.105, .452, .038), (-.060, .482, .038), (.000, .520, .038), (.010, .527, .038), (.090, .578, .038), (.105, .588, .038), (.110, .591, .038)], [.010, .010, .010, .0145, .0160, .0140, .0060], 'dark'); p.done()
    # The gear lever turns about its foot in the viewer, so its corners carry the number 4.
    # Its leather boot has soft folds. A pale disc closes the knob.
    p = Part('gear lever', 0, True, 60); nl = {4: 24, 2: 14, 1: 8}[K]
    def lap_(y, r, sq=0, fold=0): return [(lambda c, s_, w: (.215 + w * math.copysign(abs(c) ** (1 - .45 * sq), c), y, w * math.copysign(abs(s_) ** (1 - .45 * sq), s_)))(math.cos(t), math.sin(t), r + fold * math.sin(5 * t + 90 * y)) for t in (2 * math.pi * (j + .5) / nl for j in range(nl))]
    p.loft([lap_(*q) for q in (((.4590, .0500, 1), (.4700, .0480, 1, .0006), (.4790, .0420, .9, .0016), (.4880, .0385, .8, .0026), (.4970, .0320, .6, .0026), (.5070, .0290, .4, .0024), (.5160, .0225, .25, .0018), (.5260, .0195, .1, .0012), (.5360, .0140), (.5440, .0125), (.5460, .0075), (.5800, .0075), (.5820, .0118), (.5920, .0158), (.6060, .0196), (.6210, .0212), (.6340, .0204), (.6430, .0176), (.6470, .0150)) if K > 1 else ((.459, .050, 1), (.50, .032, .5), (.545, .010), (.585, .009), (.618, .021), (.647, .015)))], 'dark', tone=4)
    if K == 4: p.loft([lap_(.6455, .0128), lap_(.6482, .0128), lap_(.6490, .0118)], 'face', tone=4, uv=spot('white'))
    p.done()
    # The steering wheel turns about its middle, so its corners carry the number 3.
    # A wide pad with two horn buttons, two arms beside it and two under it.
    p = Part('steering wheel', 0, True, 50); O = Vector((.330, .858, -.345)); U = Vector((math.sin(.42), math.cos(.42), 0)); N_ = Vector((-math.cos(.42), math.sin(.42), 0)); R_ = Vector((0, 0, 1)); pt = lambda a, b, n: tuple(O + R_ * a + U * b + N_ * n)
    n1, n2 = {4: (64, 12), 2: (36, 8), 1: (18, 4)}[K]; GREY = dict(tone=3, uv=spot('grey')); T3 = [[(lambda a, b: pt((.1755 + .0148 * math.cos(b)) * math.sin(a), (.1755 + .0148 * math.cos(b)) * math.cos(a), .0142 * math.sin(b)))(2 * math.pi * i / n1, 2 * math.pi * j / n2) for j in range(n2)] for i in range(n1)]; p.loft(T3 + [T3[0]], 'face', caps=False, **GREY)
    pad_ = even_ring([(.018, -.1130), (.040, -.1120), (.0540, -.1060), (.0620, -.0900), (.0680, -.0730), (.0800, -.0600), (.0960, -.0520), (.1080, -.0460), (.1120, -.0340), (.1100, -.0120), (.1020, .0060), (.0860, .0200), (.0600, .0310), (.018, .0370)] if K > 1 else [(.045, -.112), (.07, -.07), (.112, -.04), (.10, .008), (.05, .034)]); c_ = -.030
    dome = lambda k, n: [pt(a * k, c_ + (b - c_) * k, n) for a, b in pad_]; p.loft([dome(*q) for q in (((.62, -.075), (.80, -.052), (.93, -.032), (1.0, -.018), (1.0, -.004), (.985, .004), (.95, .0085), (.86, .0115), (.70, .0135), (.45, .0146), (.18, .0150)) if K > 1 else ((.7, -.07), (1, -.012), (.94, .008), (.5, .014)))], 'face', **GREY)
    for a0, b0, a1, b1, w0, w1, wo in ((.098, -.022, .1700, -.026, .0270, .0215, .0270), (-.098, -.022, -.1700, -.026, .0270, .0215, .0270), (.044, -.094, .0980, -.1430, .0220, .0185, .0245), (-.044, -.094, -.0980, -.1430, .0220, .0185, .0245)):
        d = Vector((a1 - a0, b1 - b0, 0)).normalized(); e = Vector((-d.y, d.x, 0)); p.loft([[pt(a0 + (a1 - a0) * t + e.x * w * c, b0 + (b1 - b0) * t + e.y * w * c, n * (1 - .25 * t) - .003) for c, n in ((-1, -.008), (-1, .002), (-.72, .0085), (-.3, .0105), (.3, .0105), (.72, .0085), (1, .002), (1, -.008))] for t, w in ((0, w0), (.30, (w0 + w1) / 2), (.62, w1), (.86, (w1 + wo) / 2), (1, wo))], 'face', **GREY)
    if K == 4:
        PW = lambda a, b, d: pt(a, b, d)
        for z in (1, -1): plate(p, [(z * .0885 + a, -.0205 + b) for a, b in rr(.0135, .0185, .006)], PW, .004, .0118, 'face', .0018, **GREY)
        # The badge: a ring and a letter shape of two bars and a bridge.
        def bar_(a0, b0, a1, b1, w): d = Vector((a1 - a0, b1 - b0, 0)).normalized(); p.loft([[pt(a + -d.y * w * c, b + d.x * w * c, n) for c, n in ((-1, .0135), (-1, .0162), (1, .0162), (1, .0135))] for a, b in ((a0, b0), (a1, b1))], 'face', **GREY)
        ring_ = lambda r, n: [pt(r * 1.08 * math.cos(2 * math.pi * j / 32), .000 + r * math.sin(2 * math.pi * j / 32), n) for j in range(32)]; q_ = [ring_(.0205, .0130), ring_(.0205, .0162), ring_(.0185, .0162), ring_(.0185, .0130)]; p.loft(q_ + [q_[0]], 'face', caps=False, **GREY)
        bar_(-.0095, -.0150, -.0022, .0155, .0017); bar_(.0095, -.0150, .0022, .0155, .0017); bar_(-.0060, -.0040, .0060, -.0040, .0013)
        for i in range(2): plate(p, [(.1070 + a - .006 * i, -.0660 - .0165 * i + b) for a, b in rr(.0105, .0065, .003, 2)], PW, -.006, .0045, 'face', .0012, **GREY)
    p.done(); p = Part('column', lev); p.loft([[tuple(O + N_ * n + R_ * (s_ * .052 * c) + U * (s_ * .040 * d - .010)) for c, d in ((-1, -.6), (-1, .5), (-.6, 1), (.6, 1), (1, .5), (1, -.6), (.6, -1), (-.6, -1))] for n, s_ in ((-.27, 1.0), (-.18, 1.0), (-.085, .92), (-.070, .80))], C_PLUM)
    if K > 1:
        for z in (1, -1): rod(p, [tuple(O + N_ * -.085 + R_ * (z * .045)), tuple(O + N_ * -.075 + R_ * (z * .10)), tuple(O + N_ * -.070 + R_ * (z * .150))], [.0055, .0060, .0085], 'dark')
    p.done()
    # Three pedals, since the car is a manual.
    if K > 1:
        p = Part('pedals', 0, True, 40)
        for z, w, y in ((-.455, .026, .44), (-.370, .032, .44), (-.262, .021, .42)): box(p, (.715, y, z), (.006, .034 if w > .022 else .058, w), 'dark', ((-.86, .51, 0), (.51, .86, 0), (0, 0, 1))); rod(p, [(.722, y + .02, z), (.77, .56, z), (.80, .66, z)], .007, 'dark')
        p.done()
    # The door panels: a sweeping armrest, a tan insert over it and a soft roll at the glass.
    # The roll follows the belt line outside, so it lies under the glass along the whole door.
    BL = [(q.x, q.z) for q in ARC['beltFront'] + ARC['beltRear']]; belt_ = lambda x: min(BL, key=lambda q: abs(q[0] - x))[1]
    def card(name, x0, x1, sweep, nx):
        p = Part(name, lev, False); xs = [x0 + (x1 - x0) * i / nx for i in range(nx + 1)]; xs = [x0 + .0, x0 + (x1 - x0) * .012] + xs[1:-1] + [x1 - (x1 - x0) * .012, x1]
        def col(x):
            a = sweep(x); t = min(x - x0, x1 - x) if x1 > x0 else min(x0 - x, x - x1); e = soft(t / .10); rows = [(.300, .000, 1), (.320, .008, 1), (.440, .012, .8), (a - .070, .016, .8), (a - .030, .040, .15), (a - .006, .060, .08), (a + .012, .060, .08), (a + .026, .030, .2), (a + .036, .014, .6), (.752, .013, .7), (.764, .021, .8), (.830, .024, .9), (.872, .021, 1), (.893, .010, 1), (.903, -.006, 1)]
            top = belt_(x) + .004; rows = [(y if y <= .764 else .764 + (y - .764) * (top - .764) / .139, r_, k) for y, r_, k in rows]
            if K == 1: rows = [rows[i] for i in (0, 2, 5, 8, 9, 12, 14)]
            z = lambda y: .738 - .010 * soft((y - .70) / .2); front = [(x, y, z(y) - r_ * (k + (1 - k) * e)) for y, r_, k in rows]; return front + [(x, y, z(y) + .006) for _, y, _ in front[::-1]]
        S = [col(x) for x in xs]; nr = len(S[0]) // 2; tan = (8,) if K > 1 else (3,); roll_ = (10, 11, 12, 13) if K > 1 else (4, 5); p.loft(S, lambda i, j: C_TAN if j in tan and 1 <= i < len(S) - 2 else C_ROLL if j in roll_ else C_DOOR); p.done()
    n_ = {4: 13, 2: 9, 1: 4}[K]; card('front door panel', .770, -.296, lambda x: .585 + .095 * soft((x - .02) / .42), n_); card('rear door panel', -.302, -.962, lambda x: .600 + .060 * soft((x + .72) / .30), max(4, n_ * 2 // 3))
    p = Part('door parts', 0, False, 40); side_ = ((0, 0, 1), (0, 1, 0), (1, 0, 0))
    for x, y in ((.390, .802), (-.470, .802)):
        box(p, (x, y, .716), (.006, .020, .052), C_PLUM, side_)
        if K > 1: rod(p, [(x + .036, y, .712), (x + .020, y + .001, .701), (x - .030, y - .002, .699), (x - .040, y - .004, .704)], [.0060, .0075, .0065, .0040], 'bright')
    if K > 1:
        box(p, (.250, .659, .690), (.016, .005, .055), C_PLUM, side_); box(p, (-.560, .656, .690), (.012, .004, .026), C_PLUM, side_)
        p.loft([[(.600 + r_ * .078 * math.cos(2 * math.pi * j / nd), .415 + r_ * .078 * math.sin(2 * math.pi * j / nd), z) for j in range(nd)] for r_, z in ((1, .735), (1, .7215), (.93, .7185))], lambda i, j: C_ROLL if i == 2 else C_DOOR)
    p.done()
    # Between the doors a flat, pale trim covers the pillar on the inside, from one pane of glass to the next.
    lat = lambda x, y: -side_hit(x, min(y, 1.33)).y; p = Part('pillar lining', 0, False, 60); S = []
    for y in (.86, .93, 1.0, 1.08, 1.16, 1.24, 1.30, 1.335):
        xa = -.208 - .089 * (y - .927) / .395 - .008; xb = -.379 - .041 * (y - .931) / .392 + .008; xs = [xa, xa - .006, (xa + xb) / 2, xb + .006, xb]
        S.append([(x, y, lat(x, y) - (.020 if k in (0, 4) else .026)) for k, x in enumerate(xs)] + [(x, y, lat(x, y) - .012) for x in xs[::-1]])
    p.loft(S, C_LINING)
    # The belt lies on that trim: a loop near the roof, a strap and a buckle.
    if K > 1:
        on_ = lambda x, y: lat(x, y) - .030; S = [((x, y, on_(x, y)), .024) for x, y in ((-.318, 1.215), (-.312, 1.10), (-.302, .95), (-.296, .84))]; p.loft([[(x - w, y, z - .003), (x + w, y, z - .003), (x + w, y, z), (x - w, y, z)] for (x, y, z), w in S], C_BELT); box(p, (-.318, 1.222, on_(-.318, 1.222) - .004), (.010, .016, .028), C_PLUM, side_); box(p, (-.300, .905, on_(-.300, .905) - .002), (.004, .017, .011), 'bright', side_)
    p.done()
    # Beside the rear seat a smooth panel leads in to the shelf.
    p = Part('rear side panel', lev, False); p.loft([[(x, y, z - .010 * soft((y - .8) / .15)) for y in (.440, .600, .780, .900, .945)] + [(x, y, z + .010) for y in (.945, .900, .780, .600, .440)] for x, z in ((-.950, .734), (-.965, .732), (-1.06, .715), (-1.16, .686), (-1.26, .650), (-1.30, .640))], C_DOOR); p.done()
    # In front of the door a panel closes the foot room.
    p = Part('kick panel', lev, False); p.loft([[(x, y, z) for y in (.300, .45, .66, .85)] + [(x, y, z + .012) for y in (.85, .66, .45, .300)] for x, z in ((.735, .726), (.755, .722), (.86, .706), (.98, .690), (1.01, .688))], C_DOOR); p.done()
    # The floor is one carpet that rises at the pedals.
    p = Part('carpet', 0, True, 60); w = .700; p.loft([[(x, y, z) for z in (-w, -.3, .3, w)] + [(x + dx, y - .012, z) for z in (w, .3, -.3, -w)] for x, y, dx in ((1.010, .640, .012), (.950, .430, .012), (.860, .330, .006), (.780, .308, 0), (0, .306, 0), (-.560, .306, 0), (-1.000, .330, 0))], C_RUG); p.done()
    # The shelf under the rear window, with the third brake light and two speakers.
    p = Part('rear shelf', 0, True, 40); p.loft([[(x, y, z) for z in (-w, -w * .5, 0, w * .5, w)] + [(x, y - .014, z) for z in (w, w * .5, 0, -w * .5, -w)] for x, y, w in ((-1.205, .940, .600), (-1.235, .950, .615), (-1.500, .950, .625), (-1.700, .955, .610), (-1.775, .965, .560))], C_DASH)
    # The third brake light stands on the shelf and reaches up to the glass. Its lens shows over the black band.
    H_ = [(-1.738, .954), (-1.724, 1.036), (-1.714, 1.066), (-1.690, 1.066), (-1.640, 1.018), (-1.598, .948)]; hm = (sum(x for x, _ in H_) / 6, sum(y for _, y in H_) / 6)
    p.loft([[(hm[0] + (x - hm[0]) * k, hm[1] + (y - hm[1]) * k if y > .96 else y, z) for x, y in H_] for z, k in ((-.108, .86), (-.102, 1), (.102, 1), (.108, .86))], C_DASH)
    box(p, (-1.7198, 1.0508, 0), (.002, .010, .088), C_STOP, ((-.949, .316, 0), (.316, .949, 0), (0, 0, 1)), .3)
    if K > 1:
        for z in (-.40, .40): p.loft([[(-1.47 + r_ * .080 * math.cos(2 * math.pi * j / nd), y, z + r_ * .105 * math.sin(2 * math.pi * j / nd)) for j in range(nd)] for r_, y in ((1, .944), (1, .957), (.9, .961))], C_PLUM)
    p.done()
    # The mirror hangs from the top of the glass. The visors lie against the roof.
    p = Part('inner mirror', 0, True, 50); mm = {4: 24, 2: 14, 1: 8}[K]; mo = Vector((.262, 1.213, 0)); mn = Vector((-.985, -.17, -.0)); mu_ = Vector((-.17, .985, 0)); lp = lambda s_, d: [tuple(mo + mn * d + Vector((0, 0, 1)) * ((.118 + .0) * s_ * math.copysign(abs(math.cos(a)) ** .5, math.cos(a))) + mu_ * (.032 * s_ * math.copysign(abs(math.sin(a)) ** .7, math.sin(a)))) for a in (2 * math.pi * (j + .5) / mm for j in range(mm))]
    L_ = [lp(.55, -.030), lp(.85, -.022), lp(1, -.004), lp(1, .008), lp(.95, .011), lp(.90, .0085)]; p.loft(L_, lambda i, j: 'dark'); p.loft([lp(.90, .0080), lp(.90, .0095)], 'chrome'); rod(p, [(.285, 1.222, 0), (.294, 1.262, 0), (.262, 1.322, 0)], [.010, .008, .013], 'dark'); p.done()
    p = Part('visors', 0, False, 40); box(p, (.080, 1.321, .315), (.075, .0075, .185), C_LINING, ((.985, -.17, 0), (.17, .985, 0), (0, 0, 1)), .4); p.done()
    return out
