"""Reads the cached OSM chunks (osm.py): deduplicated elements, and outlines as rings in local metres."""
import glob, json
import numpy as np


def elements(raw, layer):
    seen = {}
    for f in sorted(glob.glob(str(raw / 'osm' / layer / '*.json'))):
        for e in json.load(open(f))['elements']:
            seen.setdefault((e['type'], e['id']), e)
    return list(seen.values())


def rings(ways):
    """Joins open ways end to end into closed rings where they meet."""
    ways = [w[:] for w in ways if len(w) > 1]; out = []
    while ways:
        r = ways.pop(0)
        while r[0] != r[-1]:
            for i, w in enumerate(ways):
                if w[0] == r[-1]: r += w[1:]; ways.pop(i); break
                if w[-1] == r[-1]: r += w[::-1][1:]; ways.pop(i); break
            else: break
        out.append(r)
    return out


def areas(raw, layer, en, min_area=0.0):
    """Water-like outlines: (outer rings, inner rings) in local metres; outer rings smaller than min_area m2 drop out."""
    toEN = lambda r: np.stack([np.asarray(v) for v in en(np.array([p[0] for p in r]), np.array([p[1] for p in r]))], 1)
    area = lambda a: 0.5 * abs(np.dot(a[:, 0], np.roll(a[:, 1], 1)) - np.dot(a[:, 1], np.roll(a[:, 0], 1)))
    outer, inner = [], []
    for e in elements(raw, layer):
        if e['type'] == 'way' and 'geometry' in e:
            outer.append([(p['lat'], p['lon']) for p in e['geometry']])
        elif e['type'] == 'relation':
            mem = e.get('members', [])
            outer += rings([[(p['lat'], p['lon']) for p in m['geometry']] for m in mem if m.get('role') == 'outer' and 'geometry' in m])
            inner += rings([[(p['lat'], p['lon']) for p in m['geometry']] for m in mem if m.get('role') == 'inner' and 'geometry' in m])
    outer = [toEN(r) for r in outer if len(r) > 2]
    outer = [a for a in outer if area(a) >= min_area]
    inner = [toEN(r) for r in inner if len(r) > 2]
    return outer, inner
