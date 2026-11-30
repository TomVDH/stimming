"""Bakes the route map and its metadata: route.png and route.json, in the toy folder.

Reads raw/grid.npz, raw/track.json, raw/osm/water, raw/osm/places and the height squares.
route.png (NS x NT, RGB): R * 256 + G = (height above the eye + 500) * 10; B = 255 on water, else town density up to 250.
route.json: L, NS, NT, b, stations [name, route metres], places [route metres, metres out, kind, name].
config: water_level (metres; water stands no higher than this, default 0.5), towns ({kind: [radius m, weight]}).
config.track_profile (trackz.py): in its windows the rail follows the real track; raw/route.npz gains lift and tpw.
"""
import glob, json, math
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, minimum_filter
from common import load, local
import dem

cfg, bake, raw, toy = load()
en, ll = local(cfg)
g = np.load(raw / 'grid.npz')
ss, tj, pe, pn, lat, lon, s10, E10, N10, L, b = (g[k] for k in ('ss', 'tj', 'pe', 'pn', 'lat', 'lon', 's10', 'E10', 'N10', 'L', 'b'))
L = float(L); NS, NT = pe.shape
tr = json.loads((raw / 'track.json').read_text())

# Water: OSM outlines rasterised at 10 m in local metres over the grid's box.
PX = 10.0
e0, e1, n0, n1 = pe.min() - 100, pe.max() + 100, pn.min() - 100, pn.max() + 100
W, H = int((e1 - e0) / PX) + 1, int((n1 - n0) / PX) + 1
img = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(img)
def rings(ways):
    ways = [w[:] for w in ways if len(w) > 1]; out = []
    while ways:
        r = ways.pop(0)
        while r[0] != r[-1]:
            for i, w in enumerate(ways):
                if w[0] == r[-1]: r += w[1:]; ways.pop(i); break
                if w[-1] == r[-1]: r += w[::-1][1:]; ways.pop(i); break
            else: break
        out.append(r)
    return out
def px(r):
    x, y = en(np.array([p[0] for p in r]), np.array([p[1] for p in r]))
    return list(zip((np.asarray(x) - e0) / PX, (n1 - np.asarray(y)) / PX))
seen = set(); nw = 0
for f in sorted(glob.glob(str(raw / 'osm' / 'water' / '*.json'))):
    for e in json.load(open(f))['elements']:
        if e['id'] in seen or e['type'] == 'node': continue
        seen.add(e['id'])
        if e['type'] == 'way':
            if 'geometry' not in e: continue
            outer, inner = [[(p['lat'], p['lon']) for p in e['geometry']]], []
        else:
            mem = e.get('members', [])
            outer = rings([[(p['lat'], p['lon']) for p in m['geometry']] for m in mem if m.get('role') == 'outer' and 'geometry' in m])
            inner = rings([[(p['lat'], p['lon']) for p in m['geometry']] for m in mem if m.get('role') == 'inner' and 'geometry' in m])
        for r in outer:
            if len(r) > 2: dr.polygon(px(r), fill=255); nw += 1
        for r in inner:
            if len(r) > 2: dr.polygon(px(r), fill=0)
wmap = np.asarray(img, np.float32) / 255
def bil(a, x, y):
    x = np.clip(x, 0, a.shape[1] - 1.001); y = np.clip(y, 0, a.shape[0] - 1.001)
    x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = x - x0; fy = y - y0
    return a[y0, x0] * (1 - fx) * (1 - fy) + a[y0, x0 + 1] * fx * (1 - fy) + a[y0 + 1, x0] * (1 - fx) * fy + a[y0 + 1, x0 + 1] * fx * fy
wg = bil(wmap, (pe - e0) / PX, (n1 - pn) / PX)
print(f'water: {nw} outlines; {float((wg > 0.5).mean()) * 100:.1f}% of the map', flush=True)

# Heights: 25 m squares; gaps (buildings, water, viaducts) take the nearest sampled height.
hg = dem.sample(cfg, raw, lat, lon, 25)
nan = np.isnan(hg)
print(f'heights: {float(nan.mean()) * 100:.1f}% gaps filled', flush=True)
if nan.any():
    idx = distance_transform_edt(nan, return_distances=False, return_indices=True)
    hg = hg[tuple(idx)]
