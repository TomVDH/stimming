"""Bakes OSM buildings into route coordinates: buildings.bin, 8 bytes each, in the toy folder; route.json gains bs.

Reads raw/grid.npz and raw/osm/buildings (osm.py). Each record: s along the line (u16, steps of bs metres), t out from it (u16, decimetres),
across and along the ridge (quarter metres), height (quarter metres, 0 unknown), ridge heading (0 to pi in 256 steps).
The city round the terminus keeps its bigger blocks; elsewhere a share survives, so the land leads.
config.buildings: {city: route metres the terminus city reaches (5500), target: most records kept (15000),
cities: more cities along the line, [from, to, most kept] in route metres}.
A city's extra blocks follow the line's records; route.json gains cities ([from, to] each) and cityAt (their first record).
"""
import json, math, random
import numpy as np
from common import load, local
from osmread import elements

cfg, bake, raw, toy = load()
en, ll = local(cfg)
g = np.load(raw / 'grid.npz'); pe, pn, tj, ss, L = g['pe'], g['pn'], g['tj'], g['ss'], float(g['L'])
NS, NT = pe.shape
B = cfg.get('buildings', {})
cx, cy, L1, L2, ang, H = [], [], [], [], [], []
for e in elements(raw, 'buildings'):
    if e['type'] != 'way' or 'geometry' not in e or len(e['geometry']) < 4: continue
    x, y = en(np.array([p['lat'] for p in e['geometry']]), np.array([p['lon'] for p in e['geometry']]))
    x, y = np.asarray(x)[:-1], np.asarray(y)[:-1]
    mx, my = x.mean(), y.mean()
    # The long axis from the footprint's second moments.
    w, v = np.linalg.eigh(np.cov(np.stack([x - mx, y - my])))
    a = v[:, 1]
    u = (x - mx) * a[0] + (y - my) * a[1]; q = -(x - mx) * a[1] + (y - my) * a[0]
    t = e.get('tags', {}); h = 0.0
    try: h = float(str(t.get('height', '')).replace(',', '.').split()[0])
    except (ValueError, IndexError):
        try: h = float(t.get('building:levels')) * 3.0 + 1.5
        except (TypeError, ValueError): h = 0.0
    cx.append(mx); cy.append(my); L1.append(u.max() - u.min()); L2.append(q.max() - q.min()); ang.append(math.atan2(a[1], a[0])); H.append(h)
cx, cy, L1, L2, ang, H = map(np.array, (cx, cy, L1, L2, ang, H))
print('buildings', len(cx), 'with a mapped height', int((H > 0).sum()), flush=True)
# Without a mapped height: the roof (surface model) less the ground, the median of five points on the footprint.
if cfg.get('surfaces'):
    import dem
    off = [(0, 0), (0.25, 0), (-0.25, 0), (0, 0.25), (0, -0.25)]
    ca, sa = np.cos(ang), np.sin(ang)
    px = np.stack([cx + u * L1 * ca - v * L2 * sa for u, v in off], 1); py = np.stack([cy + u * L1 * sa + v * L2 * ca for u, v in off], 1)
    la, lo = ll(px.ravel(), py.ravel()); la, lo = np.asarray(la), np.asarray(lo)
    roof = dem.sample(cfg, raw, la, lo, 4, cfg['surfaces']).reshape(px.shape)
    g4 = dem.sample(cfg, raw, la, lo, 4).reshape(px.shape); g25 = dem.sample(cfg, raw, la, lo, 25).reshape(px.shape)
    ground = np.where(np.isnan(g4), g25, g4)
    with np.errstate(all='ignore'):
        h = np.nanmedian(roof, 1) - np.nanmedian(ground, 1)
    h = np.where(np.isfinite(h) & (h > 2.0), np.minimum(h, 63.0), 0.0)
    print('surface heights for', int(((H <= 0) & (h > 0)).sum()), 'more; median', round(float(np.median(h[h > 0])), 1) if (h > 0).any() else None, 'm', flush=True)
    H = np.where(H > 0, H, h)
# Inverse map: grid index (i, j) whose point lands on the building.
def fwd(i, j):
    i = np.clip(i, 0, NS - 1.001); j = np.clip(j, 0, NT - 1.001)
    i0 = np.floor(i).astype(int); j0 = np.floor(j).astype(int); fi = i - i0; fj = j - j0
    f = lambda A: A[i0, j0] * (1 - fi) * (1 - fj) + A[i0 + 1, j0] * fi * (1 - fj) + A[i0, j0 + 1] * (1 - fi) * fj + A[i0 + 1, j0 + 1] * fi * fj
    return f(pe), f(pn)
