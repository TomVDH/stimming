# Writes the cut scene as one small file for three.js.
#   Blender -b cut.blend -P pack.py -- eastvan/data/alley.bin.gz
# The file is gzip: a JSON head (its length first), then the number streams.
# three.js axes: x east, y up, z south. All lengths are metres.
import bpy, gzip, json, math, struct, sys
import numpy as np

OUT = sys.argv[-1]
scene = bpy.context.scene
bpy.context.view_layer.update()
body, head = bytearray(), {'materials': [], 'still': [], 'smooth': [], 'plants': [], 'lines': []}
MATS = {}
# Near things need millimetres; far things do not. Each ring has its own scale.
RINGS = (0, 30, 250, 1200, 6000, 1e9)


def turn(p):
    return np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)


def mat(m):
    if m.name not in MATS:
        MATS[m.name] = len(MATS)
        head['materials'].append({'name': m.name, **json.loads(m['spec'])})
    return MATS[m.name]


def raw(a):
    """Puts an array in the file on a 4 byte line. Gives its place and length."""
    while len(body) % 4:
        body.append(0)
    at = len(body)
    body.extend(a.tobytes())
    return [at, int(a.size)]


def packed(a):
    """Floats as 16 bit steps from one to the next, high bytes first. gzip likes that."""
    a = np.asarray(a, np.float64).reshape(len(a), -1)
    lo, hi = a.min(0), a.max(0)
    step = np.maximum((hi - lo) / 65535, 1e-12)
    q = np.round((a - lo) / step).astype(np.int64)
    d = np.diff(q, axis=0, prepend=0).astype(np.uint16).T.ravel()
    return {'at': raw(np.concatenate([d >> 8, d & 255]).astype(np.uint8))[0], 'n': len(a), 'lo': lo.tolist(), 'step': step.tolist()}


def faces(me, world):
    """Each face: its material, its corners in the world, its map, its tone, and its own normals or None."""
    co = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get('co', co)
    co = turn(co.reshape(-1, 3) @ world[:3, :3].T + world[:3, 3])
    uv = np.zeros(len(me.loops) * 2, np.float32)
    if me.uv_layers:
        me.uv_layers[0].data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 2)
    tone = me.color_attributes.get('tone')
    own = me.attributes.get('round')
    if own:
        nor = np.empty(len(me.loops) * 3, np.float32)
        own.data.foreach_get('vector', nor)
        nor = turn(nor.reshape(-1, 3) @ world[:3, :3].T)
    ids = [mat(m) for m in me.materials]
    tris = {}
    me.calc_loop_triangles()
    for t in me.loop_triangles:
        tris.setdefault(t.polygon_index, []).append(tuple(t.loops))
    for p in me.polygons:
        n, a = p.loop_total, p.loop_start
        c = tone.data[a].color[:3] if tone else (0, 0, 0)
        # A face with five corners or more can be hollow, so it goes as triangles.
        for loops in ([tuple(range(a, a + n))] if n < 5 else tris[p.index]):
            yield ids[p.material_index], [co[me.loops[k].vertex_index] for k in loops], [uv[k] for k in loops], c, [nor[k] for k in loops] if own else None


def streams(rows, tones=False, maps=True):
    # Like faces side by side pack better.
    rows = sorted(rows, key=lambda r: r[0])
    out = {'pos': packed(np.concatenate([r[1] for r in rows])), 'mat': raw(np.array([r[0] for r in rows], np.uint8)), 'len': raw(np.array([len(r[1]) for r in rows], np.uint8))}
    if maps:
        out['uv'] = packed(np.concatenate([r[2] for r in rows]))
    if any(r[4] is not None for r in rows):
        out['round'] = raw(np.round(np.concatenate([np.zeros((len(r[1]), 3)) if r[4] is None else r[4] for r in rows]) * 127).astype(np.int8))
    if tones:
        out['tone'] = raw(np.array([[round(255 * math.sqrt(min(1, max(0, k)))) for k in r[3]] for r in rows], np.uint8))
    return out


# The page can hide these sets. Each row: how an object's name starts, then its set.
SETS = (('Bins', 'bins'), ('Junk', 'junk'), ('Tent', 'tent'), ('Patches', 'patches'), ('Tar seams', 'patches'), ('House drops', 'drops'), ('Trolley', 'lines'), ('Line ', 'lines'), ('Lane petals', 'lanePetals'), ('Petals', 'petals'), ('Tall grass', 'weeds'), ('Dandelion', 'weeds'))


def set_of(name):
    return next((s for k, s in SETS if name.startswith(k)), '')


FAMILY = {'plain': 'paint', 'facade': 'wall', 'tower': 'wall', 'warehouse': 'wall'}
# One pixel of a sharp 1600 by 900 picture, as a share of the distance.
PIXEL, thin = 1 / 2100, 0


def slim(p):
    """The width of a face in metres: its area over its longest edge."""
    p = np.array(p)
    turn_ = np.linalg.norm(np.sum(np.cross(p - p[0], np.roll(p, -1, 0) - p[0]), 0)) / 2
    return turn_ / max(np.linalg.norm(np.roll(p, -1, 0) - p, axis=1).max(), 1e-9)


