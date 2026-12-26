# The tail lamp in quads: two covers, two housings with a chamber, two rubber rings. Places are u, v and depth w in millimetres.
import json, math, bpy, bmesh
from mathutils import Vector
RED = 786
class Chart:
    """A flat map of the skin: a place in space for each u and v. out is the way out of the car there."""
    def __init__(self, m, out, calm=10):
        self.m, self.out = m, Vector(out); g = [[Vector((p[0], -p[2], p[1])) for p in r] for r in m['g']]; W_, H_ = len(g[0]) - 1, len(g) - 1
        for _ in range(calm): g = [[g[j][i] if i in (0, W_) or j in (0, H_) else (g[j][i] * 4 + g[j - 1][i] + g[j + 1][i] + g[j][i - 1] + g[j][i + 1]) / 8 for i in range(W_ + 1)] for j in range(H_ + 1)]
        self.g = g
    def skin(self, u, v):
        g = self.g; x, y = (u - self.m['u0']) / self.m['d'], (v - self.m['v0']) / self.m['d']; i, j = max(0, min(len(g[0]) - 2, int(x))), max(0, min(len(g) - 2, int(y))); a, b = x - i, y - j
        return (g[j][i] * (1 - a) + g[j][i + 1] * a) * (1 - b) + (g[j + 1][i] * (1 - a) + g[j + 1][i + 1] * a) * b
    def place(self, u, v, w):
        n = (self.skin(u + 4, v) - self.skin(u - 4, v)).cross(self.skin(u, v + 4) - self.skin(u, v - 4)).normalized(); n = n if n.dot(self.out) > 0 else -n; return self.skin(u, v) - n * (w / 1000)
TAIL = Chart(D['arcs']['tailMap'], (-1, -1, 0)); HEAD = Chart(D['arcs']['lampMap'], (1, -1, 0))
flat = lambda l: [Vector((u / 1000, v / 1000, 0)) for u, v in l]
def shift(l, d):
    """Moves a closed outline in by d millimetres. Corners keep their number."""
    n = len(l); area = sum(l[i].x * l[(i + 1) % n].y - l[(i + 1) % n].x * l[i].y for i in range(n)); s = 1 if area > 0 else -1; out = []
    for i in range(n):
        a, b, c = l[i - 1], l[i], l[(i + 1) % n]; p, q = (b - a).normalized(), (c - b).normalized(); m, k = Vector((-p.y, p.x, 0)) * s, Vector((-q.y, q.x, 0)) * s; out.append(b + (m + k) * (d / 1000 / max(.35, 1 + m.dot(k))))
    return out
def ring_of(corners, curves):
    """One closed outline from its curves, and the number of each corner."""
    out, at_ = [], []
    for c in curves: at_.append(len(out)); out += c[:-1]
    return out, at_
