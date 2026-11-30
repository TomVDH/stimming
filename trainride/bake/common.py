"""Shared parts of the train ride bake: the config, local metres, HTTP with a cache.

Every tool runs from the repo root with one argument, the line's bake folder:
    python3 trainride/bake/<tool>.py benelux/bake
The folder holds config.json; raw downloads go to <folder>/raw/ (git-ignored).
The baked files go to the toy folder, the bake folder's parent.
"""
import json, os, sys, time, urllib.request, urllib.parse, urllib.error
from pathlib import Path

UA = 'stimming-bake'


def load(argv=None):
    """Returns (config, bake folder, raw folder, toy folder)."""
    argv = argv or sys.argv
    if len(argv) < 2:
        sys.exit(f'usage: python3 {argv[0]} <bake folder>')
    bake = Path(argv[1]).resolve()
    cfg = json.loads((bake / 'config.json').read_text())
    raw = bake / 'raw'
    raw.mkdir(exist_ok=True)
    return cfg, bake, raw, bake.parent


def local(cfg):
    """Projections between WGS84 and the line's metric grid (cfg['crs'], e.g. EPSG:25831)."""
    from pyproj import Transformer
    fwd = Transformer.from_crs('EPSG:4326', cfg['crs'], always_xy=True)
    inv = Transformer.from_crs(cfg['crs'], 'EPSG:4326', always_xy=True)
    en = lambda lat, lon: fwd.transform(lon, lat)
    ll = lambda e, n: tuple(reversed(inv.transform(e, n)))
    return en, ll


def get(url, path=None, data=None, tries=4, timeout=300):
    """Fetches url (POSTs data when given), with retries. Caches to path when given.
    A 404 means no data there: it returns b'' and leaves a <path>.none marker."""
    if path and Path(path).exists() and Path(path).stat().st_size > 0:
        return Path(path).read_bytes()
    if path and Path(str(path) + '.none').exists():
        return b''
    body = urllib.parse.urlencode(data).encode() if isinstance(data, dict) else data
    for k in range(tries):
        try:
            req = urllib.request.Request(url, data=body, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                b = r.read()
            if path:
                tmp = Path(str(path) + '.part')
                tmp.write_bytes(b)
                os.replace(tmp, path)
            return b
        except urllib.error.HTTPError as e:
            if e.code == 404:
                if path: Path(str(path) + '.none').write_text('')
                return b''
            wait = 10 * (k + 1)
            print(f'  retry {k + 1}/{tries} in {wait} s: {str(e)[:120]}', flush=True)
            time.sleep(wait)
        except Exception as e:
            wait = 10 * (k + 1)
            print(f'  retry {k + 1}/{tries} in {wait} s: {str(e)[:120]}', flush=True)
            time.sleep(wait)
    raise SystemExit(f'failed: {url[:160]}')


# The public Overpass server. The mirrors tried here hung or failed TLS (2026-11-29).
OVERPASS = 'https://overpass-api.de/api/interpreter'


def overpass(query, path):
    """Runs an Overpass query once and caches its JSON. A busy server (502, 504) gets a longer wait each time."""
    if Path(path).exists() and Path(path).stat().st_size > 0:
        return json.loads(Path(path).read_text())
    for k in range(14):
        try:
            req = urllib.request.Request(OVERPASS, data=urllib.parse.urlencode({'data': query}).encode(), headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=600) as r:
                b = r.read()
            d = json.loads(b)
            if 'remark' in d and 'error' in d['remark'].lower(): raise RuntimeError(d['remark'][:120])
            tmp = Path(str(path) + '.part'); tmp.write_bytes(b); os.replace(tmp, path)
            return d
        except Exception as e:
            wait = min(20 * (k + 1), 120)
            print(f'  overpass: {str(e)[:100]}; next try in {wait} s', flush=True)
            time.sleep(wait)
    raise SystemExit('overpass failed')
