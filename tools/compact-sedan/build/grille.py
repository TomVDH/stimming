# The grille: a chrome band, a deep dark tub with a wire mesh, a chrome bar, and the badge. The right half only: a mirror makes the left.
G_TONES = {'bright': (.8, .82, .85), 'dark': (.05, .05, .055), str(0x0a0a0b): (.003, .003, .003), str(0x35322f): (.035, .03, .028), str(0x4a4d4f): (.07, .075, .08)}
G_BLACK, G_FACE, G_WIRE = str(0x0a0a0b), str(0x35322f), str(0x4a4d4f); G_MID = .6215
# The same point of the three outlines has the same place in its list: across, then height.
G_OUT = [(0, .671), (.15, .6708), (.27, .6695), (.318, .6678), (.3295, .6660), (.3345, .6618), (.3335, .652), (.327, .632), (.317, .6095), (.303, .5925), (.283, .582), (.255, .5768), (.21, .5742), (.14, .5725), (0, .572)]
G_IN = [(0, .661), (.15, .6608), (.26, .6597), (.305, .6579), (.3155, .6564), (.3200, .6528), (.3185, .6445), (.3135, .629), (.3045, .6125), (.2915, .599), (.273, .5905), (.248, .5862), (.205, .5842), (.138, .5828), (0, .5823)]
G_ROOM = [(0, .6535), (.145, .6533), (.245, .6522), (.284, .6507), (.2925, .6495), (.2945, .647), (.293, .641), (.2885, .6285), (.281, .6155), (.270, .604), (.254, .5965), (.231, .593), (.192, .5915), (.13, .5905), (0, .590)]
G_N = {4: [4, 4, 2, 3, 3, 2, 2, 2, 3, 3, 3, 3, 3, 4], 2: [2, 2, 1, 2, 2, 1, 1, 1, 2, 2, 2, 1, 2, 2], 1: [2] + [1] * 12 + [2]}
gtop = lambda z: 2.0735 - .2 * z * z - 1.1 * z ** 4
# The face leans back: its foot stands 47 mm ahead of its top.
gface = lambda z, y: gtop(z) + .047 * (1 - .25 * (z / .33) ** 2) * (.671 - y) / .099
gmesh = lambda z, y: gtop(z) - .018 + .12 * (.671 - y)
class Line:
    """A smooth line through points in the plane of the front, read by the place in its list."""
    def __init__(self, P):
        P = [Vector((*p, 0)) for p in P]; a, b = P[1].copy(), P[-2].copy(); a.x *= -1; b.x *= -1; self.Q = [a] + P + [b]
    def at(self, i, t):
        a, b, c, d = self.Q[i:i + 4]; t0 = 0; t1 = (b - a).length ** .5; t2 = t1 + (c - b).length ** .5; t3 = t2 + (d - c).length ** .5; t = t1 + (t2 - t1) * t
        e = lambda p, q, u, v: p * ((v - t) / (v - u)) + q * ((t - u) / (v - u)); A, B, C = e(a, b, t0, t1), e(b, c, t1, t2), e(c, d, t2, t3); r = e(e(A, B, t0, t2), e(B, C, t1, t3), t1, t2); return r
    def row(self, N): r = [self.at(i, j / n) for i, n in enumerate(N) for j in range(n)] + [self.Q[-2].copy()]; r[0].x = r[-1].x = 0; return r
G3 = lambda p, x: X((x, p.y, p.x))
# The painted panel ends under the band, on the leaning face. Its foot meets the bumper 7 mm higher than before.
ARC['band'] = [G3(q, gface(q.x, q.y)) for q in (a.lerp(b, .12) for a, b in zip(Line(G_OUT).row([8] * 14), Line(G_IN).row([8] * 14)))]
def _seam(p):
    z = -p.y; up = .007 * max(0, 1 - (z / .3) ** 2); y = p.z + up; h = SKIN.ray_cast(X((3, y, max(z, .002))), X((-1, 0, 0)))[0]; return p if up < 1e-5 or h is None or h.x < 2 else X((h.x, y, z))