# Seed from the nearest of a coarse grid of samples (the band out to 6 km).
jmax = int(np.searchsorted(tj, 6000)) + 1
si, sj = np.meshgrid(np.arange(0, NS, 8), np.arange(0, jmax, 4), indexing='ij')
se, sn = pe[si, sj].ravel(), pn[si, sj].ravel()
from scipy.spatial import cKDTree
_, m = cKDTree(np.stack([se, sn], 1)).query(np.stack([cx, cy], 1))
I = si.ravel()[m].astype(float); J = sj.ravel()[m].astype(float)
for it in range(8):
    e0, n0 = fwd(I, J); e1, n1 = fwd(I + 0.5, J); e2, n2 = fwd(I, J + 0.5)
    a11, a21, a12, a22 = (e1 - e0) / 0.5, (n1 - n0) / 0.5, (e2 - e0) / 0.5, (n2 - n0) / 0.5
    det = a11 * a22 - a12 * a21; det = np.where(np.abs(det) < 1e-9, 1e-9, det)
    rx, ry = cx - e0, cy - n0
    I = I + (a22 * rx - a12 * ry) / det; J = J + (-a21 * rx + a11 * ry) / det
e0, n0 = fwd(I, J); err = np.hypot(e0 - cx, n0 - cy)
s = np.interp(I, np.arange(NS), ss); t = np.interp(J, np.arange(NT), tj)
# The route frame at each building: unit s and t directions in east-north.
e1, n1 = fwd(I + 0.5, J); e2, n2 = fwd(I, J + 0.5)
ds = np.hypot(e1 - e0, n1 - n0) + 1e-9; dt = np.hypot(e2 - e0, n2 - n0) + 1e-9
us = np.stack([(e1 - e0) / ds, (n1 - n0) / ds]); ut = np.stack([(e2 - e0) / dt, (n2 - n0) / dt])
ax, ay = np.cos(ang), np.sin(ang)
# World x follows s; world z is minus t. The ridge heading is atan2(x, z).
wx = ax * us[0] + ay * us[1]; wz = -(ax * ut[0] + ay * ut[1])
yaw = np.mod(np.arctan2(wx, wz), np.pi)
area = L1 * L2
ok = (err < 30) & (t > 22) & (t < 4500) & (L1 > 4) & (L2 > 3)
city = B.get('city', 5500)
# The city keeps its bigger blocks, but not the ones crowding the line; elsewhere a third survive near.
p = np.where(s < city, np.where(area > 120, 0.75, 0.2) * (t >= 45), np.where(area > 70, 0.36, 0.1) * np.where(t < 600, 0.7, np.where(t < 1500, 1.0, 0.7)))
p = p * ok
target = B.get('target', 15000)
if p.sum() > target: p *= target / p.sum()
random.seed(7)
keep = np.array([random.random() < q for q in p])
print('kept', int(keep.sum()), 'in the city', int((keep & (s < city)).sum()), 'with height', int((keep & (H > 0)).sum()), 'median err', round(float(np.median(err[ok])), 2))
# Each city along the line keeps its bigger blocks, as the terminus city does, up to its own budget.
# Its extra blocks draw from their own stream and follow the line's records.
# So every earlier record stays as it was.
cities = B.get('cities', [])
extra = np.zeros(len(s), bool)
rc = random.Random(11)
for a, b, most in cities:
    inc = ok & (s >= a) & (s < b)
    pc = np.where(area > 120, 0.75, 0.2) * (t >= 45) * (inc & ~keep)
    room = max(most - int((keep & inc).sum()), 0)
    if pc.sum() > room: pc *= room / pc.sum()
    extra |= np.array([rc.random() < q for q in pc])
    print(f'city {a / 1000:.1f} to {b / 1000:.1f} km: {int((keep & inc).sum())} kept, {int((extra & inc).sum())} more')
k = np.concatenate([np.nonzero(keep)[0], np.nonzero(extra)[0]])
bs = math.ceil(L / 65535 * 20) / 20
rec = np.zeros((len(k), 8), np.uint8)
su = np.clip(np.round(s[k] / bs), 0, 65535).astype(np.uint16)
tu = np.clip(np.round(t[k] * 10), 0, 65535).astype(np.uint16)
rec[:, 0] = su & 255; rec[:, 1] = su >> 8; rec[:, 2] = tu & 255; rec[:, 3] = tu >> 8
rec[:, 4] = np.clip(np.round(L2[k] * 4), 1, 255)
rec[:, 5] = np.clip(np.round(L1[k] * 4), 1, 255)
rec[:, 6] = np.clip(np.round(H[k] * 4), 0, 255)
rec[:, 7] = np.clip(np.round(yaw[k] / np.pi * 256), 0, 255)
rec.tofile(toy / 'buildings.bin')
meta = json.loads((toy / 'route.json').read_text()); meta['bs'] = bs
if cities: meta['cities'] = [[a, b] for a, b, _ in cities]; meta['cityAt'] = int(keep.sum())
else: meta.pop('cities', None); meta.pop('cityAt', None)
(toy / 'route.json').write_text(json.dumps(meta, ensure_ascii=False))
print(f'buildings.bin {rec.nbytes / 1e6:.2f} MB, step {bs} m')
