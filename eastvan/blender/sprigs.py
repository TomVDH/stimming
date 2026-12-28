"""One yard tree from a detailed model: a light trunk, and cards that show four baked sprigs.
Blender -b -P sprigs.py -- bake trees.glb EZTree0.Large leaf-sprigs.png sprigs.blend
Blender -b shore.blend -P sprigs.py -- plant sprigs.blend "Yard tree.070" trial.blend
The model is Realistic Trees Collection by Jungle Jim, CC BY 4.0. Keep the file itself out of the repo.
"""
from pathlib import Path
import json, math, random, sys, tempfile

import bmesh, bpy
import numpy as np
from mathutils import Matrix, Vector

# The model stands this tall, in metres, while it is made. Plants scale it.
TALL = 6.0
# Leaf clusters. Each one takes a card that faces out and a card that stands across it.
CLUSTERS, LIMBS, WOOD = 130, 22, 460
# The sheet holds two by two sprigs: two from the front, then two from the side.
TILE, SPREAD = 256, 0.03


def pieces(mesh):
    """The number of the loose part that each face belongs to."""
    up = list(range(len(mesh.vertices)))

    def root(i):
        while up[i] != i:
            up[i] = up[up[i]]
            i = up[i]
        return i
    for f in mesh.polygons:
        for v in f.vertices[1:]:
            up[root(v)] = root(f.vertices[0])
    return np.array([root(f.vertices[0]) for f in mesh.polygons])


def clusters(points, n):
    """Lloyd's method: n middles, and the one that each point is nearest to."""
    rng = np.random.default_rng(3)
    mid = points[rng.choice(len(points), n, replace=False)]
    for _ in range(25):
        own = ((points[:, None] - mid[None]) ** 2).sum(2).argmin(1)
        mid = np.array([points[own == k].mean(0) if (own == k).any() else mid[k] for k in range(n)])
    return mid, own


def flat(image):
    """The leaf's own colour with a cut edge and no light."""
    m = bpy.data.materials.new('Bake')
    m.use_nodes = True
    n, link = m.node_tree.nodes, m.node_tree.links.new
    n.clear()
    tex, cut, glow, clear, mix, out = (n.new(k) for k in ('ShaderNodeTexImage', 'ShaderNodeMath', 'ShaderNodeEmission', 'ShaderNodeBsdfTransparent', 'ShaderNodeMixShader', 'ShaderNodeOutputMaterial'))
    tex.image, cut.operation, cut.inputs[1].default_value = image, 'GREATER_THAN', 0.4
    for a, b in ((tex.outputs['Color'], glow.inputs[0]), (tex.outputs['Alpha'], cut.inputs[0]), (cut.outputs[0], mix.inputs[0]), (clear.outputs[0], mix.inputs[1]), (glow.outputs[0], mix.inputs[2]), (mix.outputs[0], out.inputs[0])):
        link(a, b)
    return m


def shoot(leaf, faces, paint, view, wide):
    """A picture of some leaves along a view. Gives linear colour and cover."""
    scene, me = bpy.context.scene, leaf.data
    at, uv = [], []
    for f in faces:
        for i in me.polygons[f].loop_indices:
            at.append(me.vertices[me.loops[i].vertex_index].co.copy())
            uv.append(me.uv_layers[0].data[i].uv.copy())
    part = bpy.data.meshes.new('Part')
    part.from_pydata(at, [], [(i, i + 1, i + 2) for i in range(0, len(at), 3)])
    layer = part.uv_layers.new()
    for i, k in enumerate(uv):
        layer.data[i].uv = k
    part.materials.append(paint)
    ob = bpy.data.objects.new('Part', part)
    scene.collection.objects.link(ob)
    scene.camera.matrix_world, scene.camera.data.ortho_scale = view, wide * (1 + 2 * SPREAD)
    path = str(Path(tempfile.gettempdir()) / 'sprig.exr')
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(path, check_existing=False)
    n = TILE * 2
    px = np.empty(n * n * 4, np.float32)
    image.pixels.foreach_get(px)
    bpy.data.images.remove(image)
    bpy.data.objects.remove(ob)
    # The picture holds colour times cover.
    return px.reshape(TILE, 2, TILE, 2, 4).mean((1, 3))


