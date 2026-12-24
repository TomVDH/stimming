"""Bake Window seat's small streets by district: window/van-streets.png.

Run: python -I tools/vancouver/streets.py <cache dir>
It needs numpy and Pillow. The cache dir stays outside the repo.

Source: OpenStreetMap, residential to primary streets (ODbL 1.0), by Overpass.

Each cell, about 425 m wide, holds the street grid that fits its real streets best.
One grey sheet, six tiles top to bottom:
  1. The first family's heading: 256 steps to a quarter turn, 0 east.
  2, 3. The spacing of the first family and of the second, one step is GAP km.
     The second family crosses the first at a right angle. 0 means no streets.
  4, 5. The place of the nearest street of each family, from the cell's centre
     to the left of its heading: 256 steps to one spacing.
  6. How well the grid fits: 0 winding streets, 255 a true grid.
window/src/van.ts holds the same GAP.
"""
import math, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
from osm import roads, LOCAL

LON0, LON1, LAT0, LAT1 = -124.3, -121.3, 48.85, 49.90
KM_LON, KM_LAT = 72.48, 111.2
W, H = 512, 275
GAP = 0.002
# The spacings in km that the fit may give.
LO, HI = 0.06, 0.5
# Half the width of the square that each cell looks at, in km.
VIEW = 0.34
SAMPLE = 0.01
GRID = 'primary|secondary|tertiary'


def points(cache):
    """Street points every SAMPLE km: x, y, heading."""
    box, out = (LON0, LON1, LAT0, LAT1), []
    ways = roads(cache, box, LOCAL, 'local') + [r for r in roads(cache, box) if r[0]['highway'] in GRID.split('|')]
    for tags, geom in ways:
        if tags.get('tunnel', 'no') != 'no' or len(geom) < 2:
            continue
        p = np.array([((x - LON0) * KM_LON, (y - LAT0) * KM_LAT) for x, y in geom])
        d = np.diff(p, axis=0)
        n = np.hypot(*d.T)
        # Points sit at even steps along the way, each with its leg's heading.
        t = np.arange(SAMPLE / 2, n.sum(), SAMPLE)
        s = np.r_[0, np.cumsum(n)]
        k = np.clip(np.searchsorted(s, t, 'right') - 1, 0, len(n) - 1)
        f = (t - s[k]) / np.maximum(n[k], 1e-9)
        out.append(np.c_[p[k] + d[k] * f[:, None], np.arctan2(d[k, 1], d[k, 0])])
    return np.vstack(out)


def family(q, w, area):
    """The spacing and the offset of parallel streets at places q, and the fit's strength."""
    n = w.sum()
    length = n * SAMPLE
    if length < 0.15:
        return 0.0, 0.0, 0.0
    # The street length sets the mean spacing; the fit only trims it.
    mean = min(max(area / length, LO), HI)
    gaps = mean * np.linspace(0.75, 1.35, 49)
    z = (w * np.exp(2j * math.pi * q / gaps[:, None])).sum(1) / n
    i = int(np.argmax(np.abs(z) - 0.25 * np.abs(np.log(gaps / mean))))
    return min(max(gaps[i], LO), HI), (np.angle(z[i]) / (2 * math.pi)) % 1, abs(z[i])


def bake(pts):
    kx, ky = (LON1 - LON0) * KM_LON / W, (LAT1 - LAT0) * KM_LAT / H
    top = (LAT1 - LAT0) * KM_LAT
    out = np.zeros((6, H, W), np.uint8)
    # Sort the points by cell, so each cell reads only its neighbours.
    ci, cj = (pts[:, 0] / kx).astype(int), ((top - pts[:, 1]) / ky).astype(int)
    ok = (ci >= 0) & (ci < W) & (cj >= 0) & (cj < H)
    pts, key = pts[ok], (cj * W + ci)[ok]
    order = np.argsort(key, kind='stable')
    pts, key = pts[order], key[order]
    start = np.searchsorted(key, np.arange(W * H + 1))
    area = (2 * VIEW) ** 2
    near = np.unique(np.r_[key, key - 1, key + 1, key - W, key + W])
    for c in near[(near >= 0) & (near < W * H)]:
        j, i = divmod(int(c), W)
        rows = [pts[start[y * W + max(i - 1, 0)]:start[y * W + min(i + 1, W - 1) + 1]] for y in range(max(j - 1, 0), min(j + 2, H))]
        a = np.vstack(rows) - (((i + 0.5) * kx), top - (j + 0.5) * ky, 0)
        a = a[(np.abs(a[:, 0]) < VIEW) & (np.abs(a[:, 1]) < VIEW)]
        if len(a) * SAMPLE < 0.3:
            continue
        # Four-fold mean: streets that cross at a right angle agree.
        m = np.exp(4j * a[:, 2]).mean()
        th = (np.angle(m) / 4) % (math.pi / 2)
        turn = np.abs(np.remainder(a[:, 2] - th + math.pi / 2, math.pi) - math.pi / 2)
        across = a[:, 1] * math.cos(th) - a[:, 0] * math.sin(th)
        along = a[:, 0] * math.cos(th) + a[:, 1] * math.sin(th)
        one = (turn < math.pi / 4).astype(float)
        g1, p1, s1 = family(across, one, area)
        # The second family heads a quarter turn left, so its left is minus the first heading.
        g2, p2, s2 = family(-along, 1 - one, area)
        fit = abs(m) * math.sqrt((s1 ** 2 * one.sum() + s2 ** 2 * (len(a) - one.sum())) / len(a))
        out[:, j, i] = [round(th / (math.pi / 2) * 256) % 256, round(g1 / GAP), round(g2 / GAP), int(p1 * 256), int(p2 * 256), round(255 * min(fit, 1))]
    return out


def main():
    pts = points(sys.argv[1])
    print(round(len(pts) * SAMPLE), 'km of streets')
    out = os.path.join(HERE, '..', '..', 'window', 'van-streets.png')
    a = bake(pts)
    Image.fromarray(np.vstack(list(a))).save(out, optimize=True)
    f = a[5][a[5] > 0]
    print('van-streets.png', os.path.getsize(out), 'cells', len(f), 'fit deciles', np.percentile(f, range(10, 100, 10)).astype(int))


if __name__ == '__main__':
    main()
