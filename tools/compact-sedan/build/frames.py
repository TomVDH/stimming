MISS = []
def side_hit(x, y):
    # A ray can pass through a seam. Then the mean of its near hits gives the depth.
    ray = lambda a, b: SKIN.ray_cast(X((a, b, 2)), X((0, 0, -1)))[0]
    h = ray(x, y)
    if h is not None and h.y < -.3: return h
    MISS.append((round(x, 3), round(y, 3)))
    for d in (.002, .004, .008, .014):
        l = [q for q in (ray(x + d, y), ray(x - d, y), ray(x, y + d), ray(x, y - d)) if q is not None and q.y < -.3]
        if l: return Vector((x, sum(q.y for q in l) / len(l), y))
    raise ValueError(('no skin at', x, y))
# Window frames and trim. They lie on the same skin as the doors, so they are flush with them.
def frames(K):
    out = []; A = ARC; S = lambda x, y: side_hit(x, y); drip = A['drip']; q3 = lambda v: (v.x, v.z, -v.y)
    line = lambda *P: [S(x, y) for (a, b) in zip(P, P[1:]) for x, y in [(a[0] + (b[0] - a[0]) * i / 60, a[1] + (b[1] - a[1]) * i / 60) for i in range(60)]] + [S(*P[-1])]
    D = lambda x, y: drip[at(drip, q3(S(x, y - .004)))]; dr = lambda a, b: cut(drip, q3(a), q3(b)); N1 = drip[-1]; E1 = drip[0]
    pf, pr, pq = PANE; b0 = A['beltRear'][0]; Zb = lambda x: b0.z + BELT_RISE * (b0.x - x); on = lambda l, x, y: l[at(l, q3(S(x, y)))]; way = lambda l, a, b: loop(l, q3(a), q3(b)); belt = lambda a, b: line(a, b); g = dict(thick=.005, gap=.0008, lift=0)
    # Front door: a strip over the glass, one behind it, one under it, and the corner for the mirror.
    FT, RT, RB, FB = on(pf, .478, 1.0525), on(pf, -.297, 1.322), on(pf, -.208, .927), on(pf, .497, .913); T1 = D(.505, 1.0615); T2 = D(-.327, 1.343); B2 = S(-.2865, .9195); B1 = S(.497, .8945)
    seam = line((-.2865, .9195), (-.327, 1.339))[:-1] + [T2]; c1, c2, c3, c4 = [T1, FT], [T2, RT], [B2, RB], [B1, FB]
    p = Panel('front window frame', K, **g)
    p.patch([(way(pf, FT, RT), 9)], [(c2[::-1], 1)], [(dr(T1, T2), 9)], [(c1[::-1], 1)])
    p.patch([([RB, B2], 1)], [(seam, 4)], [([RT, T2], 1)], [(way(pf, RB, RT), 4)])
    p.patch([(line((.497, .8945), (-.2865, .9195)), 9)], [(c3, 1)], [(way(pf, FB, RB), 9)], [(c4, 1)])
    # The corner is a triangle: three grids of quads meet in its middle.
    tri(p, [[(c4, 1), (way(pf, FB, FT), 2), (c1[::-1], 1)], [(dr(T1, N1), 4)], [([N1] + line((.70, .8882), (.497, .8945)), 4)]]); out.append(p.done(calm=4))
    p = Panel('mirror corner', K, thick=.003, gap=0, lift=.0016); a, b, c = (.512, .906), (.4945, 1.030), (.694, .8985)
    tri(p, [[(line(a, b), 4)], [(line(b, (.55, .9935), (.6, .957), (.655, .918), c), 4)], [(line(c, a), 4)]]); out.append(p.done(calm=4))
    # Rear door: the same, with the bar in front of the small window. Its lower edge follows the straight belt.
    FB2, RB2, RT2, FT2 = on(pr, -.379, .931), on(pr, -1.009, .95), on(pr, -1.024, 1.2465), on(pr, -.42, 1.323); QB, QT = on(pq, -1.034, .951), on(pq, -1.068, 1.211); QE = min((q for q in pq if q.z < Zb(q.x) + .03), key=lambda q: q.x); PANE_TIP = on(pq, -1.152, 1.139); T3 = D(-1.034, 1.265); T4 = D(-1.083, 1.232); G = drip[at(drip, (-1.262, Zb(-1.262) + .050, .74))]
    p = Panel('rear window frame', K, **g); s2 = line((-.2905, .9195), (-.331, 1.339))[:-1] + [D(-.331, 1.343)]; U0, U1, U2, U3 = (S(x, Zb(x) + .003) for x in (-.379, -1.009, -1.034, -1.2)); d0 = s2[-1]
    p.patch([([s2[0], U0], 1)], [([U0, FB2], 1)], [([s2[at(s2, (-.2917, .932, .76))], FB2], 1)], [(cut(s2, 0, (-.2917, .932, .76)), 1)])
    p.patch([([s2[at(s2, (-.2917, .932, .76))], FB2], 1)], [(way(pr, FB2, FT2), 4)], [([s2[at(s2, (-.3295, 1.3235, .56))], FT2], 1)], [(cut(s2, (-.2917, .932, .76), (-.3295, 1.3235, .56)), 4)])
    TF = D(-.42, 1.3435); p.patch([([s2[at(s2, (-.3295, 1.3235, .56))], FT2], 1)], [([FT2, TF], 1)], [(dr(d0, TF), 1)], [(cut(s2, (-.3295, 1.3235, .56), -1), 1)])
    p.patch([(way(pr, FT2, RT2), 7)], [([RT2, T3], 1)], [(dr(TF, T3), 7)], [([FT2, TF], 1)])
    p.patch([(line((-.379, Zb(-.379) + .003), (-1.009, Zb(-1.009) + .003)), 7)], [([U1, RB2], 1)], [(way(pr, FB2, RB2), 7)], [([U0, FB2], 1)])
    p.patch([([U1, U2], 1)], [([U2, QB], 1)], [([RB2, QB], 1)], [([U1, RB2], 1)]); p.patch([([RB2, QB], 1)], [(way(pq, QB, QT), 4)], [([RT2, QT], 1)], [(way(pr, RB2, RT2), 4)]); p.patch([([RT2, QT], 1)], [([QT, T4], 1)], [(dr(T3, T4), 1)], [([RT2, T3], 1)])
    p.patch([(line((-1.034, Zb(-1.034) + .003), (-1.2, Zb(-1.2) + .003)), 2)], [([U3, QE], 1)], [(way(pq, QB, QE), 2)], [([U2, QB], 1)]); p.patch([(way(pq, QT, QE), 5)], [([QE, G], 1)], [(dr(T4, G), 5)], [([QT, T4], 1)]); p.patch([([U3, E1], 1)], [(dr(E1, G), 1)], [([QE, G], 1)], [([U3, QE], 1)]); out.append(p.done(calm=4))
    # Bright strips: closed half-round bars. The long one runs straight to its tip, and the strip under the glass ends against its side.
    top = list(RAIL); front = [N1] + line((.70, .8865), (.15, .9005), (-.2835, .9175)); W_ = .0105
    # Near the tip both strips lie inside the window opening, so the tip ends at the door's edge.
    mid = S(.58, .93); top = inward(top[::-1], mid, .003, .09)[::-1]; front = inward(front, mid, .003, .09); f = frame(front, 0, .03); t = frame(top[::-1], 0, .03)
    under = f[0] - f[2] * f[2].dot(mid - f[0]) / abs(f[2].dot(mid - f[0])) * (W_ / 2 + .0008); beside = t[0] + t[2] * t[2].dot(mid - t[0]) / abs(t[2].dot(mid - t[0])) * (W_ / 2 + .0006)
    out.append(bar('trim over the doors', top, K, last=(under, f[2]), turn=math.radians(36 / K))); out.append(bar('trim front door', front, K, first=(beside, t[2]))); out.append(bar('trim rear door', line((-.2925, .9175), (-1.19, Zb(-1.19))) + [E1], K))
    # Round each side window a soft rubber bead covers the edge of the frame and holds the glass.
    for name, l, (a, b, c, d), n, m in (('front door', pf, (FB, RB, RT, FT), 9, 4), ('rear door', pr, (FB2, RB2, RT2, FT2), 7, 4), ('quarter', pq, (QB, QE, PANE_TIP, QT), 3, 4)):
        L4 = [loop(l, q3(p), q3(q)) for p, q in ((a, b), (b, c), (c, d), (d, a))]; out.append(bead('seam backing rubber ' + name, [(L4[0], n), (L4[1], m), (L4[2], n if name != 'quarter' else 2), (L4[3], m)], K))
    out.append(bar('seam backing door pillar', [S(-.2868 - .0422 * i / 22, .9025 + .4385 * i / 22) for i in range(23)], K, w=.016, high=.0004, sink=.0052, flat=True))
    ds = A['ditch']; out.append(bar('seam backing roof strip', [p for p in ds if (p - ds[0]).length > .007 and (p - ds[-1]).length > .007], K, w=.0115, high=.0022, sink=0))
    # A dark strip lies behind each seam, so no light and no cabin shows through it.
    round_ = lambda l, x: [p + Vector((p.x - x, 0, p.z - .298)).normalized() * .001 for p in l if p.z > .3]
    for name, path in (('front arch', round_(A['archFront'], 1.31)), ('rear arch', round_(A['archRear'], -1.31)), ('door front', A['doorFront']), ('trim tip', A['tip']), ('between the doors', A['seamB']), ('door rear', A['doorRear']), ('hood side', A['hoodSide']), ('wing and bumper', A['wingBumper']), ('hood front', [p for p in A['hoodFront'] if p.y < -1e-4]), ('grille panel', [p for p in A['panelSeam'] if p.y < -1e-4]), ('rear bumper', [p for p in A['bumperRear'] if p.y < -1e-4]), ('boot lid', trim_end(A['lidSide'], .007)), ('lid foot', A['lidFoot'])): out.append(bar('seam backing ' + name, path, K, w=.034 if 'arch' in name else .016, high=.0004, sink=.0085 if 'arch' in name else .0052, flat=True))
    # The fuel door is on the left side only. Its line lies on the filled skin.
    flap = [(lambda c, s_: Vector((-1.4945 - .0045 * s_ + .0835 * math.copysign(abs(c) ** .46, c), .8105 + .0785 * math.copysign(abs(s_) ** .46, s_), 0)))(math.cos(t), math.sin(t)) for t in (math.pi * (.75 + i / 60) for i in range(121))]; path = [(lambda h: h if h is not None else S(q.x, q.y))(BODY.ray_cast(X((q.x, q.y, 2)), X((0, 0, -1)))[0]) for q in flap]; path = fair(path[:-1], .03, 60, shut=True, own=True); path.append(path[0].copy()); o = bar('seam backing fuel door', path, K, w=.0024, high=.0007, deep=.002, flat=True); o['left'] = 1; out.append(o)
    return out
