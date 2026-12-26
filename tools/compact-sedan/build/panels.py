# The car's panels as grids of quads between its own lines. K sets the density: one layout gives every level of detail.
import bpy, bmesh, json, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
D = json.load(open(BOX + '/arcs.json')); X = lambda p: Vector((p[0], -p[2], p[1])); ARC = {k: [X(p) for p in v] for k, v in D['arcs'].items() if k not in ('panes', 'tailUV', 'tailMap', 'lampMap')}; PANE = [[X(p) for p in l] for l in D['arcs']['panes']]
if 'SKIN' not in globals():
    s = D['skin']; co = [X(s[i:i + 3]) for i in range(0, len(s), 3)]; SKIN = BVHTree.FromPolygons(co, [(i, i + 1, i + 2) for i in range(0, len(co), 3)], epsilon=1e-6)
# A long straight step would cut through the curved side. Short steps follow the skin.
def follow(l, step=.006):
    out = []
    for a, b in zip(l, l[1:] + l[:1]):
        n = max(1, math.ceil((b - a).length / step)); out += [a] + [SKIN.find_nearest(a.lerp(b, i / n))[0] for i in range(1, n)]
    return out
PANE = [follow(l) for l in PANE]
# Each line of the body is one even curve. Waves shorter than `wave` go, and real corners stay.
import numpy as np
SHIFT = {}
def fair(l, wave, corner=6, shut=False, own=False, name=None, step=.005, pin=None):
    d = [0]; P = list(l) + ([l[0]] if shut else []); [d.append(d[-1] + (b - a).length) for a, b in zip(P, P[1:])]; n = max(12, round(d[-1] / step)); h = d[-1] / n
    Q = np.stack([np.interp(np.linspace(0, d[-1], n + 1), d, [p[k] for p in P]) for k in range(3)], -1); q0 = n + 1; flip = np.array([1, -1, 1]); lead = tail_ = 0
    # A line that ends on the middle of the car runs on as its own mirror image.
    if shut: Q = Q[:-1]; k = min(60, n // 2); Q = np.concatenate([Q[-k:], Q, Q[:k]]); lead = tail_ = k
    else:
        if abs(P[0].y) < 1e-4: k = min(60, n); Q = np.concatenate([(Q[1:k + 1] * flip)[::-1], Q]); lead = k
        if abs(P[-1].y) < 1e-4: k = min(60, n); Q = np.concatenate([Q, (Q[-k - 1:-1] * flip)[::-1]]); tail_ = k
    m = len(Q); g = 3; T = Q[2 * g:] - Q[g:-g]; S = Q[g:-g] - Q[:-2 * g]; c = np.linalg.norm(np.cross(S, T), axis=1) / (np.linalg.norm(S, axis=1) * np.linalg.norm(T, axis=1)); bend = np.degrees(np.arcsin(np.clip(c, 0, 1))) * .03 / (g * h); bend = np.concatenate([[bend[0]] * g, bend, [bend[-1]] * g]); bend = np.array([bend[max(0, i - 4):i + 5].max() for i in range(m)])
    w = np.clip(wave * np.minimum(1, corner / np.maximum(bend, 1e-6)), 4 * h, None); k = 9; w = np.convolve(np.pad(w, k, 'edge'), np.ones(2 * k + 1) / (2 * k + 1), 'valid')
    D3 = np.zeros((m - 3, m)); i = np.arange(m - 3); D3[i, i], D3[i, i + 1], D3[i, i + 2], D3[i, i + 3] = -1, 3, -3, 1; lam = (w[1:-2] / (2 * np.pi * h)) ** 6; keep = np.ones(m)
    # The sharp corners of a window stay exactly where they are.
    if pin: keep[bend > pin] = 1e7
    if not shut and not lead: keep[0] = 1e9
    if not shut and not tail_: keep[-1] = 1e9
    R = np.linalg.solve(np.diag(keep) + D3.T @ (lam[:, None] * D3), keep[:, None] * Q); R = R[lead:m - tail_ if tail_ else m]; out = [Vector(p) for p in R]
    if not own: out = [SKIN.find_nearest(p)[0] for p in out]
    if not shut:
        for e in (0, -1): out[e] = P[e].copy()
    if name: SHIFT[name] = round(max(min((p - a.lerp(b, max(0, min(1, (p - a).dot(b - a) / max(1e-12, (b - a).length_squared))))).length for a, b in zip(P, P[1:])) for p in out) * 1000, 1)
    return out
for n_, w_, c_ in (('hoodRear', .60, 6), ('hoodFront', .50, 6), ('drip', .32, 6), ('doorFront', .60, 12), ('doorRear', .34, 12), ('seamB', .60, 12), ('lidSide', .42, 40), ('bumperRear', .34, 6), ('lampFoot', .50, 9), ('wingBumper', .20, 9)): ARC[n_] = fair(ARC[n_], w_, c_, name=n_)
# The edge of the paint round the windscreen, measured on three photos that agree within 5 mm. From the roof, down the pillar, to the hood.
RIM = [(.2165, 1.3465, 0), (.2155, 1.3465, .1), (.211, 1.346, .216), (.205, 1.3445, .298), (.196, 1.341, .38), (.186, 1.3365, .436), (.176, 1.331, .472), (.169, 1.3255, .496), (.165, 1.318, .514), (.165, 1.309, .531), (.172, 1.298, .5455), (.191, 1.281, .5635), (.236, 1.2515, .587), (.30, 1.2205, .6165), (.3625, 1.186, .640), (.4165, 1.1525, .6585), (.475, 1.1145, .677), (.53, 1.0775, .693), (.58, 1.0435, .7065), (.634, 1.0065, .7195), (.68, .9745, .729), (.72, .9475, .738), (.75, .928, .743), (.776, .9135, .7405), (.803, .904, .732)]
def smooth_line(P, n=8):
    out = []
    for i in range(len(P) - 1):
        a, b, c, d = (P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)])
        for k in range(n): t = k / n; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-1]]
ARC['screen'] = smooth_line([X(q) for q in RIM] + [ARC['hoodRear'][-1]]) + ARC['hoodRear'][::-1][1:]
def straight(l, long):
    """Takes the bend out of the last part of a line."""
    d = 0; k = len(l) - 1
    while d < long: d += (l[k] - l[k - 1]).length; k -= 1
    a = l[k]; go = (l[k] - l[k - 8]).normalized() * long; b = l[-1]; end = b - a; out = l[:k]
    for i in range(41): t = i / 40; out.append(a * (2 * t ** 3 - 3 * t * t + 1) + go * (t ** 3 - 2 * t * t + t) + b * (3 * t * t - 2 * t ** 3) + end * (t ** 3 - t * t))
    return out
ease_ = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
# The rear end of the line over the doors: it comes down upright, turns in a tight corner and runs along the belt to the door's rear seam.
def rear_corner(l, r=.030):
    side_ = lambda x, z: (lambda h: h if h is not None else SKIN.find_nearest(Vector((x, -.75, z)))[0])(SKIN.ray_cast(Vector((x, -2, z)), Vector((0, 1, 0)))[0])
    E = l[0]; k = next(i for i, p in enumerate(l) if p.z > 1.022); xr = min(p.x for p in l[:k + 1]); top = l[k]; z0 = E.z + r; n = max(2, round((top.z - z0) / .006))
    P = [(E.x + (xr + r - E.x) * i / 6, E.z) for i in range(1, 7)] + [(xr + r + r * math.cos(a), z0 + r * math.sin(a)) for a in (math.radians(270 - 9 * i) for i in range(1, 11))] + [(xr + (top.x - xr) * ease_(i / n, .55, 1), z0 + (top.z - z0) * i / n) for i in range(1, n)]
    return [E.copy()] + [side_(x, z) for x, z in P] + l[k:]
# The belt under the rear windows runs straight, parallel to the glass. The traced line sags at its rear end.
BELT_RISE = .0296
def straight_belt(soft=.08):
    on = lambda x, z: (lambda h: h if h is not None else SKIN.find_nearest(Vector((x, -.75, z)))[0])(SKIN.ray_cast(Vector((x, -2, z)), Vector((0, 1, 0)))[0])
    b = ARC['beltRear']; a = b[0].copy(); end = b[-1].copy(); ARC['beltRear'] = [a] + [on(p.x, a.z + BELT_RISE * (a.x - p.x)) for p in b[1:]]; tip = ARC['beltRear'][-1]; up = tip.z - end.z
    # The door's rear seam and the line over the doors end at the belt, so their ends rise with it.
    ARC['doorRear'] = [tip.copy()] + [on(p.x, p.z + up * ease_(p.z, end.z - soft, end.z)) if p.z > end.z - soft else p for p in ARC['doorRear'][1:]]; ARC['drip'][0] = tip.copy(); return up
print('  belt end rises by, mm:', round(straight_belt() * 1000, 1))
ARC['drip'] = rear_corner(ARC['drip'])
# The rear edge of the small window runs beside that line: as far inside it as the lower edge is, and further toward its tip.
def quarter(l, drip):
    n = len(l); mid = sum(l, Vector()) / n; tip = min(range(n), key=lambda i: (l[i] - X((-1.152, 1.139, .68))).length_squared); low = min(range(n), key=lambda i: (l[i] - X((-1.217, .956, .77))).length_squared)
    way = (tip - low) % n; step = 1 if way <= n - way else -1; old = min(way, n - way) + 1; rest = [l[(low + step * i) % n] for i in range(old, n)]
    a = next(i for i, p in enumerate(drip) if p.x < -1.226); b = min(range(len(drip)), key=lambda i: (drip[i] - l[tip]).length_squared); D = drip[a:b + 1]; new = []; turn = False; far = Vector((l[tip].x - D[-1].x, 0, l[tip].z - D[-1].z)).length; near_ = l[low].z - D[0].z
    for i, p in enumerate(D):
        t = D[min(len(D) - 1, i + 1)] - D[max(0, i - 1)]; t.y = 0; t.normalize(); nrm = Vector((-t.z, 0, t.x)); c = mid - p; c.y = 0; nrm = nrm if nrm.dot(c) > 0 else -nrm
        # In the turn of the strip the window has one plain corner.
        if abs(t.x) > .25 and abs(t.z) > .25 and p.z < D[0].z + .045:
            if not turn: q = Vector((min(v.x for v in D) + near_, 0, D[0].z + near_)); h = SKIN.ray_cast(Vector((q.x, -2, q.z)), Vector((0, 1, 0)))[0]; new.append(h if h is not None else SKIN.find_nearest(q)[0]); turn = True
            continue
        q = p + nrm * (near_ + (far - near_) * ease_(i / (len(D) - 1), .3, 1)); h = SKIN.ray_cast(Vector((q.x, -2, q.z)), Vector((0, 1, 0)))[0]; new.append(h if h is not None else SKIN.find_nearest(q)[0])
    new[-1] = l[tip].copy(); return new + rest
