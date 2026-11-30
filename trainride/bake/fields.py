"""Farm fields beside the line from the national parcel maps: fields.png, in the toy folder.

Usage: python3 fields.py <bake folder> [fetch | bake]   (no stage: both)
fetch: pages each config.fields source's OGC API Features by bbox, chunk by chunk along the line,
       on both sides out to 4.3 km. Writes raw/fields/<source>/<k>.json (cached per chunk).
bake: fields.png is 8192 x 512, RGB. Texel (c, r) is route metre (c + 0.5) * L / 8192 - L / 8192 at offset t = 8 r + 4 m.
      R: class * 16 + a seed per parcel. G: metres to the parcel's edge, times 4, up to 8 m.
      B: the parcel's heading against the line, 0 to pi, in 64 steps of 4.
Classes: 0 none, 1 meadow, 2 extensive meadow, 3 pasture, 4 litter meadow, 5 maize, 6 cereal,
7 oilseed and pulses, 8 vegetables and roots, 9 vines, 10 orchard, 11 berries, 12 under glass or plastic, 13 hedge or wood.
"""
import glob, json, math, re, sys, zlib
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt
from common import load, local, get
from frame import Frame

cfg, bake, raw, toy = load()
en, ll = local(cfg)
F = Frame(cfg, raw)
L = F.L
stage = sys.argv[2] if len(sys.argv) > 2 else 'all'

if stage in ('fetch', 'all'):
    STEP, REACH = 4000.0, 4300.0
    for src in cfg['fields']:
        d = raw / 'fields' / src['name']; d.mkdir(parents=True, exist_ok=True)
        def chunk(k):
            p = d / f'{k}.json'
            if p.exists(): return 0
            s0 = k * STEP
            e, n = F.band(np.array([max(0, s0 - 100), min(L, s0 + STEP + 100)]), np.array([-REACH, REACH]))
            la, lo = ll(e.ravel(), n.ravel())
            b = f'{min(lo):.5f},{min(la):.5f},{max(lo):.5f},{max(la):.5f}'
            url = f"{src['url']}/collections/{src['collection']}/items?bbox={b}&limit={src.get('limit', 1000)}&f={src['format']}"
            feats = []
            while url:
                j = json.loads(get(url, timeout=300))
                feats += [[f.get('id') or f['properties'].get(src.get('id', 'id')), f['properties'], f['geometry']] for f in j['features']]
                url = next((l['href'] for l in j.get('links', []) if l.get('rel') == 'next'), None) if j['features'] else None
            p.write_text(json.dumps(feats))
            return len(feats)
        n = int(math.ceil(L / STEP))
        with ThreadPoolExecutor(3) as ex: got = list(ex.map(chunk, range(n)))
        size = sum(x.stat().st_size for x in d.glob('*.json'))
        print(f"{src['name']}: {n} chunks, {sum(got)} parcels fetched now, {size / 1e6:.0f} MB on disk", flush=True)

