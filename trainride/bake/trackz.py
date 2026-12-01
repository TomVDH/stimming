"""The real track's height, from 1 m surface and terrain models, in trial windows along the line.

config.track_profile: {windows: [[from, to], ...] in route metres, grade,
  sources: [{name, crs, url, kind ('wcs2' or WCS 1.0), dtm, dsm, offset, lat: [min, max]}]}: coverages sampled at 1 m.
fetch() caches 500 m squares in raw/dem/<name>-dtm-1m and raw/dem/<name>-dsm-1m.
top() gives the track's top in the heights' datum every 10 m: the surface model on an OSM bridge, the terrain elsewhere.
Tunnels give NaN; so does any metre outside the windows.
"""
import json
import numpy as np
import rasterio
from pyproj import Transformer
from common import local, get

SZ, STEP = 500, 10.0


def _track(cfg, raw):
    """Track points (lat, lon), local east and north, and route metres."""
    en, _ = local(cfg)
    tr = json.loads((raw / 'track.json').read_text())
    P = np.array(tr['pts'])
    E, N = map(np.asarray, en(P[:, 0], P[:, 1]))
    s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(E), np.diff(N)))])
    return P, s


def _windows(cfg):
    return cfg.get('track_profile', {}).get('windows', [])


def _points(cfg, raw, src):
    """Route metres every 10 m in the windows, and their x, y in the source's grid."""
    P, s = _track(cfg, raw)
    ss = np.concatenate([np.arange(a, b, STEP) for a, b in _windows(cfg)]) if _windows(cfg) else np.zeros(0)
    la, lo = np.interp(ss, s, P[:, 0]), np.interp(ss, s, P[:, 1])
    lat = src.get('lat', (-90, 90))
    keep = (la >= lat[0]) & (la <= lat[1])
    T = Transformer.from_crs('EPSG:4326', src['crs'], always_xy=True)
    x, y = map(np.asarray, T.transform(lo[keep], la[keep]))
    return ss[keep], x, y


def fetch(cfg, raw):
    """Fetches the 1 m squares that the windows touch; returns the count fetched."""
    got = 0
    for src in cfg.get('track_profile', {}).get('sources', []):
        _, x, y = _points(cfg, raw, src)
        keys = {(int(a // SZ * SZ), int(b // SZ * SZ)) for a, b in zip(x, y)}
        for kind in ('dtm', 'dsm'):
            d = raw / 'dem' / f"{src['name']}-{kind}-1m"; d.mkdir(parents=True, exist_ok=True)
            for kx, ky in sorted(keys):
                p = d / f'{kx}_{ky}.tif'
                if p.exists() and p.stat().st_size: continue
                # WCS 2.0 (AHN) takes subsets; WCS 1.0 (DHMV) takes a box.
                if src.get('kind') == 'wcs2':
                    u = (f"{src['url']}?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID={src[kind]}&FORMAT=image/tiff"
                         f"&SUBSET=x({kx},{kx + SZ})&SUBSET=y({ky},{ky + SZ})&SCALESIZE=x({SZ}),y({SZ})")
                else:
                    u = (f"{src['url']}?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE={src[kind]}&CRS={src['crs']}"
                         f"&BBOX={kx},{ky},{kx + SZ},{ky + SZ}&WIDTH={SZ}&HEIGHT={SZ}&FORMAT=GeoTIFF")
                get(u, p, timeout=300)
                got += 1
    return got


def _sample(raw, src, kind, x, y):
    """Median of the 3 x 3 m round each point; NaN where no square or no data."""
    d = raw / 'dem' / f"{src['name']}-{kind}-1m"
    out = np.full(len(x), np.nan, np.float32)
    cache = {}
    for i, (px, py) in enumerate(zip(x, y)):
        kx, ky = int(px // SZ * SZ), int(py // SZ * SZ)
        if (kx, ky) not in cache:
            p = d / f'{kx}_{ky}.tif'
            A = None
            if p.exists() and p.stat().st_size:
                with rasterio.open(p) as r: A = r.read(1).astype(np.float32)
                A[(A < -50) | (A > 400)] = np.nan
            cache[(kx, ky)] = A
        A = cache[(kx, ky)]
        if A is None: continue
        c, r = int(px - kx), SZ - 1 - int(py - ky)
        w = A[max(r - 1, 0):r + 2, max(c - 1, 0):c + 2]
        if np.isfinite(w).any(): out[i] = np.nanmedian(w)
    return out + src.get('offset', 0.0)


def _tags(raw, cfg, ss):
    """The OSM bridge and tunnel flags of the traced track at each route metre."""
    P, s = _track(cfg, raw)
    key = lambda p: (round(p[0], 6), round(p[1], 6))
    edge = {}
    for e in json.loads((raw / 'rail.json').read_text())['elements']:
        if e['type'] != 'way': continue
        t = e.get('tags', {})
        g = [(p['lat'], p['lon']) for p in e['geometry']]
        flag = 2 if t.get('tunnel') in ('yes', 'building_passage') or t.get('covered') == 'yes' else 1 if t.get('bridge') in ('yes', 'viaduct') else 0
        for a, b in zip(g, g[1:]): edge[frozenset((key(a), key(b)))] = flag
    pts = [key(p) for p in P]
    seg = np.clip(np.searchsorted(s, ss) - 1, 0, len(pts) - 2)
    return np.array([edge.get(frozenset((pts[j], pts[j + 1])), 0) for j in seg])


def toy_tunnels(raw):
    """[start, end] route metres from the toy's tunnels.json (tunnels.py), if baked."""
    p = raw.parent.parent / 'tunnels.json'
    return [(a, b) for a, b, _ in json.loads(p.read_text())] if p.exists() else []


def top(cfg, raw, s10):
    """The track's top at route metres s10: NaN outside the windows and in tunnels."""
    out = np.full(len(s10), np.nan, np.float32)
    for src in cfg.get('track_profile', {}).get('sources', []):
        ss, x, y = _points(cfg, raw, src)
        if not len(ss): continue
        dtm, dsm = _sample(raw, src, 'dtm', x, y), _sample(raw, src, 'dsm', x, y)
        flag = _tags(raw, cfg, ss)
        # On a bridge the terrain model holds the ground below; the surface model holds the deck.
        z = np.where((flag == 1) & np.isfinite(dsm), dsm, dtm)
        z[flag == 2] = np.nan
        # The ride's own tunnels count too: OSM leaves gaps in a tunnel's tags.
        tun = toy_tunnels(raw)
        for a, b in tun: z[(ss >= a) & (ss <= b)] = np.nan
        idx = np.clip(np.round(np.interp(ss, s10, np.arange(len(s10)))).astype(int), 0, len(s10) - 1)
        fill = np.isnan(out[idx])
        out[idx[fill]] = z[fill]
    return out


def inside(cfg, s10):
    """1 inside the windows, easing to 0 over 500 m past each end."""
    w = np.zeros(len(s10))
    for a, b in _windows(cfg):
        d = np.maximum(a - s10, s10 - b)
        w = np.maximum(w, np.clip(1 - d / 500.0, 0, 1))
    return w * w * (3 - 2 * w)


def ramp(want, ds, grade):
    """The least profile at or above want that climbs and falls no steeper than grade."""
    r = want.copy()
    for i in range(1, len(r)): r[i] = max(r[i], r[i - 1] - grade * ds)
    for i in range(len(r) - 2, -1, -1): r[i] = max(r[i], r[i + 1] - grade * ds)
    return r
