"""Fixed squares in a source's own grid that cover a corridor outline."""
import numpy as np
from pyproj import Transformer


def inside(poly, x, y):
    """Even-odd test of points (x, y) against a polygon [(x, y), ...]."""
    px, py = np.array([p[0] for p in poly]), np.array([p[1] for p in poly])
    c = np.zeros(np.shape(x), bool)
    j = len(px) - 1
    for i in range(len(px)):
        hit = ((py[i] > y) != (py[j] > y)) & (x < (px[j] - px[i]) * (y - py[i]) / (py[j] - py[i] + 1e-12) + px[i])
        c ^= hit; j = i
    return c


def squares(crs, ring, size, lat=(-90, 90)):
    """Lower-left corners of the size-metre squares in crs that touch the outline ring [(lat, lon), ...].
    A square counts when one of 25 sample points lies inside; lat limits its centre's latitude."""
    T = Transformer.from_crs('EPSG:4326', crs, always_xy=True)
    B = Transformer.from_crs(crs, 'EPSG:4326', always_xy=True)
    xs, ys = T.transform([p[1] for p in ring], [p[0] for p in ring])
    poly = list(zip(xs, ys))
    x0, x1 = int(min(xs) // size * size), int(max(xs) // size * size + size)
    y0, y1 = int(min(ys) // size * size), int(max(ys) // size * size + size)
    g = np.linspace(0, size, 5)
    out = []
    for x in range(x0, x1, size):
        for y in range(y0, y1, size):
            gx, gy = np.meshgrid(x + g, y + g)
            if not inside(poly, gx, gy).any(): continue
            if lat[0] <= B.transform(x + size / 2, y + size / 2)[1] <= lat[1]: out.append((x, y))
    return out
