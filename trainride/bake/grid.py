"""The route grid: the line's smoothed frame, its columns along the line and rows out from it.

Reads raw/track.json (track.py). Writes raw/grid.npz and raw/corridor.json.
grid.npz: s10, E10, N10 (the track at 10 m), ss (column route metres), tj (row offsets), pe, pn (grid points in local metres, NS x NT), lat, lon.
corridor.json: outlines in lat, lon for downloads, both sides of the line: near (1.2 km) and far (the full reach).
config: side ('left' or 'right' of travel), NS (columns, default 8192), NT (rows, 256), reach (metres, 18400).
The engine's row rule: row j sits at t = -400 + 8 j + b j * j, out from the line on the window side.
"""
import json
import numpy as np
from common import load, local

cfg, bake, raw, toy = load()
en, ll = local(cfg)
tr = json.loads((raw / 'track.json').read_text())
pts = np.array(tr['pts'])
E, N = en(pts[:, 0], pts[:, 1])
E, N = np.asarray(E), np.asarray(N)
seg = np.hypot(np.diff(E), np.diff(N)); cum = np.concatenate([[0], np.cumsum(seg)]); L = float(cum[-1])
s10 = np.arange(0, L, 10.0); E10 = np.interp(s10, cum, E); N10 = np.interp(s10, cum, N)
def smooth(a, sig):
    k = int(sig * 3 / 10); g = np.exp(-np.arange(-k, k + 1) ** 2 / (2 * (sig / 10) ** 2)); g /= g.sum()
    return np.convolve(np.pad(a, k, mode='edge'), g, 'valid')
side = 1.0 if cfg.get('side', 'left') == 'left' else -1.0
def frame(sig):
    e, n = smooth(E10, sig), smooth(N10, sig); de, dn = np.gradient(e), np.gradient(n); m = np.hypot(de, dn)
    # The window side's normal: left of travel, or right.
    return e, n, side * -dn / m, side * de / m
NS, NT, REACH = cfg.get('NS', 8192), cfg.get('NT', 256), cfg.get('reach', 18400)
b = (REACH - 8 * (NT - 1)) / (NT - 1) ** 2
tj = -400 + 8 * np.arange(NT) + b * np.arange(NT) ** 2
ss = np.arange(NS) * L / NS
eN, nN, lxN, lyN = frame(250); eF, nF, lxF, lyF = frame(3500)
I = lambda a: np.interp(ss, s10, a)
eN, nN, lxN, lyN, eF, nF, lxF, lyF = map(I, (eN, nN, lxN, lyN, eF, nF, lxF, lyF))
eT, nT = I(E10), I(N10)
# Near rows follow the track; far rows follow a gentler frame, so far rows never fold.
wF = np.clip((tj - 300) / 3700, 0, 1); wF = wF * wF * (3 - 2 * wF)
S, T = np.meshgrid(np.arange(NS), np.arange(NT), indexing='ij')
lx = lxN[S] * (1 - wF[T]) + lxF[S] * wF[T]; ly = lyN[S] * (1 - wF[T]) + lyF[S] * wF[T]
m = np.hypot(lx, ly); lx /= m; ly /= m
be = eT[S] * (1 - wF[T]) + eF[S] * wF[T]; bn = nT[S] * (1 - wF[T]) + nF[S] * wF[T]
pe = be + lx * tj[T]; pn = bn + ly * tj[T]
lat, lon = ll(pe.ravel(), pn.ravel())
lat, lon = np.asarray(lat).reshape(pe.shape), np.asarray(lon).reshape(pe.shape)
np.savez_compressed(raw / 'grid.npz', s10=s10, E10=E10, N10=N10, ss=ss, tj=tj, pe=pe, pn=pn, lat=lat, lon=lon, L=L, b=b)
# Download outlines, both sides: the far frame offset by the reach, and the track offset by 1.2 km.
def band(e, n, lx, ly, a, c, step=64):
    i = np.arange(0, len(e), step).tolist() + [len(e) - 1]
    out = [(e[k] + lx[k] * a, n[k] + ly[k] * a) for k in i] + [(e[k] + lx[k] * c, n[k] + ly[k] * c) for k in reversed(i)]
    la, lo = ll(np.array([p[0] for p in out]), np.array([p[1] for p in out]))
    return [[round(float(x), 5), round(float(y), 5)] for x, y in zip(la, lo)]
cor = {'near': band(eT, nT, lxN, lyN, -1200, 1200), 'mid': band(eF, nF, lxF, lyF, -7500, 7500), 'far': band(eF, nF, lxF, lyF, -REACH - 500, REACH + 500),
       # The window side's building band, for roof heights.
       'bld': band(eF, nF, lxF, lyF, -400, 5000)}
(raw / 'corridor.json').write_text(json.dumps(cor))
area = lambda a, c: L * (c - a) / 1e6
print(f'L {L / 1000:.2f} km, NS {NS} ({L / NS:.1f} m a column), NT {NT}, b {b:.4f}, reach {REACH} m')
print(f'download bands: near {area(-1200, 1200):.0f} km2, far {area(-REACH - 500, REACH + 500):.0f} km2')
print('grid lat', lat.min(), lat.max(), 'lon', lon.min(), lon.max())