class Shell:
    """Quads whose points are shared by place. Each corner keeps its u, v and its brightness."""
    def __init__(self, chart=None): self.chart = chart or TAIL; self.bm = bmesh.new(); self.pt = {}; self.home = {}; self.uv = self.bm.loops.layers.uv.new('uv'); self.tone = self.bm.loops.layers.float.new('tone'); self.mats = []
    def v(self, p, w):
        k = (round(p.x * 1e6), round(p.y * 1e6), round(w * 100)); 
        if k not in self.pt: self.pt[k] = self.bm.verts.new(self.chart.place(p.x * 1000, p.y * 1000, w)); self.home[self.pt[k]] = (p.copy(), w) 
        return self.pt[k]
    def quad(self, c, mat, tone):
        q = []; [q.append((self.v(p, w), p)) for p, w in c if self.v(p, w) not in [x for x, _ in q]]
        if len(q) < 3: return
        f = self.bm.faces.new([x for x, _ in q])
        if mat not in self.mats: self.mats.append(mat)
        f.material_index = self.mats.index(mat); mid = sum((p for _, p in q), Vector()) / len(q)
        for l, (_, p) in zip(f.loops, q): l[self.uv].uv = (p.x * 1000, p.y * 1000); l[self.tone] = tone(p.x * 1000, p.y * 1000, mid.x * 1000, mid.y * 1000) if tone else 1
    def face(self, pts, uvs, mat, tone=1):
        """A face with places in space. Equal places share a point."""
        q = []
        for p, t in zip(pts, uvs):
            k = tuple(round(x * 2e6) for x in p)
            if k not in self.pt: self.pt[k] = self.bm.verts.new(p)
            if self.pt[k] not in [x for x, _ in q]: q.append((self.pt[k], t))
        if len(q) < 3: return
        f = self.bm.faces.new([x for x, _ in q])
        if mat not in self.mats: self.mats.append(mat)
        f.material_index = self.mats.index(mat)
        for l, (_, t) in zip(f.loops, q): l[self.uv].uv = t; l[self.tone] = tone(*t) if callable(tone) else tone
    def grid(self, b, r, t, l, w, mat, tone=None):
        n, m = len(b) - 1, len(l) - 1; P = {}
        for i in range(n + 1):
            for j in range(m + 1):
                u, v = i / n, j / m; P[i, j] = b[i] if j == 0 else t[i] if j == m else l[j] if i == 0 else r[j] if i == n else (1 - v) * b[i] + v * t[i] + (1 - u) * l[j] + u * r[j] - ((1 - u) * (1 - v) * b[0] + u * (1 - v) * b[-1] + (1 - u) * v * t[0] + u * v * t[-1])
        for i in range(n):
            # A depth can be a number, or a rule that gives the depth at a place.
            for j in range(m): self.quad([(P[a, b], w(P[a, b]) if callable(w) else w) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))], mat, tone)
    def band(self, a, b, wa, wb, mat, tone=None):
        for i in range(len(a) - 1): self.quad([(a[i], wa), (a[i + 1], wa), (b[i + 1], wb), (b[i], wb)], mat, tone)
    def done(self, name, tones, sharp=40):
        bm = self.bm; bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if bm.calc_volume(signed=True) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        for e in bm.edges:
            if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(sharp): e.smooth = False
        me = bpy.data.meshes.new(name); bm.to_mesh(me); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        for m in self.mats: q = bpy.data.materials.get('lamp ' + m) or bpy.data.materials.new('lamp ' + m); q.diffuse_color = (*tones[m], .18 if m == 'clear' else 1); me.materials.append(q)
        o = bpy.data.objects.new(name, me); o['solid'] = 1; o['coats'] = 1; return o
bump = lambda a, b, soft, x: 1 / (1 + math.exp(max(-60, min(60, (a - x) / soft)))) / (1 + math.exp(max(-60, min(60, (x - b) / soft))))
def red_tone(side):
    """Brightness of the red back, read from the photos: a dark strip under the roof, a bright block beside the seam, a dark socket."""
    def f(u, v, mu, mv):
        roof = bump(868 if side < 0 else 890, 9e3, 3, v); seam = 1 - .3 * math.exp(-((abs(u) - 1) / 9) ** 2)
        if side > 0: return (.98 - .16 * roof) * seam * (1 - .16 * bump(262, 300, 5, u))
        return ((.8 + .5 * bump(-74, -12, 1.6, u) + .1 * bump(-170, -74, 5, u) - .26 * bump(-128, -96, 5, u) * bump(815, 850, 5, v)) * (1 - roof) + .68 * roof) * seam
    return f
def clear_tone(side):
    return lambda u, v, mu, mv: (1 - (.18 * bump(-142, -94, 4, u) if side < 0 else .2 * bump(60, 108, 4, u)) * bump(738, 780, 4, v)) * (1 - .2 * math.exp(-((abs(u) - 1) / 8) ** 2))