PANE[2] = quarter(PANE[2], ARC['drip'])
# The line over the doors runs straight to its tip. RAIL is the free line, and drip lies on the skin.
RAIL = straight(ARC['drip'], .40); ARC['drip'] = RAIL[:-41] + [SKIN.find_nearest(p)[0] for p in RAIL[-41:-1]] + [RAIL[-1]]
# The painted pillar beside the windscreen keeps one width: 28 mm under the roof, and it opens evenly to 36 mm at its foot.
ease_ = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
def pillar(l):
    out = []
    for p in l:
        k = ease_(p.x, .185, .25) * (1 - ease_(p.x, .755, .80)) if p.z > .915 and p.y < -.5 else 0
        if k:
            q = min(RAIL, key=lambda r: (r - p).length_squared); p = p.lerp(q + (p - q).normalized() * (.028 + .008 * ease_(p.x, .40, .76)), k)
        out.append(p)
    # A light smoothing takes out the small steps of the nearest points.
    for _ in range(12): out = [out[0]] + [(out[i - 1] + 2 * out[i] + out[i + 1]) / 4 if .20 < out[i].x < .79 and out[i].z > .91 and out[i].y < -.5 else out[i] for i in range(1, len(out) - 1)] + [out[-1]]
    return out
ARC['screen'] = pillar(ARC['screen'])
# From the pillar the rubber turns to the hood in one round bend.
l_ = ARC['screen']; ia = max(i for i, p in enumerate(l_) if p.x < .722 and p.z > .92 and p.y < -.6); ib = min(range(ia, len(l_)), key=lambda i: (l_[i] - X((.8515, .8995, .685))).length_squared); pa, pb = l_[ia], l_[ib]; c_ = (pb - pa).length; ta, tb = (l_[ia] - l_[ia - 8]).normalized() * c_ * 1.15, (l_[ib + 8] - l_[ib]).normalized() * c_ * 1.15
ARC['screen'] = l_[:ia] + [pa * (2 * t ** 3 - 3 * t * t + 1) + ta * (t ** 3 - 2 * t * t + t) + pb * (3 * t * t - 2 * t ** 3) + tb * (t ** 3 - t * t) for t in (i / 50 for i in range(51))] + l_[ib + 1:]
# The rubber's ring, the windows and the hood's rear edge get the same treatment. The hood's edge is a part of the ring.
hr_ = ARC['hoodRear'][-1].copy(); ARC['screen'] = fair(ARC['screen'], .30, 6, own=True, name='screen'); kh_ = min(range(len(ARC['screen']) // 2, len(ARC['screen'])), key=lambda i: (ARC['screen'][i] - hr_).length_squared)
ARC['hoodRear'] = [q.copy() for q in ARC['screen'][kh_:][::-1]]; ARC['hoodSide'][-1] = ARC['hoodRear'][-1].copy(); ARC['rearWindow'] = fair(ARC['rearWindow'], .30, 6, name='rearWindow')
PANE = [fair(l, .24, 5, shut=True, name=f'pane {i}', pin=14) for i, l in enumerate(PANE)]; print('  lines moved by at most, mm:', SHIFT)
# The skin beside the raised edge rises with it. The rise fades out over 11 cm.
RISE = [(p, p - SKIN.find_nearest(p)[0]) for p in ARC['screen'] if .62 < p.x < .86 and p.y < -.6]
def rise(p):
    q, d = min(RISE, key=lambda r: (r[0] - p).length_squared); k = max(0, 1 - (q - p).length / .11); return d * (k * k * (3 - 2 * k))
# Between the rear window and the taillight the old skin has a hollow under the pillar. The hull of each cross-section fills it.
HOLLOW = {}
for i_ in range(-1, 43):
    x_ = -1.20 - .02 * i_; col = []
    for j_ in range(33):
        h_ = SKIN.ray_cast(Vector((x_, -2, .76 + .01 * j_)), Vector((0, 1, 0)))[0]
        if h_ is None or -h_.y < .60: break
        col.append((j_, -h_.y))
    hull = []
    for q in col:
        while len(hull) > 1 and (hull[-1][1] - hull[-2][1]) * (q[0] - hull[-2][0]) <= (q[1] - hull[-2][1]) * (hull[-1][0] - hull[-2][0]): hull.pop()
        hull.append(q)
    for j_, w_ in col:
        k = max(i for i, q in enumerate(hull) if q[0] <= j_); a_, b_ = hull[k], hull[min(k + 1, len(hull) - 1)]; HOLLOW[i_, j_] = (a_[1] + (b_[1] - a_[1]) * (j_ - a_[0]) / max(1, b_[0] - a_[0])) - w_
for _ in range(6): HOLLOW = {(i, j): sum(HOLLOW.get((i + a, j + b), HOLLOW[i, j]) * w for a, b, w in ((0, 0, 4), (1, 0, 1), (-1, 0, 1), (0, 1, 1), (0, -1, 1))) / 8 for i, j in HOLLOW}
print('  hollow under the rear pillar, most mm:', round(1000 * max(HOLLOW.values()), 1))
EDGE_ = ARC['drip'][:len(ARC['drip']) // 3] + ARC['doorRear'] + ARC['rearWindow'] + ARC['lidSide'] + ARC['tail']
def fill(p):
    u, v = (-1.20 - p.x) / .02, (p.z - .76) / .01; i, j = math.floor(u), math.floor(v); a, b = u - i, v - j; g = [HOLLOW.get(q, 0) for q in ((i, j), (i + 1, j), (i, j + 1), (i + 1, j + 1))]; h = (g[0] * (1 - a) + g[1] * a) * (1 - b) + (g[2] * (1 - a) + g[3] * a) * b
    if h < 1e-5: return 0
    d = min((q - p).length for q in EDGE_); k = min(1, d / .045); return h * k * k * (3 - 2 * k)
# The front wing draws in between its shoulder and the flare of the arch, 14 mm at most. All its edges stay.
TAPER = .014
def taper(p):
    ease = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a)))); k = ease(p.z, .62, .72) * ease(p.x, .80, 1.02)
    if k <= 0: return 0
    for n, r in (('archFront', .085), ('hoodSide', .065), ('lampSide', .09), ('wingBumper', .07)): k *= ease(min((q - p).length for q in ARC[n]), 0, r)
    return TAPER * k
W0 = ARC['screen'][min(range(len(ARC['screen'])), key=lambda i: (ARC['screen'][i] - X((.752, .927, .7435))).length_squared)]; N0 = ARC['doorFront'][0]; C1, C2 = N0 + X((.020, .004, -.002)), W0 + X((.010, -.020, .010))
ARC['tip'] = [N0.copy()] + [(lambda q: q + rise(q))(SKIN.find_nearest(N0 * (1 - t) ** 3 + C1 * (3 * t * (1 - t) ** 2) + C2 * (3 * t * t * (1 - t)) + W0 * t ** 3)[0]) for t in (i / 24 for i in range(1, 24))] + [W0.copy()]
# The front edge of the door is one smooth line.
df = ARC['doorFront']
for _ in range(60): df = [df[0]] + [SKIN.find_nearest((df[i - 1] + 2 * df[i] + df[i + 1]) / 4)[0] for i in range(1, len(df) - 1)] + [df[-1]]
ARC['doorFront'] = df
# The plate recess keeps 16 mm of metal beside the lamp.
bay_ = []
for p in ARC['bay']:
    q = p.copy()
    if p.y < -.2:
        for _ in range(18):
            near_ = min((t - q).length for t in ARC['tail'])
            if near_ >= .016: break
            q.y += .0011
    bay_.append(q)