ARC['panelSeam'] = [_seam(p) for p in ARC['panelSeam']]
def grille(K):
    s = Shell(); N = G_N[K]; O, I, R = (Line(l).row(N) for l in (G_OUT, G_IN, G_ROOM)); n = len(O) - 1; f = lambda q, m, tone=1: s.face(q, [(0, 0)] * len(q), m, tone); ease = lambda t: max(0, min(1, t)) ** 2 * (3 - 2 * max(0, min(1, t)))
    def skins(rows, mats):
        for (a, b), m in zip(zip(rows, rows[1:]), mats):
            for i in range(len(a) - 1): f([a[i], a[i + 1], b[i + 1], b[i]], m)
    def fill(r, m):
        k = len(r) - 1
        for i in range((k + 1) // 2): f([r[i], r[i + 1], r[k - 1 - i], r[k - i]], m)
    # The band is flat above and dips in at the foot, so its foot looks up at the sky.
    dip = [.010 * ease((.660 - o.y) / .07) for o in O]
    prof = {4: [(0, -.012), (0, .0014), (.05, .0032), (.16, .0044), (.35, .0047), (.80, .0040), (.94, .0030), (1, .0012), (1, -.010)], 2: [(0, -.012), (0, .0018), (.12, .0042), (.85, .0038), (1, .0012), (1, -.010)], 1: [(0, -.012), (0, .0040), (1, .0030), (1, -.010)]}[K]
    row = lambda t, d: [G3(q, gface(q.x, q.y) + d - e * t) for q, e in ((o.lerp(i, t), e) for o, i, e in zip(O, I, dip))]
    rows = [row(*q) for q in prof]; skins(rows + rows[:1], ['bright'] * len(rows))
    # The tub: its walls run back to the mesh, and a black space lies behind it.
    lip = lambda t, d: [G3(q, gface(q.x, q.y) - e + d) for q, e in ((i.lerp(o, t), e) for o, i, e in zip(O, I, dip))]
    def wall(t): return [G3(q, (gface(i.x, i.y) - e - .0065) * (1 - t) + gmesh(r.x, r.y) * t) for q, i, r, e in ((i.lerp(r, t), i, r, e) for i, r, e in zip(I, R, dip))]
    deep_ = lambda k, d: [G3(Vector((q.x * k, G_MID + (q.y - G_MID) * k, 0)), gmesh(q.x, q.y) - d) for q in R]
    rows = [lip(.3, -.0095), lip(.3, -.0060), wall(.04)] + [wall(t) for t in ((.35, .7) if K == 4 else (.5,) if K == 2 else ())] + [wall(1), deep_(1, .022)]; skins(rows, ['dark'] * (len(rows) - 2) + [G_BLACK]); fill(rows[-1], G_BLACK)
    back = [rows[0], deep_(1.05, .025)]; skins(back, ['dark']); fill(back[-1], 'dark')
    # A run along the car's width: sections from the middle to a shut end.
    def run(S, m):
        for a, b in zip(S, S[1:]):
            for i in range(len(a)): j = (i + 1) % len(a); f([a[i], a[j], b[j], b[i]], m)
        fill(S[-1], m)
    zs = [i / (4 * K) * .27 for i in range(4 * K)] + [.27]
    run([[X((x, G_MID + y, z)) for x, y in ((gmesh(z, G_MID) - .006, .0085), (gmesh(z, G_MID) + .008, .0082), (gmesh(z, G_MID) + .0135, .0058), (gmesh(z, G_MID) + .0135, -.0058), (gmesh(z, G_MID) + .008, -.0082), (gmesh(z, G_MID) - .006, -.0085))] for z in zs + [.284]], 'dark')
    # The bar is a blade with a round tip.
    tip = {4: 7, 2: 4, 1: 2}[K]; S = []
    for z in [i / (3 * K) * .249 for i in range(3 * K)] + [.249 + .030 * math.sin(math.pi / 2 * i / tip) for i in range(tip + 1)]:
        k = math.sqrt(max(0, 1 - max(0, (z - .249) / .030) ** 2)); b = gmesh(z, G_MID) + .004; x = b + .007 + (gface(z, G_MID) - .0055 - b - .007) * k; h = .0043 * (.6 + .4 * k)
        S.append([X((x_, G_MID + y * h, z)) for x_, y in (((b, 1.12), (x - .0055, 1), (x - .0016, .72), (x, 0), (x - .0016, -.72), (x - .0055, -1), (b, -1.12)) if K > 1 else ((b, 1), (x - .002, .9), (x - .002, -.9), (b, -1)))])
    run(S, 'bright')
    # The badge: a chrome pod with a thin ring, a dark face and the letter.
    M = 6 * K; fx = gface(0, G_MID) + .0065
    def oval(r, d, h=None):
        o = []; h = r if h is None else h
        for i in range(M + 1):
            a = math.pi / 2 - math.pi * i / M; c, q = math.cos(a), math.sin(a); z = r * .0365 * abs(c) ** .76 * (1 - .05 * q) if 0 < i < M else 0; y = h * .0355 * math.copysign(abs(q) ** .76, q); o.append(X((fx + d - .30 * y, G_MID + y, z)))
        return o
    ring_ = {4: [(1.16, -.046, .40), (1.13, -.030, .62), (1.07, -.015, .87), (1.015, -.005, .985), (1, -.0006), (.988, .0012), (.962, .0020), (.934, .0014), (.918, -.0006)], 2: [(1.16, -.046, .40), (1.09, -.020, .80), (1.015, -.005, .985), (1, .0002), (.965, .0018), (.918, -.0006)], 1: [(1.14, -.046, .45), (1, .001), (.918, 0)]}[K]
    rows = [oval(*q) for q in ring_]; skins(rows, ['bright'] * (len(rows) - 1)); fill(rows[-1], G_FACE); fill(rows[0], 'dark')
    if K > 1:
        at = lambda a, b, d: X((fx + d - .30 * b * .0355, G_MID + b * .0355, a * .0372)); legs = [((.030, .905), (.135, .905)), ((.040, .62), (.225, .62)), ((.046, .28), (.335, .28)), ((.075, .13), (.375, .13)), ((.20, -.20), (.435, -.20)), ((.325, -.54), (.485, -.54)), ((.440, -.86), (.522, -.86))]; S = []
        for (a, b), (c, d) in legs: S.append([at(a, b, -.0016), at(a, b, .0010), at(a + (c - a) * .5, (b + d) / 2, .0021), at(c, d, .0010), at(c, d, -.0016)])
        for a, b in zip(S, S[1:]):
            for i in range(5): j = (i + 1) % 5; f([a[i], a[j], b[j], b[i]], 'bright')
        for q in (S[0], S[-1]): f([q[0], q[1], q[2]], 'bright'); f([q[0], q[2], q[4]], 'bright'); f([q[2], q[3], q[4]], 'bright')
        S = [[at(a, .135, -.0015), at(a, .135, .0008), at(a, .265, .0008), at(a, .265, -.0015)] for a in (0, .11)]
        for i in range(4): j = (i + 1) % 4; f([S[0][i], S[0][j], S[1][j], S[1][i]], 'bright')
        f(S[1], 'bright')
        # The mesh: two sets of thin wires, one just behind the other. They start beside the pod.
        far = max(range(n + 1), key=lambda i: R[i].x)
        def level(l, z):
            for a, b in zip(l, l[1:]):
                if min(a.x, b.x) <= z <= max(a.x, b.x) and a.x != b.x: return a.y + (b.y - a.y) * (z - a.x) / (b.x - a.x)
        up, low = R[:far + 1], R[far:]; zmax = R[far].x - 1e-5; F = [(level(up, zmax * i / 600), level(low, zmax * i / 600)) for i in range(601)]; w, d = .0009, .0010; count = 0
        for slope, deep in ((.74, .0028), (-.74, .0052)):
            for side_ in (1, -1):
                for c in range(-60, 100):
                    y0 = G_MID + .005 + c * .019; hit = [i for i, (t, b) in enumerate(F) if i > 74 and (max(b, G_MID + .0075) if side_ > 0 else b) < y0 + slope * zmax * i / 600 < (t if side_ > 0 else min(t, G_MID - .0075))]
                    if len(hit) < 6: continue
                    z0, z1 = zmax * hit[0] / 600, zmax * hit[-1] / 600; z0 -= .001; z1 += .001; count += 1
                    P = lambda z, o, e: X((gmesh(z, y0 + slope * z) - deep + e, y0 + slope * z + o, z)); v = w / math.cos(math.atan(slope)); sec = (lambda z: [P(z, v, -d), P(z, v, d), P(z, -v, d), P(z, -v, -d)]) if K == 4 else (lambda z: [P(z, v, -d), P(z, 0, d), P(z, -v, -d)]); a, b = sec(z0), sec(z1)
                    for i in range(len(a)): j = (i + 1) % len(a); f([a[i], a[j], b[j], b[i]], G_WIRE)
                    f(b, G_WIRE)
                    f(a, G_WIRE)
    o = s.done('grille', G_TONES, 38)
    if K == 4:
        un = lambda l: [(p.x, p.z, -p.y) for p in l]; fl = lambda l: [(x, y, -z) for x, y, z in l]; L = [('#ff0', un(row(0, .0014))), ('#0ff', un(row(1, .0012))), ('#f80', un(wall(1))), ('#0f0', un(ARC['panelSeam'])), ('#f0f', un(ARC['hoodFront'][:4])), ('#fff', un(oval(1, 0))), ('#f55', un(oval(1.16, -.046, .40)))]; json.dump([(c, q) for c, l in L for q in (l, fl(l))], open(BOX + '/../mr/glines.json', 'w'))
    return [o]