def channels(px, mean):
    """Red is tone, green the thin edge, blue wood, alpha cover. One set of numbers with leaf-card.png."""
    a = px[..., 3]
    light = (px[..., :3] @ (0.2126, 0.7152, 0.0722)) / np.maximum(a, 0.02) / mean
    inner, soft = a.copy(), a.copy()
    for _ in range(3):
        for axis in (0, 1):
            soft = (np.roll(soft, 1, axis) + soft + np.roll(soft, -1, axis)) / 3
    out = np.zeros_like(px)
    # leafCard() shows red as red times 1.5 plus 0.36.
    out[..., 0] = np.where(a > 0.05, np.clip((light - 0.36) / 1.5, 0, 1), 0.43)
    out[..., 1] = np.clip((0.92 - soft) * 1.6, 0, 1) * (inner > 0.05)
    out[..., 3] = a
    return out


def bake(glb, name, sheet, out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    bpy.context.view_layer.update()
    scene = bpy.context.scene
    obs = [o for o in scene.objects if o.type == 'MESH' and o.name.startswith(f'Tree {name}_')]
    for o in list(scene.objects):
        if o.type == 'MESH' and o not in obs:
            bpy.data.objects.remove(o)
    all_ = np.array([o.matrix_world @ v.co for o in obs for v in o.data.vertices])
    lo, hi = all_.min(0), all_.max(0)
    fit = Matrix.Scale(TALL / (hi[2] - lo[2]), 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))
    for o in obs:
        world = fit @ o.matrix_world
        o.parent = None
        o.data.transform(world)
        o.matrix_world, o.hide_render = Matrix(), True
    leaf, wood = (next(o for o in obs if w in o.name) for w in ('leaves', 'branches'))

    me = leaf.data
    co, faces = np.array([v.co for v in me.vertices]), np.array([f.vertices[:] for f in me.polygons])
    # Slivers join two twigs across the air, so they stay out.
    a, b, c = (co[faces[:, i]] for i in range(3))
    longest = np.max([np.linalg.norm(p - q, axis=1) for p, q in ((a, b), (b, c), (c, a))], 0)
    good = np.where(np.linalg.norm(np.cross(b - a, c - a), axis=1) / longest ** 2 > 0.12)[0]
    print('LEAVES', len(faces), 'good', len(good))
    faces = faces[good]
    middle = co[faces].mean(1)
    mid, own = clusters(middle, CLUSTERS)
    size = np.array([np.percentile(np.linalg.norm(co[faces[own == k]].reshape(-1, 3) - mid[k], axis=1), 92) for k in range(CLUSTERS)])
    crown = Vector((mid.min(0) + mid.max(0)) / 2)
    count = np.bincount(own, minlength=CLUSTERS)
    # 0 in the middle of the crown, 1 at its rim.
    deep = np.linalg.norm((mid - np.array(crown)) / (np.ptp(mid, 0) / 2), axis=1)
    deep /= np.percentile(deep, 95)

    scene.render.engine, scene.cycles.device, scene.cycles.samples = 'CYCLES', 'CPU', 12
    scene.cycles.transparent_max_bounces, scene.render.film_transparent = 48, True
    scene.render.image_settings.file_format, scene.render.image_settings.color_mode = 'OPEN_EXR', 'RGBA'
    scene.render.resolution_x = scene.render.resolution_y = TILE * 2
    cam = scene.camera = bpy.data.objects.new('Eye', bpy.data.cameras.new('Eye'))
    cam.data.type = 'ORTHO'
    scene.collection.objects.link(cam)
    image = next(n for n in me.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE').image
    paint, shots = flat(image), []
    # The fullest clusters give the pictures, one from each side of the crown.
    best = []
    for k in np.argsort(-count / size ** 2 * (size > np.median(size) * 0.9)):
        way = (Vector(mid[k]) - crown).normalized()
        if all(way.dot(w) < 0.55 for _, w in best):
            best.append((k, way))
        if len(best) == 4:
            break
    for i, (k, way) in enumerate(best):
        # Side sprigs grow up the picture. Front sprigs look at the eye.
        back = way if i < 2 else way.cross(Vector((0, 0, 1))).normalized().cross(way).normalized()
        up = (Vector((0, 0, 1)) - back * back.z).normalized() if i < 2 else way
        right = up.cross(back)
        view = Matrix((right, up, back)).transposed().to_4x4()
        on = np.array([(p @ np.array(right), p @ np.array(up)) for p in co[faces[own == k]].reshape(-1, 3)])
        low, high = on.min(0), on.max(0)
        x, y = (low + high) / 2
        view.translation = right * float(x) + up * float(y) + back * (Vector(mid[k]).dot(back) + 20)
        wide = float((high - low).max())
        # Look once, then move in on the leaves: a stray twig may leave the picture.
        a = shoot(leaf, good[own == k], paint, view, wide)[..., 3]
        ends = [np.searchsorted(np.cumsum(a.sum(axis)) / a.sum(), (0.012, 0.988)) / TILE - 0.5 for axis in (0, 1)]
        step = wide * (1 + 2 * SPREAD)
        view.translation += right * float(ends[0].mean() * step) + up * float(ends[1].mean() * step)
        shot = shoot(leaf, good[own == k], paint, view, max(float(np.ptp(e)) for e in ends) * step)
        # Each sprig keeps a clear border, so its neighbours never show.
        edge = max(2, round(TILE * SPREAD * 0.6))
        for cut in (np.s_[:edge], np.s_[-edge:], np.s_[:, :edge], np.s_[:, -edge:]):
            shot[cut] = 0
        shots.append(shot)
    tint = np.array([(s[..., :3].sum((0, 1)) / s[..., 3].sum()) for s in shots]).mean(0)
    mean = float(tint @ (0.2126, 0.7152, 0.0722))
    print('TINT', tint.round(4), 'cover', [round(float(s[..., 3].mean()), 2) for s in shots])
    tiles = [channels(s, mean) for s in shots]
    # Rows run up from the bottom, as uv does.
    whole = np.concatenate([np.concatenate(tiles[:2], 1), np.concatenate(tiles[2:], 1)], 0)
    save = bpy.data.images.new('Leaf sprigs', TILE * 2, TILE * 2, alpha=True, float_buffer=False)
    save.colorspace_settings.name, save.alpha_mode = 'Non-Color', 'CHANNEL_PACKED'
    save.pixels.foreach_set(whole.astype(np.float32).ravel())
    save.filepath_raw, save.file_format = str(sheet), 'PNG'
    save.save()

    # Keep the thick limbs. The cards hide the thin ones.
    bm = bmesh.new()
    bm.from_mesh(wood.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    left, limbs = set(bm.verts), []
    while left:
        todo, limb = [left.pop()], []
        while todo:
            v = todo.pop()
            limb.append(v)
            for e in v.link_edges:
                o = e.other_vert(v)
                if o in left:
                    left.remove(o)
                    todo.append(o)
        limbs.append(limb)

    def thick(limb):
        at = np.array([v.co for v in limb])
        return sum(f.calc_area() for f in {f for v in limb for f in v.link_faces}) / max(float(np.linalg.norm(np.ptp(at, 0))), 1e-6)
    limbs.sort(key=thick, reverse=True)
    bmesh.ops.delete(bm, geom=[v for limb in limbs[LIMBS:] for v in limb], context='VERTS')
    bm.to_mesh(wood.data)
    bm.free()
    slim = wood.modifiers.new('Slim', 'DECIMATE')
    slim.ratio = min(1, WOOD / sum(len(f.vertices) - 2 for f in wood.data.polygons))
    bark = wood.evaluated_get(bpy.context.evaluated_depsgraph_get()).data

    at = [v.co.copy() for v in bark.vertices]
    polys = [tuple(f.vertices) for f in bark.polygons]
    normals = [bark.vertices[i].normal.copy() for f in polys for i in f]
    maps, slots = [(0, 0)] * len(normals), [0] * len(polys)
    rng = random.Random(4)
    for k in range(CLUSTERS):
        here = Vector(mid[k])
        way = ((here - crown).normalized() + Vector((0, 0, 0.12))).normalized()
        for side in (False, True):
            tilt = Vector([rng.gauss(0, 0.24) for _ in range(3)])
            if side:
                up = (way + tilt).normalized()
                across = up.orthogonal().normalized()
                turn = rng.uniform(0, math.pi)
                across = (across * math.cos(turn) + up.cross(across) * math.sin(turn)).normalized()
            else:
                face = (way + tilt).normalized()
                turn = rng.uniform(0, math.tau)
                across = face.orthogonal().normalized()
                across = (across * math.cos(turn) + face.cross(across) * math.sin(turn)).normalized()
                up = face.cross(across)
            half = float(size[k]) * rng.uniform(1.0, 1.16)
            tile, flip = (2 if side else 0) + rng.randrange(2), rng.random() < 0.5
            u0, v0 = (tile % 2) * 0.5, (tile // 2) * 0.5
            n = len(at)
            for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                p = here + across * x * half + up * y * half
                at.append(p)
                normals.append((p - crown).normalized())
                maps.append((u0 + 0.25 * (1 - x if flip else 1 + x), v0 + 0.25 * (1 + y)))
            polys.append((n, n + 1, n + 2, n + 3))
            # Deep cards lie in shade. A few at the rim are new growth.
            slots.append(1 if deep[k] < 0.62 else 3 if deep[k] > 0.8 and rng.random() < 0.3 else 2)
    mesh = bpy.data.meshes.new('Leaf cards sprig tree')
    mesh.from_pydata(at, [], polys)
    layer, own_ = mesh.uv_layers.new(), mesh.attributes.new('round', 'FLOAT_VECTOR', 'CORNER')
    layer.data.foreach_set('uv', [c for m in maps for c in m])
    own_.data.foreach_set('vector', [c for v in normals for c in v])
    # The picture's light stands in the scan, so the paint is darker than the scan.
    leaf_ = tint * np.array((0.56, 0.66, 0.62))
    for word, a, b in (('Sprig bark', None, None), ('Sprig leaves, deep', leaf_ * 0.42, leaf_ * 0.5), ('Sprig leaves', leaf_ * 0.9, leaf_ * 1.1), ('Sprig leaves, new', leaf_ * (1.45, 1.35, 1.0), leaf_ * (1.7, 1.5, 1.05))):
        m = bpy.data.materials.new(word)
        if a is not None:
            m['tint'] = json.dumps([[round(float(c), 4) for c in k] for k in (a, b)])
        mesh.materials.append(m)
    for f, s in zip(mesh.polygons, slots):
        f.material_index = s
    mesh['leaf_cards'], mesh['leaf_sheet'] = True, 'sprigs'
    mesh.update()
    ob = bpy.data.objects.new('Sprig tree', mesh)
    print('SPRIG TREE', sum(len(f.vertices) - 2 for f in mesh.polygons), 'triangles', len(bark.polygons), 'wood')
    bpy.data.libraries.write(str(out), {ob}, compress=True)


def plant(library, name, out):
    """Puts the sprig tree where one yard tree stands, at the same height."""
    old = bpy.data.objects[name]
    with bpy.data.libraries.load(str(library), link=False) as (_, dst):
        dst.objects = ['Sprig tree']
    mesh = dst.objects[0].data
    bark = old.data.materials[0]
    green = next(m for m in old.data.materials if json.loads(m['spec'])['kind'] == 'leaf')
    for i, m in enumerate(mesh.materials):
        if 'tint' not in m:
            mesh.materials[i] = bark
            continue
        a, b = json.loads(m['tint'])
        m['spec'] = json.dumps({**json.loads(green['spec']), 'a': a, 'b': b, 'up': 0})
    tall = lambda me: max(v.co.z for v in me.vertices)
    size = old.scale.z * tall(old.data) / tall(mesh)
    # The crown keeps the old one's room between the roofs.
    old.data, old.scale = mesh, (size,) * 3
    bpy.data.objects.remove(dst.objects[0])
    print('PLANTED', name, 'height', round(size * tall(mesh), 2))
    assert not Path(out).exists(), 'Keep each iteration in a new file.'
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(out).resolve()), compress=True, copy=True)


mode, *args = sys.argv[sys.argv.index('--') + 1:]
{'bake': bake, 'plant': plant}[mode](*args)