def taillamps(K):
    O = [Vector((u / 1000, v / 1000, 0)) for u, v in D['arcs']['tailUV']]; out = []; near = lambda l, u, v: min(range(len(l)), key=lambda i: (l[i] - Vector((u / 1000, v / 1000, 0))).length_squared)
    # A fine copy of the outline, so each cut finds a point.
    fine = [a.lerp(b, i / 12) for a, b in zip(O, O[1:] + O[:1]) for i in range(12)]
    def way(a, b):
        i, j = near(fine, *a), near(fine, *b); l = fine[i:j + 1] if i <= j else fine[i:] + fine[:j + 1]; k = fine[j:i + 1][::-1] if j <= i else (fine[j:] + fine[:i + 1])[::-1]; long = lambda q: sum((x - y).length for x, y in zip(q, q[1:])); q = min(l, k, key=long); return [Vector((a[0] / 1000, a[1] / 1000, 0))] + q[1:-1] + [Vector((b[0] / 1000, b[1] / 1000, 0))]
    on = lambda u, v: (lambda p: (p.x * 1000, p.y * 1000))(fine[near(fine, u, v)])
    def red_at(u): p = min((p for p in fine if abs(p.x * 1000 - u) < 30), key=lambda p: abs(p.y - RED / 1000)); return (p.x * 1000, RED)
    for side, name in ((-1, 'body'), (1, 'lid')):
        s = 1.0 * side; seam = lambda v0, v1: flat([(s, v0), (s, v1)]); top = on(s, 920)[1]; foot = on(s, 714.5)[1]; soft = lambda pts: smooth_line(flat(pts), 6)
        if side < 0:
            a, b, f = red_at(-311), on(-210, 890), on(-327, 725); c, d, e = (s, top), (s, RED), (s, foot)
            outer = [way(a, b), way(b, c), seam(top, RED), seam(RED, foot), way(e, f), way(f, a)]
            inner = [soft([(-295, RED), (-289, 793), (-268, 825), (-239, 857), (-200, 885.5)]), soft([(-200, 885.5), (-163, 902), (-124, 909), (-72, 912), (-24, 913), (-14, 911.5)]), flat([(-14, 911.5), (-13, 900), (-13, RED)]), flat([(-13, RED), (-13, 738), (-14.5, 731.5)]), soft([(-14.5, 731.5), (-24, 729), (-60, 728), (-120, 730.5), (-185, 734), (-240, 736), (-286, 739), (-306, 746)]), soft([(-306, 746), (-309, 754), (-304, 770), (-295, RED)])]
        else:
            a, b, f = (s, RED), (s, top), (s, foot); c, d, e = on(282, 868), red_at(285), on(288, 714)
            tl = [p - Vector((0, .0065, 0)) for p in way(b, c)]; cut = [p for p in tl if 9 < p.x * 1000 < 274]; c0, c1 = Vector((.009, cut[0].y, 0)), Vector((.2745, cut[-1].y, 0))
            outer = [seam(RED, top), way(b, c), way(c, d), way(d, e), way(e, f), seam(foot, RED)]
            inner = [[Vector((.009, .786, 0)), c0], [c0] + cut + [c1], [c1, Vector((.277, .786, 0))], flat([(277, RED), (280, 723)]), flat([(280, 723), (9, 725)]), flat([(9, 725), (9, RED)])]
        # The six sides: red left, top, red right, clear right, foot, clear left. Both outlines have the same count on each side.
        n = [4 * K, 10 * K, 4 * K, 2 * K, 10 * K, 2 * K]; O6, ko = ring_of(None, [even(l, k) for l, k in zip(outer, n)]); C6, _ = ring_of(None, [even(l, k) for l, k in zip(inner, n)])
        part = lambda L, i: L[ko[i]:(ko[i + 1] if i < 5 else len(L))] + [L[ko[i + 1]] if i < 5 else L[0]]
        around = lambda L: [part(L, i) for i in range(6)]; coat_ = lambda i, r, cl: r if i < 3 else cl; tr, tc = red_tone(side), clear_tone(side)
        mid = [part(C6, 0)[0].lerp(part(C6, 2)[-1], t / n[1]) for t in range(n[1] + 1)]
        def two(sh, P, w, r, cl, tones=(None, None), line=None):
            line = line or [P[0][0].lerp(P[2][-1], t / n[1]) for t in range(n[1] + 1)]
            sh.grid(line, P[2][::-1], P[1], P[0], w, r, tones[0]); sh.grid(P[4][::-1], P[3][::-1], line, P[5], w, cl, tones[1])
        # The housing: a ribbed floor in a chamber, a ribbed ledge round it, side walls, and a dark back.
        h = Shell(); lip, edge = shift(O6, 1.2), shift(O6, .5); L, E, C = around(lip), around(edge), around(C6); dim = lambda k: lambda f: lambda u, v, a, b: k * f(u, v, a, b)
        two(h, C, 8.6, 'tail', 'prism', (tr, tc))
        for i in range(6):
            t = tr if i < 3 else tc; m = coat_(i, 'tail', 'prism'); ledge = 1.08 if side < 0 and i in (0, 5) else .9
            h.band(C[i], C[i], 8.6, 6.2, m, dim(.4 if i < 3 else .3)(t)); h.band(C[i], L[i], 6.2, 5.6, m, dim(ledge)(t)); h.band(L[i], L[i], 5.6, 3.1, m, dim(.7)(t)); h.band(L[i], E[i], 3.1, 3.1, 'dark'); h.band(E[i], E[i], 3.1, 16, 'dark')
        two(h, E, 16, 'dark', 'dark'); out.append(h.done('tail housing ' + name, {'tail': (.5, .02, .03), 'prism': (.8, .8, .77), 'dark': (.03, .03, .032)}))
        # The cover: one thick shell, red over clear, with a rolled edge.
        q = Shell(); S = [around(shift(O6, x)) for x in (2.6, 1.7, 1.1, .9)]; W_ = (0, .16, .7, 3)
        # The lens follows the body. It stands 1.2 mm proud, with a round shoulder 10 mm wide.
        ring = [x for part_ in S[0] for x in part_[:-1]]
        def crown(p_):
            d = min((p_ - (a_ + (b_ - a_) * max(0, min(1, (p_ - a_).dot(b_ - a_) / max(1e-12, (b_ - a_).length_squared))))).length for a_, b_ in zip(ring, ring[1:] + ring[:1])) * 1000
            return -1.2 * (1 - (1 - min(1, d / 10)) ** 2)
        two(q, S[0], crown, 'ruby', 'frost'); two(q, S[3], 3, 'ruby', 'frost')
        for (A1, w1), (B1, w2) in zip(zip(S, W_), list(zip(S, W_))[1:]):
            for i in range(6): q.band(A1[i], B1[i], w1, w2, coat_(i, 'ruby', 'frost'))
        out.append(q.done('tail cover ' + name, {'ruby': (.7, .05, .08), 'frost': (.85, .86, .84)}, 50))
        # The rubber: a flat dark ring under the edge of the paint.
        g = Shell(); R0, R1 = around(shift(O6, .7)), around(shift(O6, -2.8))
        for i in range(6): g.band(R0[i], R1[i], 1.7, 1.7, 'dark'); g.band(R1[i], R1[i], 1.7, 4.6, 'dark'); g.band(R1[i], R0[i], 4.6, 4.6, 'dark'); g.band(R0[i], R0[i], 4.6, 1.7, 'dark')
        out.append(g.done('tail rubber ' + name, {'dark': (.03, .03, .032)}))
    return out

