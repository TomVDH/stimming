# The rim in one closed shell of quads: five flat spokes with a bevel, a deep barrel and a thin lip. K sets the density.
import bpy, bmesh, math
from mathutils import Vector
R, WIDE = .298, .0975; q0 = R * .69; TAU = 2 * math.pi; SP = TAU / 5; FACE, BACK = WIDE - .014, WIDE - .058
crest = lambda rad: FACE - .02 * (1 - min(1, rad) ** 1.5)
def rim(K=2, name='rim'):
    # A window between two spokes. The spokes widen evenly from the hub to the rim.
    halfw = lambda r: .106 + .084 * max(0, (r - .32) / .60) ** 1.0
    side = lambda r: SP / 2 - math.asin(halfw(r) / r); IN, OUT = .272, .962
    inner = [(.318, a) for a in [side(.33) * (i / 12 - 1) * .5 for i in range(25)]]; radii = [.345 + (.92 - .345) * i / 40 for i in range(41)]; outer = [(.93, a) for a in [side(.93) * (1 - i / 24) for i in range(49)]]
    P = [(r * math.cos(a), r * math.sin(a)) for r, a in inner + [(r, side(r)) for r in radii] + outer + [(r, -side(r)) for r in radii[::-1]]]
    def even(l, n, shut=True):
        l = l + [l[0]] if shut else l; d = [0]
        for a, b in zip(l, l[1:]): d.append(d[-1] + math.dist(a, b))
        o = []; k = 0
        for i in range(n if shut else n + 1):
            w = d[-1] * i / n
            while k < len(d) - 2 and d[k + 1] < w: k += 1
            t = (w - d[k]) / max(1e-12, d[k + 1] - d[k]); o.append(tuple(a + (b - a) * t for a, b in zip(l[k], l[k + 1])))
        return o
    P = even(P, 400)
    for _ in range(22): P = [tuple((P[i - 1][k] + 2 * P[i][k] + P[(i + 1) % 400][k]) / 4 for k in (0, 1)) for i in range(400)]
    polar = lambda p: (math.hypot(*p), math.atan2(p[1], p[0]))
    near = lambda r, s: min(range(400), key=lambda i: abs(polar(P[i])[0] - r) + (9 if polar(P[i])[1] * s < 0 else 0) + (0 if .3 < polar(P[i])[0] < .95 else 9))
    A, B, C, D = near(.35, -1), near(.35, 1), near(.905, 1), near(.905, -1); n_in, n_side, n_out = 3 * K, 6 * K, 7 * K
    run = lambda i, j: P[i:j + 1] if i <= j else P[i:] + P[:j + 1]
    hole = even(run(A, B), n_in, False)[:-1] + even(run(B, C), n_side, False)[:-1] + even(run(C, D), n_out, False)[:-1] + even(run(D, A), n_side, False)[:-1]
    edge = [(IN, SP * (i / n_in - .5)) for i in range(n_in)] + [(IN + (OUT - IN) * i / n_side, SP / 2) for i in range(n_side)] + [(OUT, SP * (.5 - i / n_out)) for i in range(n_out)] + [(OUT - (OUT - IN) * i / n_side, -SP / 2) for i in range(n_side)]
    edge = [(r * math.cos(a), r * math.sin(a)) for r, a in edge]; bm = bmesh.new(); cr = bm.edges.layers.float.new('crease_edge'); mark = bm.faces.layers.int.new('part')
    # From the window to the middle of the spoke: the edge, a bevel, a crisp line, the flat face.
    ROWS = [(0, 1), (.03, .9), (.30, .07), (.345, 0), (.62, 0), (1, 0)] if K > 1 else [(0, 1), (.30, 0), (1, 0)]; DROP = .0072
    def V(p, z): return bm.verts.new((p[0] * q0, p[1] * q0, z))
    N = len(hole)
    for s in range(5):
        m = (s + .5) * SP + math.pi / 2; turn = lambda p: (p[0] * math.cos(m) - p[1] * math.sin(m), p[0] * math.sin(m) + p[1] * math.cos(m)); h = [turn(p) for p in hole]; e = [turn(p) for p in edge]
        # The bevel fades out along the rim.
        fade = [min(1, max(0, (.925 - math.hypot(*p)) / .05)) + 1.3 * min(1, max(0, (.52 - math.hypot(*p)) / .18)) for p in hole]
        rows = [[V(tuple(a + (b - a) * t for a, b in zip(h[i], e[i])), crest(math.hypot(*(a + (b - a) * t for a, b in zip(h[i], e[i])))) - DROP * d * (.35 + .65 * fade[i])) for i in range(N)] for t, d in ROWS]
        wall = [[V(h[i], rows[0][i].co.z + (BACK + .004 - rows[0][i].co.z) * t) for i in range(N)] for t in ((.5, 1) if K > 1 else (1,))]; rear = [[V(tuple(a + (b - a) * t for a, b in zip(h[i], e[i])), BACK) for i in range(N)] for t in ((.08, 1) if K > 1 else (.1, 1))]
        chain = rear[::-1] + wall[::-1] + rows
        for a, b in zip(chain, chain[1:]):
            for i in range(N): f = bm.faces.new((a[i], a[(i + 1) % N], b[(i + 1) % N], b[i])); f[mark] = 1 if b in wall or b is rows[0] or a in rear else 0
    n = 5 * n_out; first = math.pi / 2
    def spin(line, n, part=0):
        rings = [[bm.verts.new((r * math.cos(first + TAU * i / n), r * math.sin(first + TAU * i / n), z)) for i in range(n)] for r, z in line]
        for a, b in zip(rings, rings[1:]):
            for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))[mark] = part
        return rings
    # The hub, with a flat seat for the cap, front and back.
    nh = 5 * n_in; hub = lambda r: crest(r); spin([(IN * q0, hub(IN)), (.225 * q0, hub(.225)), (.175 * q0, hub(.175)), (.165 * q0, hub(.165) - .004)], nh); 
    for line, up in (([(.165 * q0, hub(.165) - .004), (.08 * q0, hub(.165) - .004)], 1), ([(IN * q0, BACK), (.08 * q0, BACK)], -1)):
        g = spin(line, nh)[-1]; c = bm.verts.new((0, 0, g[0].co.z)); [bm.faces.new((g[i], g[(i + 1) % nh], g[(i + 2) % nh], c)) for i in range(0, nh - 1, 2)] if nh % 2 == 0 else [bm.faces.new((g[i], g[(i + 1) % nh], c)) for i in range(nh)]
    # The lip and the deep barrel.
    lip = [(OUT, crest(OUT)), (.971, crest(.971) + .001), (.98, WIDE - .0055), (.988, WIDE - .0016), (1.004, WIDE - .0006), (1.018, WIDE - .003), (1.023, WIDE - .009), (1.018, WIDE - .015), (.992, WIDE - .021), (.968, WIDE - .034), (.955, WIDE - .06), (.955, .05 - WIDE), (.99, .022 - WIDE), (1.018, .013 - WIDE), (1.02, .004 - WIDE), (.985, .003 - WIDE), (.93, .016 - WIDE), (.918, .05 - WIDE), (.918, 0), (.925, BACK - .02), (OUT, BACK)]
    if K == 1: lip = [lip[i] for i in (0, 3, 5, 7, 9, 11, 13, 15, 17, 18, 20)]
    spin([(r * q0, z) for r, z in lip], n)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.00012); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.verts.ensure_lookup_table()
    vol = bm.calc_volume(signed=True)
    if vol < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(28): e.smooth = False
    print(name, 'quads', sum(len(f.verts) == 4 for f in bm.faces), '/', len(bm.faces), 'open', sum(len(e.link_faces) == 1 for e in bm.edges), 'over-full', sum(len(e.link_faces) > 2 for e in bm.edges))
    # The car's frame: the axle lies across, the face looks to the right side of the car.
    for v in bm.verts: v.co = Vector((v.co.x, -v.co.z, v.co.y))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); return bpy.data.objects.new(name, me)