still, plants = {}, {}
for o in sorted(scene.objects, key=lambda o: o.name):
    if o.type != 'MESH':
        continue
    me, world = o.data, np.array(o.matrix_world)
    # A shrub is stretched, and a plant's spot holds one size, so shrubs join the still parts.
    if me.get('leaf_cards') or me.users > 1 and not me.name.startswith('Shrub') or 'tree' in me.name and me.name.endswith(('far', 'distant')) or any(w in me.name for w in ('grass', 'Petals', 'petals', 'Dandelion')):
        plants.setdefault(me.name, []).append(o)
    elif 'Land' in me.name or 'ground' in me.name:
        # Smooth land shares its corners, and the page makes its normals.
        co = np.empty(len(me.vertices) * 3, np.float32)
        me.vertices.foreach_get('co', co)
        me.calc_loop_triangles()
        ix = np.array([t.vertices[:] for t in me.loop_triangles], np.uint32)
        sea = np.zeros(len(me.vertices), np.float32)
        if 'sea' in me.attributes:
            me.attributes['sea'].data.foreach_get('value', sea)
        co = turn(co.reshape(-1, 3) @ world[:3, :3].T + world[:3, 3]).astype(np.float32)
        head['smooth'].append({'mat': mat(me.materials[0]), 'pos': raw(co), 'index': raw(ix), 'sea': raw((sea > 0.5).astype(np.uint8))})
    else:
        for f in faces(me, world):
            kind = head['materials'][f[0]]['kind']
            d = min(math.hypot(p[0], p[2]) for p in f[1])
            # Up the lane and its streets, detail thinner than a pixel goes. Landmarks farther off keep their round shapes.
            if 60 < d < 900 and kind not in ('asphalt', 'gravel', 'ground') and slim(f[1]) < d * PIXEL:
                thin += len(f[1]) - 2
                continue
            ring = next(i for i in range(5) if d < RINGS[i + 1])
            # The cross streets stand apart: only they take the light of their own lamps.
            family = FAMILY.get(kind, kind)
            if o.name == 'Streets':
                family = {'asphalt': 'road', 'paint': 'walk'}[family]
            still.setdefault((family, set_of(o.name), ring), []).append(f)
for (family, part, ring), rows in sorted(still.items()):
    head['still'].append({'family': family, 'set': part, **streams(rows, tones=family == 'wall', maps=family not in ('paint', 'leaf', 'walk'))})
for name, obs in sorted(plants.items()):
    rows = list(faces(obs[0].data, np.eye(4)))
    spots = []
    for o in obs:
        e, s, p = o.matrix_world.to_euler(), o.matrix_world.to_scale(), o.matrix_world.translation
        assert abs(e.x) + abs(e.y) < 1e-4 and abs(s.x - s.z) < 1e-4, name
        spots.append((p.x, p.z, -p.y, e.z % (2 * math.pi), s.x))
    spots.sort(key=lambda p: (round(p[2]), p[0]))
    cards = bool(obs[0].data.get('leaf_cards'))
    sheet = obs[0].data.get('leaf_sheet')
    head['plants'].append({'name': name, 'set': set_of(name), **({'sheet': sheet} if sheet else {}), **streams(rows, maps=cards), 'spots': packed(np.array(spots))})
# A wire goes as the points of its runs. The page gives it a width.
for o in sorted((o for o in scene.objects if o.type == 'CURVE'), key=lambda o: o.name):
    world, runs = np.array(o.matrix_world), [np.array([q.co[:3] for q in s.points]) for s in o.data.splines]
    co = np.concatenate(runs)
    head['lines'].append({'set': set_of(o.name), 'mat': mat(o.data.materials[0]), 'r': round(o.data.bevel_depth, 5), 'pos': packed(turn(co @ world[:3, :3].T + world[:3, 3])), 'len': raw(np.array([len(r) for r in runs], np.uint8))})
# A place holds a foot, a way ahead and an up.
head['places'] = {}
for o in scene.objects:
    if o.type == 'EMPTY' and o.name.startswith('Place '):
        m = np.array(o.matrix_world)
        head['places'][o.name[6:]] = {k: turn(m[:3, c]).round(5).tolist() for k, c in (('at', 3), ('ahead', 0), ('up', 2))}
# The town's far lamps: places packed as steps, then a kind and a power each.
far = np.array(json.loads(scene['lights']), np.float64)
far = far[np.argsort(np.arctan2(far[:, 0], far[:, 1]))]
head['lights'] = {'spots': packed(turn(far[:, :3])), 'kind': raw(far[:, 3].astype(np.uint8)), 'power': raw(np.round(far[:, 4] * 20).astype(np.uint8))}
# The alley's own line: its way ahead and its height each metre, for an eye that walks.
way = json.loads(scene['lane'])
head['lane'] = {'ahead': [way['ahead'][0], 0, -way['ahead'][1]], 'z': way['z']}
# The lanes of the cross streets, for the page's traffic.
head['streets'] = json.loads(scene['streets'])
cam = scene.camera
look, sun = cam.matrix_world.to_3x3().col[2] * -1, scene.objects['Sun'].matrix_world.to_3x3().col[2]
head['eye'] = turn(np.array(cam.matrix_world.translation)).round(4).tolist()
head['bearing'], head['pitch'], head['lens'] = round(math.degrees(math.atan2(look.x, look.y)) % 360, 3), round(math.degrees(math.asin(look.z)), 3), cam.data.lens
head['sun'] = turn(np.array(sun)).round(6).tolist()
text = json.dumps(head, separators=(',', ':')).encode()
text += b' ' * (-(len(text) + 4) % 4)
data = struct.pack('<I', len(text)) + text + body
small = gzip.compress(bytes(data), 9, mtime=0)
open(OUT, 'wb').write(small)
print('THIN', thin, 'triangles left out')
print('PACK', len(MATS), 'materials,', len(head['still']), 'still parts,', len(head['plants']), 'plant shapes,', sum(len(v) for v in plants.values()), 'plants,', sum(l['pos']['n'] for l in head['lines']), 'wire points;', f'{len(data) / 1e6:.2f} MB raw, {len(small) / 1e6:.2f} MB gzip')
