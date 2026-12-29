# Removes what the alley's eye can never see, for the engine.
#   Blender -b in.blend -P cut.py -- see <eye 0-10> seen0.npz [height]
#   Blender -b in.blend -P cut.py -- cut out.blend seen0.npz seen1.npz ...
# "see" casts one ray for each pixel, then one to the sun and one off wet ground.
import bmesh, bpy, json, math, sys, time
from collections import Counter
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

MODE, *ARGS = sys.argv[sys.argv.index('--') + 1:]
scene = bpy.context.scene
cam = scene.camera
# The Dev sheet can walk the eye a little, so the cut looks from the middle, four sides, and on along the alley.
# Each row: metres to the right, up and ahead.
EYES = [(0, 0, 0), (-0.6, 0.2, 0), (0.6, 0.2, 0), (-0.6, -0.2, 0), (0.6, -0.2, 0), (0, 3.6, 1), (-1.4, 0.4, 4), (1.4, 0.8, 5), (0, 0, 10), (-1.2, 0.5, 17), (1.0, 2.2, 14)]
# Wider than the frame, so a wide screen or a small turn shows no hole.
HALF_W, HALF_H, TALL = math.radians(52), math.radians(33), 2700
# The Hour control moves the sun: bearing and height, afternoon to dusk.
SUNS = [(287, 7.5), (300, 2.0), (270, 24.0), (235, 45.0)]


def parts():
    """Every mesh object, in one order that all runs share."""
    # Keep card trees whole. Opaque visibility rays must see through their gaps.
    return sorted((o for o in scene.objects if o.type == 'MESH' and not o.data.get('leaf_cards')), key=lambda o: o.name)


def world():
    """All faces in one list, and the first face of each object."""
    verts, polys, first, base, count, known = [], [], [], 0, 0, {}
    bpy.context.view_layer.update()
    for o in parts():
        m = o.data
        if m.name not in known:
            co = np.empty(len(m.vertices) * 3, np.float32)
            m.vertices.foreach_get('co', co)
            known[m.name] = co.reshape(-1, 3), [tuple(p.vertices) for p in m.polygons]
        co, faces = known[m.name]
        w = np.array(o.matrix_world)
        verts.append(co @ w[:3, :3].T + w[:3, 3])
        polys += [tuple(i + base for i in f) for f in faces]
        first.append(count)
        base, count = base + len(co), count + len(faces)
    return np.concatenate(verts).tolist(), polys, np.array(first + [count])


def see(which, path, tall=TALL):
    clock = time.time()
    verts, polys, first = world()
    tree = BVHTree.FromPolygons(verts, polys, epsilon=0.0)
    print('SEE', which, len(polys), 'faces', f'{time.time() - clock:.0f} s to build', flush=True)
    rng, cast = np.random.default_rng(which), tree.ray_cast
    turn = np.array(cam.matrix_world.to_3x3())
    side, up, ahead = EYES[which]
    way = json.loads(scene['lane'])
    down = Vector((*way['ahead'], 0))
    eye = cam.matrix_world.translation + Vector((down.y, -down.x, 0)) * side + down * ahead + Vector((0, 0, up + way['z'][ahead] - way['z'][0]))
    names = parts()
    owner = np.repeat(np.arange(len(names)), np.diff(first))
    wet = np.array([o.name in ('Pavement', 'Patches', 'Land') for o in names])
    suns = [Vector((math.sin(math.radians(b)) * math.cos(math.radians(e)), math.cos(math.radians(b)) * math.cos(math.radians(e)), math.sin(math.radians(e)))) for b, e in SUNS]
    seen, shade = np.zeros(len(polys), np.uint32), np.zeros(len(polys), np.uint32)
    wide = round(tall * math.tan(HALF_W) / math.tan(HALF_H))
    n = 0
    for row in range(tall):
        a = (np.arange(wide) + rng.random(wide)) / wide * 2 - 1
        b = 1 - (row + rng.random(wide)) / tall * 2
        d = np.stack([a * math.tan(HALF_W), b * math.tan(HALF_H), -np.ones(wide)], 1) @ turn.T
        for q in d.tolist():
            hit, normal, face, _ = cast(eye, q)
            if face is None:
                continue
            seen[face] += 1
            n += 1
            # One sun in turn for each point. Its blocker must stay.
            block = cast(hit + suns[n & 3] * 0.02, suns[n & 3])[2] if n % 3 == 0 else None
            if block is not None:
                shade[block] += 1
            if wet[owner[face]] and n % 3 == 1:
                q = Vector(q)
                q.z = abs(q.z)
                back = cast(hit + Vector((0, 0, 0.02)), q)[2]
                if back is not None:
                    seen[back] += 1
    np.savez_compressed(path, seen=seen, shade=shade, first=first)
    print('SEE', which, 'done', f'{time.time() - clock:.0f} s,', int((seen > 0).sum()), 'faces seen,', int(((seen == 0) & (shade > 0)).sum()), 'only cast shade', flush=True)


def cut(blend, runs):
    """Drops every face, and every plant, that no eye saw and no sun needs."""
    runs = [np.load(p) for p in runs]
    keep, first = sum((r['seen'] > 0).astype(np.uint8) + (r['shade'] > 0) for r in runs) > 0, runs[0]['first']
    # Some parts are under a pixel, and no ray hits them. A sign and the pavement stay whole.
    for i, o in enumerate(parts()):
        if o.name.endswith(('sign', 'Pavement')) and keep[first[i]:first[i + 1]].any():
            keep[first[i]:first[i + 1]] = True
    whole, before, after, calls = set(), 0, 0, set()
    count = lambda m: sum(len(p.vertices) - 2 for p in m.polygons)
    tris = {o.data.name: count(o.data) for o in parts()}
    alive = Counter(o.data.name for i, o in enumerate(parts()) if keep[first[i]:first[i + 1]].any())
    few = {n for n, k in alive.items() if 1 < k <= 16 and tris[n] > 500}
    for i, o in enumerate(parts()):
        k, m = keep[first[i]:first[i + 1]], o.data
        assert len(k) == len(m.polygons), 'The rays saw another scene.'
        before += tris[m.name]
        solo = m.name in few or m.users == 1 and m.name not in whole
        if not k.any():
            bpy.data.objects.remove(o)
            continue
        if m.name in few:
            # A shape with few plants is cheaper as cut copies.
            o.data = m = m.copy()
        if not solo:
            # Plants share one shape, so a plant stays whole.
            whole.add(m.name)
            after += tris[m.name]
        else:
            b = bmesh.new()
            b.from_mesh(m)
            b.faces.ensure_lookup_table()
            stay = {f for f, on in zip(b.faces, k) if on}
            if m.polygons[0].use_smooth:
                # The next faces stay too, so the smooth shading does not change.
                stay |= {f for on in list(stay) for v in on.verts for f in v.link_faces}
            bmesh.ops.delete(b, geom=[f for f in b.faces if f not in stay], context='FACES')
            b.to_mesh(m)
            b.free()
            after += count(m)
        # Single meshes with one material can join in one call.
        calls.update(('joined' if solo else m.name, m.materials[j].name) for j in {p.material_index for p in m.polygons})
    print('CUT', before, 'to', after, 'triangles,', len(calls), 'draw calls', flush=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=blend, compress=True)


if MODE == 'see':
    see(int(ARGS[0]), ARGS[1], int(ARGS[2]) if len(ARGS) > 2 else TALL)
else:
    cut(ARGS[0], ARGS[1:])
