# Bakes one tower of the Vancouver Condos Pack for the local probe page.
# The pack is Smilies' work (Paradox Mods 140938). Its output stays local.
# Output goes to sonder/bake/raw/cs2/, which git ignores.
# Run: python sonder/bake/cs2/probe.py [model name]
# Needs Python 3.14 (compression.zstd) and Pillow.
import os, re, sys, json, math, glob, struct, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import export  # noqa: E402
from compression import zstd  # noqa: E402
from PIL import Image  # noqa: E402

PACK = os.path.expandvars(r'%USERPROFILE%\AppData\LocalLow\Colossal Order\Cities Skylines II\.cache\Mods\pdx_mods\140938_*\*.cok')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'raw', 'cs2')
MODEL = sys.argv[1] if len(sys.argv) > 1 else 'NA_SmiliesResidentialHigh001_L5_5x4'
# The slab band the room shader keeps above each pane, in metres.
BAND = 0.32


def vt_image(d):
    """Stitches the mip-0 tiles of a VT texture."""
    ts, w, h = struct.unpack_from('<3H', d, 21)
    cols, rows = math.ceil(w / ts), math.ceil(h / ts)
    img = Image.new('RGB', (cols * ts, rows * ts))
    i, k = 0, 0
    while k < cols * rows and (i := d.find(bytes.fromhex('28b52ffd'), i)) >= 0:
        z = zstd.ZstdDecompressor()
        t = z.decompress(d[i:])
        i = len(d) - len(z.unused_data)
        f = int(round(4 * math.sqrt(len(t) / 16 / 1.25)))
        pad = (f - ts) // 2
        im = Image.frombytes('RGBA', (f, f), t[:(f // 4) ** 2 * 16], 'bcn', 7).convert('RGB')
        img.paste(im.crop((pad, pad, pad + ts, pad + ts)), ((k % cols) * ts, (k // cols) * ts))
        k += 1
    return img.crop((0, 0, w, h))


def quads(I, P):
    """Splits the window mesh into panes: four corners each."""
    par = list(range(len(P)))

    def root(a):
        while par[a] != a:
            par[a] = par[par[a]]
            a = par[a]
        return a
    for k in range(0, len(I), 3):
        a = root(I[k])
        par[root(I[k + 1])] = a
        par[root(I[k + 2])] = a
    groups, tris = {}, {}
    for v in range(len(P)):
        groups.setdefault(root(v), []).append(v)
    for k in range(0, len(I), 3):
        tris.setdefault(root(I[k]), []).append(I[k:k + 3])
    return [(groups[r], tris[r]) for r in groups]


def pane(vs, ts, P, centre):
    """Gives a pane's frame: origin at its lower left, turn, width and height."""
    a, b, c = (P[v] for v in ts[0])
    u = [b[i] - a[i] for i in range(3)]
    w = [c[i] - a[i] for i in range(3)]
    nx, nz = u[1] * w[2] - u[2] * w[1], u[0] * w[1] - u[1] * w[0]
    L = math.hypot(nx, nz) or 1
    nx, nz = nx / L, nz / L
    pts = [P[v] for v in vs]
    mx, mz = sum(p[0] for p in pts) / 4, sum(p[2] for p in pts) / 4
    # A pane faces out from the tower's middle.
    if (mx - centre[0]) * nx + (mz - centre[1]) * nz < 0:
        nx, nz = -nx, -nz
    rot = math.atan2(nx, nz)
    tx, tz = math.cos(rot), -math.sin(rot)
    xs = [p[0] * tx + p[2] * tz for p in pts]
    y0, y1 = min(p[1] for p in pts), max(p[1] for p in pts)
    x0 = min(xs)
    d = sum(p[0] * nx + p[2] * nz for p in pts) / 4
    return {'o': [round(x0 * tx + d * nx, 4), round(y0, 4), round(x0 * tz + d * nz, 4)],
            'r': round(rot, 5), 'w': round(max(xs) - x0, 4), 'h': round(y1 - y0, 4)}


# Room uses, as the room shader reads them: 0 shop, 1 living, 2 bed, 3 kitchen, 4 dining, 5 study.
# Each use: the bays it spans, its depth in metres, and its weight in a plan.
USES = {1: (2, 5.5, 4), 2: (1, 4.2, 4), 3: (1, 3.4, 2), 4: (1, 4.5, 1), 5: (1, 3.2, 1)}
# The widest gap between panes in one row of a room, in metres.
WALL = 1.6


def plans(panes):
    """Chains panes that meet edge to edge on one floor, then splits chains into rooms.
    A chain may bend round a faceted corner.
    One chain start keeps one split on every floor, so the rooms stack like real flats."""
    ends = []
    for p in panes:
        t = (math.cos(p['r']), -math.sin(p['r']))
        o = p['o']
        ends.append(((o[0], o[2]), (o[0] + t[0] * p['w'], o[2] + t[1] * p['w'])))
    floors = {}
    for i, p in enumerate(panes):
        floors.setdefault(round(p['o'][1] * 5) / 5, []).append(i)
    runs = []
    for y, ids in sorted(floors.items()):
        nxt, prv = {}, {}
        for a in ids:
            best = None
            for b in ids:
                if a == b or abs((panes[a]['r'] - panes[b]['r'] + math.pi) % (2 * math.pi) - math.pi) > 0.9:
                    continue
                d = math.dist(ends[a][1], ends[b][0])
                if d < WALL and (best is None or d < best[0]):
                    best = (d, b)
            if best and best[1] not in prv:
                nxt[a], prv[best[1]] = best[1], a
        for a in ids:
            if a in prv:
                continue
            chain, xs, x = [], [], 0.0
            while True:
                chain.append(a)
                xs.append(x)
                if a not in nxt:
                    break
                b = nxt[a]
                x += panes[a]['w'] + math.dist(ends[a][1], ends[b][0])
                a = b
            r = panes[chain[0]]['r']
            plane = (round(r, 2), round(ends[chain[0]][0][0] * math.sin(r) + ends[chain[0]][0][1] * math.cos(r), 1))
            runs.append((plane, y, list(zip(xs, chain))))
    out = []
    for plane, y, g in runs:
        # The seed is the plane and the run's first x, not the floor.
        seed = abs(hash((plane, len(g), round(panes[g[0][1]]['o'][0], 1), round(panes[g[0][1]]['o'][2], 1)))) % 2147483647
        state = [seed or 1]

        def rand():
            state[0] = state[0] * 16807 % 2147483647
            return state[0] / 2147483647
        xs = [x for x, _ in g]
        ws = [panes[i]['w'] for _, i in g]
        # A room's edges sit halfway across the walls between its panes and the next.
        edges = [xs[0] - 0.4] + [(xs[k] + ws[k] + xs[k + 1]) / 2 for k in range(len(g) - 1)] + [xs[-1] + ws[-1] + 0.4]
        shop = y < 6
        plan, k = [None] * len(g), 0
        while k < len(g):
            if shop:
                use, span, depth = 0, len(g), 8.0
            else:
                v, acc = rand() * sum(u[2] for u in USES.values()), 0
                for use, (span, depth, wt) in USES.items():
                    acc += wt
                    if v < acc:
                        break
            span = max(1, min(span, len(g) - k))
            # A narrow room is a kitchen or a study, never a living room.
            if use and edges[k + span] - edges[k] < 2.4:
                use, depth = (3, 3.4) if rand() < 0.6 else (5, 3.2)
            for j in range(k, k + span):
                x0 = xs[j]
                plan[j] = [round(edges[k] - x0, 3), round(edges[k + span] - x0, 3), round(depth + use * 32, 3), k]
            k += span
        out.append({'panes': [i for _, i in g], 'plan': plan})
    return out


def main():
    path = glob.glob(PACK)[0]
    z = zipfile.ZipFile(path)
    cid = {z.read(n).decode('ascii', 'ignore').strip(): n[:-4] for n in z.namelist() if n.endswith('.cid')}
    prefab = next(n for n in z.namelist() if re.match(re.escape(MODEL) + r' Mesh_[0-9a-f]{32}\.Prefab$', n))
    files = [cid[h.decode()] for h in re.findall(rb'[0-9a-f]{32}', z.read(prefab)) if h.decode() in cid]
    geom = next(f for f in files if f.endswith('.Geometry'))
    surfs = [f for f in files if f.endswith('.Surface')]
    parts = export.meshes(z.read(geom))
    os.makedirs(OUT, exist_ok=True)
    out = {'model': MODEL, 'source': 'Vancouver Condos Pack by Smilies (Paradox Mods 140938)', 'body': [], 'glass': [], 'panes': []}
    body_tex = None
    for i, (I, A) in enumerate(parts):
        name = surfs[i] if i < len(surfs) else ''
        P = [(-p[0], p[1], p[2]) for p in A[0]]
        idx = [x for k in range(0, len(I), 3) for x in (I[k], I[k + 2], I[k + 1])]
        if '_Win_' in name or '_Wim_' in name:
            xs = [p[0] for p in P]
            zs = [p[2] for p in P]
            centre = ((min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2)
            out['panes'] = [pane(vs, ts, P, centre) for vs, ts in quads(idx, P)]
            out['runs'] = plans(out['panes'])
        else:
            uv = A.get(4) or [(0.0, 0.0)] * len(P)
            mesh = {'pos': [round(c, 4) for p in P for c in p], 'uv': [round(c, 5) for t in uv for c in (t[0], 1 - t[1])], 'idx': idx}
            out['glass' if '_Gls_' in name else 'body'].append(mesh)
            m = re.search(rb'_BaseColorMap\xff(.{16})', z.read(name), re.S) if name else None
            if m and not body_tex:
                body_tex = m.group(1)
    if body_tex:
        vt = next(n for n in z.namelist() if n.endswith('.VTTexture') and z.open(n).read(19)[3:19] == body_tex)
        img = vt_image(z.read(vt))
        img.thumbnail((2048, 2048))
        img.save(os.path.join(OUT, 'body.jpg'), quality=90)
    json.dump(out, open(os.path.join(OUT, 'tower.json'), 'w'))
    print(f"{MODEL}: {sum(len(m['idx']) for m in out['body']) // 3} body tris, {len(out['panes'])} panes -> {os.path.normpath(OUT)}")


if __name__ == '__main__':
    main()
