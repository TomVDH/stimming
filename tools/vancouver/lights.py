"""Bake Window seat's lamp light by district: window/van-lights.png.

Run: python -I tools/vancouver/lights.py <cache dir>
It needs numpy, Pillow and scipy. The cache dir stays outside the repo.

Source: OpenStreetMap (ODbL 1.0), by Overpass: the small streets, land use, tall buildings.

One grey sheet, two tiles top to bottom, each on the land file's grid:
  1. The lamp light: 255 is GLOW times the light of a plain town street.
  2. The yard share: ports, rail yards and works, lit by masts and not by streets.
window/src/van.ts holds the same GLOW.
"""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
from osm import areas
from streets import points, LON0, LON1, LAT0, LAT1, KM_LON, KM_LAT, SAMPLE

W, H = 1024, 550
# Land use is drawn finer than the grid, then averaged.
FINE = 4
GLOW = 2.5
TX = (LON1 - LON0) * KM_LON / W
# The light each land use adds, and its yard share.
USES = {'port': (1.1, 1.0), 'industrial': (0.35, 0.6), 'railway': (0.1, 0.7), 'commercial': (0.6, 0.0), 'retail': (0.8, 0.0)}


# Works that burn floodlights all night, as docks do.
FLOODLIT = ('port', 'container_terminal', 'container_stacking', 'shipyard', 'refinery', 'transloading')


def kind(tags):
    return 'port' if tags.get('industrial') in FLOODLIT else tags['landuse']


def rings(parts):
    """Closed rings from a relation's loose ways, joined end to end."""
    parts, out = [list(p) for p in parts if len(p) > 1], []
    while parts:
        r = parts.pop()
        while r[0] != r[-1]:
            i = next((i for i, p in enumerate(parts) if r[-1] in (p[0], p[-1])), None)
            if i is None:
                break
            p = parts.pop(i)
            r += p[1:] if p[0] == r[-1] else p[-2::-1]
        if len(r) > 3:
            out.append(r)
    return out


def share(land, use):
    """How much of each texel this land use covers, 0 to 1."""
    im = Image.new('L', (W * FINE, H * FINE))
    d = ImageDraw.Draw(im)
    for tags, parts in land:
        if kind(tags) == use:
            for r in rings(parts):
                d.polygon([((x - LON0) / (LON1 - LON0) * W * FINE, (LAT1 - y) / (LAT1 - LAT0) * H * FINE) for x, y in r], fill=255)
    return np.asarray(im.reduce(FINE), float) / 255


def splat(lon, lat, weight, sigma):
    """Weighted points as a density per square km, blurred over sigma km."""
    a = np.histogram2d((LAT1 - lat) / (LAT1 - LAT0), (lon - LON0) / (LON1 - LON0), (H, W), ((0, 1), (0, 1)), weights=weight)[0]
    return gaussian_filter(a, sigma / TX) / TX ** 2


def main():
    cache = sys.argv[1]
    land, tall = areas(cache, (LON0, LON1, LAT0, LAT1))
    p = points(cache)
    lon, lat = LON0 + p[:, 0] / KM_LON, LAT0 + p[:, 1] / KM_LAT
    streets = splat(lon, lat, np.full(len(p), SAMPLE), 0.35)
    t = np.array(tall, float)
    towers = splat(t[:, 0], t[:, 1], t[:, 2], 0.22)
    # Loose suburbs hold about 8 km of street per square km; a tight grid holds 16.
    light = 0.4 + 0.6 * np.clip((streets - 5) / 12, 0, 1)
    yard = np.zeros((H, W))
    for use, (add, y) in USES.items():
        s = gaussian_filter(share(land, use), 0.4)
        light += add * s
        yard = np.maximum(yard, y * s)
        print(use, round(s.sum() * TX * TX, 1), 'km2')
    light += 1.3 * (1 - np.exp(-towers / 900))
    out = os.path.join(HERE, '..', '..', 'window', 'van-lights.png')
    a = np.vstack([np.clip(light / GLOW, 0, 1), yard])
    # Coarse steps keep the file small; the shader blends between texels.
    Image.fromarray((np.round(a * 85) * 3).astype(np.uint8)).save(out, optimize=True)
    print('van-lights.png', os.path.getsize(out), len(tall), 'tall buildings')


if __name__ == '__main__':
    main()
