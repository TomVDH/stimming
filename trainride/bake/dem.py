"""Samples the fetched height squares (heights.py) at any lat, lon, in one datum.

dem.sample(cfg, raw, lat, lon, res) returns heights in metres, NaN where no source has data.
Sources are tried in config order; a later source fills only where the earlier ones have none.
A source's 'offset' (metres) moves it into the first source's datum (TAW to NAP: -2.33).
"""
import glob, warnings
from pathlib import Path
import numpy as np
import rasterio
from scipy.ndimage import binary_dilation, median_filter
from pyproj import Transformer

_cache = {}


def _squares(raw, src, res):
    """The source's squares at res; values outside src['valid'] (min, max metres) count as gaps."""
    k = (src['name'], res)
    if k not in _cache:
        sq = {}
        for p in glob.glob(str(raw / 'dem' / f"{src['name']}-{res}m" / '*.tif')):
            x, y = map(int, Path(p).stem.split('_'))
            with rasterio.open(p) as r:
                a = r.read(1).astype(np.float32)
                nd = r.nodata
            bad = ~np.isfinite(a) | (np.abs(a) > 1e4)
            if nd is not None: bad |= a == nd
            lo, hi = src.get('valid', [-1e4, 1e4])
            bad |= (a < lo) | (a > hi)
            # A spike more than 15 m off its 5 x 5 median is a gap, and so are its neighbours.
            med = median_filter(np.where(bad, np.nanmedian(np.where(bad, np.nan, a)) if (~bad).any() else 0, a), size=5)
            bad |= binary_dilation(np.abs(a - med) > 15)
            a[bad] = np.nan
            sq[(x, y)] = a
        _cache[k] = sq
    return _cache[k]


def _pick(sq, size, res, ix, iy):
    """Pixel values at global pixel indices ix (east) and iy (north, counted up from y = 0)."""
    n = size // res
    out = np.full(ix.shape, np.nan, np.float32)
    kx, ky = (ix // n) * size, (iy // n) * size
    keys = np.stack([kx.ravel(), ky.ravel()], 1)
    flat = out.ravel()
    for kk in np.unique(keys, axis=0):
        a = sq.get((int(kk[0]), int(kk[1])))
        if a is None: continue
        m = (keys[:, 0] == kk[0]) & (keys[:, 1] == kk[1])
        cx = ix.ravel()[m] - kk[0] // res
        cy = iy.ravel()[m] - kk[1] // res
        # GeoTIFF rows run down from the top edge.
        flat[m] = a[n - 1 - cy, cx]
    return flat.reshape(ix.shape)


def sample(cfg, raw, lat, lon, res, sources=None):
    """Heights from cfg['heights'], or from the given sources (cfg['surfaces'] for roofs and canopy)."""
    lat, lon = np.asarray(lat, float), np.asarray(lon, float)
    size = 10000 if res == 25 else 2000
    out = np.full(lat.shape, np.nan, np.float32)
    for src in (sources or cfg['heights']):
        sq = _squares(raw, src, res)
        if not sq: continue
        T = Transformer.from_crs('EPSG:4326', src['crs'], always_xy=True)
        x, y = T.transform(lon, lat)
        fx, fy = np.asarray(x) / res - 0.5, np.asarray(y) / res - 0.5
        ix, iy = np.floor(fx).astype(np.int64), np.floor(fy).astype(np.int64)
        tx, ty = (fx - ix).astype(np.float32), (fy - iy).astype(np.float32)
        p00, p10 = _pick(sq, size, res, ix, iy), _pick(sq, size, res, ix + 1, iy)
        p01, p11 = _pick(sq, size, res, ix, iy + 1), _pick(sq, size, res, ix + 1, iy + 1)
        v = p00 * (1 - tx) * (1 - ty) + p10 * tx * (1 - ty) + p01 * (1 - tx) * ty + p11 * tx * ty
        # Near a gap, the nearest valid corner stands in.
        with np.errstate(all="ignore"), warnings.catch_warnings():
            warnings.simplefilter("ignore")
            near = np.where(np.isnan(v), np.nanmean(np.stack([p00, p10, p01, p11]), 0), v)
        near = near + src.get('offset', 0.0)
        fill = np.isnan(out) & ~np.isnan(near)
        out[fill] = near[fill]
    return out
