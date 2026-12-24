"""Bake Window seat's main roads: window/van-roads.png.

Run: python -I tools/vancouver/roads.py <cache dir>
It needs numpy, Pillow and scipy. The cache dir stays outside the repo.

Source: OpenStreetMap, motorway to tertiary with links (ODbL 1.0), by Overpass.

Each texel holds the straight line that its nearest road follows there.
So a coarse grid still draws thin, sharp roads.
One grey sheet, four tiles top to bottom:
  1. The distance from the texel's centre to the road, left of travel positive.
     128 is zero; one step is STEP km. 0 means no road in reach.
  2. The road's heading: 256 steps to a turn, 0 east, 64 north.
  3. The length along the road at the nearest point, 256 steps to PHASE km.
  4. The class in bits 0 to 2, one-way in bit 3, the road's own number in bits 4 to 7.
Tiles 2 to 4 are blank past NEAR km and past a road's end; only the distance counts there.
window/src/van.ts holds the same STEP and PHASE.
"""
import math, os, sys
from collections import defaultdict
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
from osm import roads

# The same box and km scale as bake.py and window/src/van.ts.
LON0, LON1, LAT0, LAT1 = -124.3, -121.3, 48.85, 49.90
KM_LON, KM_LAT = 72.48, 111.2
W, H = 2048, 1100
STEP, PHASE, NEAR = 0.004, 2.8, 0.25
REACH = 127 * STEP
# Class codes, and the km a class gives away to a bigger road nearby.
CLASS = {'motorway': 6, 'trunk': 5, 'primary': 4, 'secondary': 3, 'tertiary': 2}
GIVE = {6: 0.0, 5: 0.005, 4: 0.01, 3: 0.02, 2: 0.03, 1: 0.05}
# The spacing of the points that stand for the roads, in km.
SAMPLE = 0.01


def lines(cache):
    """Open roads as (class, one-way, points in map km), in the travel direction."""
    out = []
    for tags, geom in roads(cache, (LON0, LON1, LAT0, LAT1)):
        # A tunnel shows no lamps from the air.
        if tags.get('tunnel', 'no') != 'no' or len(geom) < 2:
            continue
        kind = tags['highway']
        code = 1 if kind.endswith('_link') else CLASS[kind]
        way = tags.get('oneway', 'yes' if kind.startswith('motorway') or tags.get('junction') == 'roundabout' else 'no')
        p = [((x - LON0) * KM_LON, (y - LAT0) * KM_LAT) for x, y in geom]
        out.append((code, way in ('yes', '1', 'true', '-1'), p[::-1] if way == '-1' else p))
    return out


def chains(ways):
    """Join ways end to end into long roads, so the length runs on without a jump."""
    key = lambda q: (round(q[0], 5), round(q[1], 5))
    ends = defaultdict(list)
    for i, (code, one, p) in enumerate(ways):
        ends[key(p[0])].append((i, 0))
        ends[key(p[-1])].append((i, 1))
    used = [False] * len(ways)

    def grow(line, code, one):
        while True:
            a, b = line[-2], line[-1]
            ha, best = math.atan2(b[1] - a[1], b[0] - a[0]), None
            for i, end in ends[key(b)]:
                if used[i] or ways[i][0] != code or ways[i][1] != one or (one and end):
                    continue
                q = ways[i][2][::-1] if end else ways[i][2]
                turn = abs(math.remainder(math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]) - ha, 2 * math.pi))
                # A sharper turn is another road.
                if turn < 0.8 and (best is None or turn < best[0]):
                    best = (turn, i, q)
            if best is None:
                return line
            used[best[1]] = True
            line = line + best[2][1:]

    out = []
    for i, (code, one, p) in enumerate(ways):
        if used[i]:
            continue
        used[i] = True
        line = grow(list(p), code, one)
        # A two-way road also grows from its first end.
        if not one:
            line = grow(line[::-1], code, one)
        out.append((code, one, line))
    return out


def samples(roads_):
    """Points every SAMPLE km: x, y, heading, length, and the packed class."""
    out = defaultdict(list)
    for n, (code, one, line) in enumerate(roads_):
        p = np.array(line)
        d = np.hypot(*np.diff(p, axis=0).T)
        p, d = p[np.r_[True, d > 1e-6]], d[d > 1e-6]
        if not len(d):
            continue
        s = np.r_[0, np.cumsum(d)]
        t = np.linspace(0, s[-1], max(2, math.ceil(s[-1] / SAMPLE) + 1))
        x, y = np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])
        # The heading over about 40 m smooths the drawn corners.
        a = np.maximum(t - 0.02, 0), np.minimum(t + 0.02, s[-1])
        h = np.arctan2(np.interp(a[1], s, p[:, 1]) - np.interp(a[0], s, p[:, 1]), np.interp(a[1], s, p[:, 0]) - np.interp(a[0], s, p[:, 0]))
        tag = code | (8 if one else 0) | ((n * 7 % 16) << 4)
        out[code].append(np.c_[x, y, h, t, np.full(len(t), tag)])
    return {k: np.vstack(v) for k, v in out.items()}


def bake(pts, w, h):
    kx, ky = (LON1 - LON0) * KM_LON / w, (LAT1 - LAT0) * KM_LAT / h
    X, Y = np.meshgrid((np.arange(w) + 0.5) * kx, (h - np.arange(h) - 0.5) * ky)
    c = np.c_[X.ravel(), Y.ravel()]
    best, row = np.full(len(c), np.inf), np.zeros((len(c), 5))
    for code, a in sorted(pts.items(), reverse=True):
        d, i = cKDTree(a[:, :2]).query(c, distance_upper_bound=REACH, workers=-1)
        hit = d + GIVE[code] < best
        best[hit] = d[hit] + GIVE[code]
        row[hit] = a[i[hit]]
    ok = np.isfinite(best)
    ang = np.round(row[:, 2] / (2 * math.pi) * 256) % 256
    dx, dy = np.cos(ang / 128 * math.pi), np.sin(ang / 128 * math.pi)
    qx, qy = c[:, 0] - row[:, 0], c[:, 1] - row[:, 1]
    ahead = dx * qx + dy * qy
    off, along = dx * qy - dy * qx, row[:, 3] + ahead
    d = np.hypot(qx, qy)
    # A texel past a road's end holds no line, so the road stops there.
    near = ok & (d < NEAR) & (np.abs(ahead) < 0.05)
    off = np.where(near, off, d)
    t1 = np.where(ok, 128 + np.clip(np.round(off / STEP), -127, 127), 0)
    t2 = np.where(near, ang, 0)
    t3 = np.where(near, np.floor((along / PHASE % 1) * 256) % 256, 0)
    t4 = np.where(near, row[:, 4], 0)
    return np.vstack([t.reshape(h, w).astype(np.uint8) for t in (t1, t2, t3, t4)])


def main():
    ways = lines(sys.argv[1])
    long_ = chains(ways)
    pts = samples(long_)
    print(len(ways), 'ways,', len(long_), 'roads,', round(sum(len(a) for a in pts.values()) * SAMPLE), 'km')
    out = os.path.join(HERE, '..', '..', 'window', 'van-roads.png')
    Image.fromarray(bake(pts, W, H)).save(out, optimize=True)
    print('van-roads.png', os.path.getsize(out))


if __name__ == '__main__':
    main()