def cap(K=2, name='rim cap'):
    bm = bmesh.new(); n = 16 * K; z0 = crest(.165) - .004; line = [(.0, z0 + .0112), (.012, z0 + .011), (.024, z0 + .0102), (.0305, z0 + .0088), (.0328, z0 + .0066), (.0332, z0 + .003), (.0332, z0 - .002)]
    rings = [[bm.verts.new((r * math.cos(TAU * i / n), r * math.sin(TAU * i / n), z)) for i in range(n)] for r, z in line[1:]]
    for a, b in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    for g, z in ((rings[0], line[0][1]), (rings[-1], line[-1][1])): c = bm.verts.new((0, 0, z)); [bm.faces.new((g[i], g[i + 1], g[(i + 2) % n], c)) for i in range(0, n, 2)]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for v in bm.verts: v.co = Vector((v.co.x, -v.co.z, v.co.y))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); return bpy.data.objects.new(name, me)
def coat(name, tone):
    m = bpy.data.materials.get('wheel ' + name) or bpy.data.materials.new('wheel ' + name); m.diffuse_color = (*tone, 1); return m
def made(bm, name, m, sharp=30):
    """Turns the faces out, marks the sharp edges and gives the part its place in the wheel."""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for v in bm.verts: v.co = Vector((v.co.x, -v.co.z, v.co.y))
    if bm.calc_volume(signed=True) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(sharp): e.smooth = False
    me = bpy.data.meshes.new(name); bm.to_mesh(me); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.materials.append(m); return bpy.data.objects.new(name, me)
