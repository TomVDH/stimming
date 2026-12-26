# The two wipers rest on the foot of the windscreen, with the pivots toward the driver's side. The washer jets sit on the hood.
def wipers(K, glass):
    """glass: the right half of the windscreen. A smooth sheet through it carries both wipers."""
    V = np.array([(v.co.x, v.co.z, abs(v.co.y)) for v in glass.data.vertices if v.co.x > (.72 if K > 1 else .55) and v.co.y > -.71]); T = lambda x, z: np.stack([np.ones_like(x), x, x * x, z ** 2, z ** 4, x * z ** 2, x * x * z ** 2, z ** 6, x * z ** 4], -1)
    fit = np.linalg.lstsq(T(V[:, 0], V[:, 2]), V[:, 1], rcond=None)[0]; off = (T(V[:, 0], V[:, 2]) @ fit - V[:, 1]) * 1000; near = (V[:, 0] > .80) & (V[:, 2] < .69); print('  wiper sheet over the glass, mm: from', round(off[near].min(), 2), 'to', round(off[near].max(), 2), len(off[near]))
    y = lambda x, z: float(T(np.array(x), np.array(abs(z))) @ fit)
    def at(x, z, up=0):
        e = .004; n = Vector((-(y(x + e, z) - y(x - e, z)) / (2 * e), (y(x, z + e) - y(x, z - e)) / (2 * e), 1)).normalized(); return X((x, y(x, z), z)) + n * up, n
    s = Shell(); f = lambda q: s.face(q, [(0, 0)] * len(q), 'dark')
    def sweep(path, prof):
        """path: x, z and the height over the glass. prof: the section at each step, as side and up."""
        P = [at(*p) for p in path]; S = []
        for i, (p, n) in enumerate(P): t = (P[min(len(P) - 1, i + 1)][0] - P[max(0, i - 1)][0]).normalized(); b = n.cross(t).normalized(); S.append([p + b * a + n * c for a, c in prof(i / (len(P) - 1))])
        for a, b in zip(S, S[1:]):
            for i in range(len(a)): j = (i + 1) % len(a); f([a[i], a[j], b[j], b[i]])
        for q in (S[0], S[-1]):
            k = len(q) - 1
            for i in range((k + 1) // 2): f([q[i], q[i + 1], q[k - 1 - i], q[k - i]])
    box = lambda w, h, r=.3: [(-w, 0), (-w, h * (1 - r)), (-w * (1 - r), h), (w * (1 - r), h), (w, h * (1 - r)), (w, 0)] if K > 1 else [(-w, 0), (-w, h), (w, h), (w, 0)]
    mix_ = lambda a, b, t: tuple(p + (q - p) * t for p, q in zip(a, b)); ease = lambda t: max(0, min(1, t)) ** 2 * (3 - 2 * max(0, min(1, t))); n1, n2, n3 = {4: (28, 0, 28), 2: (12, 0, 12), 1: (6, 0, 6)}[K]
    # Each wiper: the outer end of its blade, the inner end, and the pivot, as x and z on the glass.
    for tip, inner, foot in (((.8180, .672), (.9040, .240), (.9360, .012)), ((.9010, .190), (.8800, -.335), (.9050, -.532))):
        L = lambda t, up: (*mix_(tip, inner, t), up); mid = .47
        # The rubber: a thin lip on the glass under a wider back.
        lip = [(-.0008, -.0014), (-.0008, .0035), (-.0034, .0042), (-.0034, .0078), (.0034, .0078), (.0034, .0042), (.0008, .0035), (.0008, -.0014)] if K == 4 else [(-.002, -.0014), (-.0034, .0078), (.0034, .0078), (.002, -.0014)]
        # One slim back lies on the rubber. It swells evenly to the middle and thins out to both tips.
        swell = lambda t: math.sin(math.pi * (t / (2 * mid) if t < mid else .5 + (t - mid) / (2 * (1 - mid)))) ** 1.3
        if K == 1: sweep([L(i / n1, 0) for i in range(n1 + 1)], lambda t: [(-.0035, .0002), (-.0030 - .0025 * swell(t), .0085 + .0115 * swell(t)), (.0030 + .0025 * swell(t), .0085 + .0115 * swell(t)), (.0035, .0002)])
        else:
            sweep([L(i / n1, 0) for i in range(n1 + 1)], lambda t: lip)
            def back(t):
                t = .012 + .976 * t; w = .0022 + .0034 * swell(t); h = .0092 + .0108 * swell(t); return [(-w, .0070), (-w, h * .62 + .0026), (-w * .55, h - .0004), (0, h), (w * .55, h - .0004), (w, h * .62 + .0026), (w, .0070)] if K == 4 else [(-w, .0070), (-w * .6, h), (w * .6, h), (w, .0070)]
            sweep([L(.012 + .976 * i / n1, 0) for i in range(n1 + 1)], back)
        # The arm is one long taper from the pivot to the middle of the blade, in one easy arc.
        hook = mix_(tip, inner, mid); way = [(*mix_(foot, hook, i / n3), .0125 + .0105 * math.sin(math.pi * .62 * (i / n3)) ** 1.2) for i in range(n3 + 1)]
        def arm(t): w = .0092 - .0058 * t ** .8; h = .0105 - .0062 * t ** .8; return [(-w, 0), (-w, h * .55), (-w * .55, h * .93), (0, h), (w * .55, h * .93), (w, h * .55), (w, 0)] if K == 4 else box(w, h, .35)
        sweep(way, arm)
        # A small smooth clip holds the blade.
        if K > 1: q_ = 10 if K == 4 else 6; sweep([L(mid + .050 * (2 * i / q_ - 1), .012) for i in range(q_ + 1)], lambda t: box(.0030 + .0036 * math.sin(math.pi * t) ** .8, .0055 + .0075 * math.sin(math.pi * t) ** .8, .4))
        # The pivot with its cap.
        m = {4: 20, 2: 12, 1: 6}[K]; c, n = at(*foot); u = n.cross(Vector((0, 1, 0))).normalized(); v = n.cross(u); R = [(.0098, -.012), (.0098, .006), (.0118, .0075), (.0118, .0215), (.0104, .0245), (.0070, .0258)] if K == 4 else [(.0112, -.012), (.0112, .0215), (.0070, .0255)]
        S = [[c + u * (r * math.cos(2 * math.pi * i / m)) + v * (r * math.sin(2 * math.pi * i / m)) + n * h for i in range(m)] for r, h in R]
        for a, b in zip(S, S[1:]):
            for i in range(m): j = (i + 1) % m; f([a[i], a[j], b[j], b[i]])
        for q in (S[0], S[-1]):
            for i in range(m // 2 - 1): f([q[i], q[i + 1], q[m - 2 - i], q[m - 1 - i]])
    # A washer jet: a low wedge, high at its back.
    if K > 1:
        for z in (.227, -.227):
            m = 4 * K; S = []
            for r, h in ((1, -.003), (1, .0015), (.86, .0066), (.5, .0088)) if K == 4 else ((1, -.003), (.8, .0078)):
                l = []
                for i in range(m):
                    a = 2 * math.pi * i / m; q = 1.172 + 0.0140 * r * math.cos(a), z + .0100 * r * math.sin(a); g = SKIN.ray_cast(X((q[0], 2, abs(q[1]))), X((0, -1, 0)))[0]; l.append(Vector((g.x, -q[1], g.z + (h if h < 0 else h * (1 - .45 * math.cos(a) * r)))))
                S.append(l)
            for a, b in zip(S, S[1:]):
                for i in range(m): j = (i + 1) % m; f([a[i], a[j], b[j], b[i]])
            for q in (S[0], S[-1]):
                for i in range(m // 2 - 1): f([q[i], q[i + 1], q[m - 2 - i], q[m - 1 - i]])
    o = s.done('wipers', G_TONES, 42); o['whole'] = 1; return [o]