for _ in range(9): bay_ = [bay_[i] if bay_[i].y > -.2 else (bay_[i - 1] + 2 * bay_[i] + bay_[(i + 1) % len(bay_)]) / 4 for i in range(len(bay_))]
# The old skin ends at the old edge, so the moved points stay where they are.
ARC['bay'] = bay_
# The plate recess has straight upper and lower edges and tight corners.
def square_bay(b, low=.695, rt=.006, rb=.010):
    top = b[0].z; far = sorted((q for q in b if q.y < -.2), key=lambda q: -q.z); S = lambda q: -q.y; V = lambda x, s, h: Vector((x, -s, h))
    def xs(h):
        for p, q in zip(far, far[1:]):
            if q.z <= h <= p.z: return p.x + (q.x - p.x) * (p.z - h) / max(1e-9, p.z - q.z)
        return (far[0] if h > far[0].z else far[-1]).x
    keep = [q for q in far if low + rb + .012 < q.z < top - rt - .012]; a, c = keep[0], keep[-1]
    ka = (S(keep[3]) - S(a)) / (keep[3].z - a.z); kc = (S(c) - S(keep[-4])) / (c.z - keep[-4].z); sa = lambda h: S(a) + ka * (h - a.z); sc = lambda h: S(c) + kc * (h - c.z)
    bez = lambda p0, p1, p2, t: ((1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * p1[1] + t * t * p2[1])
    xt = lambda s: b[0].x + (xs(top) - b[0].x) * (s / sa(top)) ** 2; xl = lambda s: xs(low) - .0026 * (1 - (s / sc(low)) ** 2)
    BT = V(xt(sa(top) - rt), sa(top) - rt, top); Et = (sa(top - rt), top - rt); upper = [V(BT.x + (xs(Et[1]) - BT.x) * i / 6, *bez((sa(top) - rt, top), (sa(top), top), Et, i / 6)) for i in range(1, 7)]
    Eb = (sc(low + rb), low + rb); end = sc(low) - rb; lower = [V(xs(Eb[1]) + (xl(end) - xs(Eb[1])) * i / 6, *bez(Eb, (sc(low), low), (end, low), i / 6)) for i in range(7)]; BL = V(xl(0), 0, low)
    print('  bay: top', round(top, 4), 'side at top', round(sa(top), 4), 'side at foot', round(sc(low), 4), 'kept', len(keep), [(round(S(q), 4), round(q.z, 4)) for q in keep])
    return [b[0].copy(), BT] + upper + [q.copy() for q in keep] + lower + [BL, BL.copy(), b[0].copy()], BT, lower[-1]
ARC['bay'], BAY_T, BAY_B = square_bay(bay_)
string = lambda a, b: [a.lerp(b, i / 24) for i in range(25)]
# The hood seam runs in one easy curve to the lower corner of the windscreen.
def top_hit(x, y):
    for d in (0, .002, .004, .008):
        l = [q for q in (SKIN.ray_cast(Vector((x + i, y + j, 3)), Vector((0, 0, -1)))[0] for i, j in ((d, 0), (-d, 0), (0, d), (0, -d))) if q is not None and q.z > .6]
        if l: return Vector((x, y, sum(q.z for q in l) / len(l)))
    raise ValueError(('no skin under', x, y))
hs = [q for q in ARC['hoodSide'] if q.x > 1.4]; P0, P1 = hs[-1], ARC['hoodSide'][-1]; go = (hs[-1] - hs[-3]).normalized() * (P0 - P1).length; end = Vector((-1, .06, 0)) * (P0 - P1).length; run = []
for i in range(1, 60):
    t = i / 60; q = P0 * (2 * t ** 3 - 3 * t * t + 1) + go * (t ** 3 - 2 * t * t + t) + P1 * (3 * t * t - 2 * t ** 3) + end * (t ** 3 - t * t); run.append(top_hit(q.x, q.y))
for _ in range(6): run = [run[0]] + [Vector((run[i].x, run[i].y, (run[i - 1].z + 2 * run[i].z + run[i + 1].z) / 4)) for i in range(1, len(run) - 1)] + [run[-1]]
ARC['hoodSide'] = hs + run + [P1]
# The dark strip along each side of the roof. It starts at the corner of the windscreen and ends at the rear window.
def plan(a, b, n=32):
    """A line on the skin that is straight when seen from above."""
    l = [a.copy()] + [top_hit(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n) for i in range(1, n)] + [b.copy()]
    for _ in range(4): l = [l[0]] + [Vector((l[i].x, l[i].y, (l[i - 1].z + 2 * l[i].z + l[i + 1].z) / 4)) for i in range(1, n)] + [l[-1]]
    return l
sc_, rw_ = ARC['screen'], ARC['rearWindow']; RC_ = min(sc_[:len(sc_) // 2], key=lambda q: abs(q.y + .478) + max(0, 1.3 - q.z) * 9); RW_ = min(rw_, key=lambda q: abs(q.y + .444) + max(0, 1.33 - q.z) * 9)
lat_ = lambda x: .4405 + (-RC_.y - .4405) * max(0, (x + .16) / (RC_.x + .16)) ** 2 + (-RW_.y - .4405) * max(0, (-.85 - x) / (-.85 - RW_.x)) ** 2
run = [RC_.copy()] + [top_hit(x, -lat_(x)) for x in (RC_.x + (RW_.x - RC_.x) * i / 120 for i in range(1, 120))] + [RW_.copy()]
for _ in range(20): run = [run[0]] + [Vector((run[i].x, run[i].y, (run[i - 1].z + 2 * run[i].z + run[i + 1].z) / 4)) for i in range(1, len(run) - 1)] + [run[-1]]
ARC['ditch'] = run
at = lambda l, p: min(range(len(l)), key=lambda i: (l[i] - X(p)).length_squared)
def cut(name, a, b):
    l = ARC[name] if isinstance(name, str) else name; i, j = (k if isinstance(k, int) else at(l, k) for k in (a, b)); i, j = i % len(l), j % len(l); return l[i:j + 1] if i <= j else l[j:i + 1][::-1]
def loop(l, a, b):
    i, j = at(l, a), at(l, b); way = l[i:j + 1] if i <= j else l[i:] + l[:j + 1]; back = l[j:i + 1][::-1] if j <= i else (l[j:] + l[:i + 1])[::-1]; long = lambda w: sum((p - q).length for p, q in zip(w, w[1:])); return min(way, back, key=long)
BEND = .03
def places(l, n, bend=BEND):
    """Places along a line as (index, part). A tight bend gets more of them: one radian counts as 30 mm."""
    d = [0]
    for p, q in zip(l, l[1:]): d.append(d[-1] + (p - q).length)
    if d[-1] < 1e-9: return [(0, 0)] * n + [(len(l) - 2, 1)]
    m = 160; fine = []; k = 0
    for i in range(m + 1):
        w = d[-1] * i / m
        while k < len(l) - 2 and d[k + 1] < w: k += 1
        fine.append(l[k].lerp(l[k + 1], (w - d[k]) / max(1e-12, d[k + 1] - d[k])))
    # The direction over 5 steps hides the small steps of the skin.
    way = [(fine[min(m, i + 5)] - fine[max(0, i - 5)]).normalized() for i in range(m + 1)]; run = [0]
    for i in range(m): run.append(run[-1] + d[-1] / m + bend * way[i].angle(way[i + 1], 0))
    out = []; k = c = 0
    for i in range(n + 1):
        w = run[-1] * i / n
        while c < m - 1 and run[c + 1] < w: c += 1
        s = d[-1] * (c + (w - run[c]) / max(1e-12, run[c + 1] - run[c])) / m
        while k < len(l) - 2 and d[k + 1] < s: k += 1
        out.append((k, min(1, max(0, (s - d[k]) / max(1e-12, d[k + 1] - d[k])))))
    return out
pick = lambda l, T: [l[k].lerp(l[k + 1], t) for k, t in T]
def even(l, n):
    out = pick(l, places(l, n)); out[0], out[-1] = l[0].copy(), l[-1].copy(); return out
def beside(l, m):
    """Points of l at the same parts of its length as the points of m. So the rows between them run straight across."""
    run = lambda q: [sum((b - a).length for a, b in zip(q[:i], q[1:i + 1])) for i in range(len(q))]
    d, r = run(l), run(m); out = []; k = 0
    for w in r:
        w = w / r[-1] * d[-1]
        while k < len(l) - 2 and d[k + 1] < w: k += 1
        out.append(l[k].lerp(l[k + 1], min(1, (w - d[k]) / max(1e-12, d[k + 1] - d[k]))))
    return out[:-1] + [l[-1].copy()]
def free(a, b):
    """The shortest way on the skin between two places."""
    n = 32; l = [SKIN.find_nearest(a.lerp(b, i / n))[0] for i in range(n + 1)]; l[0], l[-1] = a.copy(), b.copy(); flat = abs(a.y) < 1e-3 and abs(b.y) < 1e-3
    for _ in range(160):
        for i in range(1, n):
            q = SKIN.find_nearest((l[i - 1] + l[i + 1]) / 2)[0]
            if flat: q = SKIN.find_nearest(Vector((q.x, -2e-4, q.z)))[0]; q.y = 0
            l[i] = q
    return l
def side(parts, K):
    out = []
    # A count of 0 keeps the points of the line as they are.
    for l, n in parts: out += (even(l, n * K) if n else [q.copy() for q in l])[(1 if out else 0):]
    return out
# The old skin has flat bands under the belt. The seam between the doors takes a fair curve there.
def shoulder(l, deep=.055):
    top = max(l, key=lambda p: p.z); lo = min(l, key=lambda p: abs(p.z - (top.z - deep))); lo2 = min(l, key=lambda p: abs(p.z - (lo.z - .012)))
    s0, s1 = -lo.y, -top.y; m0 = (s0 + lo2.y) / (lo.z - lo2.z) * (top.z - lo.z); d = (s0 + m0 - s1) / 2
    for q in l:
        if q.z > lo.z: t = (q.z - lo.z) / (top.z - lo.z); q.y = -(s0 + m0 * t - 3 * d * t * t + d * t ** 3)
    return l
ARC['seamB'] = shoulder(ARC['seamB'])
ENDS = [ARC[n][e].copy() for n in ('hoodSide', 'doorFront', 'seamB', 'doorRear', 'lidSide', 'wingBumper') for e in (0, -1)] + [ARC['bumperRear'][0].copy()]
thin = lambda p: .42 + .58 * ease_(min((p - q).length for q in ENDS), .0, .17)
# A thin plate: each row asks one point to lie at the mean of its neighbours.
def thin_plate(F, skip):
    ix = {v: k for k, v in enumerate(F)}
    rows = list(dict.fromkeys(F + [e.other_vert(v) for v in F for e in v.link_edges if e.other_vert(v) not in skip and e.other_vert(v) not in ix]))
    A = np.zeros((len(rows), len(F))); B = np.zeros((len(rows), 3))
    for r, v in enumerate(rows):
        if v in ix: A[r, ix[v]] = -1
        else: B[r] += np.array(v.co)
        for e in v.link_edges:
            w = e.other_vert(v)
            if w in ix: A[r, ix[w]] += 1 / len(v.link_edges)
            else: B[r] -= np.array(w.co) / len(v.link_edges)
    if F:
        for v, q in zip(F, np.linalg.lstsq(A, B, rcond=None)[0]): v.co = Vector(q)
class Panel:
    def __init__(self, name, K, thick=.003, gap=.0016, lift=0): self.name, self.K, self.thick, self.gap, self.lift, self.bm = name, K, thick, gap, lift, bmesh.new(); self.still = self.bm.verts.layers.int.new('still'); self.keep = []
    def patch(self, bottom, right, top, left, own=False):
        """bottom and top run the same way, left and right run from bottom to top."""
        b, r, t, l = (side(q, self.K) for q in (bottom, right, top, left)); n, m = len(b) - 1, len(l) - 1; assert len(t) == n + 1 and len(r) == m + 1, (self.name, len(b), len(t), len(l), len(r))
        for p, q, w in ((b[0], l[0], 'bl'), (b[-1], r[0], 'br'), (t[0], l[-1], 'tl'), (t[-1], r[-1], 'tr')):
            if (p - q).length > .006: print('  corner', self.name, w, round((p - q).length * 1000, 1), 'mm', p[:], q[:])
        V = {}
        for i in range(n + 1):
            for j in range(m + 1):
                u, v = i / n, j / m
                p = b[i] if j == 0 else t[i] if j == m else l[j] if i == 0 else r[j] if i == n else (1 - v) * b[i] + v * t[i] + (1 - u) * l[j] + u * r[j] - ((1 - u) * (1 - v) * b[0] + u * (1 - v) * b[-1] + (1 - u) * v * t[0] + u * v * t[-1])
                # An own surface hangs between its four sides only. It leaves the skin in the first third. The bend of its foot fades out fast.
                # raw: the plain surface between the sides.
                if own == 'raw': V[i, j] = self.bm.verts.new(p); V[i, j][self.still] = 1; self.keep.append(p.copy()); continue
                if 0 < i < n and 0 < j < m: q = SKIN.find_nearest(p)[0]; p = (l[j].lerp(r[j], u) + (b[i] - b[0].lerp(b[-1], u)) * (1 - v) ** 3 + (t[i] - t[0].lerp(t[-1], u)) * v ** 6).lerp(q, max(0, 1 - v / .14)) if own else q
                if own and 0 < i < n and 0 < j < m:
                    # The pillar is round: its middle stands proud of its two edges.
                    k = (r[j] - l[j]).cross(l[min(m, j + 1)] - l[max(0, j - 1)]).normalized(); k = k if k.z - k.y > 0 else -k; p = p + k * (own * 4 * u * (1 - u) * min(1, v / .3) * min(1, (1 - v) / .12))
                V[i, j] = self.bm.verts.new(p); V[i, j][self.still] = int(bool(own) and 0 < i < n and v >= .14)
        for i in range(n):
            for j in range(m): self.bm.faces.new((V[i, j], V[i + 1, j], V[i + 1, j + 1], V[i, j + 1]))
        return self
    def lining(self):
        """An inner skin makes the panel one closed body. In the cabin it is the roof lining and the inner face of the pillars."""
        bm = self.bm; bm.normal_update(); rim = [e for e in bm.edges if len(e.link_faces) == 1 and not all(abs(v.co.y) < 1e-6 for v in e.verts)]; skin = list(bm.faces)
        # The cabin starts at the belt. In front, at the foot of the windscreen pillar, the belt is lower.
        belt = lambda x: .965 - .125 * ease_(x, 0, .3); deep = {v: .004 + .018 * ease_(v.co.z, belt(v.co.x), belt(v.co.x) + .03) for v in bm.verts}; twin = {}
        # The way inward is an even field, so the inner skin does not fold where the outer one bends sharply.
        way = {v: v.normal.copy() for v in deep}; near_ = {v: [e.other_vert(v) for e in v.link_edges] for v in deep}; mid = lambda v: abs(v.co.y) < 1e-6
        for _ in range(14): way = {v: (way[v] * 2 + sum((way[q] for q in near_[v]), Vector())).normalized() for v in deep}
        for v in list(deep):
            if mid(v): way[v].y = 0; way[v].normalize()
            twin[v] = bm.verts.new(v.co - way[v] * deep[v])
        edge_ = {v for e in rim for v in e.verts}
        for _ in range(8):
            new = {v: twin[v].co.lerp(sum((twin[q].co for q in near_[v]), Vector()) / len(near_[v]), .5) for v in deep if v not in edge_}
            for v, q in new.items():
                twin[v].co = q
                if mid(v): twin[v].co.y = 0
        # Coat 1 is the lining. Coat 2 is dark: the walls at the edges, and the inner skin outside the cabin.
        for f in skin: bm.faces.new([twin[v] for v in reversed(f.verts)]).material_index = 1 if all(deep[v] > .012 for v in f.verts) else 2
        for e in rim:
            l = e.link_loops[0]; a, b = l.vert, l.link_loop_next.vert; g = bm.faces.new((b, a, twin[a], twin[b])); g.material_index = 2; e.smooth = False
            for q in g.edges:
                if q is not e and twin[a] in q.verts and twin[b] in q.verts: q.smooth = False
    def done(self, calm=30):
        # The gap between two panels gets narrower toward the ends of each seam.
        bm = self.bm; bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mid = [f.normal.dot(SKIN.find_nearest(f.calc_center_median())[0] - Vector((f.calc_center_median().x * .8, 0, .5))) for f in bm.faces]
        if sum(mid) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        for v in bm.verts:
            if abs(v.co.y) < .0016: v.co.y = 0
        rim = {v for e in bm.edges if len(e.link_faces) == 1 for v in e.verts}
        # A near neighbour counts more than a far one, so long narrow cells keep their rows.
        near = {e: 1 / max(1e-6, e.calc_length() ** 2) for e in bm.edges}; rim |= {v for v in bm.verts if v[self.still]}
        if self.keep:
            from mathutils.kdtree import KDTree
            kd = KDTree(len(self.keep)); [kd.insert(q, i) for i, q in enumerate(self.keep)]; kd.balance(); rim |= {v for v in bm.verts if kd.find(v.co)[2] < .0006}
        # These panels have several grids. Their cells even out across the inner borders, so the lines flow on.
        if self.name in ('wing', 'body side and roof', 'front bumper'):
            free_ = [v for v in bm.verts if v not in rim]; NB = {v: [e.other_vert(v) for e in v.link_edges] for v in free_}
            for r in range(16 * self.K * self.K):
                new = {v: v.co.lerp(sum((w.co for w in NB[v]), Vector()) / len(NB[v]), .5) for v in free_}
                for v, q in new.items(): v.co = SKIN.find_nearest(q)[0] if r % 4 == 3 else q
            near = {e: 1 for e in bm.edges}
        for _ in range(calm):
            new = {}
            for v in bm.verts:
                if v in rim: continue
                g = [(e.other_vert(v).co, near[e]) for e in v.link_edges]; c = sum((p * w for p, w in g), Vector()) / sum(w for _, w in g); new[v] = SKIN.find_nearest(v.co.lerp(c, .5))[0]
            for v, p in new.items(): v.co = p
        if self.name == 'wing':
            for v in bm.verts:
                if v not in rim: v.co += rise(v.co); v.co.y += taper(v.co)
            # Under the foot of the pillar the sheet settles freely between its edges.
            part = {v: ease_((v.co - W0).length, .15, .05) for v in bm.verts if v not in rim}; part = {v: k for v, k in part.items() if k > 0}
            for _ in range(8 * self.K * self.K):
                new = {v: v.co.lerp(sum((e.other_vert(v).co for e in v.link_edges), Vector()) / len(v.link_edges), .5 * k) for v, k in part.items()}
                for v, p in new.items(): v.co = p
        if self.name == 'body side and roof':
            for v in bm.verts:
                if v not in rim and v.co.x < -1.2 and v.co.z < 1.1: v.co.y -= fill(v.co)
            # Beside the lower corner of the small window the filled sheet has a bump. A thin plate fairs it.
            thin_plate([v for v in bm.verts if v not in rim and Vector((v.co.x + 1.30, 0, v.co.z - .955)).length < .11], rim)
        # The old skin has a step beside the bumper lamp. A thin plate between the sound parts replaces it.
        if self.name == 'front bumper':
            def in_(p): return Vector(((p.x - 1.86) / .16, (-p.y - .72) / .15, (p.z - .375) / .10)).length < 1 and min((p - q).length for q in ARC['slotEnd'] + ARC['mouthEnd']) > .012
            thin_plate([v for v in bm.verts if v not in rim and in_(v.co)], rim)
        # The old skin has flat bands under the belt. A thin plate gives the doors a fair shoulder.
        if self.name in ('front door', 'rear door'):
            U = [v.co.copy() for v in rim if v.co.z > .885]
            thin_plate([v for v in bm.verts if v not in rim and v.co.x < .55 and v.co.z > .83 and min((v.co - q).length for q in U) < .05], rim)
        # The lid's grid turns a corner between the recess and the lamp. A thin plate takes the crease out.
        if self.name == 'boot lid' and self.K > 1:
            a_, b_ = FLOOR['corner']; ed = {v for v in bm.verts if v.is_boundary}; R_ = [(-q.y, q.z) for q in FLOOR['rim']] + [(0, FLOOR['rim'][-1].z), (0, FLOOR['rim'][0].z)]
            def by_(p): t = max(0, min(1, (p - a_).dot(b_ - a_) / (b_ - a_).length_squared)); return (p - (a_ + (b_ - a_) * t)).length
            # A point in the recess, or on its rim, stays.
            def in_bay(p):
                u, w = -p.y, p.z; n = 0
                if min((u - x) ** 2 + (w - y) ** 2 for x, y in R_) < .0008 ** 2: return True
                for (x1, y1), (x2, y2) in zip(R_, R_[1:] + R_[:1]):
                    if (y1 > w) != (y2 > w) and u < x1 + (x2 - x1) * (w - y1) / (y2 - y1): n += 1
                return n % 2 == 1
            thin_plate([v for v in bm.verts if v not in ed and by_(v.co) < .045 and not in_bay(v.co)], ed)
        # The rim draws back from the seam. The middle line of the car stays.
        bm.normal_update(); move = {}
        for v in [v for v in rim if any(len(e.link_faces) == 1 for e in v.link_edges)]:
            E = [e for e in v.link_edges if len(e.link_faces) == 1 and not all(abs(w.co.y) < 1e-4 for w in e.verts)]; d = Vector()
            for e in E: q = (e.verts[1].co - e.verts[0].co).normalized(); f = e.link_faces[0]; n = f.normal.cross(q); n = n if n.dot(f.calc_center_median() - e.verts[0].co) > 0 else -n; d += n
            if E and d.length > 1e-6:
                d.normalize(); k = 1
                if len(E) == 2: q = [(e.other_vert(v).co - v.co).normalized() for e in E]; k = min(2, 1 / max(.5, math.sin(max(.3, q[0].angle(q[1])) / 2)))
                IN = [e.calc_length() for e in v.link_edges if len(e.link_faces) == 2]; move[v] = d * min(self.gap * k * thin(v.co), .22 * min(IN, default=1))
        for v, d in move.items():
            y = v.co.y; v.co += d
            if abs(y) < 1e-4: v.co.y = 0
        for v in bm.verts:
            if self.lift: v.co += v.normal * self.lift
        if self.name in ('body side and roof', 'boot lid'):
            # No paint reaches over the edge of the rear window.
            rw_ = ARC['rearWindow']; mid = Vector((-1.45, 0, 1.19))
            for v in bm.verts:
                if v.co.x > -1.0 or v.co.x < -1.86 or v.co.z < 1.0: continue
                i = min(range(1, len(rw_) - 1), key=lambda i: (rw_[i] - v.co).length_squared)
                if (rw_[i] - v.co).length > .03: continue
                t = (rw_[i + 1] - rw_[i - 1]).normalized(); o = rw_[i] - mid; o -= t * o.dot(t); n = Vector((-.401, 0, .916)); o -= n * o.dot(n); o.normalize(); s = (v.co - rw_[i]).dot(o)
                if s < .0014: v.co += o * (.0014 - s)
        if self.name == 'body side and roof': self.lining()
        # At the lower rear corner of the small window the edge is sharp, so the paint beside the strip shades flat.
        if self.name == 'body side and roof':
            self.bm.normal_update()
            for e in self.bm.edges:
                if len(e.link_faces) == 2 and all(abs(v.co.x + 1.25) < .08 and .92 < v.co.z < 1.04 and v.co.y < -.6 for v in e.verts) and e.link_faces[0].normal.dot(e.link_faces[1].normal) < .6: e.smooth = False
        me = bpy.data.meshes.new(self.name); bm.to_mesh(me); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); self.quads = sum(len(f.verts) == 4 for f in bm.faces); self.count = len(bm.faces); o = bpy.data.objects.new(self.name, me)
        if self.name == 'body side and roof': o['solid'] = o['inner'] = 1
        return o
def screen(K, ring, RC, W3, q3):
    """The windscreen: one even surface out to the paint, a rubber strip, a black border and the clear part."""
    import numpy as np
    MID, SL, FN = X((.6, 1.13, 0)), X((-.881, .473, 0)), X((.473, .881, 0)); lay = lambda p: (-(p.y), (p - MID).dot(SL), (p - MID).dot(FN)); T = [(0, 0), (0, 1), (0, 2), (0, 3), (2, 0), (2, 1), (2, 2), (4, 0), (4, 1), (4, 2), (2, 3), (6, 0), (6, 1), (8, 0)]
    row = lambda u, v: [(u / .7) ** i * (v / .45) ** j for i, j in T]; A, b = [], []
    for p in ring:
        # Behind the hood the glass starts deep under the metal.
        u, v, w = lay(p); k = 9; low = max(0, min(1, (.96 - p.z) / .04)); A.append([k * q for q in row(u, v)]); b.append(k * (w - .011 * low))
    for i in range(24):
        for j in range(20):
            p = MID + SL * (-.36 + .036 * j) + X((0, 0, .46 * i / 23)); h = SKIN.ray_cast(p + FN * .5, -FN)[0]
            if h: u, v, w = lay(h); A.append(row(u, v)); b.append(w - .004)
    c = np.linalg.lstsq(np.array(A), np.array(b), rcond=None)[0]; W = lambda u, v: float(np.dot(row(u, v), c)); put = lambda u, v, up=0: MID + SL * v + FN * (W(u, v) + up) + X((0, 0, u))
    err = sorted(abs(W(u, v) - w) * 1000 for u, v, w in map(lay, ring)); print('  windscreen: edge against its surface, mm: middle', round(err[len(err) // 2], 1), 'most', round(err[-1], 1))
    R = [lay(p)[:2] for p in ring]; n = len(R); up_ = [(lambda a, b: abs(b[0] - a[0]) / (math.hypot(b[0] - a[0], b[1] - a[1]) or 1))(R[max(0, i - 3)], R[min(n - 1, i + 3)]) for i in range(n)]
    # The foot ends where the edge turns up into the pillar.
    foot = sorted((q for q, p, k in zip(R, ring, up_) if p.z < .93 and k > .80), key=lambda q: q[0])
    def hood(u):
        for a, b in zip(foot, foot[1:]):
            if a[0] <= u <= b[0]: return a[1] + (b[1] - a[1]) * (u - a[0]) / max(1e-9, b[0] - a[0])
        return foot[0][1] if u < foot[0][0] else foot[-1][1]
    def inset(d, base, calm=4):
        L = []
        for i, (u, v) in enumerate(R):
            a, b = R[max(0, i - 1)], R[min(n - 1, i + 1)]; t = (b[0] - a[0], b[1] - a[1]); l = math.hypot(*t) or 1; L.append([u + t[1] / l * d, v - t[0] / l * d] if 0 < i < n - 1 else [0, v - math.copysign(d, v)])
        L = [[max(0, u), max(v, hood(u) + base)] for u, v in L]
        for _ in range(calm): L = [L[0]] + [[(L[i-1][k] + 2 * L[i][k] + L[i+1][k]) / 4 for k in (0, 1)] for i in range(1, n - 1)] + [L[-1]]
        L[0][0] = L[-1][0] = 0; return L
    sign = 1 if inset(.01, .01)[n // 2][0] < R[n // 2][0] else -1; ic, iw = at(ring, q3(RC)), at(ring, W3)
    def border(d, base, turn):
        """An inner line: d from the roof and the pillar, base above the hood, with one round turn between them."""
        far = inset(sign * d, -9, 6); side = far[ic:n]; k = next(i for i, (u, v) in enumerate(side) if v < hood(u) + base); cu, cv = side[k]; cv = hood(cu) + base
        a = next(i for i in range(k, -1, -1) if math.hypot(side[i][0] - cu, side[i][1] - cv) >= turn); A = side[a]; go = cu - turn; B = [go, hood(go) + base]; ta = [side[a][j] - side[a - 1][j] for j in (0, 1)]; q = math.hypot(*ta); ta = [x / q for x in ta]; e = .004; tb = [-e, hood(go - e) - hood(go)]; q = math.hypot(*tb); tb = [x / q for x in tb]; h = turn * .62
        bow = [[A[j] * (1 - t) ** 3 + 3 * (A[j] + ta[j] * h) * t * (1 - t) ** 2 + 3 * (B[j] - tb[j] * h) * t * t * (1 - t) + B[j] * t ** 3 for j in (0, 1)] for t in (i / 30 for i in range(1, 31))]; bow += [[go * (1 - i / 60), hood(go * (1 - i / 60)) + base] for i in range(1, 61)]
        # Both parts take the places of the outer edge, so the points stand side by side.
        def lay_(P_, i0, i1):
            sp = [0]; [sp.append(sp[-1] + math.dist(x, y)) for x, y in zip(P_, P_[1:])]; sr = [0]; [sr.append(sr[-1] + math.dist(R[i], R[i + 1])) for i in range(i0, i1)]
            return [[float(np.interp(x / sr[-1] * sp[-1], sp, [p[j] for p in P_])) for j in (0, 1)] for x in sr]
        out = far[:ic] + lay_(side[:a + 1], ic, iw) + lay_([A] + bow, iw, n - 1)[1:]; out[0][0] = out[-1][0] = 0; return out
    r1, r2, r0 = border(.006, .024, .045), border(.021, .078, .062), border(.0032, .019, .045); N = [(0, ic, 8), (ic, iw, 7), (iw, n - 1, 8)]; ih = at(ring, (.851, .899, .685)); NS = [(0, ic, 5), (ic, iw, 9), (iw, ih, 4), (ih, n - 1, 8)]
    json.dump({'ring': [[p.x, p.z, -p.y] for p in ring], 'glass': [[q.x, q.z, -q.y] for q in (put(u, v) for u, v in r1)], 'clear': [[q.x, q.z, -q.y] for q in (put(u, v) for u, v in r2)], 'middle': [[q.x, q.z, 0] for q in (put(0, -.42 + .02 * i) for i in range(43))]}, open(BOX + '/screen.json', 'w'))
    def curve(L, up=0, own=None, N=N): return [([put(u, v, up) for u, v in L[a:b + 1]] if own is None else own[a:b + 1], k) for a, b, k in N]
    # All rings take the places of the outer ring, so their points stand side by side.
    def P(q, N=N, bend=.3): return [p for i, ((a, b, k), (l, _)) in enumerate(zip(N, q)) for p in pick(l, places(ring[a:b + 1], k * K, bend if N is not NS else .03 if i != 2 else .12))[(1 if i else 0):]]
    outer = P(curve(None, own=ring, N=NS), NS); a1, a2, a3 = P(curve(r1, .0035, N=NS), NS), P(curve(r1, N=NS), NS), P(curve(r2)); g2 = P(curve(r0, -.0008)); out = []
    def strip(name, rows, shut=False):
        bm = bmesh.new(); V = [[bm.verts.new(p) for p in r] for r in rows]; m = len(rows)
        for r in range(m if shut else m - 1):
            for i in range(len(rows[0]) - 1): bm.faces.new((V[r][i], V[r][i + 1], V[(r + 1) % m][i + 1], V[(r + 1) % m][i]))
        return bm, V
    # The rubber: a closed bar that leans from the paint to the glass.
    deep = lambda L, d: [p - FN * d for p in L]
    under = [o + (o - q).normalized() * .003 - FN * .0012 for o, q in zip(outer, a2)]
    bm, V = strip('seal', [under, [p + FN * .0012 for p in outer], [o.lerp(q, .22) + FN * .0022 for o, q in zip(outer, a1)], [o.lerp(q, .82) + FN * .0008 for o, q in zip(outer, a1)], a2, deep(a2, .006), deep(under, .005)], True)
    def finish(bm, name, mats=None):
        for v in bm.verts:
            if abs(v.co.y) < 1e-3: v.co.y = 0
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); return bpy.data.objects.new(name, me)
    bm.normal_update(); up = [f for f in bm.faces if f.normal.dot(FN) > .3 or f.normal.dot(FN) < -.3]; seal = finish(bm, 'windscreen seal'); out.append(seal)
    # The pane: a black border and a clear middle in one piece of glass.
    bm = bmesh.new(); g1 = [bm.verts.new(p - FN * .0005) for p in g2]; mid = [put(*[(x + y) / 2 for x, y in zip(p, q)]) for p, q in zip(r0, r2)]; gm = [bm.verts.new(p - FN * .0005) for p in P([(mid[a:b + 1], k) for a, b, k in N])]
    A3 = [p - FN * .0005 for p in a3]; nt, ns = 8 * K, 7 * K; tp = A3[:nt + 1]; sd = A3[nt:nt + ns + 1]; bt = A3[nt + ns:][::-1]; uv = [lay(p)[:2] for p in A3]; G = {}
    for i in range(nt + 1):
        for j in range(ns + 1):
            u, v = i / nt, j / ns
            if j == 0: q = lay(tp[i])[:2]
            elif j == ns: q = lay(bt[i])[:2]
            elif i == nt: q = lay(sd[j])[:2]
            else:
                l0 = (0, lay(tp[0])[1] * (1 - v) + lay(bt[0])[1] * v); t, b2, r = lay(tp[i]), lay(bt[i]), lay(sd[j]); c0, c1, c2, c3 = lay(tp[0]), lay(tp[-1]), lay(bt[0]), lay(bt[-1]); q = [(1 - v) * t[k] + v * b2[k] + (1 - u) * l0[k] + u * r[k] - ((1 - u) * (1 - v) * c0[k] + u * (1 - v) * c1[k] + (1 - u) * v * c2[k] + u * v * c3[k]) for k in (0, 1)]
            G[i, j] = bm.verts.new(put(max(0, q[0]) if i else 0, q[1], -.0005))
    for i in range(nt):
        for j in range(ns): bm.faces.new((G[i, j], G[i + 1, j], G[i + 1, j + 1], G[i, j + 1]))
    edge = [G[i, 0] for i in range(nt + 1)] + [G[nt, j] for j in range(1, ns + 1)] + [G[i, ns] for i in range(nt - 1, -1, -1)]
    for a, b in ((g1, gm), (gm, edge)):
        for i in range(len(edge) - 1): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i])).material_index = 1
    o = finish(bm, 'windscreen'); out.append(o)
    if sum(q.normal.dot(FN) * q.area for q in o.data.polygons) < 0: o.data.flip_normals()
    o['two coats'] = 1; seal['solid'] = 1; return out
FLOOR = {}
def rearscreen(K, ring, c1, c2, cm):
    """The rear window: one even surface, a rubber strip, a black border, a clear part and the lines of the heater."""
    import numpy as np
    MID, SL, FN = X((-1.45, 1.19, 0)), X((-.916, -.401, 0)), X((-.401, .916, 0)); lay = lambda p: (-(p.y), (p - MID).dot(SL), (p - MID).dot(FN)); T = [(0, 0), (0, 1), (0, 2), (0, 3), (2, 0), (2, 1), (2, 2), (4, 0), (4, 1), (4, 2), (2, 3), (6, 0)]; row = lambda u, v: [(u / .65) ** i * (v / .42) ** j for i, j in T]; A, b = [], []
    for p in ring: u, v, w = lay(p); A.append([6 * q for q in row(u, v)]); b.append(6 * (w - .0022))
    for i in range(20):
        for j in range(16):
            p = MID + SL * (-.30 + .038 * j) + X((0, 0, .44 * i / 19)); h = SKIN.ray_cast(p + FN * .5, -FN)[0]
            if h: u, v, w = lay(h); A.append(row(u, v)); b.append(w - .003)
    c = np.linalg.lstsq(np.array(A), np.array(b), rcond=None)[0]; W = lambda u, v: float(np.dot(row(u, v), c)); put = lambda u, v, up=0: MID + SL * v + FN * (W(u, v) + up) + X((0, 0, u)); err = sorted(abs(W(u, v) - w) * 1000 for u, v, w in map(lay, ring)); print('  rear window: edge against its surface, mm: middle', round(err[len(err) // 2], 1), 'most', round(err[-1], 1))
    R = [lay(p)[:2] for p in ring]; n = len(R)
    def inset(d, calm):
        L = []
        for i, (u, v) in enumerate(R):
            a, e = R[max(0, i - 1)], R[min(n - 1, i + 1)]; t = (e[0] - a[0], e[1] - a[1]); l = math.hypot(*t) or 1; m = (t[1] / l, -t[0] / l); m = m if m[0] * -u + m[1] * -v > 0 else (-m[0], -m[1]); L.append([u + m[0] * d, v + m[1] * d] if 0 < i < n - 1 else [0, v - math.copysign(d, v)])
        for _ in range(calm): L = [L[0]] + [[(L[i - 1][k] + 2 * L[i][k] + L[i + 1][k]) / 4 for k in (0, 1)] for i in range(1, n - 1)] + [L[-1]]
        L[0][0] = L[-1][0] = 0; return L
    r1, r2 = inset(.0065, 3), inset(.034, 12); NS = [(0, c1, 5, BEND), (c1, cm, 6, 0), (cm, c2, 2, 0), (c2, n - 1, 6, BEND)]; N = [(0, c1, 6, .1), (c1, c2, 6, .1), (c2, n - 1, 6, .1)]
    def P(L, N): return [p for i, (a, e, k, bend) in enumerate(N) for p in pick(L[a:e + 1], places(ring[a:e + 1], k * K, bend))[(1 if i else 0):]]
    at3 = lambda L, up=0: [put(u, v, up) for u, v in L]; outer = P(ring, NS); a1, a2 = P(at3(r1, .0022), NS), P(at3(r1), NS); deep = lambda L, d: [p - FN * d for p in L]
    under = [o + (o - q).normalized() * .003 - FN * .0012 for o, q in zip(outer, a2)]; bm = bmesh.new(); rows = [[bm.verts.new(p) for p in l] for l in (under, [p + FN * .0006 for p in outer], [o.lerp(q, .5) + FN * .0016 for o, q in zip(outer, a1)], a2, deep(a2, .006), deep(under, .005))]
    for r in range(6):
        for i in range(len(outer) - 1): bm.faces.new((rows[r][i], rows[r][i + 1], rows[(r + 1) % 6][i + 1], rows[(r + 1) % 6][i]))
    def finish(bm, name):
        for v in bm.verts:
            if abs(v.co.y) < 1e-3: v.co.y = 0
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); return bpy.data.objects.new(name, me)
    seal = finish(bm, 'rear window seal'); seal['solid'] = 1; bm = bmesh.new(); low = -.0005; r0 = inset(.0036, 3); g1, gm, A3 = (P(at3(L, d), N) for L, d in ((r0, low - .0008), ([[(x + y) / 2 for x, y in zip(p, q)] for p, q in zip(r0, r2)], low), (r2, low))); nt = ns = 6 * K; q3_ = [lay(p)[:2] for p in A3]; tp, sd, bt = q3_[:nt + 1], q3_[nt:nt + ns + 1], q3_[nt + ns:][::-1]; G = {}
    for i in range(nt + 1):
        for j in range(ns + 1):
            u, v = i / nt, j / ns; l0 = (0, tp[0][1] * (1 - v) + bt[0][1] * v)
            q = tp[i] if j == 0 else bt[i] if j == ns else sd[j] if i == nt else [(1 - v) * tp[i][k] + v * bt[i][k] + (1 - u) * l0[k] + u * sd[j][k] - ((1 - u) * (1 - v) * tp[0][k] + u * (1 - v) * tp[-1][k] + (1 - u) * v * bt[0][k] + u * v * bt[-1][k]) for k in (0, 1)]
            G[i, j] = bm.verts.new(put(max(0, q[0]) if i else 0, q[1], low))
    for i in range(nt):
        for j in range(ns): bm.faces.new((G[i, j], G[i + 1, j], G[i + 1, j + 1], G[i, j + 1]))
    edge = [G[i, 0] for i in range(nt + 1)] + [G[nt, j] for j in range(1, ns + 1)] + [G[i, ns] for i in range(nt - 1, -1, -1)]; g1, gm = [bm.verts.new(p) for p in g1], [bm.verts.new(p) for p in gm]
    for a, e in ((g1, gm), (gm, edge)):
        for i in range(len(edge) - 1): bm.faces.new((a[i], a[i + 1], e[i + 1], e[i])).material_index = 1
    o = finish(bm, 'rear window'); o['two coats'] = 1
    if sum(q.normal.dot(FN) * q.area for q in o.data.polygons) < 0: o.data.flip_normals()
    HEATER.update(put=put, clear=r2, normal=FN); return [seal, o]
HEATER = {}
def heater(K):
    """Thirteen thin lines on the inner face of the glass, and a bar at each end that feeds them. Small levels leave them out."""
    if K < 2: return []
    put, L = HEATER['put'], HEATER['clear']; sh = Shell(TAIL); v0, v1 = min(q[1] for q in L), max(q[1] for q in L); brown = '4864552'
    def wide(v): return max((a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) for a, b in zip(L, L[1:]) if min(a[1], b[1]) <= v <= max(a[1], b[1]) and abs(b[1] - a[1]) > 1e-9), default=0)
    def ribbon(pts, half, across):
        rings = [[put(u + across[0] * s * half, v + across[1] * s * half, d) for s, d in ((-1, -.0047), (1, -.0047), (1, -.0051), (-1, -.0051))] for u, v in pts]
        for q in rings:
            for p in q:
                if abs(p.y) < 1e-6: p.y = 0
        for a, b in zip(rings, rings[1:]):
            for j in range(4): sh.face([a[j], a[(j + 1) % 4], b[(j + 1) % 4], b[j]], [(0, 0)] * 4, brown)
        sh.face(rings[-1], [(0, 0)] * 4, brown)
        if pts[0][0] > 1e-6: sh.face(rings[0], [(0, 0)] * 4, brown)
    V = [v0 + .035 + (v1 - v0 - .075) * i / 12 for i in range(13)]; ns = 4 * K
    # Each line keeps one height over the road, so it runs level from side to side. The bent glass takes it to a new place at each step.
    def level(u, v):
        want = put(0, v).z; lo, hi = v - .34, v + .34
        for _ in range(26):
            m = (lo + hi) / 2
            if (put(u, m).z - want) * (put(u, hi).z - want) > 0: hi = m
            else: lo = m
        return (lo + hi) / 2
    ends_ = []
    for v in V:
        e = .5
        for _ in range(8): e = wide(max(v0 + .001, min(v1 - .001, level(e, v)))) + .004
        ends_.append((e, level(e, v))); ribbon([(e * i / ns, level(e * i / ns, v)) for i in range(ns + 1)], .0009, (0, 1))
    a_, b_ = ends_[0][1], ends_[-1][1]; ribbon([(wide(a_ + (b_ - a_) * i / 16) + .0025, a_ + (b_ - a_) * i / 16) for i in range(17)], .0028, (1, 0)); return [sh.done('rear window heater', {brown: (.29, .22, .16)})]
def rear_plate():
    """Two plates on the floor of the recess: a short one and a long one. The car shows one of them."""
    x0, x1, z0, z1 = FLOOR['at']; out = []; on = lambda y, z, h: Vector((x0 + (x1 - x0) * (z - z0) / (z1 - z0) + .019 - h, y, z)); mid = (z0 + z1) / 2; lo, hi = min(q[1] for q in FLOOR['side']), max(q[1] for q in FLOOR['side'])
    for name, coat, w, t in (('rear plate', 'plateS', .1525, .076), ('rear plate long', 'plateL', .26, .055)):
        sh = Shell(TAIL); c = [(w, mid - t), (-w, mid - t), (-w, mid + t), (w, mid + t)]; f, k = [on(*q, .0050) for q in c], [on(*q, .0020) for q in c]; rim = [(.5, .995)] * 4
        sh.face(f, [(0, 0), (1, 0), (1, 1), (0, 1)], coat); sh.face(k[::-1], rim, coat)
        for i in range(4): sh.face([f[i], k[i], k[(i + 1) % 4], f[(i + 1) % 4]], rim, coat)
        o = sh.done(name, {coat: (.72, .72, .68)}); o['whole'] = 1; out.append(o); print('  plate', name, 'room at the side mm', round(1000 * (min(q[0] for q in FLOOR['side'] if mid - t - .004 < q[1] < mid + t + .004 and q[0] > .1) - w), 1), 'below', round(1000 * (mid - t - lo), 1), 'above', round(1000 * (hi - mid - t), 1))
    return out
def build(K):
    out = []; A = ARC; seg = cut
    p = Panel('hood', K); c = free(A['hoodFront'][0], A['hoodRear'][0]); out.append(p.patch([(A['hoodFront'], 8)], [(A['hoodSide'], 12)], [(A['hoodRear'], 8)], [(c, 12)]).done())
    HR = A['hoodRear'][-1]; N1 = A['doorFront'][0]; W3 = (W0.x, W0.z, -W0.y); wp = A['tip']; wr = cut('screen', W3, (.851, .899, .685)); M = A['hoodSide'][at(A['hoodSide'], (1.12, .87, .72))]; Kp = A['hoodSide'][at(A['hoodSide'], (1.52, .8, .7))]; q3 = lambda v: (v.x, v.z, -v.y)
    N2 = A['doorFront'][at(A['doorFront'], (.8, .56, .84))]; a1 = A['archFront'][at(A['archFront'], (1.061, .547, .85))]; Q = A['archFront'][-1]; L2 = A['wingBumper'][-1]; hs = A['hoodSide']
    p = Panel('wing', K); f12 = free(N2, a1); f1m = free(a1, M); fqk = free(Q, Kp)
    p.patch([(A['wingFoot'], 6)], [(cut('archFront', 0, q3(a1)), 5)], [(f12, 6)], [(cut('doorFront', -1, q3(N2)), 5)])
    p.patch([(f12, 6)], [(f1m, 4)], [(wp, 1), (wr[:-1] + [HR], 2), (cut(hs, -1, q3(M)), 3)], [(cut('doorFront', q3(N2), 0), 4)])
    p.patch([(cut('archFront', q3(a1), -1), 6)], [(fqk, 4)], [(cut(hs, q3(M), q3(Kp)), 6)], [(f1m, 4)])
    p.patch([(A['wingBumper'], 4)], [(A['lampSide'], 4)], [(cut(hs, q3(Kp), 0), 4)], [(fqk, 4)]); out.append(p.done())
    up = lambda n: A[n][::-1]
    out.append(Panel('front door', K).patch([(A['footFront'], 12)], [(up('seamB'), 9)], [(A['beltFront'], 12)], [(cut('doorFront', -1, q3(N2)), 5), (cut('doorFront', q3(N2), 0), 4)]).done())
    out.append(Panel('rear door', K).patch([(A['footRear'], 8)], [(up('doorRear'), 9)], [(A['beltRear'], 8)], [(up('seamB'), 9)]).done())
    # The body side: rear wing, pillars and roof in one piece.
    p = Panel('body side and roof', K); dr = A['doorRear']; J = dr[at(dr, (-1.215, .69, .85))]; a = A['archRear'][at(A['archRear'], (-1.225, .64, .85))]; AR = A['archRear'][-1]; drip = A['drip']; G = drip[at(drip, (-1.268, 1.022, .72))]; RW2 = A['lidSide'][-1]; rw = A['rearWindow']; RW2w = rw[at(rw, q3(RW2))]; DT = A['ditch']; RW1 = DT[-1]; S2 = drip[at(drip, (-.96, 1.297, .568))]
    aj = free(a, J); arR = free(AR, RW2w); RM = rw[at(rw, (-1.49, 1.081, .664))]; gR = free(G, RM); plain = lambda l, n: [l[0].copy()] + pick(l, places(l, n * K, 0))[1:-1] + [l[-1].copy()]; rlow = plain(loop(rw, q3(RM), q3(RW2)), 4); s2 = free(S2, RW1)
    p.patch([(cut('archRear', 0, q3(a)), 6)], [(aj, 1)], [(cut(dr, -1, q3(J)), 6)], [(up('stripFoot'), 1)])
    p.patch([(cut('archRear', q3(a), -1), 6)], [(arR, 8)], [(gR, 2), (rlow, 0)], [(aj, 1), (cut(dr, q3(J), 0), 5), (cut(drip, 0, q3(G)), 2)])
    LB = A['bumperRear'][at(A['bumperRear'], (-1.955, .634, .81))]; tl = A['tail']; low = tl[at(tl, (-1.96, .735, .81))]; LT = A['lidSide'][0]; lt = tl[at(tl, q3(LT))]; tail = loop(tl, q3(low), q3(lt)); tail = tail[:-1] + [LT]
    p.patch([(cut('bumperRear', 0, q3(LB)), 5)], [([LB, low], 1), (tail, 7)], [([RW2w] + up('lidSide')[1:], 5)], [(arR, 8)])
    SB = A['bumperRear'][at(A['bumperRear'], (-2.18, .638, .577))]; SL = tl[at(tl, (-2.18, .722, .577))]; seam_ = [SB.copy()] + [SKIN.find_nearest(SB.lerp(SL, i / 16))[0] for i in range(1, 16)] + [SL.copy()]; ARC['lidFoot'] = seam_; p.patch([(cut('bumperRear', q3(LB), q3(SB)), 3)], [(seam_, 1)], [(loop(tl, q3(low), q3(SL)), 3)], [([LB, low], 1)])
    rl = plain(loop(rw, q3(RM), q3(RW1)), 6); p.patch([(gR, 2)], [(rl, 0)], [(s2, 2)], [(cut(drip, q3(G), q3(S2)), 6)])
    sr = A['sunroof']; sc = A['screen']; RC = DT[0]; S1 = drip[at(drip, (.105, 1.30, .569))]; H1 = sr[at(sr, (-.026, 1.367, .357))]; H2 = sr[at(sr, (-.405, 1.384, .358))]
    # The roof is three grids by three with the sunroof in the middle one. All its lines run straight to the glass and to the dark strip.
    Fs = sc[at(sc, (.2, 1.343, .366))]; Rs = rw[at(rw, (-1.059, 1.348, .360))]; Y1, Y2 = (min(DT, key=lambda q: abs(q.x - h.x)) for h in (H1, H2)); rs = free(RC, S1); fh, hy1, hy2, hr = plan(Fs, H1), plan(H1, Y1), plan(H2, Y2), plan(H2, Rs); d1, d2, d3 = cut(DT, 0, q3(Y1)), cut(DT, q3(Y1), q3(Y2)), cut(DT, q3(Y2), -1)
    p.patch([(cut(sc, 0, q3(Fs)), 5)], [(fh, 2)], [(cut(sr, 0, q3(H1)), 5)], [(free(sc[0], sr[0]), 2)])
    p.patch([(cut(sc, q3(Fs), q3(RC)), 1)], [(d1, 2)], [(hy1, 1)], [(fh, 2)])
    p.patch([(hy1, 1)], [(d2, 5)], [(hy2, 1)], [(cut(sr, q3(H1), q3(H2)), 5)])
    p.patch([(cut(sr, -1, q3(H2)), 5)], [(hr, 7)], [(cut(rw, 0, q3(Rs)), 5)], [(free(sr[-1], rw[0]), 7)])
    p.patch([(hy2, 1)], [(d3, 7)], [(cut(rw, q3(Rs), q3(RW1)), 1)], [(hr, 7)])
    dl = side([(d1, 2), (d2, 5), (d3, 7)], K); p.keep += [q.copy() for q in dl]; p.patch([(dl, 0)], [(s2[::-1], 2)], [(beside(cut(drip, q3(S1), q3(S2)), dl), 0)], [(rs, 2)])
    Wp = sc[at(sc, W3)]; ps_ = even(cut(sc, q3(RC), W3), 9 * K); p.patch([(rs, 2)], [(beside(cut(drip, q3(S1), -1), ps_), 0)], [([Wp] + A['tip'][::-1][1:-1] + [drip[-1]], 2)], [(ps_, 0)], own=.0045); out.append(p.done())
    out.append(Panel('rear bumper', K, gap=.0024).patch([(A['rearFoot'], 12)], [(free(A['rearFoot'][-1], A['bumperRear'][-1]), 7)], [(A['bumperRear'], 12)], [([A['rearFoot'][0]] + up('rearArchEnd'), 7)]).done())
    fold = [SKIN.find_nearest(X((-2.16, .985 - .01 * t * t, .613 * t)))[0] for t in (i / 30 for i in range(31))]; fold[-1] = A['lidSide'][at(A['lidSide'], (-2.13, .975, .613))]; fe = q3(fold[-1]); T2 = tl[at(tl, (-2.18, .868, .322))]; bay = [q for q in A['bay'] if q.z > .871]; bm0 = SKIN.find_nearest(X((-2.187, .872, 0)))[0]; bm0.y = 0; fold[0].y = 0
    b = A['bay']; BT = b[at(b, q3(BAY_T))]; bt2 = string(BT, T2)
    # The upper edge of the plate recess is one flat arc across the car.
    crown = [bm0.copy()] + [(lambda q: Vector((q.x, BT.y * i / 24, q.z)))(SKIN.find_nearest(Vector((bm0.x + (BT.x - bm0.x) * (i / 24) ** 2, BT.y * i / 24, bm0.z + (BT.z - bm0.z) * (i / 24) ** 2)))[0]) for i in range(1, 24)] + [BT.copy()]
    # One column lies between the recess and the lamp. Every line across the lid runs straight to it.
    low_ = side([(crown, 3), ([BT, T2], 0), (loop(tl, q3(T2), q3(lt))[:-1] + [LT], 3)], K); F_ = beside(fold, low_); G_ = beside(cut(rw, -1, q3(RW2)), F_)
    p = Panel('boot lid', K, gap=.0018); p.patch([(G_, 0)], [([RW2w] + cut('lidSide', -1, fe)[1:], 4)], [(F_, 0)], [(free(rw[-1], fold[0]), 4)])
    p.patch([(F_, 0)], [(cut('lidSide', fe, 0), 2)], [(low_, 0)], [(free(fold[0], bm0), 2)])
    b = A['bay']; k0 = at(b, (-2.2, BAY_B.z, 0)); BT = b[at(b, q3(BAY_T))]; BB = b[at(b, q3(BAY_B))]; bl = b[k0].copy(); bl.y = 0; LI = min(tl, key=lambda q: q.z - q.y); mid = A['bumperRear'][-1]
    p.patch([([BB, LI], 0)], [(loop(tl, q3(LI), q3(T2)), 4)], [([BT, T2], 0)], [(loop(b, q3(BB), q3(BT)), 4)], own='raw')
    foot_ = side([(loop(b, q3(bl), q3(BB)), 3), ([BB, LI], 0), (loop(tl, q3(LI), q3(SL)), 2)], K); p.patch([(beside(cut('bumperRear', -1, q3(SB)), foot_), 0)], [(seam_, 1)], [(foot_, 0)], [(string(mid, bl), 1)], own='raw')
    B0 = even(crown, 3 * K) + even(loop(b, q3(BB), q3(BT)), 4 * K)[::-1][1:] + even(loop(b, q3(bl), q3(BB)), 3 * K)[::-1][1:]; FLOOR['rim'] = B0; FLOOR['corner'] = (BB, LI); nb = len(B0) - 1; x0, x1, z0, z1 = B0[0].x, B0[-1].x, B0[0].z, B0[-1].z
    def deeper(d, h, s):
        l = [[q.y, q.z] for q in B0]; o = []
        for i in range(nb + 1):
            a_, c_ = l[max(0, i - 1)], l[min(nb, i + 1)]; t = (c_[0] - a_[0], c_[1] - a_[1]); e = math.hypot(*t) or 1; n_ = (t[1] / e, -t[0] / e); n_ = n_ if n_[0] * (0 - l[i][0]) + n_[1] * ((z0 + z1) / 2 - l[i][1]) > 0 else (-n_[0], -n_[1]); o.append([l[i][0] + n_[0] * d, l[i][1] + n_[1] * d] if 0 < i < nb else [0, l[i][1] + math.copysign(d, (z0 + z1) / 2 - l[i][1])])
        for _ in range(round(d * 400)): o = [o[0]] + [[(o[i - 1][k] + 2 * o[i][k] + o[i + 1][k]) / 4 for k in (0, 1)] for i in range(1, nb)] + [o[-1]]
        o[0][0] = o[-1][0] = 0
        # The floor is one flat sheet that leans with the lid.
        return [Vector((q.x + ((x0 + (x1 - x0) * (z - z0) / (z1 - z0)) - q.x) * s + h, y, z)) for q, (y, z) in zip(B0, o)]
    rows = [B0] + [deeper(*q) for q in (((.0021, .0004, 0), (.0042, .0018, .04), (.0056, .0040, .1), (.0062, .0065, .2), (.0070, .0120, .5), (.0080, .0165, .82), (.0090, .0184, .95), (.010, .0190, 1)) if K > 1 else ((.003, .008, .3), (.010, .019, 1)))]
    for a_, c_ in zip(rows, rows[1:]): p.patch([(a_, 0)], [([a_[-1], c_[-1]], 0)], [(c_, 0)], [([a_[0], c_[0]], 0)], own='raw')
    fl = rows[-1]; h3, h4 = 3 * K, 4 * K; p.patch([(fl[h3 + h4:][::-1], 0)], [(fl[h3:h3 + h4 + 1][::-1], 0)], [(fl[:h3 + 1], 0)], [([fl[-1].lerp(fl[0], i / h4) for i in range(h4 + 1)], 0)], own='raw'); FLOOR['at'] = (x0, x1, z0, z1); FLOOR['side'] = [(-q.y, q.z) for q in fl]; out.append(p.done(calm=12))
    # The nose.
    lf = A['lampFoot']; TT = lf[at(lf, (1.9, .59, .66))]; O1, O2 = A['slotEnd'][0], A['slotEnd'][-1]; I1, I2 = A['mouthEnd'][0], A['mouthEnd'][-1]; ff = A['frontFoot']; F1 = ff[at(ff, (2.0, .24, .53))]; ps = A['panelSeam']; Li = lf[0]
    p = Panel('front bumper', K); g1, g2, g3, g4 = free(O1, TT), free(I1, O2), free(F1, I2), None
    p.patch([(A['slotTop'], 9)], [(g1, 3)], [(ps[:-1] + [Li], 4), (cut(lf, 0, q3(TT)), 5)], [(free(A['slotTop'][0], ps[0]), 3)])
    p.patch([(A['mouthTop'], 9)], [(g2, 1)], [(A['slotFoot'], 9)], [(free(A['mouthTop'][0], A['slotFoot'][0]), 1)])
    p.patch([(cut(ff, 0, q3(F1)), 9)], [(g3, 1)], [(A['mouthFoot'], 9)], [(free(ff[0], A['mouthFoot'][0]), 1)])
    p.patch([(cut(ff, q3(F1), -1), 7)], [([ff[-1]] + up('frontArchEnd'), 8)], [(cut(lf, q3(TT), -1), 3), (up('wingBumper'), 4)], [(g3, 1), (up('mouthEnd'), 2), (g2, 1), (up('slotEnd'), 1), (g1, 3)]); out.append(p.done(calm=12))
    # The strips round the grille lie straight between their edges. The old skin has a step there.
    straight_ = lambda a, b: [a.lerp(b, i / 24) for i in range(25)]
    bd = A['band']; Kt = bd[at(bd, (2.05, .66, .333))]; Kb = bd[at(bd, (2.05, .585, .31))]; hf = A['hoodFront']; HL = hf[at(hf, q3(A['lampInner'][-1]))]; ln = [Li] + A['lampInner'][1:-1] + [HL]; ix, iy = at(bd, (2.05, .66, .333)), at(bd, (2.05, .585, .31)); bt0, bb0 = bd[0], bd[-1]
    # The far level needs more steps here, or the paint cuts through the chrome band.
    n5, n2 = (10, 5) if K == 1 else (5, 2)
    p = Panel('grille panel', K, gap=.0006); p.patch([(bd[:ix + 1], n5)], [(straight_(Kt, HL), 1)], [(cut(hf, 0, q3(HL)), n5)], [(straight_(bt0, hf[0]), 1)], own='raw')
    p.patch([(straight_(Kb, Li), 1)], [(ln, n2)], [(straight_(Kt, HL), 1)], [(bd[ix:iy + 1][::-1], n2)], own='raw')
    p.patch([(ps[:-1] + [Li], n5)], [(straight_(Kb, Li)[::-1], 1)], [(bd[iy:][::-1], n5)], [(straight_(ps[0], bb0), 1)], own='raw'); out.append(p.done(calm=6))
    out.append(Panel('sill', K).patch([(A['sillFoot'], 24)], [([A['sillFoot'][-1], A['sillTop'][-1]], 2)], [(A['sillTop'], 24)], [([A['sillFoot'][0], A['sillTop'][0]], 2)]).done(calm=4))
    # Glass lies a little deeper than the metal, inside its rubber.
    g = dict(thick=.004, gap=.009, lift=-.006)
    out += screen(K, sc, RC, W3, q3)
    out += rearscreen(K, rw, at(rw, q3(RW1)), at(rw, q3(RW2)), at(rw, q3(RM)))
    g = dict(thick=.004, gap=.0005, lift=-.004)
    for name, l, (a, b2, c2, d), n, m in (('front door glass', PANE[0], ((.497, .913, .76), (-.208, .927, .76), (-.297, 1.322, .56), (.478, 1.0525, .69)), 8, 4), ('rear door glass', PANE[1], ((-.379, .931, .77), (-1.009, .95, .77), (-1.024, 1.2465, .6), (-.42, 1.323, .56)), 7, 4), ('quarter glass', PANE[2], ((-1.034, .951, .77), (-1.246, .9545, .77), (-1.152, 1.139, .68), (-1.068, 1.211, .63)), 2, 3)):
        out.append(Panel(name, K, **g).patch([(loop(l, a, b2), n)], [(loop(l, b2, c2), m)], [(loop(l, d, c2), n)], [(loop(l, a, d), m)]).done())
    return out