def lathe(bm, line, n, at=(0, 0), first=0, uv=None):
    """A line of radius and z goes round. A line that starts and ends on the axle gets caps, all others close on themselves."""
    solid = line[0][0] == 0; body = line[1:-1] if solid else line; run = [0]
    for a, b in zip(body, body[1:] + body[:1]): run.append(run[-1] + 1000 * math.dist(a, b))
    R = [[bm.verts.new((at[0] + r * math.cos(first + TAU * i / n), at[1] + r * math.sin(first + TAU * i / n), z)) for i in range(n)] for r, z in body]; L = bm.loops.layers.uv.active or (bm.loops.layers.uv.new('uv') if uv else None)
    for j in range(len(R) - (1 if solid else 0)):
        a, b = R[j], R[(j + 1) % len(R)]
        for i in range(n):
            f = bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
            if uv:
                for l, q in zip(f.loops, ((i, run[j]), (i + 1, run[j]), (i + 1, run[j + 1]), (i, run[j + 1]))): l[L].uv = (q[0] / n, uv(q[1]))
    if solid:
        for g, z in ((R[0], line[0][1]), (R[-1], line[-1][1])):
            c = bm.verts.new((*at, z)); [bm.faces.new((g[i], g[i + 1], g[(i + 2) % n], c)) for i in range(0, n, 2)]
