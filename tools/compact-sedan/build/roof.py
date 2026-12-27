# The sunroof panel: glass in a dark frame. It stands tilted, 38 mm open at its rear edge.
def sunroof(K):
    sh = Shell(TAIL); ho = ARC['sunroof']; cx = (ho[0].x + ho[-1].x) / 2; mid = Vector((cx, 0, 0)); L = [Vector((cx + (p.x - cx) * (.2075 / .2145) + .0005, p.y * (.367 / .3825), 0)) for p in ho]; k1, k2 = (min(range(len(ho)), key=lambda i: (ho[i] - X(q)).length_squared) for q in ((-.026, 1.367, .357), (-.405, 1.384, .358)))
    # The height comes from the old panel: its middle line, and an even fall to both sides.
    zc = np.poly1d(np.polyfit([0, -.045, -.09, -.18, -.225, -.27, -.315, -.36, -.414], [1.3731, 1.3803, 1.3869, 1.3997, 1.4055, 1.4113, 1.4167, 1.4217, 1.4277], 3)); lay = lambda q, d: Vector((q.x, q.y, float(zc(q.x)) - .040 * q.y * q.y - d)); flat = [(0, 0)] * 4
    f, s_, r = even(L[:k1 + 1], 3 * K), even(L[k1:k2 + 1], 4 * K), even(L[k2:], 3 * K)[::-1]; n, m = 3 * K, 4 * K; c = [f[0].lerp(r[0], j / m) for j in range(m + 1)]
    def sheet(k, d, coat):
        """The panel's surface, drawn in to the part k of its size."""
        g = lambda q: lay(mid + (q - mid) * k, d); V = {}
        for i in range(n + 1):
            for j in range(m + 1):
                u, v = i / n, j / m; V[i, j] = g(f[i] if j == 0 else r[i] if j == m else c[j] if i == 0 else s_[j] if i == n else f[i] * (1 - v) + r[i] * v + c[j] * (1 - u) + s_[j] * u - (f[0] * ((1 - u) * (1 - v)) + f[-1] * (u * (1 - v)) + r[0] * ((1 - u) * v) + r[-1] * (u * v)))
        for i in range(n):
            for j in range(m): q = [V[i, j], V[i + 1, j], V[i + 1, j + 1], V[i, j + 1]]; sh.face(q, flat, coat); sh.face([Vector((p.x, -p.y, p.z)) for p in q], flat, coat)
    ring = [q for q in f + s_[1:] + r[::-1][1:]]; ring += [Vector((q.x, -q.y, 0)) for q in ring[::-1][1:-1]]; w = lambda k, d: [lay(mid + (q - mid) * k, d) for q in ring]
    rows = [w(.965, 0), w(.990, .0004), w(1, .0030), w(1, .0120), w(.985, .0145), w(.90, .0145), w(.90, .0050)] if K > 1 else [w(.965, 0), w(1, .003), w(1, .0145), w(.90, .0050)]; N = len(ring)
    for a, b in zip(rows, rows[1:]):
        for j in range(N): sh.face([a[j], a[(j + 1) % N], b[(j + 1) % N], b[j]], flat, 'dark', 0)
    sheet(.965, 0, 'roof'); sheet(.90, .0050, 'roof'); o = sh.done('sunroof', {'dark': (.03, .03, .035), 'roof': (.12, .14, .14)}, 40); o['whole'] = 1; return [o]
