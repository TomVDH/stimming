"""Fetches terrain heights over the download corridors, in squares, from each source's WCS.

Reads raw/corridor.json (grid.py). Writes raw/dem/<source>-<res>/<x>_<y>.tif (cached; reruns fetch only what is missing).
config.heights: a list of sources, each {name, crs, url, kind ('wcs2', 'wcs1' or 'wms'), coverage, lat: [min, max]}.
Each source fetches the far band at 25 m in 10 km squares and the near band at 4 m in 2 km squares.
"""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from common import load, get
from squares import squares as find_squares

cfg, bake, raw, toy = load()
cor = json.loads((raw / 'corridor.json').read_text())
BANDS = [('far', 25, 10000), ('near', 4, 2000)]
# The surface models (roofs and canopy) cover only the building band, at 4 m: python3 heights.py <bake> surface
SURFACE = len(sys.argv) > 2 and sys.argv[2] == 'surface'
if SURFACE: BANDS = [('bld', 4, 2000)]

def squares(src, band, size):
    return find_squares(src['crs'], cor[band], size, src.get('lat', (-90, 90)))

def url(src, x, y, size, res):
    n = size // res
    # A WMS that serves raw heights as GeoTIFF (Brussels UrbIS DTM).
    if src['kind'] == 'wms':
        return (f"{src['url']}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS={src['coverage']}&STYLES=raster&CRS={src['crs']}"
                f"&BBOX={x},{y},{x + size},{y + size}&WIDTH={n}&HEIGHT={n}&FORMAT=image/geotiff")
    if src['kind'] == 'wcs2':
        return (f"{src['url']}?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID={src['coverage']}&FORMAT=image/tiff"
                f"&SUBSET=x({x},{x + size})&SUBSET=y({y},{y + size})&SCALESIZE=x({n}),y({n})")
    return (f"{src['url']}?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE={src['coverage']}&CRS={src['crs']}"
            f"&BBOX={x},{y},{x + size},{y + size}&WIDTH={n}&HEIGHT={n}&FORMAT=GeoTIFF")

jobs = []
for src in (cfg['surfaces'] if SURFACE else cfg['heights']):
    for band, res, size in BANDS:
        d = raw / 'dem' / f"{src['name']}-{res}m"; d.mkdir(parents=True, exist_ok=True)
        sq = squares(src, band, size)
        print(f"{src['name']} {band}: {len(sq)} squares of {size // 1000} km at {res} m", flush=True)
        for x, y in sq: jobs.append((url(src, x, y, size, res), d / f'{x}_{y}.tif'))
todo = [j for j in jobs if not (j[1].exists() and j[1].stat().st_size > 0)]
print(f'{len(jobs)} squares, {len(todo)} to fetch', flush=True)
done = [0]
def one(j):
    b = get(j[0], j[1], timeout=300)
    done[0] += 1
    if done[0] % 25 == 0: print(f'  {done[0]}/{len(todo)}', flush=True)
    return len(b)
with ThreadPoolExecutor(4) as ex:
    total = sum(ex.map(one, todo))
print(f'fetched {total / 1e6:.1f} MB')
# Trial windows (config.track_profile): 1 m squares along the track itself.
if not SURFACE and cfg.get('track_profile'):
    import trackz
    print('track profile:', trackz.fetch(cfg, raw), '1 m squares fetched')