if stage in ('bake', 'all'):
    # Patterns, first match wins: crop names in Dutch, from either map.
    # Short words need word edges: grasland holds "sla", kruiden holds "ui", kastanje holds "kas".
    # Ditches and farm buildings are no field.
    RULES = [(0, r'\bsloot|water, overig|landbouwinfrastructuur'), (12, r'onder glas|\bglas|\bkas\b|kassen|plastic|folie|\btunnel'), (11, r'aardbei|\bbes\b|bessen|framboo|frambozen|braam|bramen'),
             (9, r'druif|druiven|wijn'), (10, r'appel|\bpeer|\bperen|\bkers|pruim|boomgaard|fruit|noten|kastanje|boomkwekerij|boomteelt|laanbomen|boomkweek|haagplanten|sierheester|containerveld|vaste planten'),
             (13, r'\bbos\b|bosje|houtwal|houtsingel|\bheg\b|\bhaag|hakhout|struweel|bomenrij|boomgroep'),
             (5, r'mais|maïs'), (7, r'koolzaad|\berwt|\bboon|bonen|lupine|peulvrucht|soja|\bvlas'),
             (6, r'tarwe|gerst|rogge|haver|triticale|spelt|graan|granen|boekweit'),
             (8, r'aardappel|biet|bieten|\bui\b|\buien|wortel|\bpeen|\bkool\b|kolen|spruit|\bprei|\bsla\b|spinazie|witlof|asperge|groente|bloembol|\bbollen|tulp|lelie|narcis|cichorei|\bkruid|sierteelt|sierplant|bloemen'),
             (2, r'natuur|braak|akkerrand|bufferstrook|extensief|\brand|wild gras|stroken|drachtplanten'),
             (1, r'gras|klaver|luzerne|voeder')]
    RULES = [(c, re.compile(p)) for c, p in RULES]
    def cls(*names):
        s = ' '.join(str(x) for x in names if x).lower()
        for c, rx in RULES:
            if rx.search(s): return c
        return 0
    P, seen = [], set()
    for src in cfg['fields']:
        for f in sorted(glob.glob(str(raw / 'fields' / src['name'] / '*.json'))):
            for ident, props, geom in json.load(open(f)):
                key = f"{src['name']}:{ident}"
                if key in seen or not geom: continue
                seen.add(key)
                c = cls(*(props.get(k) for k in src['names']))
                polys = [geom['coordinates']] if geom['type'] == 'Polygon' else geom['coordinates'] if geom['type'] == 'MultiPolygon' else []
                loc = []
                for poly in polys:
                    rr = []
                    for ring in poly:
                        a = np.array(ring, float)
                        x, y = en(a[:, 1], a[:, 0]); rr.append(np.stack([x, y], 1))
                    loc.append(rr)
                if loc: P.append((key, c, loc))
    print(len(P), 'parcels; class share', np.round(np.bincount([p[1] for p in P], minlength=14) / max(1, len(P)), 3).tolist(), flush=True)
    NS, NT, DT = 8192, 512, 8.0
    # The land texture draws route metre x - L / 8192 at world x; this bake follows the drawn land.
    ss = (np.arange(NS) + 0.5) * L / NS - L / 8192
    tt = (np.arange(NT) + 0.5) * DT
    pe, pn = F.band(ss.clip(0, L), tt)
    info = [(0, 0, 0.0)]
    for key, c, loc in P:
        ring = max((r[0] for r in loc), key=len)
        dd = ring - ring.mean(0)
        w, v = np.linalg.eigh(dd.T @ dd)
        info.append((c, zlib.crc32(key.encode()) % 16, math.atan2(v[1, 1], v[0, 1])))
    info = np.array(info)
    boxes = np.array([(min(r[0][:, 0].min() for r in loc), max(r[0][:, 0].max() for r in loc),
                       min(r[0][:, 1].min() for r in loc), max(r[0][:, 1].max() for r in loc)) for _, _, loc in P])
    PX, CH = 2.0, 128
    out = np.zeros((NS, NT, 3), np.uint8)
    PID = np.zeros((NS, NT), np.int32); REL = np.zeros((NS, NT))
    along = np.arctan2(np.gradient(pn, axis=0), np.gradient(pe, axis=0))
    for c0 in range(0, NS, CH):
        e, n = pe[c0:c0 + CH], pn[c0:c0 + CH]
        e0, e1, n0, n1 = e.min() - 60, e.max() + 60, n.min() - 60, n.max() + 60
        w, h = int((e1 - e0) / PX) + 2, int((n1 - n0) / PX) + 2
        img = Image.new('I', (w, h), 0); dr = ImageDraw.Draw(img)
        hit = np.nonzero((boxes[:, 1] >= e0) & (boxes[:, 0] <= e1) & (boxes[:, 3] >= n0) & (boxes[:, 2] <= n1))[0]
        for i in hit:
            for rr in P[i][2]:
                dr.polygon([((x - e0) / PX, (n1 - y) / PX) for x, y in rr[0]], fill=int(i) + 1)
                for hole in rr[1:]: dr.polygon([((x - e0) / PX, (n1 - y) / PX) for x, y in hole], fill=0)
        a = np.asarray(img, np.int32)
        # Edge pixels: any neighbour holds another parcel.
        edge = np.zeros(a.shape, bool)
        edge[1:] |= a[1:] != a[:-1]; edge[:-1] |= a[1:] != a[:-1]
        edge[:, 1:] |= a[:, 1:] != a[:, :-1]; edge[:, :-1] |= a[:, 1:] != a[:, :-1]
        dist = distance_transform_edt(~edge) * PX
        iy, ix = np.clip(((n1 - n) / PX).astype(int), 0, h - 1), np.clip(((e - e0) / PX).astype(int), 0, w - 1)
        pid = a[iy, ix]
        c, sd, ang = info[pid, 0], info[pid, 1], info[pid, 2]
        out[c0:c0 + CH, :, 0] = (c * 16 + sd).astype(np.uint8)
        out[c0:c0 + CH, :, 1] = np.clip(np.round(dist[iy, ix] * 4), 0, 32).astype(np.uint8)
        PID[c0:c0 + CH], REL[c0:c0 + CH] = pid, np.mod(ang - along[c0:c0 + CH], math.pi)
        if c0 % 2048 == 0: print(f'  {c0 * L / NS / 1000:5.1f} km', flush=True)
    # One heading per parcel, the axial mean of its texels: a flat value compresses well.
    z = np.exp(2j * REL.ravel())
    zs = np.bincount(PID.ravel(), z.real, len(info)) + 1j * np.bincount(PID.ravel(), z.imag, len(info))
    hd = np.mod(np.angle(zs) / 2, math.pi)
    out[..., 2] = (np.round(hd[PID] / math.pi * 64).astype(int) % 64 * 4).astype(np.uint8)
    # The ride loops: over the last 3 km the fields thin out, parcel by parcel.
    k = ss > L - 3000
    fade = ((ss[k] - (L - 3000)) / 3000)[:, None]
    out[k, :, 0] = np.where(fade * 16 > out[k, :, 0] % 16, 0, out[k, :, 0])
    Image.fromarray(out.transpose(1, 0, 2)).save(toy / 'fields.png', optimize=True)
    cl_ = out[..., 0] // 16
    print(f'fields.png {(toy / "fields.png").stat().st_size / 1e6:.2f} MB; texel class share', [round(float((cl_ == i).mean()), 3) for i in range(14)])