def headlamps(K):
    """The headlamp: a clear cover, one silver sheet with a dish, a bowl and a frame, a bulb in its collar, and the amber lamp."""
    A = D['arcs']; EDGE = [[46, 98], [114, 107], [205, 119], [295, 128], [363, 133], [431, 134], [476, 133], [501, 129], [517, 119], [525, 103], [530, 70], [534, 25]]; FOOT_ = [[534, 24], [476, 19], [386, 11], [295, 6], [159, 1], [0, 0]]; out = []; soft = lambda pts: smooth_line(flat(pts), 6)
    top_, foot_ = soft(EDGE), soft(FOOT_); read = lambda l: lambda u: next((a.y + (b.y - a.y) * (u / 1000 - a.x) / (b.x - a.x) for a, b in zip(l, l[1:]) if min(a.x, b.x) <= u / 1000 <= max(a.x, b.x) and abs(b.x - a.x) > 1e-9), l[0].y if abs(l[0].x - u / 1000) < abs(l[-1].x - u / 1000) else l[-1].y) * 1000
    TOP, FOOT = read([p for p in top_ if p.x < .515]), read(foot_); nr = 6 * K; H = [.5 - .5 * math.cos(math.pi * (i / nr)) * .55 - .45 * (.5 - i / nr) for i in range(nr + 1)]; H[0], H[-1] = 0, 1; e = 1.3
    HUB = HEAD.place(250, 62, 0); R1 = .772e-3
    def at_front(y, z):
        """The u and v of the cover that hides a place, seen from straight ahead."""
        u, v = 250, 62
        for _ in range(14):
            p, a, b = HEAD.skin(u, v), HEAD.skin(u + 2, v), HEAD.skin(u, v + 2); a, b = (a - p) / 2, (b - p) / 2; d = a.y * b.z - b.y * a.z; dy, dz = y - p.y, z - p.z; u += max(-40, min(40, (dy * b.z - b.y * dz) / d)); v += max(-40, min(40, (a.y * dz - dy * a.z) / d))
        return u, v
    def arc(r, side):
        """The part of a circle round the bowl between the lamp's lower and upper edge. side: -1 towards the grille."""
        o = []
        for h in H:
            u, v = 250 + side * r, 62
            for _ in range(9):
                v = FOOT(u) + e + (TOP(u) - FOOT(u) - 2 * e) * h; z = HEAD.skin(u, v).z; dy = math.sqrt(max(0, (r * R1) ** 2 - (z - HUB.z) ** 2)); u, _ = at_front(HUB.y - side * dy, z)
            o.append(Vector((u / 1000, (FOOT(u) + e + (TOP(u) - FOOT(u) - 2 * e) * h) / 1000, 0)))
        return o
    def upright(pts):
        """A line from the foot to the top, with a point for each row."""
        l = soft(pts); o = []
        for h in H:
            q = min(l, key=lambda p: abs((p.y * 1000 - FOOT(p.x * 1000) - e) / (TOP(p.x * 1000) - FOOT(p.x * 1000) - 2 * e) - h)) if len(l) > 2 else l[0]; u = q.x * 1000; o.append(Vector((u / 1000, (FOOT(u) + e + (TOP(u) - FOOT(u) - 2 * e) * h) / 1000, 0)))
        return o
    fine = lambda pts: [a + (b - a) * (i / 40) for a, b in zip(flat(pts), flat(pts)[1:]) for i in range(40)] + [flat(pts)[-1]]
    def upright_fine(pts):
        l = fine([(p.x * 1000, p.y * 1000) for p in smooth_line(flat(pts), 4)]); o = []
        for h in H:
            q = min(l, key=lambda p: abs((p.y * 1000 - FOOT(p.x * 1000) - e) / (TOP(p.x * 1000) - FOOT(p.x * 1000) - 2 * e) - h)); u = q.x * 1000; o.append(Vector((q.x, (FOOT(u) + e + (TOP(u) - FOOT(u) - 2 * e) * h) / 1000, 0)))
        return o
    sh = Shell(HEAD); cols = []
    hump = lambda h: .5 + .5 * (1 - (2 * h - 1) ** 2); go = lambda l, x: [p + Vector((x / 1000, 0, 0)) for p in l]
    inner = [Vector((.0013 + (.0472 - .0013) * h, (.0013 + (.0982 - .0026) * h), 0)) for h in H]; slant = upright_fine([(49, 1), (50, 28), (57, 58), (74, 84), (108, 106)]); al, ar = arc(114, -1), arc(114, 1); post = upright_fine([(396, 12), (396, 70), (396, 133)])
    row = lambda l, w: [(p, w(h) if callable(w) else w) for p, h in zip(l, H)]
    pale = [row([a.lerp(b, t) for a, b in zip(inner, slant)], 5) for t in (i / (2 * K) for i in range(2 * K + 1))]; roll = [row(go(slant, x), w) for x, w in ((1, 5.5), (1.9, 7.2), (2.4, 12.5))]
    n1 = 5 * K; dish = [row([a.lerp(b, t) for a, b in zip(go(slant, 2.4), al)], lambda h, t=t: 12.5 + (24 * math.sin(math.pi * t ** .8) + 5 * t) * hump(h)) for t in (i / n1 for i in range(1, n1 + 1))]
    LIP = [(114, 10.5), (113, 8.2), (110.5, 6.8), (106, 6.6), (102, 7.4), (99, 9.6), (97.5, 13)] if K > 1 else [(114, 9), (107, 6.6), (97.5, 13)]
    left = [row(arc(r, -1), w) for r, w in LIP]; right = [row(arc(r, 1), w) for r, w in LIP][::-1]; n2 = 4 * K; panel = [row([a.lerp(b, t) for a, b in zip(ar, post)], lambda h, t=t: 10.5 - 1.5 * t + 15 * math.sin(math.pi * t ** .65) * (.6 + .4 * hump(h))) for t in (i / n2 for i in range(1, n2 + 1))]
    def strips(cs, mat):
        for a, b in zip(cs, cs[1:]):
            for i in range(nr): sh.quad([(a[i][0], a[i][1]), (b[i][0], b[i][1]), (b[i + 1][0], b[i + 1][1]), (a[i + 1][0], a[i + 1][1])], mat, None)
    strips(pale, '15330797'); strips([pale[-1]] + roll + dish + left, 'beam'); strips(right + panel, 'beam')
    # The bowl: a deep mirror that points straight ahead. Its wall runs forward to the rolled lip in one curve.
    P3 = lambda q: HEAD.place(q[0].x * 1000, q[0].y * 1000, q[1]); L3, R3 = [P3(q) for q in left[-1]], [P3(q) for q in right[0]]; n3 = 9 * K; X_ = [.5 - .5 * math.cos(math.pi * i / n3) * .6 - .4 * (.5 - i / n3) for i in range(n3 + 1)]; X_[0], X_[-1] = 0, 1
    rim0 = {}
    for i, x in enumerate(X_):
        for j in (0, nr):
            a, b = left[-1][j][0], right[0][j][0]; u = (a.x + (b.x - a.x) * x) * 1000; v = FOOT(u) + e if j == 0 else TOP(u) - e; rim0[i, j] = L3[j] if i == 0 else R3[j] if i == n3 else P3((Vector((u / 1000, v / 1000, 0)), 13))
            if j == 0: foot_uv = rim0.setdefault('foot', {}); foot_uv[i] = (left[-1][0] if i == 0 else right[0][0] if i == n3 else (Vector((u / 1000, v / 1000, 0)), 13))
            else: top_uv = rim0.setdefault('top', {}); top_uv[i] = (left[-1][nr] if i == 0 else right[0][nr] if i == n3 else (Vector((u / 1000, v / 1000, 0)), 13))
    ringB = [rim0[i, 0] for i in range(n3 + 1)] + R3[1:-1] + [rim0[i, nr] for i in range(n3, -1, -1)] + L3[1:-1][::-1]; END = HUB.x - .132; mirror = lambda y, z: END + (y * y + z * z) / .096
    def share(y, z):
        """How far out a place lies: 0 on the axis, 1 on the lip. And the lip there."""
        a = math.atan2(z, y); r = math.hypot(y, z)
        for p, q in zip(ringB, ringB[1:] + ringB[:1]):
            py, pz, qy, qz = p.y - HUB.y, p.z - HUB.z, q.y - HUB.y, q.z - HUB.z; d = math.cos(a) * (pz - qz) - math.sin(a) * (py - qy); 
            if abs(d) < 1e-12: continue
            t = (py * (pz - qz) - pz * (py - qy)) / d; s_ = (math.cos(a) * pz - math.sin(a) * py) / d
            if t > 0 and -1e-6 <= s_ <= 1 + 1e-6: return r / t, p.lerp(q, s_)
        return 0, HUB
    B = {}
    for i, x in enumerate(X_):
        for j, h in enumerate(H):
            if j in (0, nr): B[i, j] = rim0[i, j]; continue
            if i in (0, n3): B[i, j] = (L3 if i == 0 else R3)[j]; continue
            a, b = L3[j], R3[j]; y, z = a.y + (b.y - a.y) * x - HUB.y, 0; lo, hi = rim0[i, 0], rim0[i, nr]; z = (1 - x) * a.z + x * b.z + ((1 - h) * lo.z + h * hi.z) - ((1 - x) * ((1 - h) * L3[0].z + h * L3[nr].z) + x * ((1 - h) * R3[0].z + h * R3[nr].z)) - HUB.z
            y += ((1 - h) * lo.y + h * hi.y) - ((1 - x) * ((1 - h) * L3[0].y + h * L3[nr].y) + x * ((1 - h) * R3[0].y + h * R3[nr].y)); t, q = share(y, z); wall = max(0, (min(1, t) - .7) / .3) ** 3; B[i, j] = Vector((mirror(y, z) + (q.x - mirror(q.y - HUB.y, q.z - HUB.z)) * wall, HUB.y + y, HUB.z + z))
    # The lip's points stand already in the sheet. The bowl takes them by place.
    for c, l3 in ((left[-1], L3), (right[0], R3)):
        for q, p in zip(c, l3): sh.pt[tuple(round(x * 2e6) for x in p)] = sh.v(*q)
    for i in range(n3):
        for q in (rim0['foot'][i], rim0['top'][i]): sh.pt[tuple(round(x * 2e6) for x in P3(q))] = sh.v(*q)
    for i in range(n3):
        for j in range(nr): sh.face([B[i, j], B[i + 1, j], B[i + 1, j + 1], B[i, j + 1]], [(0, 0)] * 4, 'beam')
    # The frame of the amber lamp: a sheet with a raised lip round the opening.
    na = 5 * K; T0, F0 = post[-1], post[0]; cor = Vector((.5125, .1195, 0)); lens_o, _ = ring_of(None, [flat([(534, 24), (0, 0)])]); outer_line = [p for p in top_ if p.x >= T0.x]; k = min(range(len(outer_line)), key=lambda i: (outer_line[i] - cor).length)
    full = shift([Vector((0, 0, 0)), Vector((.046, .098, 0))] + [p for p in top_ if .046 < p.x] + [Vector((.534, .024, 0))] + [p for p in foot_ if 0 < p.x < .534], e); near = lambda p: min(range(len(full)), key=lambda i: (full[i] - p).length_squared); i1, i2, i3, i4 = near(T0), near(cor), near(Vector((.534, .024, 0))), near(F0)
    sides = [post, [T0] + full[i1 + 1:i2 + 1], full[i2:i3 + 1], full[i3:i4] + [F0]]; amb = soft([(402.5, 70), (402.5, 112), (404, 121), (410, 125.5), (454, 126), (490, 122), (503, 115), (510, 102), (518, 50), (517.5, 36), (511, 29), (454, 22), (410, 18), (403, 22), (402.5, 32), (402.5, 70)])[:-1]
    corner = [min(range(len(amb)), key=lambda i: (amb[i] - Vector((u / 1000, v / 1000, 0))).length_squared) for u, v in ((403, 20), (404, 122), (504, 114), (515, 30))]; seg = lambda a, b: amb[a:b + 1] if a <= b else amb[a:] + amb[:b + 1]; con = [seg(corner[i], corner[(i + 1) % 4]) for i in range(4)]
    cnt = [nr, na, nr, na]; O4, ko = ring_of(None, [sides[0]] + [even(l, n) for l, n in zip(sides[1:], cnt[1:])]); C4, _ = ring_of(None, [even(l, n) for l, n in zip(con, cnt)]); part = lambda L, i: L[ko[i]:(ko[i + 1] if i < 3 else len(L))] + [L[ko[i + 1]] if i < 3 else L[0]]
    M = len(O4); C_ = lambda d: shift(C4, -d); mid = [a.lerp(b, .5) for a, b in zip(O4, C_(3.6))]; rings = [(O4, 9), (mid, 9), (C_(3.6), 8.8), (C_(2.6), 6.8), (C_(1.3), 6), (C_(.3), 6.8), (C_(0), 11)] if K > 1 else [(O4, 9), (C_(3), 8), (C_(1.3), 6), (C_(0), 11)]
    for (a, wa), (b, wb) in zip(rings, rings[1:]):
        for i in range(M): sh.quad([(a[i], wa), (a[(i + 1) % M], wa), (b[(i + 1) % M], wb), (b[i], wb)], '15330797', None)
    # The side wall: from the edge of the sheet up to the cover.
    bm = sh.bm; rim_e = [ed for ed in bm.edges if len(ed.link_faces) == 1]
    hole = {sh.v(p, 11) for p in C4}
    for ed in rim_e:
        a, b = ed.verts
        if a in hole and b in hole: continue
        if a not in sh.home or b not in sh.home: print('  headlamp: an edge without a place', a.co[:], b.co[:]); continue
        (pa, wa), (pb, wb) = sh.home[a], sh.home[b]; sh.quad([(pa, wa), (pb, wb), (pb, 3.2), (pa, 3.2)], 'beam', None)
    o = sh.done('headlamp reflector', {'beam': (.75, .77, .8), '15330797': (.85, .87, .87)}, 50); o['shell'] = .0016; o['coats'] = 1; out.append(o)
    # The bulb and its silver collar stand on the axis of the bowl.
    b_ = Shell(HEAD); nb = 8 * K
    def turned(line, mat):
        R = [[Vector((END + x / 1000, HUB.y + r / 1000 * math.cos(TAU_ * i / nb), HUB.z + r / 1000 * math.sin(TAU_ * i / nb))) for i in range(nb)] for r, x in line[1:-1]]
        for a, b in zip(R, R[1:]):
            for i in range(nb): b_.face([a[i], a[(i + 1) % nb], b[(i + 1) % nb], b[i]], [(0, 0)] * 4, mat)
        for g, x in ((R[0], line[0][1]), (R[-1], line[-1][1])):
            c = Vector((END + x / 1000, HUB.y, HUB.z)); [b_.face([g[i], g[i + 1], g[(i + 2) % nb], c], [(0, 0)] * 4, mat) for i in range(0, nb, 2)]
    TAU_ = 2 * math.pi; turned([(0, -3), (25, -3), (25, 2), (24.4, 30), (23.4, 32.5), (22, 33.5), (20.6, 32.5), (19.6, 30), (16, 14), (9, 8), (0, 8)], 'beam'); turned([(0, 4), (7.5, 4), (7.5, 28), (6.7, 33), (4.4, 36), (0, 37)], 'bright')
    out.append(b_.done('headlamp bulb', {'beam': (.75, .77, .8), 'bright': (.85, .86, .88)}))
    # The amber lamp: a ribbed back with a hollow for the parking light and a smooth cover. The photos show a soft glow there, no bulb.
    PARK = (454, 73); side4 = lambda L: [part(L, i) for i in range(4)]; hollow = lambda p: 17 * max(0, 1 - ((p.x * 1000 - PARK[0]) / 40) ** 2 - ((p.y * 1000 - PARK[1]) / 42) ** 2) ** 1.5
    def tone(u, v, mu, mv): return (.86 + .34 * math.exp(-((u - PARK[0]) / 15) ** 2 - ((v - PARK[1]) / 42) ** 2)) * (1 - .22 * bump(-1e3, 408, 4, u)) * (1 - .15 * bump(118, 1e3, 4, v))
    a_ = Shell(HEAD); IN = shift(C4, -.1); S4 = side4(IN); base = Shell.v; 
    class Deep(Shell):
        def v(self, p, w): return base(self, p, w + hollow(p) if w == 9.5 else w)
    a_ = Deep(HEAD); a_.grid(S4[3][::-1], S4[2][::-1], S4[1], S4[0], 9.5, 'glow', tone)
    for s_ in S4: a_.band(s_, s_, 9.5, 6, 'glow', lambda *q: .8)
    J = side4(shift(C4, -.25))
    for s_, t_ in zip(S4, J): a_.band(s_, t_, 6, 6, 'dark'); a_.band(t_, t_, 6, 30, 'dark')
    a_.grid(J[3][::-1], J[2][::-1], J[1], J[0], 30, 'dark'); out.append(a_.done('amber lamp', {'glow': (.95, .4, .05), 'dark': (.03, .03, .032)}))
    q = Shell(HEAD); S = [side4(shift(C4, x)) for x in (2.2, 1.3, .7, .5)]; W_ = (4.4, 4.6, 5.2, 7)
    q.grid(S[0][3][::-1], S[0][2][::-1], S[0][1], S[0][0], W_[0], 'amber'); q.grid(S[3][3][::-1], S[3][2][::-1], S[3][1], S[3][0], W_[3], 'amber')
    for (A1, w1), (B1, w2) in zip(zip(S, W_), list(zip(S, W_))[1:]):
        for i in range(4): q.band(A1[i], B1[i], w1, w2, 'amber')
    out.append(q.done('amber cover', {'amber': (1, .42, .05)}, 50))
    # The clear cover over all of it, and the rubber round it.
    lens = [Vector((0, 0, 0)), Vector((.046, .098, 0))] + [p for p in top_ if .0461 < p.x] + [Vector((.534, .024, 0))] + [p for p in foot_ if .0001 < p.x < .5339]; nk = lambda u, v: min(range(len(lens)), key=lambda i: (lens[i] - Vector((u / 1000, v / 1000, 0))).length_squared); c1, c2 = nk(512, 121), nk(534, 24); four = [lens[0:2], lens[1:c1 + 1], lens[c1:c2 + 1], lens[c2:] + [lens[0]]]
    L4, kl = ring_of(None, [even(l, n) for l, n in zip(four, (4 * K, 14 * K, 4 * K, 14 * K))]); pl = lambda L: [L[kl[i]:(kl[i + 1] if i < 3 else len(L))] + [L[kl[i + 1]] if i < 3 else L[0]] for i in range(4)]; q = Shell(HEAD); S = [pl(shift(L4, x)) for x in (2.6, 1.7, 1.1, .9)]; W_ = (0, .16, .7, 2.8)
    q.grid(S[0][3][::-1], S[0][2][::-1], S[0][1], S[0][0], 0, 'clear'); q.grid(S[3][3][::-1], S[3][2][::-1], S[3][1], S[3][0], 2.8, 'clear')
    for (A1, w1), (B1, w2) in zip(zip(S, W_), list(zip(S, W_))[1:]):
        for i in range(4): q.band(A1[i], B1[i], w1, w2, 'clear')
    out.append(q.done('headlamp cover', {'clear': (.85, .87, .86)}, 50)); g = Shell(HEAD); R0, R1 = pl(shift(L4, .7)), pl(shift(L4, -2.8))
    for i in range(4): g.band(R0[i], R1[i], 1.7, 1.7, 'dark'); g.band(R1[i], R1[i], 1.7, 4.6, 'dark'); g.band(R1[i], R0[i], 4.6, 4.6, 'dark'); g.band(R0[i], R0[i], 4.6, 1.7, 'dark')
    out.append(g.done('headlamp rubber', {'dark': (.03, .03, .032)})); return out
