"""Aerial photo along the line, baked as two colour maps: sat-near.webp and sat-far.webp, in the toy folder.

Usage: python3 sat.py <bake folder> [fetch | bake]   (no stage: both)
fetch: config.aerial sources by WMS, as fixed squares in each source's grid, on both sides of the line:
       the near band (1.2 km) at 2 m in 2 km squares, the mid band (7.5 km) at 5 m in 5 km squares.
       Writes raw/sat/<source>-<res>m/<x>_<y>.jpg (cached).
bake: each map's columns span the route once: column c is route metre (c + 0.5) * L / cols.
      Row r sits at t = -400 + (r + 0.5) * DT, out from the line on the window side.
      Near: config aer_dx[0] m columns, 4 m rows, t to 1200. Far: aer_dx[1] m columns, 10 m rows, t to 7000.
      A map wider than 8192 is stored as two halves, one over the other. route.json gains aer: [near cols, far cols].
      Sources are tried in order; a near-white pixel (outside a source's country) takes the next source's pixel.
"""
import io, json, math, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from pyproj import Transformer
from common import load, local, get
from frame import Frame
from squares import squares

cfg, bake, raw, toy = load()
en, ll = local(cfg)
cor = json.loads((raw / 'corridor.json').read_text())
stage = sys.argv[2] if len(sys.argv) > 2 else 'all'
BANDS = {2: ('near', 2000), 5: ('mid', 5000)}

if stage in ('fetch', 'all'):
    jobs = []
    for src in cfg['aerial']:
        for res, (band, size) in BANDS.items():
            d = raw / 'sat' / f"{src['name']}-{res}m"; d.mkdir(parents=True, exist_ok=True)
            sq = squares(src['crs'], cor[band], size, src.get('lat', (-90, 90)))
            print(f"{src['name']} {band}: {len(sq)} squares of {size // 1000} km at {res} m", flush=True)
            n = size // res
            for x, y in sq:
                url = (f"{src['url']}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS={src['layer']}&STYLES=&CRS={src['crs']}"
                       f"&BBOX={x},{y},{x + size},{y + size}&WIDTH={n}&HEIGHT={n}&FORMAT=image/jpeg")
                jobs.append((url, d / f'{x}_{y}.jpg'))
    todo = [j for j in jobs if not j[1].exists()]
    print(f'{len(jobs)} squares, {len(todo)} to fetch', flush=True)
    with ThreadPoolExecutor(4) as ex: total = sum(ex.map(lambda j: len(get(j[0], j[1], timeout=300)), todo))
    print(f'fetched {total / 1e6:.1f} MB', flush=True)