# Water stands half a metre under the lowest land near it (some 200 m round).
# Between high dikes it stays at the river level or its banks, whichever is lower.
level = cfg.get('water_level', 0.5)
low = minimum_filter(np.where(wg > 0.5, 1e4, hg), size=9)
low = np.where(low > 1e3, hg, low)
hg = np.where(wg > 0.5, np.maximum(low - 0.5, np.minimum(hg, level)), hg)
# The engine shades water only where it lies flat, at one level a column (the land map's model).
# Each column's water takes the median of its water within 1500 m of the line, smoothed along the line.
wm = wg > 0.5
near = (tj < 1500)[None, :] & wm
med = np.full(NS, np.nan)
for i in range(NS):
    v = hg[i, near[i]] if near[i].any() else hg[i, wm[i]]
    if v.size: med[i] = np.median(v)
ok = ~np.isnan(med)
if ok.any():
    med = np.interp(np.arange(NS), np.nonzero(ok)[0], med[ok])
    k = np.exp(-np.arange(-12, 13) ** 2 / (2 * 4.0 ** 2)); k /= k.sum()
    med = np.convolve(np.pad(med, 12, mode='edge'), k, 'valid')
    hg = np.where(wm, med[:, None], hg)

# Towns: soft splats from OSM places on a 40 m grid in local metres.
RAD = cfg.get('towns', {'city': [2200, 1.0], 'town': [800, 0.9], 'suburb': [550, 0.8], 'village': [380, 0.7], 'hamlet': [130, 0.45]})
places = {}
for f in sorted(glob.glob(str(raw / 'osm' / 'places' / '*.json'))):
    for e in json.load(open(f))['elements']: places[e['id']] = e
D = 40.0
dens = np.zeros((int((n1 - n0) / D) + 1, int((e1 - e0) / D) + 1), np.float32)
gy, gx = np.mgrid[0:dens.shape[0], 0:dens.shape[1]]
for e in places.values():
    p = e.get('tags', {}).get('place')
    if p not in RAD: continue
    r, w = RAD[p]; x, y = en(e['lat'], e['lon']); cx, cy = (x - e0) / D, (n1 - y) / D; rr = r / D
    xa, xb, ya, yb = max(int(cx - 3 * rr), 0), int(cx + 3 * rr) + 1, max(int(cy - 3 * rr), 0), int(cy + 3 * rr) + 1
    sub = dens[ya:yb, xa:xb]
    if sub.size == 0: continue
    sub += w * np.exp(-((gx[ya:yb, xa:xb] - cx) ** 2 + (gy[ya:yb, xa:xb] - cy) ** 2) / (rr * rr))
dens = np.clip(dens, 0, 1)
dg = bil(dens, (pe - e0) / D, (n1 - pn) / D) * (1 - np.clip(wg * 2, 0, 1))

# The eye rides 6 m above the rail. The rail is the lowest ground near the line over 800 m, smoothed.
def smooth(a, sig):
    k = int(sig * 3 / 10); w = np.exp(-np.arange(-k, k + 1) ** 2 / (2 * (sig / 10) ** 2)); w /= w.sum()
    return np.convolve(np.pad(a, k, mode='edge'), w, 'valid')