def rest(K):
    """The parts round the rim: tyre, brake, nuts."""
    out = []; w, r, q = WIDE, R, q0; n = (0, 28, 48, 80)[K]
    wall = [(q * 1.0, w - .024), (q * 1.012, w - .012), (q * 1.03, w - .004), (q * 1.045, w - .0012), (q * 1.075, w + .002), (r - .062, w + .0055), (r - .05, w + .007), (r - .038, w + .006), (r - .027, w + .002), (r - .0185, w - .004), (r - .0115, w - .0115), (r - .006, w - .02), (r - .0025, w - .03), (r - .0008, w - .042), (r, w - .066), (r, 0)]
    back = [(r, .066 - w), (r - .0025, .03 - w), (r - .0115, .0115 - w), (r - .027, -w - .002), (r - .05, -w - .006), (q * 1.03, .004 - w), (q * 1.0, .024 - w)]
    mid = sum(1000 * math.dist(a, b) for a, b in zip(wall, wall[1:]))
    if K == 1: wall = [wall[i] for i in (0, 3, 6, 9, 12, 15)]; back = [back[i] for i in (1, 3, 5, 6)]
    # The shader wants v as 0 in the middle of the tread.
    here = sum(1000 * math.dist(a, b) for a, b in zip(wall, wall[1:])); bm = bmesh.new(); lathe(bm, wall + back, n, uv=lambda v: (here - v) * mid / here)
    if K == 3:
        d = json.load(open(BOX + '/letters.json')); p, u = d['p'], d['u']; L = bm.loops.layers.uv.active; new = []
        for i in range(0, len(p) // 9):
            f = bm.faces.new([bm.verts.new(p[9 * i + 3 * k:9 * i + 3 * k + 3]) for k in range(3)]); new.append(f)
            for k, l in enumerate(f.loops): l[L].uv = u[6 * i + 2 * k:6 * i + 2 * k + 2]
        vs = list({v for f in new for v in f.verts}); bmesh.ops.remove_doubles(bm, verts=vs, dist=1e-6); bmesh.ops.join_triangles(bm, faces=[f for f in bm.faces if len(f.verts) == 3], angle_face_threshold=.4, angle_shape_threshold=3)
    out.append(made(bm, 'tyre', coat('tyre', (.02, .02, .021)), 50))
    m = (0, 24, 40, 64)[K]; bm = bmesh.new(); lathe(bm, [(q * .30, w - .126), (q * .905, w - .126), (q * .905, w - .134), (q * .30, w - .134)], m); out.append(made(bm, 'brake plate', coat('dark', (.03, .03, .032))))
    # The disc: a rusty hat, a swept face and a thin rusty edge.
    bm = bmesh.new(); lathe(bm, [(q * .22, w - .070), (q * .36, w - .070), (q * .375, w - .074), (q * .38, w - .084), (q * .43, w - .085), (q * .645, w - .085), (q * .655, w - .087), (q * .655, w - .103), (q * .645, w - .105), (q * .22, w - .105)] if K > 1 else [(q * .22, w - .080), (q * .655, w - .085), (q * .655, w - .105), (q * .22, w - .105)], m); out.append(made(bm, 'brake disc', coat('rust', (.25, .16, .1))))
    bm = bmesh.new(); k = (0, 3, 5, 7)[K]; prof = [(.45, .034), (.46, .038), (.60, .040), (.75, .038), (.765, .033), (.765, .004), (.755, 0), (.46, 0), (.45, .004)] if K > 1 else [(.45, .037), (.765, .037), (.765, 0), (.45, 0)]
    Q = [[bm.verts.new((a * q * math.cos(t), a * q * math.sin(t), w - .108 + z)) for a, z in prof] for t in [.35 + .78 * i / k for i in range(k + 1)]]; c = len(prof)
    for a, b in zip(Q, Q[1:]):
        for j in range(c): bm.faces.new((a[j], a[(j + 1) % c], b[(j + 1) % c], b[j]))
    for g in (Q[0], Q[-1]):
        if K == 1: bm.faces.new(g)
        else: bm.faces.new((g[0], g[1], g[7], g[8])); bm.faces.new((g[1], g[2], g[7])); bm.faces.new((g[2], g[3], g[6], g[7])); bm.faces.new((g[3], g[4], g[5], g[6]))
    out.append(made(bm, 'brake caliper', coat('caliper', (.05, .052, .055))))
    # Four nuts stand in dark wells between the cap and the windows.
    a, b = bmesh.new(), bmesh.new(); e = (0, 8, 12, 24)[K]
    for i in range(4):
        t = math.pi / 4 + i * math.pi / 2; x, y = .238 * q * math.cos(t), .238 * q * math.sin(t); z = crest(.238)
        lathe(a, [(0, z + .0007), (.0095, z + .0007), (.0118, z + .0006), (.0122, z - .001), (.0122, z - .005), (0, z - .005)], e, (x, y)); lathe(b, [(0, z + .0066), (.0052, z + .0064), (.0074, z + .0048), (.0078, z + .0032), (.0084, z + .0004), (.0084, z - .002), (0, z - .002)], 6, (x, y), t)
    out += [made(a, 'nut wells', coat('well', (.02, .02, .02))), made(b, 'nuts', coat('nut', (.08, .08, .085)))]; return out