def trim_end(l, by):
    """The strip stops short of the lamp, so it does not stick out there."""
    e = 0 if l[0].z < l[-1].z else -1; return [p for p in l if (p - l[e]).length > by]
def bead(name, sides, K):
    """A closed rubber ring on the skin. sides: the four sides of the window, in order, with their steps."""
    P = []; [P.extend(even(l, max(1, k * K))[:-1]) for l, k in sides]; n = len(P); mid = sum(P, Vector()) / n; bm = bmesh.new()
    sec = [(.0026, -.0060), (.0026, .0005), (.0012, .0012), (-.0010, .0010), (-.0034, -.0008), (-.0050, -.0036), (-.0050, -.0064)] if K == 4 else [(.0026, -.0060), (.0020, .0010), (-.0014, .0008), (-.0050, -.0036), (-.0050, -.0064)] if K == 2 else [(.0026, -.0060), (.0010, .0010), (-.0050, -.0036)]; R = []
    for i, p in enumerate(P):
        N = SKIN.find_nearest(p)[1]; N = N if N.dot(Vector((0, -1, .2))) > 0 else -N; a, b = (p - P[i - 1]).normalized(), (P[(i + 1) % n] - p).normalized(); s1, s2 = N.cross(a).normalized(), N.cross(b).normalized(); s = (s1 + s2).normalized(); s = s / max(.55, s.dot(s1)); s = s if s.dot(p - mid) > 0 else -s; R.append([bm.verts.new(p + s * u + N * v) for u, v in sec])
    m = len(sec)
    for i in range(n):
        for j in range(m): bm.faces.new((R[i][j], R[i][(j + 1) % m], R[(i + 1) % n][(j + 1) % m], R[(i + 1) % n][j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = bpy.data.objects.new(name, me); o['solid'] = 1; return o
def tri(p, sides):
    """Three sides, each split at its middle, with one shared point inside."""
    E = [side(s, p.K) for s in sides]; n = len(E[0]) - 1; h = n // 2; C = SKIN.find_nearest(sum((e[h] for e in E), Vector()) / 3)[0]; mid = [e[h] for e in E]; one = p.K; p.K = 1
    for i in range(3):
        a, b = E[i], E[i - 1]; p.patch([(a[:h + 1], 0)], [(free(mid[i], C), h)], [(free(mid[i - 1], C), h)], [(b[h:][::-1], 0)])
    p.K = one
def frame(l, i, step):
    """The place, the way and the side of a line that lies on the skin."""
    q = next(p for p in l if (p - l[i]).length > step); t = (q - l[i]).normalized(); n = SKIN.find_nearest(l[i].lerp(q, .5))[1]; n = n if n.dot(Vector((0, -1, .2))) > 0 else -n; return l[i], t, n.cross(t).normalized()
def inward(l, mid, by, long):
    d = 0; out = []
    for i, p in enumerate(l):
        d += (p - l[i - 1]).length if i else 0; k = max(0, 1 - d / long); k = k * k * (3 - 2 * k)
        if k: _, _, s = frame(l, i, .008); s = s if s.dot(mid - p) > 0 else -s; p = p + s * by * k
        out.append(p)
    return out
def bar(name, path, K, w=.0105, high=.0048, deep=.005, first=None, last=None, sink=0, flat=False, turn=0):
    long = sum((a - b).length for a, b in zip(path, path[1:])); n_ = max(4, round(long / .03)) * K // 2 * 1; L = even(path, n_)
    # A tight corner takes more rings, so the strip stays round there.
    if turn:
        F = even(path, max(n_, round(long / .002))); L = [F[0]]; run = acc = 0
        for a, b, c in zip(F, F[1:], F[2:]):
            run += (b - a).length; acc += (b - a).angle(c - b, 0)
            if run >= long / n_ or acc >= turn: L.append(b); run = acc = 0
        L = (L[:-1] if (L[-1] - F[-1]).length < .004 and len(L) > 2 else L) + [F[-1]]
    N = [SKIN.find_nearest(p)[1] for p in L]
    for _ in range(3): N = [((N[max(0, i - 1)] + N[i] * 2 + N[min(len(N) - 1, i + 1)]) / 4).normalized() for i in range(len(N))]
    m = 1 if flat else 3 * min(2, K); prof = [(-w / 2 * math.cos(math.pi * i / (2 * m)), high * math.sin(math.pi * i / (2 * m))) for i in range(2 * m + 1)] + [(w / 2, -deep), (-w / 2, -deep)]; bm = bmesh.new(); rings = []
    for i, p in enumerate(L):
        n = N[i] if N[i].dot(Vector((0, -1, .2))) > 0 else -N[i]; t = (L[min(len(L) - 1, i + 1)] - L[max(0, i - 1)]).normalized(); s = n.cross(t).normalized(); rings.append([bm.verts.new(p + s * a + n * (b - sink)) for a, b in prof])
    # A cut end lies on a plane: its points slide along the bar. Rings that would pass the plane go.
    for at_end, plane in ((0, first), (-1, last)):
        if not plane: continue
        (q, m_) = plane; seq = rings if at_end == 0 else rings[::-1]; pts = L if at_end == 0 else L[::-1]; t = (pts[0] - pts[3]).normalized(); new = [v.co + t * ((q - v.co).dot(m_) / t.dot(m_)) for v in seq[0]]
        while len(seq) > 3 and min((seq[0][j].co - seq[1][j].co).dot(t) * 0 + (new[j] - seq[1][j].co).dot(t) for j in range(len(prof))) < .004:
            for v in seq[1]: bm.verts.remove(v)
            rings.remove(seq[1]); seq = rings if at_end == 0 else rings[::-1]
        # The end slopes down to the skin.
        n = N[0] if at_end == 0 else N[-1]; n = n if n.dot(Vector((0, -1, .2))) > 0 else -n
        for v, c, (_, b) in zip(seq[0], new, prof): v.co = c - n * max(0, b) * .5
    for a, b in zip(rings, rings[1:]):
        for j in range(len(prof)): bm.faces.new((a[j], a[(j + 1) % len(prof)], b[(j + 1) % len(prof)], b[j]))
    for r in (rings[0], rings[-1]):
        top = r[:2 * m + 1]; [bm.faces.new((top[i], top[i + 1], top[2 * m - i - 1], top[2 * m - i])) for i in range(m - 1)]; bm.faces.new((top[m - 1], top[m], top[m + 1])); bm.faces.new((r[0], r[2 * m], r[2 * m + 1], r[2 * m + 2]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > .9: e.smooth = False
    me = bpy.data.meshes.new(name); bm.to_mesh(me); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = bpy.data.objects.new(name, me); o['solid'] = 1; return o