if stage in ('bake', 'all'):
    F = Frame(cfg, raw)
    L = F.L
    cache = {}
    def tile(src, res, x, y):
        k = (src['name'], res, x, y)
        if k not in cache:
            p = raw / 'sat' / f"{src['name']}-{res}m" / f'{x}_{y}.jpg'
            cache[k] = np.asarray(Image.open(p).convert('RGB'), np.float32) if p.exists() else None
        return cache[k]
    TR = {s['name']: Transformer.from_crs('EPSG:4326', s['crs'], always_xy=True) for s in cfg['aerial']}
    GAIN = {}
    def look(lat, lon, res, only=None):
        """Bilinear photo colour at each point; NaN where no source has a photo. only: one source, raw colours."""
        size = BANDS[res][1]; n = size // res
        out = np.full(lat.shape + (3,), np.nan, np.float32)
        for src in ([only] if only else cfg['aerial']):
            x, y = TR[src['name']].transform(lon, lat)
            fx, fy = np.asarray(x) / res - 0.5, np.asarray(y) / res - 0.5
            ix, iy = np.floor(fx).astype(np.int64), np.floor(fy).astype(np.int64)
            tx, ty = (fx - ix)[..., None], (fy - iy)[..., None]
            def pick(ax, ay):
                v = np.full(ax.shape + (3,), np.nan, np.float32)
                kx, ky = ax // n, ay // n
                for kk in set(zip(kx.ravel().tolist(), ky.ravel().tolist())):
                    a = tile(src, res, kk[0] * size, kk[1] * size)
                    if a is None: continue
                    m = (kx == kk[0]) & (ky == kk[1])
                    v[m] = a[n - 1 - (ay[m] - kk[1] * n), ax[m] - kk[0] * n]
                return v
            c = pick(ix, iy) * (1 - tx) * (1 - ty) + pick(ix + 1, iy) * tx * (1 - ty) + pick(ix, iy + 1) * (1 - tx) * ty + pick(ix + 1, iy + 1) * tx * ty
            # Outside its country a source paints white: the next source fills there.
            with np.errstate(all='ignore'), __import__('warnings').catch_warnings():
                __import__('warnings').simplefilter('ignore')
                c[np.nanmin(c, -1) > 248] = np.nan
            if not only and src['name'] in GAIN: c = c * GAIN[src['name']][0] + GAIN[src['name']][1]
            f = np.isnan(out[..., 0]) & ~np.isnan(c[..., 0])
            out[f] = c[f]
        return out
    def bake_map(name, dx, t0, t1, dt, res, seg):
        cols = int(round(L / dx)); dx = L / cols
        ts = t0 + (np.arange(int(round((t1 - t0) / dt))) + 0.5) * dt
        out = np.zeros((len(ts), cols, 3), np.float32)
        sub = [(-0.25, -0.25), (0.25, -0.25), (-0.25, 0.25), (0.25, 0.25)]
        miss = 0
        for c0 in range(0, cols, seg):
            c1 = min(cols, c0 + seg)
            acc = np.zeros((len(ts), c1 - c0, 3), np.float32); cnt = np.zeros((len(ts), c1 - c0, 1), np.float32)
            for ox, oy in sub:
                xs = (np.arange(c0, c1) + 0.5 + ox) * dx
                pe, pn = F.band(xs.clip(0, L), ts + oy * dt)
                la, lo = ll(pe.ravel(), pn.ravel())
                c = look(np.asarray(la), np.asarray(lo), res).reshape(pe.shape + (3,)).transpose(1, 0, 2)
                ok = ~np.isnan(c[..., :1])
                acc += np.where(ok, c, 0); cnt += ok
            miss += int((cnt == 0).sum())
            # A texel with no photo keeps a mid grey-green; the land shader blends the photo out where it is weak.
            out[:, c0:c1] = np.where(cnt > 0, acc / np.maximum(cnt, 1), np.array([96, 104, 84], np.float32))
            if c0 % (seg * 20) == 0: print(name, 'column', c0, 'of', cols, flush=True)
        # Flights shot on other days leave seams: each channel eases toward its 1.5 km mean, at config aer_even (0.6) strength.
        k = cfg.get('aer_even', 0.6)
        if k > 0:
            low = gaussian_filter(out, (1500 / dt, 1500 / dx, 0), mode='nearest')
            ratio = np.clip(out.reshape(-1, 3).mean(0) / np.maximum(low, 1.0), 0.6, 1.6) ** k
            out = out * ratio
        a = np.clip(np.round(out), 0, 255).astype(np.uint8)
        if cols > 8192:
            half = (cols + 1) // 2
            b2 = np.zeros((a.shape[0] * 2, half, 3), np.uint8)
            b2[:a.shape[0]] = a[:, :half]; b2[a.shape[0]:, :cols - half] = a[:, half:]
            a = b2
        Image.fromarray(a).save(toy / f'{name}.webp', quality=82, method=6)
        print(f"{name}: {cols} columns, {len(ts)} rows, {(toy / f'{name}.webp').stat().st_size / 1e6:.2f} MB, {miss} empty texels", flush=True)
        return cols
    # Each later source takes the first one's colours: mean and spread per channel, where both have a photo.
    first = cfg['aerial'][0]
    for src in cfg['aerial'][1:]:
        e, n = F.band(np.linspace(0, L, 4000), np.linspace(-300, 6500, 40))
        la, lo = ll(e.ravel(), n.ravel()); la, lo = np.asarray(la), np.asarray(lo)
        A, Bc = look(la, lo, 5, first), look(la, lo, 5, src)
        ok = ~np.isnan(A[:, 0]) & ~np.isnan(Bc[:, 0])
        if ok.sum() < 500: continue
        ma, sa, mb, sb = A[ok].mean(0), A[ok].std(0), Bc[ok].mean(0), Bc[ok].std(0)
        g = sa / np.maximum(sb, 1e-3)
        GAIN[src['name']] = (g, ma - mb * g)
        print(f"{src['name']} to {first['name']}: {int(ok.sum())} shared points, gain {g.round(2)}, offset {(ma - mb * g).round(1)}", flush=True)
    dxN, dxF = cfg.get('aer_dx', [5.0, 10.0])
    cN = bake_map('sat-near', dxN, -400.0, 1200.0, 4.0, 2, 128)
    cF = bake_map('sat-far', dxF, -400.0, 7000.0, 10.0, 5, 64)
    meta = json.loads((toy / 'route.json').read_text())
    meta['aer'] = [cN, cF]
    (toy / 'route.json').write_text(json.dumps(meta, ensure_ascii=False))