j0 = int(np.argmin(np.abs(tj)))
near = hg[:, max(0, j0 - 3):j0 + 4].min(axis=1)
rm = np.interp(s10, ss, near)
K8 = int(400 / 10)
low = np.array([rm[max(0, i - K8):i + K8 + 1].min() for i in range(len(rm))])
railS = smooth(low, 300)
# Windows with the real track (config.track_profile): the rail follows it up bridges and embankments and down cuttings.
# Our track stands 3 m above the rail level; a train climbs no steeper than the grade.
lift, tpw = np.zeros(len(s10)), np.zeros(len(s10))
if cfg.get('track_profile'):
    import trackz
    from scipy.ndimage import median_filter
    want = trackz.top(cfg, raw, s10) - 3.0
    ok = np.isfinite(want)
    if ok.any():
        # Tunnels and gaps: a straight line between the measured ends.
        want = np.interp(np.arange(len(s10)), np.nonzero(ok)[0], want[ok])
        # A 50 m median irons out masts and trains in the surface model.
        fit = trackz.ramp(median_filter(want, size=5), 10.0, cfg['track_profile'].get('grade', 0.025))
        tpw = trackz.inside(cfg, s10)
        new = railS * (1 - tpw) + fit * tpw
        lift, railS = new - railS, new
        print(f'track profile: rail moved {lift.min():.1f} to {lift.max():.1f} m over {float((tpw > 0).sum()) * 10 / 1000:.1f} km', flush=True)
rail = np.interp(ss, s10, railS)
rel = hg - rail[:, None] - 6.0
# Cuttings and tunnels: nothing near the line rises above the sill.
lim = np.where(tj < 0, -4.0, -3.0 + np.maximum(tj - 25.0, 0) * 0.7)
rel = np.minimum(rel, lim[None, :])
# The ride loops: the last 3 km ease back to the start.
K = int(3000 / (L / NS))
for k in range(K):
    w = (k + 1) / K; w = w * w * (3 - 2 * w); i = NS - K + k
    rel[i] = rel[i] * (1 - w) + rel[0] * w; wg[i] = wg[i] * (1 - w) + wg[0] * w; dg[i] = dg[i] * (1 - w) + dg[0] * w
q = np.clip(np.round((rel + 500) * 10), 0, 65535).astype(np.uint16)
out = np.zeros((NT, NS, 3), np.uint8)
out[..., 0] = (q >> 8).T; out[..., 1] = (q & 255).T
out[..., 2] = np.where(wg.T > 0.5, 255, np.clip(np.round(dg.T * 250), 0, 250)).astype(np.uint8)
Image.fromarray(out).save(toy / 'route.png', optimize=True)
np.savez_compressed(raw / 'route.npz', rel=rel.astype(np.float32), rail=rail, wg=wg.astype(np.float32), hg=hg.astype(np.float32), lift=np.interp(ss, s10, lift), tpw=np.interp(ss, s10, tpw))

# Stations at the track's nearest point; places at the nearest grid sample on the window side.
st = []
for nme, _ in tr['stations']:
    la, lo = tr['coords'][nme]; x, y = en(la, lo)
    k = int(np.argmin((E10 - x) ** 2 + (N10 - y) ** 2)); st.append((nme, round(float(s10[k]), 1)))
sub = (slice(None, None, 2), slice(None, None, 2))
ge, gn = pe[sub].ravel(), pn[sub].ravel()
gs, gt = np.meshgrid(ss, tj, indexing='ij'); gs, gt = gs[sub].ravel(), gt[sub].ravel()
pl = []
for e in places.values():
    p = e.get('tags', {}).get('place')
    if p not in ('city', 'town', 'village', 'suburb'): continue
    x, y = en(e['lat'], e['lon'])
    d2 = (ge - x) ** 2 + (gn - y) ** 2; i = int(np.argmin(d2))
    if d2[i] > 400 ** 2 or gt[i] < 60: continue
    pl.append([round(float(gs[i])), round(float(gt[i])), p[0], e['tags'].get('name', '')])
pl.sort()
meta = {'L': round(L, 1), 'NS': int(NS), 'NT': int(NT), 'b': float(b), 'stations': st, 'places': pl}
# Keys later steps write (aer, bs) survive a rebake.
if (toy / 'route.json').exists():
    old = json.loads((toy / 'route.json').read_text())
    meta.update({k: v for k, v in old.items() if k not in meta})
(toy / 'route.json').write_text(json.dumps(meta, ensure_ascii=False))
print(f'route.png {(toy / "route.png").stat().st_size / 1e6:.2f} MB; {len(st)} stations, {len(pl)} places')
print('rel near the line: min', float(rel[:, j0:j0 + 20].min()), 'max', float(rel[:, j0:j0 + 20].max()), '; rail', float(rail.min()), float(rail.max()))
