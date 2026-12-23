"""Roads and land use from OpenStreetMap, by small Overpass queries; each answer stays in the cache."""
import json, os, time, urllib.parse, urllib.request

SERVER = 'https://overpass-api.de/api/interpreter'
# The server refuses the default agent name.
AGENT = 'road-bake/1.0'
MAIN = 'motorway|trunk|primary|secondary|tertiary'
LOCAL = 'residential|unclassified|living_street'
USE = 'industrial|commercial|retail|port|railway'
COLS, ROWS = 6, 4


def ask(query, path):
    """One query, cached; a busy server gets longer waits."""
    if not os.path.exists(path):
        body = urllib.parse.urlencode({'data': query}).encode()
        for wait in (10, 20, 40, 80, 160, 320, 0):
            try:
                req = urllib.request.Request(SERVER, data=body, headers={'User-Agent': AGENT})
                with urllib.request.urlopen(req, timeout=200) as r:
                    raw = r.read()
                # A timeout on the server still answers 200, with a remark.
                if 'remark' in json.loads(raw):
                    raise OSError('partial answer')
                with open(path + '.part', 'wb') as f:
                    f.write(raw)
                os.replace(path + '.part', path)
                break
            except (OSError, ValueError) as e:
                if not wait:
                    raise SystemExit(f'overpass failed: {e}')
                time.sleep(wait)
        time.sleep(1)
    with open(path, 'rb') as f:
        return json.load(f)


def tiles(cache, box, name, select):
    """Every map element in the box, each once. select(bbox) writes one tile's query."""
    lon0, lon1, lat0, lat1 = box
    d = os.path.join(cache, 'overpass')
    os.makedirs(d, exist_ok=True)
    out = {}
    for j in range(ROWS):
        for i in range(COLS):
            w, e = (lon0 + (lon1 - lon0) * (i + k) / COLS for k in (0, 1))
            s, n = (lat0 + (lat1 - lat0) * (j + k) / ROWS for k in (0, 1))
            q = '[out:json][timeout:180];' + select(f'({s:.4f},{w:.4f},{n:.4f},{e:.4f})')
            for el in ask(q, os.path.join(d, f'{name}_{i}_{j}.json'))['elements']:
                out[el['type'], el['id']] = el
    # A fixed order keeps the bake the same from run to run.
    return [out[k] for k in sorted(out)]


def line(geometry):
    return [(g['lon'], g['lat']) for g in geometry if g]


def roads(cache, box, kinds=MAIN, name='roads'):
    """Every road of these kinds in the box as (tags, [(lon, lat), ...]), each way once."""
    els = tiles(cache, box, name, lambda b: f'way["highway"~"^({kinds})(_link)?$"]{b};out tags geom;')
    return [(el['tags'], line(el['geometry'])) for el in els if el['type'] == 'way']


def areas(cache, box):
    """Land that works at night, as (tags, [ring, ...]), and tall buildings as (lon, lat, floors)."""
    els = tiles(cache, box, 'use', lambda b: (
        f'way["landuse"~"^({USE})$"]{b};out tags geom;'
        f'way["building"]["building:levels"~"^([7-9]|[1-9][0-9])$"]{b};out tags center;'))
    land = [(el['tags'], [line(el['geometry'])]) for el in els if 'geometry' in el]
    tall = [(el['center']['lon'], el['center']['lat'], int(el['tags']['building:levels'])) for el in els if 'center' in el]
    # Areas of several parts are few: one query takes them all, with their members.
    q = f'[out:json][timeout:180];relation["landuse"~"^({USE})$"]({box[2]},{box[0]},{box[3]},{box[1]});out geom;'
    for el in ask(q, os.path.join(cache, 'overpass', 'use_parts.json'))['elements']:
        land.append((el['tags'], [line(m['geometry']) for m in el['members'] if m.get('geometry') and m['role'] != 'inner']))
    return land, tall
